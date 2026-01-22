"""
Family Finance App - Backend API
REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
"""
import os
import uuid
import httpx
from datetime import datetime, timezone, timedelta
from typing import Optional, List
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Request, Response, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv

load_dotenv()

# Database
MONGO_URL = os.environ.get("MONGO_URL")
DB_NAME = os.environ.get("DB_NAME")

client: AsyncIOMotorClient = None
db = None

@asynccontextmanager
async def lifespan(app: FastAPI):
    global client, db
    client = AsyncIOMotorClient(MONGO_URL)
    db = client[DB_NAME]
    # Create indexes
    await db.users.create_index("user_id", unique=True)
    await db.users.create_index("email", unique=True)
    await db.user_sessions.create_index("session_token", unique=True)
    await db.families.create_index("family_id", unique=True)
    await db.expenses.create_index("family_id")
    await db.budgets.create_index("family_id")
    yield
    client.close()

app = FastAPI(title="Family Finance API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Pydantic Models
class User(BaseModel):
    user_id: str
    email: str
    name: str
    picture: Optional[str] = None
    family_id: Optional[str] = None
    created_at: datetime

class UserSession(BaseModel):
    user_id: str
    session_token: str
    expires_at: datetime
    created_at: datetime

class Family(BaseModel):
    family_id: str
    name: str
    members: List[str]  # List of user_ids
    created_by: str
    created_at: datetime

class Expense(BaseModel):
    expense_id: str
    family_id: str
    user_id: str
    amount: float
    category: str
    description: str
    date: datetime
    created_at: datetime

class Budget(BaseModel):
    budget_id: str
    family_id: str
    category: str
    amount: float
    month: str  # Format: "2024-01"
    created_at: datetime

class ExpenseCreate(BaseModel):
    amount: float
    category: str
    description: str
    date: Optional[str] = None

class BudgetCreate(BaseModel):
    category: str
    amount: float
    month: str

class FamilyCreate(BaseModel):
    name: str

class JoinFamily(BaseModel):
    family_id: str

# Auth Helper
async def get_current_user(request: Request) -> User:
    session_token = request.cookies.get("session_token")
    if not session_token:
        auth_header = request.headers.get("Authorization")
        if auth_header and auth_header.startswith("Bearer "):
            session_token = auth_header.split(" ")[1]
    
    if not session_token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    session_doc = await db.user_sessions.find_one(
        {"session_token": session_token},
        {"_id": 0}
    )
    
    if not session_doc:
        raise HTTPException(status_code=401, detail="Invalid session")
    
    expires_at = session_doc["expires_at"]
    if isinstance(expires_at, str):
        expires_at = datetime.fromisoformat(expires_at)
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at < datetime.now(timezone.utc):
        raise HTTPException(status_code=401, detail="Session expired")
    
    user_doc = await db.users.find_one(
        {"user_id": session_doc["user_id"]},
        {"_id": 0}
    )
    
    if not user_doc:
        raise HTTPException(status_code=401, detail="User not found")
    
    return User(**user_doc)

# Health Check
@app.get("/api/health")
async def health():
    return {"status": "healthy", "timestamp": datetime.now(timezone.utc).isoformat()}

# Auth Endpoints
@app.post("/api/auth/session")
async def create_session(request: Request, response: Response):
    """Exchange session_id for session_token and set cookie"""
    body = await request.json()
    session_id = body.get("session_id")
    
    if not session_id:
        raise HTTPException(status_code=400, detail="session_id required")
    
    # Get user data from Emergent Auth
    async with httpx.AsyncClient() as client_http:
        auth_response = await client_http.get(
            "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
            headers={"X-Session-ID": session_id}
        )
        
        if auth_response.status_code != 200:
            raise HTTPException(status_code=401, detail="Invalid session_id")
        
        auth_data = auth_response.json()
    
    email = auth_data["email"]
    name = auth_data["name"]
    picture = auth_data.get("picture")
    session_token = auth_data["session_token"]
    
    # Check if user exists
    existing_user = await db.users.find_one({"email": email}, {"_id": 0})
    
    if existing_user:
        user_id = existing_user["user_id"]
        # Update user info
        await db.users.update_one(
            {"email": email},
            {"$set": {"name": name, "picture": picture}}
        )
    else:
        # Create new user
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        new_user = {
            "user_id": user_id,
            "email": email,
            "name": name,
            "picture": picture,
            "family_id": None,
            "created_at": datetime.now(timezone.utc)
        }
        await db.users.insert_one(new_user)
    
    # Create session
    session_doc = {
        "user_id": user_id,
        "session_token": session_token,
        "expires_at": datetime.now(timezone.utc) + timedelta(days=7),
        "created_at": datetime.now(timezone.utc)
    }
    
    # Remove old sessions for this user
    await db.user_sessions.delete_many({"user_id": user_id})
    await db.user_sessions.insert_one(session_doc)
    
    # Set cookie
    response.set_cookie(
        key="session_token",
        value=session_token,
        httponly=True,
        secure=True,
        samesite="none",
        path="/",
        max_age=7 * 24 * 60 * 60
    )
    
    # Get updated user
    user_doc = await db.users.find_one({"user_id": user_id}, {"_id": 0})
    
    return user_doc

@app.get("/api/auth/me")
async def get_me(user: User = Depends(get_current_user)):
    """Get current authenticated user"""
    return user.model_dump()

@app.post("/api/auth/logout")
async def logout(request: Request, response: Response):
    """Logout and clear session"""
    session_token = request.cookies.get("session_token")
    
    if session_token:
        await db.user_sessions.delete_one({"session_token": session_token})
    
    response.delete_cookie(key="session_token", path="/")
    return {"message": "Logged out successfully"}

# Family Endpoints
@app.post("/api/families")
async def create_family(family_data: FamilyCreate, user: User = Depends(get_current_user)):
    """Create a new family"""
    if user.family_id:
        raise HTTPException(status_code=400, detail="User already belongs to a family")
    
    family_id = f"fam_{uuid.uuid4().hex[:12]}"
    family = {
        "family_id": family_id,
        "name": family_data.name,
        "members": [user.user_id],
        "created_by": user.user_id,
        "created_at": datetime.now(timezone.utc)
    }
    
    await db.families.insert_one(family)
    await db.users.update_one(
        {"user_id": user.user_id},
        {"$set": {"family_id": family_id}}
    )
    
    return {"family_id": family_id, "name": family_data.name, "message": "Family created successfully"}

@app.post("/api/families/join")
async def join_family(join_data: JoinFamily, user: User = Depends(get_current_user)):
    """Join an existing family"""
    if user.family_id:
        raise HTTPException(status_code=400, detail="User already belongs to a family")
    
    family = await db.families.find_one({"family_id": join_data.family_id}, {"_id": 0})
    if not family:
        raise HTTPException(status_code=404, detail="Family not found")
    
    if len(family["members"]) >= 2:
        raise HTTPException(status_code=400, detail="Family is full (max 2 members)")
    
    await db.families.update_one(
        {"family_id": join_data.family_id},
        {"$push": {"members": user.user_id}}
    )
    await db.users.update_one(
        {"user_id": user.user_id},
        {"$set": {"family_id": join_data.family_id}}
    )
    
    return {"message": "Joined family successfully"}

@app.get("/api/families/me")
async def get_my_family(user: User = Depends(get_current_user)):
    """Get current user's family with members"""
    if not user.family_id:
        return None
    
    family = await db.families.find_one({"family_id": user.family_id}, {"_id": 0})
    if not family:
        return None
    
    # Get member details
    members = []
    for member_id in family["members"]:
        member = await db.users.find_one({"user_id": member_id}, {"_id": 0})
        if member:
            members.append({
                "user_id": member["user_id"],
                "name": member["name"],
                "email": member["email"],
                "picture": member.get("picture")
            })
    
    family["members_details"] = members
    return family

# Expense Endpoints
@app.get("/api/expenses")
async def get_expenses(month: Optional[str] = None, user: User = Depends(get_current_user)):
    """Get all expenses for user's family"""
    if not user.family_id:
        return []
    
    query = {"family_id": user.family_id}
    
    if month:
        # Filter by month (format: 2024-01)
        start_date = datetime.fromisoformat(f"{month}-01T00:00:00+00:00")
        if start_date.month == 12:
            end_date = datetime(start_date.year + 1, 1, 1, tzinfo=timezone.utc)
        else:
            end_date = datetime(start_date.year, start_date.month + 1, 1, tzinfo=timezone.utc)
        query["date"] = {"$gte": start_date, "$lt": end_date}
    
    expenses = await db.expenses.find(query, {"_id": 0}).sort("date", -1).to_list(1000)
    return expenses

@app.post("/api/expenses")
async def create_expense(expense_data: ExpenseCreate, user: User = Depends(get_current_user)):
    """Create a new expense"""
    if not user.family_id:
        raise HTTPException(status_code=400, detail="User must belong to a family to add expenses")
    
    expense_date = datetime.now(timezone.utc)
    if expense_data.date:
        expense_date = datetime.fromisoformat(expense_data.date.replace("Z", "+00:00"))
    
    expense = {
        "expense_id": f"exp_{uuid.uuid4().hex[:12]}",
        "family_id": user.family_id,
        "user_id": user.user_id,
        "amount": expense_data.amount,
        "category": expense_data.category,
        "description": expense_data.description,
        "date": expense_date,
        "created_at": datetime.now(timezone.utc)
    }
    
    await db.expenses.insert_one(expense)
    expense.pop("_id", None)
    return expense

@app.delete("/api/expenses/{expense_id}")
async def delete_expense(expense_id: str, user: User = Depends(get_current_user)):
    """Delete an expense"""
    result = await db.expenses.delete_one({
        "expense_id": expense_id,
        "family_id": user.family_id
    })
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Expense not found")
    
    return {"message": "Expense deleted successfully"}

# Budget Endpoints
@app.get("/api/budgets")
async def get_budgets(month: Optional[str] = None, user: User = Depends(get_current_user)):
    """Get all budgets for user's family"""
    if not user.family_id:
        return []
    
    query = {"family_id": user.family_id}
    if month:
        query["month"] = month
    
    budgets = await db.budgets.find(query, {"_id": 0}).to_list(100)
    return budgets

@app.post("/api/budgets")
async def create_or_update_budget(budget_data: BudgetCreate, user: User = Depends(get_current_user)):
    """Create or update a budget"""
    if not user.family_id:
        raise HTTPException(status_code=400, detail="User must belong to a family to set budgets")
    
    # Check if budget exists for this category and month
    existing = await db.budgets.find_one({
        "family_id": user.family_id,
        "category": budget_data.category,
        "month": budget_data.month
    })
    
    if existing:
        await db.budgets.update_one(
            {"budget_id": existing["budget_id"]},
            {"$set": {"amount": budget_data.amount}}
        )
        return {"message": "Budget updated successfully"}
    
    budget = {
        "budget_id": f"bud_{uuid.uuid4().hex[:12]}",
        "family_id": user.family_id,
        "category": budget_data.category,
        "amount": budget_data.amount,
        "month": budget_data.month,
        "created_at": datetime.now(timezone.utc)
    }
    
    await db.budgets.insert_one(budget)
    return {"message": "Budget created successfully"}

@app.delete("/api/budgets/{budget_id}")
async def delete_budget(budget_id: str, user: User = Depends(get_current_user)):
    """Delete a budget"""
    result = await db.budgets.delete_one({
        "budget_id": budget_id,
        "family_id": user.family_id
    })
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Budget not found")
    
    return {"message": "Budget deleted successfully"}

# Stats Endpoints
@app.get("/api/stats/monthly")
async def get_monthly_stats(month: str, user: User = Depends(get_current_user)):
    """Get monthly statistics"""
    if not user.family_id:
        return {"total": 0, "by_category": {}, "by_member": {}}
    
    # Get expenses for the month
    start_date = datetime.fromisoformat(f"{month}-01T00:00:00+00:00")
    if start_date.month == 12:
        end_date = datetime(start_date.year + 1, 1, 1, tzinfo=timezone.utc)
    else:
        end_date = datetime(start_date.year, start_date.month + 1, 1, tzinfo=timezone.utc)
    
    expenses = await db.expenses.find({
        "family_id": user.family_id,
        "date": {"$gte": start_date, "$lt": end_date}
    }, {"_id": 0}).to_list(1000)
    
    total = sum(e["amount"] for e in expenses)
    
    by_category = {}
    for e in expenses:
        cat = e["category"]
        by_category[cat] = by_category.get(cat, 0) + e["amount"]
    
    by_member = {}
    for e in expenses:
        uid = e["user_id"]
        by_member[uid] = by_member.get(uid, 0) + e["amount"]
    
    # Get budgets for comparison
    budgets = await db.budgets.find({
        "family_id": user.family_id,
        "month": month
    }, {"_id": 0}).to_list(100)
    
    budget_by_category = {b["category"]: b["amount"] for b in budgets}
    total_budget = sum(b["amount"] for b in budgets)
    
    return {
        "total": total,
        "total_budget": total_budget,
        "by_category": by_category,
        "budget_by_category": budget_by_category,
        "by_member": by_member
    }

# Categories
EXPENSE_CATEGORIES = [
    "Alimentari", "Trasporti", "Casa", "Utenze", "Salute",
    "Svago", "Abbigliamento", "Istruzione", "Risparmio", "Altro"
]

@app.get("/api/categories")
async def get_categories():
    """Get available expense categories"""
    return EXPENSE_CATEGORIES

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)
