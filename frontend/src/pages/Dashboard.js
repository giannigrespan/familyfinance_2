import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { 
  Plus, 
  TrendingUp, 
  TrendingDown, 
  PieChart, 
  Wallet,
  ChevronLeft,
  ChevronRight,
  User,
  Settings,
  LogOut,
  Users,
  ShoppingCart,
  Car,
  Home,
  Zap,
  Heart,
  Film,
  Shirt,
  GraduationCap,
  PiggyBank,
  MoreHorizontal
} from 'lucide-react';
import { Toaster, toast } from 'sonner';
import { format, subMonths, addMonths, startOfMonth } from 'date-fns';
import { it } from 'date-fns/locale';
import { PieChart as RechartsPie, Pie, Cell, ResponsiveContainer, Legend } from 'recharts';

const CATEGORY_ICONS = {
  'Alimentari': ShoppingCart,
  'Trasporti': Car,
  'Casa': Home,
  'Utenze': Zap,
  'Salute': Heart,
  'Svago': Film,
  'Abbigliamento': Shirt,
  'Istruzione': GraduationCap,
  'Risparmio': PiggyBank,
  'Altro': MoreHorizontal
};

const CATEGORY_COLORS = {
  'Alimentari': '#1A4D2E',
  'Trasporti': '#2D6A4F',
  'Casa': '#40916C',
  'Utenze': '#52B788',
  'Salute': '#74C69D',
  'Svago': '#E07A5F',
  'Abbigliamento': '#D1495B',
  'Istruzione': '#F4A261',
  'Risparmio': '#E9C46A',
  'Altro': '#8B9D93'
};

const Dashboard = () => {
  const { user, family, logout, fetchFamily, setFamily } = useAuth();
  const navigate = useNavigate();
  const [currentMonth, setCurrentMonth] = useState(startOfMonth(new Date()));
  const [expenses, setExpenses] = useState([]);
  const [stats, setStats] = useState(null);
  const [budgets, setBudgets] = useState([]);
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showFamilySetup, setShowFamilySetup] = useState(false);
  const [loading, setLoading] = useState(true);

  const API_URL = process.env.REACT_APP_BACKEND_URL;
  const monthKey = format(currentMonth, 'yyyy-MM');

  useEffect(() => {
    if (user && !family) {
      setShowFamilySetup(true);
    }
    fetchData();
  }, [user, family, currentMonth]);

  const fetchData = async () => {
    if (!user) return;
    setLoading(true);
    
    try {
      const [expensesRes, statsRes, budgetsRes] = await Promise.all([
        fetch(`${API_URL}/api/expenses?month=${monthKey}`, { credentials: 'include' }),
        fetch(`${API_URL}/api/stats/monthly?month=${monthKey}`, { credentials: 'include' }),
        fetch(`${API_URL}/api/budgets?month=${monthKey}`, { credentials: 'include' })
      ]);

      if (expensesRes.ok) setExpenses(await expensesRes.json());
      if (statsRes.ok) setStats(await statsRes.json());
      if (budgetsRes.ok) setBudgets(await budgetsRes.json());
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Errore nel caricamento dati');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const pieData = stats?.by_category ? Object.entries(stats.by_category).map(([name, value]) => ({
    name,
    value,
    color: CATEGORY_COLORS[name] || '#8B9D93'
  })) : [];

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="noise-overlay" />
      <Toaster position="top-center" richColors />

      {/* Header */}
      <motion.header 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass sticky top-0 z-40 px-6 py-4 border-b border-border/50"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center">
              <Wallet className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="font-heading font-semibold text-foreground">Budget Familiare</h1>
              {family && <p className="text-xs text-muted-foreground">{family.name}</p>}
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <button 
              onClick={() => setShowSettings(true)}
              data-testid="settings-btn"
              className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center hover:bg-secondary/80 transition-colors"
            >
              <Settings className="w-5 h-5 text-foreground" />
            </button>
            {user?.picture ? (
              <img 
                src={user.picture} 
                alt={user.name} 
                className="w-10 h-10 rounded-full border-2 border-primary"
              />
            ) : (
              <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center">
                <User className="w-5 h-5 text-primary-foreground" />
              </div>
            )}
          </div>
        </div>
      </motion.header>

      {/* Month Navigation */}
      <div className="px-6 py-4">
        <div className="flex items-center justify-between bg-card rounded-2xl p-4 shadow-sm border border-border/50">
          <button 
            onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
            data-testid="prev-month-btn"
            className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center hover:bg-secondary/80 transition-colors btn-touch"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          
          <h2 className="font-heading font-semibold text-xl text-foreground capitalize">
            {format(currentMonth, 'MMMM yyyy', { locale: it })}
          </h2>
          
          <button 
            onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
            data-testid="next-month-btn"
            className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center hover:bg-secondary/80 transition-colors btn-touch"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="px-6 grid grid-cols-2 gap-4 mb-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-card rounded-2xl p-5 shadow-sm border border-border/50"
          data-testid="total-expenses-card"
        >
          <div className="flex items-center gap-2 mb-2">
            <TrendingDown className="w-5 h-5 text-accent" />
            <span className="text-sm text-muted-foreground">Spese</span>
          </div>
          <p className="font-heading text-2xl font-bold text-foreground">
            €{stats?.total?.toFixed(2) || '0.00'}
          </p>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-card rounded-2xl p-5 shadow-sm border border-border/50"
          data-testid="total-budget-card"
        >
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp className="w-5 h-5 text-primary" />
            <span className="text-sm text-muted-foreground">Budget</span>
          </div>
          <p className="font-heading text-2xl font-bold text-foreground">
            €{stats?.total_budget?.toFixed(2) || '0.00'}
          </p>
        </motion.div>
      </div>

      {/* Budget Progress */}
      {stats?.total_budget > 0 && (
        <div className="px-6 mb-6">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-card rounded-2xl p-5 shadow-sm border border-border/50"
          >
            <div className="flex justify-between items-center mb-3">
              <span className="text-sm font-medium text-foreground">Progresso Budget</span>
              <span className="text-sm text-muted-foreground">
                {((stats.total / stats.total_budget) * 100).toFixed(0)}%
              </span>
            </div>
            <div className="w-full h-3 bg-secondary rounded-full overflow-hidden">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${Math.min((stats.total / stats.total_budget) * 100, 100)}%` }}
                transition={{ duration: 0.8, delay: 0.5 }}
                className={`h-full rounded-full ${
                  stats.total > stats.total_budget ? 'bg-accent' : 'bg-primary'
                }`}
              />
            </div>
            {stats.total > stats.total_budget && (
              <p className="text-xs text-accent mt-2">
                Hai superato il budget di €{(stats.total - stats.total_budget).toFixed(2)}
              </p>
            )}
          </motion.div>
        </div>
      )}

      {/* Pie Chart */}
      {pieData.length > 0 && (
        <div className="px-6 mb-6">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="bg-card rounded-2xl p-5 shadow-sm border border-border/50"
            data-testid="expenses-chart"
          >
            <h3 className="font-heading font-semibold text-foreground mb-4 flex items-center gap-2">
              <PieChart className="w-5 h-5 text-primary" />
              Spese per Categoria
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <RechartsPie>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Legend 
                    formatter={(value) => <span className="text-foreground text-sm">{value}</span>}
                  />
                </RechartsPie>
              </ResponsiveContainer>
            </div>
          </motion.div>
        </div>
      )}

      {/* Recent Expenses */}
      <div className="px-6 mb-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="bg-card rounded-2xl p-5 shadow-sm border border-border/50"
          data-testid="recent-expenses"
        >
          <h3 className="font-heading font-semibold text-foreground mb-4">
            Spese Recenti
          </h3>
          
          {expenses.length === 0 ? (
            <div className="text-center py-8">
              <Wallet className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground">Nessuna spesa questo mese</p>
              <p className="text-sm text-muted-foreground">Tocca + per aggiungere</p>
            </div>
          ) : (
            <div className="space-y-3">
              {expenses.slice(0, 5).map((expense) => {
                const Icon = CATEGORY_ICONS[expense.category] || MoreHorizontal;
                return (
                  <motion.div 
                    key={expense.expense_id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="flex items-center gap-4 p-3 bg-secondary/50 rounded-xl"
                    data-testid={`expense-item-${expense.expense_id}`}
                  >
                    <div 
                      className="w-10 h-10 rounded-xl flex items-center justify-center"
                      style={{ backgroundColor: CATEGORY_COLORS[expense.category] + '20' }}
                    >
                      <Icon 
                        className="w-5 h-5" 
                        style={{ color: CATEGORY_COLORS[expense.category] }}
                      />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-foreground">{expense.description}</p>
                      <p className="text-xs text-muted-foreground">{expense.category}</p>
                    </div>
                    <p className="font-heading font-semibold text-foreground">
                      -€{expense.amount.toFixed(2)}
                    </p>
                  </motion.div>
                );
              })}
            </div>
          )}
        </motion.div>
      </div>

      {/* FAB - Add Expense */}
      <motion.button
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.6, type: 'spring' }}
        onClick={() => {
          if (!family) {
            toast.error('Prima crea o unisciti a una famiglia');
            setShowFamilySetup(true);
          } else {
            setShowAddExpense(true);
          }
        }}
        data-testid="add-expense-fab"
        className="fixed bottom-6 right-6 w-16 h-16 bg-primary text-primary-foreground rounded-full shadow-lg shadow-primary/30 flex items-center justify-center hover:bg-primary/90 transition-all active:scale-95 z-50"
      >
        <Plus className="w-8 h-8" />
      </motion.button>

      {/* Add Expense Modal */}
      {showAddExpense && (
        <AddExpenseModal 
          onClose={() => setShowAddExpense(false)} 
          onSuccess={() => {
            setShowAddExpense(false);
            fetchData();
            toast.success('Spesa aggiunta!');
          }}
        />
      )}

      {/* Settings Modal */}
      {showSettings && (
        <SettingsModal 
          user={user}
          family={family}
          onClose={() => setShowSettings(false)}
          onLogout={handleLogout}
          onFamilySetup={() => {
            setShowSettings(false);
            setShowFamilySetup(true);
          }}
        />
      )}

      {/* Family Setup Modal */}
      {showFamilySetup && (
        <FamilySetupModal 
          onClose={() => setShowFamilySetup(false)}
          onSuccess={async () => {
            await fetchFamily();
            setShowFamilySetup(false);
            toast.success('Famiglia configurata!');
          }}
        />
      )}
    </div>
  );
};

// Add Expense Modal Component
const AddExpenseModal = ({ onClose, onSuccess }) => {
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState([]);

  const API_URL = process.env.REACT_APP_BACKEND_URL;

  useEffect(() => {
    fetch(`${API_URL}/api/categories`)
      .then(res => res.json())
      .then(setCategories)
      .catch(console.error);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!amount || !category || !description) {
      toast.error('Compila tutti i campi');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/expenses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          amount: parseFloat(amount),
          category,
          description,
          date: new Date(date).toISOString()
        })
      });

      if (response.ok) {
        onSuccess();
      } else {
        const error = await response.json();
        toast.error(error.detail || 'Errore nell\'aggiunta');
      }
    } catch (error) {
      toast.error('Errore di connessione');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 z-50 flex items-end"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 25 }}
        className="bg-card w-full rounded-t-3xl p-6 max-h-[90vh] overflow-auto"
        onClick={e => e.stopPropagation()}
        data-testid="add-expense-modal"
      >
        <div className="w-12 h-1.5 bg-border rounded-full mx-auto mb-6" />
        
        <h2 className="font-heading text-2xl font-bold text-foreground mb-6">
          Nuova Spesa
        </h2>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Amount */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              Importo (€)
            </label>
            <input
              type="number"
              step="0.01"
              value={amount}
              onChange={e => setAmount(e.target.value)}
              placeholder="0.00"
              data-testid="expense-amount-input"
              className="w-full h-14 rounded-xl border border-border bg-input/50 px-4 text-2xl font-heading font-bold text-foreground focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
            />
          </div>

          {/* Category */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              Categoria
            </label>
            <div className="grid grid-cols-5 gap-2">
              {categories.map(cat => {
                const Icon = CATEGORY_ICONS[cat] || MoreHorizontal;
                const isSelected = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    data-testid={`category-${cat}`}
                    className={`p-3 rounded-xl flex flex-col items-center gap-1 transition-all ${
                      isSelected 
                        ? 'bg-primary text-primary-foreground' 
                        : 'bg-secondary text-foreground hover:bg-secondary/80'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span className="text-[10px] truncate w-full text-center">{cat}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              Descrizione
            </label>
            <input
              type="text"
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Es: Spesa al supermercato"
              data-testid="expense-description-input"
              className="w-full h-12 rounded-xl border border-border bg-input/50 px-4 text-foreground focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
            />
          </div>

          {/* Date */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              Data
            </label>
            <input
              type="date"
              value={date}
              onChange={e => setDate(e.target.value)}
              data-testid="expense-date-input"
              className="w-full h-12 rounded-xl border border-border bg-input/50 px-4 text-foreground focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
            />
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            data-testid="submit-expense-btn"
            className="w-full h-14 bg-primary text-primary-foreground rounded-full font-medium text-lg shadow-lg shadow-primary/20 hover:bg-primary/90 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading ? 'Salvataggio...' : 'Aggiungi Spesa'}
          </button>
        </form>
      </motion.div>
    </motion.div>
  );
};

// Settings Modal
const SettingsModal = ({ user, family, onClose, onLogout, onFamilySetup }) => {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 z-50 flex items-end"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 25 }}
        className="bg-card w-full rounded-t-3xl p-6"
        onClick={e => e.stopPropagation()}
        data-testid="settings-modal"
      >
        <div className="w-12 h-1.5 bg-border rounded-full mx-auto mb-6" />
        
        <div className="flex items-center gap-4 mb-6">
          {user?.picture ? (
            <img src={user.picture} alt={user.name} className="w-16 h-16 rounded-full" />
          ) : (
            <div className="w-16 h-16 rounded-full bg-primary flex items-center justify-center">
              <User className="w-8 h-8 text-primary-foreground" />
            </div>
          )}
          <div>
            <h2 className="font-heading text-xl font-bold text-foreground">{user?.name}</h2>
            <p className="text-sm text-muted-foreground">{user?.email}</p>
          </div>
        </div>

        <div className="space-y-3">
          <button
            onClick={onFamilySetup}
            data-testid="family-settings-btn"
            className="w-full h-14 bg-secondary rounded-xl px-4 flex items-center gap-4 hover:bg-secondary/80 transition-colors"
          >
            <Users className="w-5 h-5 text-primary" />
            <span className="font-medium text-foreground flex-1 text-left">
              {family ? 'Gestisci Famiglia' : 'Configura Famiglia'}
            </span>
          </button>

          <button
            onClick={onLogout}
            data-testid="logout-btn"
            className="w-full h-14 bg-accent/10 rounded-xl px-4 flex items-center gap-4 hover:bg-accent/20 transition-colors"
          >
            <LogOut className="w-5 h-5 text-accent" />
            <span className="font-medium text-accent">Esci</span>
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

// Family Setup Modal
const FamilySetupModal = ({ onClose, onSuccess }) => {
  const [mode, setMode] = useState('select'); // select, create, join
  const [familyName, setFamilyName] = useState('');
  const [familyId, setFamilyId] = useState('');
  const [loading, setLoading] = useState(false);
  const { family } = useAuth();

  const API_URL = process.env.REACT_APP_BACKEND_URL;

  const handleCreate = async () => {
    if (!familyName.trim()) {
      toast.error('Inserisci un nome per la famiglia');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/families`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ name: familyName })
      });

      if (response.ok) {
        const data = await response.json();
        toast.success(`Famiglia "${familyName}" creata!`);
        toast.info(`ID Famiglia: ${data.family_id}`, { duration: 10000 });
        onSuccess();
      } else {
        const error = await response.json();
        toast.error(error.detail || 'Errore nella creazione');
      }
    } catch (error) {
      toast.error('Errore di connessione');
    } finally {
      setLoading(false);
    }
  };

  const handleJoin = async () => {
    if (!familyId.trim()) {
      toast.error('Inserisci l\'ID della famiglia');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/families/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ family_id: familyId })
      });

      if (response.ok) {
        onSuccess();
      } else {
        const error = await response.json();
        toast.error(error.detail || 'Errore nell\'unione');
      }
    } catch (error) {
      toast.error('Errore di connessione');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-6"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-card w-full max-w-md rounded-2xl p-6"
        onClick={e => e.stopPropagation()}
        data-testid="family-setup-modal"
      >
        <h2 className="font-heading text-2xl font-bold text-foreground mb-2">
          {family ? 'La Tua Famiglia' : 'Configura Famiglia'}
        </h2>
        
        {family ? (
          <div className="space-y-4">
            <div className="bg-secondary rounded-xl p-4">
              <p className="text-sm text-muted-foreground">Nome Famiglia</p>
              <p className="font-heading font-semibold text-foreground text-lg">{family.name}</p>
            </div>
            <div className="bg-secondary rounded-xl p-4">
              <p className="text-sm text-muted-foreground">ID Famiglia (condividi per invitare)</p>
              <p className="font-mono text-foreground text-sm break-all">{family.family_id}</p>
            </div>
            <div className="bg-secondary rounded-xl p-4">
              <p className="text-sm text-muted-foreground mb-2">Membri ({family.members_details?.length || 0}/2)</p>
              {family.members_details?.map(member => (
                <div key={member.user_id} className="flex items-center gap-3 py-2">
                  {member.picture ? (
                    <img src={member.picture} alt={member.name} className="w-8 h-8 rounded-full" />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
                      <User className="w-4 h-4 text-primary-foreground" />
                    </div>
                  )}
                  <span className="font-medium text-foreground">{member.name}</span>
                </div>
              ))}
            </div>
            <button
              onClick={onClose}
              className="w-full h-12 bg-primary text-primary-foreground rounded-full font-medium"
            >
              Chiudi
            </button>
          </div>
        ) : mode === 'select' ? (
          <div className="space-y-4">
            <p className="text-muted-foreground mb-4">
              Per tracciare le spese familiari, crea una nuova famiglia o unisciti a una esistente.
            </p>
            <button
              onClick={() => setMode('create')}
              data-testid="create-family-btn"
              className="w-full h-14 bg-primary text-primary-foreground rounded-xl font-medium flex items-center justify-center gap-2"
            >
              <Plus className="w-5 h-5" />
              Crea Nuova Famiglia
            </button>
            <button
              onClick={() => setMode('join')}
              data-testid="join-family-btn"
              className="w-full h-14 bg-secondary text-foreground rounded-xl font-medium flex items-center justify-center gap-2"
            >
              <Users className="w-5 h-5" />
              Unisciti a Famiglia
            </button>
          </div>
        ) : mode === 'create' ? (
          <div className="space-y-4">
            <button onClick={() => setMode('select')} className="text-sm text-muted-foreground">
              ← Indietro
            </button>
            <input
              type="text"
              value={familyName}
              onChange={e => setFamilyName(e.target.value)}
              placeholder="Nome della famiglia (es: Famiglia Rossi)"
              data-testid="family-name-input"
              className="w-full h-12 rounded-xl border border-border bg-input/50 px-4 text-foreground"
            />
            <button
              onClick={handleCreate}
              disabled={loading}
              data-testid="confirm-create-family-btn"
              className="w-full h-12 bg-primary text-primary-foreground rounded-full font-medium disabled:opacity-50"
            >
              {loading ? 'Creazione...' : 'Crea Famiglia'}
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <button onClick={() => setMode('select')} className="text-sm text-muted-foreground">
              ← Indietro
            </button>
            <input
              type="text"
              value={familyId}
              onChange={e => setFamilyId(e.target.value)}
              placeholder="ID Famiglia (chiedi al partner)"
              data-testid="family-id-input"
              className="w-full h-12 rounded-xl border border-border bg-input/50 px-4 text-foreground"
            />
            <button
              onClick={handleJoin}
              disabled={loading}
              data-testid="confirm-join-family-btn"
              className="w-full h-12 bg-primary text-primary-foreground rounded-full font-medium disabled:opacity-50"
            >
              {loading ? 'Unione...' : 'Unisciti'}
            </button>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
};

export default Dashboard;
