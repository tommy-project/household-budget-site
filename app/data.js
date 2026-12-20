// HomeLedger data: one household, one month, every figure consistent.
// November 2026 is the live month. October 2026 is kept as a read-only
// summary so the dashboard month selector can show the previous month.

export const HOUSEHOLD = 'The Rivera Family';
export const MONTH_LABEL = 'November 2026';

export const CATEGORIES = [
  { name: 'Housing', color: '#2e6b4f' },
  { name: 'Food', color: '#c97b2d' },
  { name: 'Transport', color: '#3e7cb1' },
  { name: 'Utilities', color: '#7a5c9e' },
  { name: 'Entertainment', color: '#d1495b' },
  { name: 'Health', color: '#2a9d8f' },
  { name: 'Clothing', color: '#b56576' },
  { name: 'Subscriptions', color: '#6a994e' },
  { name: 'Personal', color: '#e07a5f' },
  { name: 'Misc', color: '#8d99ae' },
];

export const CATEGORY_NAMES = CATEGORIES.map((c) => c.name);

export function categoryColor(name) {
  const found = CATEGORIES.find((c) => c.name === name);
  return found ? found.color : '#8d99ae';
}

// --- Base data (November 2026) -------------------------------------------
// Income: Salary $4,200 + Freelance $600 = $4,800.
// Allocated: $3,750. Planned savings: $1,050 (21.9% of income).
// Spent: $3,581, from the 18 transactions below. Food is the only category
// over budget: $712 spent vs $680 allocated.

export const BASE_INCOME = [
  { id: 'inc1', source: 'Salary', amount: 4200, note: 'Monthly pay, after tax' },
  { id: 'inc2', source: 'Freelance', amount: 600, note: 'Weekend design work' },
];

export const BASE_ALLOCATIONS = {
  Housing: 1450,
  Food: 680,
  Transport: 420,
  Utilities: 260,
  Entertainment: 180,
  Health: 200,
  Clothing: 120,
  Subscriptions: 85,
  Personal: 155,
  Misc: 200,
};

export const BASE_TRANSACTIONS = [
  { id: 't01', date: '2026-11-01', description: 'Rent payment', category: 'Housing', amount: 1450 },
  { id: 't02', date: '2026-11-02', description: 'Weekly groceries', category: 'Food', amount: 214 },
  { id: 't03', date: '2026-11-03', description: 'Music and cloud subscriptions', category: 'Subscriptions', amount: 27 },
  { id: 't04', date: '2026-11-06', description: 'Fuel', category: 'Transport', amount: 248 },
  { id: 't05', date: '2026-11-06', description: 'Electric bill', category: 'Utilities', amount: 182 },
  { id: 't06', date: '2026-11-08', description: 'Takeout dinner', category: 'Food', amount: 76 },
  { id: 't07', date: '2026-11-10', description: 'Movie night', category: 'Entertainment', amount: 60 },
  { id: 't08', date: '2026-11-11', description: 'Pharmacy and gym', category: 'Health', amount: 165 },
  { id: 't09', date: '2026-11-12', description: 'App subscriptions', category: 'Subscriptions', amount: 58 },
  { id: 't10', date: '2026-11-13', description: 'Haircut', category: 'Personal', amount: 45 },
  { id: 't11', date: '2026-11-14', description: 'Internet and water', category: 'Utilities', amount: 62 },
  { id: 't12', date: '2026-11-15', description: 'Weekly groceries', category: 'Food', amount: 238 },
  { id: 't13', date: '2026-11-16', description: 'Concert tickets', category: 'Entertainment', amount: 82 },
  { id: 't14', date: '2026-11-18', description: 'Transit pass', category: 'Transport', amount: 140 },
  { id: 't15', date: '2026-11-20', description: 'Household supplies', category: 'Misc', amount: 176 },
  { id: 't16', date: '2026-11-22', description: 'Birthday gift', category: 'Personal', amount: 86 },
  { id: 't17', date: '2026-11-24', description: 'Weekly groceries', category: 'Food', amount: 184 },
  { id: 't18', date: '2026-11-26', description: 'Winter jacket', category: 'Clothing', amount: 88 },
];

export const BASE_BILLS = [
  { id: 'b1', name: 'Rent', amount: 1450, due: '2026-12-01', paid: false },
  { id: 'b2', name: 'Electric', amount: 95, due: '2026-12-05', paid: false },
  { id: 'b3', name: 'Internet', amount: 60, due: '2026-12-08', paid: false },
  { id: 'b4', name: 'Phone', amount: 40, due: '2026-12-12', paid: false },
  { id: 'b5', name: 'Car insurance', amount: 80, due: '2026-12-15', paid: false },
  { id: 'b6', name: 'Water', amount: 45, due: '2026-12-18', paid: false },
];

export const BASE_GOALS = [
  { id: 'g1', name: 'Emergency fund', saved: 5200, target: 8000, note: 'Six months of essentials, for the unexpected.' },
  { id: 'g2', name: 'Vacation', saved: 1200, target: 2500, note: 'A week by the coast next summer.' },
  { id: 'g3', name: 'New car', saved: 3400, target: 12000, note: 'Replace the old sedan when it gives up.' },
];

// October 2026 summary (read-only, for the month selector).
// Income $4,800, spent $3,402, remaining $1,398.
export const OCTOBER_SUMMARY = {
  label: 'October 2026',
  income: 4800,
  spent: 3402,
  saved: 1050,
  byCategory: {
    Housing: 1450,
    Food: 655,
    Transport: 372,
    Utilities: 238,
    Entertainment: 128,
    Health: 154,
    Clothing: 74,
    Subscriptions: 85,
    Personal: 118,
    Misc: 128,
  },
};

// --- Mutable state (persisted in localStorage, in-memory fallback) --------

const STORAGE_KEY = 'homeledger-v1';
let memoryStore = null;

function freshState() {
  return {
    income: BASE_INCOME.map((x) => ({ ...x })),
    allocations: { ...BASE_ALLOCATIONS },
    transactions: BASE_TRANSACTIONS.map((x) => ({ ...x })),
    bills: BASE_BILLS.map((x) => ({ ...x })),
    goals: BASE_GOALS.map((x) => ({ ...x })),
    month: 'november',
  };
}

function loadStored() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.transactions)) return null;
    return parsed;
  } catch (_e) {
    return null;
  }
}

export const state = loadStored() || freshState();

export function saveState() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (_e) {
    // Storage unavailable (private mode, disabled): keep the in-memory
    // copy instead. The site keeps working; nothing is lost this session.
    memoryStore = JSON.stringify(state);
  }
}

// --- Derived figures (always computed, never hand-typed) ------------------

export function totalIncome() {
  return state.income.reduce((sum, item) => sum + Number(item.amount || 0), 0);
}

export function spentByCategory() {
  const out = {};
  for (const name of CATEGORY_NAMES) out[name] = 0;
  for (const tx of state.transactions) {
    if (out[tx.category] === undefined) out[tx.category] = 0;
    out[tx.category] += Number(tx.amount || 0);
  }
  return out;
}

export function totalSpent() {
  return state.transactions.reduce((sum, tx) => sum + Number(tx.amount || 0), 0);
}

export function totalAllocated() {
  return CATEGORY_NAMES.reduce((sum, name) => sum + Number(state.allocations[name] || 0), 0);
}

export function plannedSavings() {
  return totalIncome() - totalAllocated();
}

export function remaining() {
  return totalIncome() - totalSpent();
}

export function topCategory() {
  const spent = spentByCategory();
  let best = null;
  for (const name of CATEGORY_NAMES) {
    if (!best || spent[name] > spent[best]) best = name;
  }
  return best;
}

export function overBudgetCategories() {
  const spent = spentByCategory();
  return CATEGORY_NAMES.filter((name) => spent[name] > Number(state.allocations[name] || 0));
}

export function formatMoney(n) {
  const value = Math.round(Number(n) * 100) / 100;
  const hasCents = Math.abs(value - Math.round(value)) > 0.004;
  return (
    '$' +
    value.toLocaleString('en-US', {
      minimumFractionDigits: hasCents ? 2 : 0,
      maximumFractionDigits: 2,
    })
  );
}

export function formatDate(iso) {
  const parts = String(iso).split('-');
  if (parts.length !== 3) return String(iso);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const month = months[Number(parts[1]) - 1] || '';
  return month + ' ' + Number(parts[2]) + ', ' + parts[0];
}
