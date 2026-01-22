#!/usr/bin/env python3
"""
Family Finance App - Backend API Testing
Tests all backend endpoints with proper authentication
"""
import requests
import sys
import json
import uuid
from datetime import datetime, timezone, timedelta
from typing import Optional, Dict, Any

class FamilyFinanceAPITester:
    def __init__(self, base_url="https://075ca3ab-e98c-4eb9-bf85-380985c70752.preview.emergentagent.com"):
        self.base_url = base_url
        self.session_token = None
        self.user_id = None
        self.family_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name: str, success: bool, details: str = ""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name}")
        else:
            print(f"❌ {name} - {details}")
        
        self.test_results.append({
            "name": name,
            "success": success,
            "details": details
        })

    def make_request(self, method: str, endpoint: str, data: Optional[Dict] = None, 
                    headers: Optional[Dict] = None) -> tuple[bool, Dict[str, Any], int]:
        """Make HTTP request with proper error handling"""
        url = f"{self.base_url}/api/{endpoint}"
        
        request_headers = {'Content-Type': 'application/json'}
        if self.session_token:
            request_headers['Authorization'] = f'Bearer {self.session_token}'
        if headers:
            request_headers.update(headers)

        try:
            if method == 'GET':
                response = requests.get(url, headers=request_headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=request_headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=request_headers, timeout=10)
            else:
                return False, {"error": f"Unsupported method: {method}"}, 0

            try:
                response_data = response.json()
            except:
                response_data = {"raw_response": response.text}

            return response.status_code < 400, response_data, response.status_code

        except requests.exceptions.RequestException as e:
            return False, {"error": str(e)}, 0

    def test_health_check(self):
        """Test /api/health endpoint"""
        success, data, status = self.make_request('GET', 'health')
        
        if success and status == 200 and 'status' in data:
            self.log_test("Health Check", True)
            return True
        else:
            self.log_test("Health Check", False, f"Status: {status}, Data: {data}")
            return False

    def test_categories(self):
        """Test /api/categories endpoint"""
        success, data, status = self.make_request('GET', 'categories')
        
        if success and status == 200 and isinstance(data, list) and len(data) > 0:
            self.log_test("Get Categories", True)
            print(f"   Found {len(data)} categories: {', '.join(data[:3])}...")
            return True
        else:
            self.log_test("Get Categories", False, f"Status: {status}, Data: {data}")
            return False

    def create_test_user_session(self):
        """Create test user and session in MongoDB for testing"""
        print("\n🔧 Creating test user and session...")
        
        # Generate unique test data
        timestamp = int(datetime.now().timestamp())
        self.user_id = f"test_user_{timestamp}"
        self.session_token = f"test_session_{timestamp}"
        
        # MongoDB commands to create test user and session
        mongo_commands = f"""
use('family_finance');
db.users.insertOne({{
  user_id: '{self.user_id}',
  email: 'test.user.{timestamp}@example.com',
  name: 'Test User {timestamp}',
  picture: 'https://via.placeholder.com/150',
  family_id: null,
  created_at: new Date()
}});
db.user_sessions.insertOne({{
  user_id: '{self.user_id}',
  session_token: '{self.session_token}',
  expires_at: new Date(Date.now() + 7*24*60*60*1000),
  created_at: new Date()
}});
print('Test user and session created successfully');
"""
        
        try:
            import subprocess
            result = subprocess.run(
                ['mongosh', '--eval', mongo_commands],
                capture_output=True,
                text=True,
                timeout=30
            )
            
            if result.returncode == 0:
                print(f"✅ Test user created: {self.user_id}")
                print(f"✅ Session token: {self.session_token}")
                return True
            else:
                print(f"❌ MongoDB error: {result.stderr}")
                return False
                
        except Exception as e:
            print(f"❌ Failed to create test user: {e}")
            return False

    def test_auth_me(self):
        """Test /api/auth/me endpoint"""
        success, data, status = self.make_request('GET', 'auth/me')
        
        if success and status == 200 and 'user_id' in data:
            self.log_test("Auth Me", True)
            print(f"   User: {data.get('name')} ({data.get('email')})")
            return True
        else:
            self.log_test("Auth Me", False, f"Status: {status}, Data: {data}")
            return False

    def test_create_family(self):
        """Test family creation"""
        family_data = {
            "name": f"Test Family {int(datetime.now().timestamp())}"
        }
        
        success, data, status = self.make_request('POST', 'families', family_data)
        
        if success and status == 200 and 'family_id' in data:
            self.family_id = data['family_id']
            self.log_test("Create Family", True)
            print(f"   Family ID: {self.family_id}")
            return True
        else:
            self.log_test("Create Family", False, f"Status: {status}, Data: {data}")
            return False

    def test_get_family(self):
        """Test get family details"""
        success, data, status = self.make_request('GET', 'families/me')
        
        if success and status == 200 and data and 'family_id' in data:
            self.log_test("Get Family", True)
            print(f"   Family: {data.get('name')} with {len(data.get('members_details', []))} members")
            return True
        else:
            self.log_test("Get Family", False, f"Status: {status}, Data: {data}")
            return False

    def test_create_expense(self):
        """Test expense creation"""
        expense_data = {
            "amount": 25.50,
            "category": "Alimentari",
            "description": "Test grocery shopping",
            "date": datetime.now().isoformat()
        }
        
        success, data, status = self.make_request('POST', 'expenses', expense_data)
        
        if success and status == 200 and 'expense_id' in data:
            self.log_test("Create Expense", True)
            print(f"   Expense ID: {data['expense_id']}")
            return True, data['expense_id']
        else:
            self.log_test("Create Expense", False, f"Status: {status}, Data: {data}")
            return False, None

    def test_get_expenses(self):
        """Test get expenses"""
        success, data, status = self.make_request('GET', 'expenses')
        
        if success and status == 200 and isinstance(data, list):
            self.log_test("Get Expenses", True)
            print(f"   Found {len(data)} expenses")
            return True
        else:
            self.log_test("Get Expenses", False, f"Status: {status}, Data: {data}")
            return False

    def test_create_budget(self):
        """Test budget creation"""
        current_month = datetime.now().strftime('%Y-%m')
        budget_data = {
            "category": "Alimentari",
            "amount": 500.00,
            "month": current_month
        }
        
        success, data, status = self.make_request('POST', 'budgets', budget_data)
        
        if success and status == 200:
            self.log_test("Create Budget", True)
            return True
        else:
            self.log_test("Create Budget", False, f"Status: {status}, Data: {data}")
            return False

    def test_get_budgets(self):
        """Test get budgets"""
        success, data, status = self.make_request('GET', 'budgets')
        
        if success and status == 200 and isinstance(data, list):
            self.log_test("Get Budgets", True)
            print(f"   Found {len(data)} budgets")
            return True
        else:
            self.log_test("Get Budgets", False, f"Status: {status}, Data: {data}")
            return False

    def test_monthly_stats(self):
        """Test monthly statistics"""
        current_month = datetime.now().strftime('%Y-%m')
        success, data, status = self.make_request('GET', f'stats/monthly?month={current_month}')
        
        if success and status == 200 and 'total' in data:
            self.log_test("Monthly Stats", True)
            print(f"   Total expenses: €{data.get('total', 0):.2f}")
            return True
        else:
            self.log_test("Monthly Stats", False, f"Status: {status}, Data: {data}")
            return False

    def cleanup_test_data(self):
        """Clean up test data from MongoDB"""
        print("\n🧹 Cleaning up test data...")
        
        mongo_commands = f"""
use('family_finance');
db.users.deleteOne({{user_id: '{self.user_id}'}});
db.user_sessions.deleteOne({{session_token: '{self.session_token}'}});
if ('{self.family_id}') {{
    db.families.deleteOne({{family_id: '{self.family_id}'}});
    db.expenses.deleteMany({{family_id: '{self.family_id}'}});
    db.budgets.deleteMany({{family_id: '{self.family_id}'}});
}}
print('Test data cleaned up');
"""
        
        try:
            import subprocess
            result = subprocess.run(
                ['mongosh', '--eval', mongo_commands],
                capture_output=True,
                text=True,
                timeout=30
            )
            
            if result.returncode == 0:
                print("✅ Test data cleaned up successfully")
            else:
                print(f"⚠️  Cleanup warning: {result.stderr}")
                
        except Exception as e:
            print(f"⚠️  Cleanup failed: {e}")

    def run_all_tests(self):
        """Run all backend tests"""
        print("🚀 Starting Family Finance Backend API Tests")
        print(f"🌐 Testing against: {self.base_url}")
        print("=" * 60)

        # Test public endpoints first
        print("\n📋 Testing Public Endpoints...")
        if not self.test_health_check():
            print("❌ Health check failed - stopping tests")
            return False
            
        if not self.test_categories():
            print("❌ Categories endpoint failed")

        # Create test user and session
        if not self.create_test_user_session():
            print("❌ Failed to create test user - stopping authenticated tests")
            return False

        # Test authenticated endpoints
        print("\n🔐 Testing Authenticated Endpoints...")
        
        if not self.test_auth_me():
            print("❌ Authentication failed - stopping tests")
            return False

        # Test family flow
        print("\n👨‍👩‍👧‍👦 Testing Family Management...")
        if self.test_create_family():
            self.test_get_family()

        # Test expense flow
        print("\n💰 Testing Expense Management...")
        expense_created, expense_id = self.test_create_expense()
        if expense_created:
            self.test_get_expenses()

        # Test budget flow
        print("\n📊 Testing Budget Management...")
        if self.test_create_budget():
            self.test_get_budgets()

        # Test stats
        print("\n📈 Testing Statistics...")
        self.test_monthly_stats()

        # Cleanup
        self.cleanup_test_data()

        # Print summary
        print("\n" + "=" * 60)
        print(f"📊 Test Summary: {self.tests_passed}/{self.tests_run} tests passed")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return True
        else:
            print("❌ Some tests failed")
            failed_tests = [t for t in self.test_results if not t['success']]
            for test in failed_tests:
                print(f"   - {test['name']}: {test['details']}")
            return False

def main():
    """Main test runner"""
    tester = FamilyFinanceAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())