import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useRef, useState } from 'react';

export type Expense = {
  id: string;
  amount: number;
  category: string;
  note: string;
  date: string; // YYYY-MM-DD
  method?: PaymentMethod;
  source?: 'manual' | 'sms' | 'statement';
  ref?: string; // bank reference number, used to skip duplicates
};

export type PaymentMethod = 'upi' | 'card' | 'cash' | 'netbanking' | 'other';
export const METHODS: { key: PaymentMethod; label: string; icon: string; ion: string }[] = [
  { key: 'upi', ion: 'phone-portrait', label: 'UPI', icon: '📲' },
  { key: 'card', ion: 'card', label: 'Card', icon: '💳' },
  { key: 'cash', ion: 'cash', label: 'Cash', icon: '💵' },
  { key: 'netbanking', ion: 'business', label: 'Bank', icon: '🏦' },
  { key: 'other', ion: 'ellipsis-horizontal', label: 'Other', icon: '•' },
];
export const methodOf = (key?: string) => METHODS.find((m) => m.key === key) ?? METHODS[METHODS.length - 1];

export type Settings = {
  currency: string;
  monthlyBudget: number; // 0 = not set
  autoSms: boolean; // Android: read bank SMS automatically
  lastSmsSync: number; // epoch ms of newest SMS already read
  theme: 'system' | 'light' | 'dark';
  appLock: boolean; // ask for fingerprint / Face ID when the app opens
};

export type Category = { key: string; ion: string; label: string; icon: string; color: string; short?: string };

export const CATEGORIES: Category[] = [
  { key: 'food', ion: 'fast-food', label: 'Food & Dining', icon: '🍔', color: '#F97316' },
  { key: 'groceries', ion: 'cart', label: 'Groceries', icon: '🛒', color: '#22C55E' },
  { key: 'transport', ion: 'car-sport', label: 'Transport', icon: '🚗', color: '#3B82F6' },
  { key: 'shopping', ion: 'bag-handle', label: 'Shopping', icon: '🛍️', color: '#EC4899' },
  { key: 'bills', ion: 'flash', label: 'Bills & Utilities', icon: '💡', color: '#EAB308' },
  { key: 'rent', ion: 'home', label: 'Rent & Home', icon: '🏠', color: '#8B5CF6' },
  { key: 'health', ion: 'medkit', label: 'Health', icon: '💊', color: '#EF4444' },
  { key: 'entertainment', ion: 'film', label: 'Entertainment', icon: '🎬', color: '#06B6D4', short: 'Fun' },
  { key: 'education', ion: 'school', label: 'Education', icon: '📚', color: '#14B8A6', short: 'Study' },
  { key: 'travel', ion: 'airplane', label: 'Travel', icon: '✈️', color: '#6366F1' },
  { key: 'other', ion: 'cube', label: 'Other', icon: '📦', color: '#64748B' },
];

export const categoryOf = (key: string): Category =>
  CATEGORIES.find((c) => c.key === key) ?? CATEGORIES[CATEGORIES.length - 1];

export const CURRENCIES = ['₹', '$', '€', '£', '¥', 'AED', 'SGD'];

const EXPENSES_KEY = 'expenses.v1';
const SETTINGS_KEY = 'settings.v1';
const DEFAULT_SETTINGS: Settings = { currency: '₹', monthlyBudget: 0, autoSms: false, lastSmsSync: 0, theme: 'system', appLock: false };

// ---------- date helpers ----------
const pad = (n: number) => String(n).padStart(2, '0');
export const toISODate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseISODate = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const monthKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
export const addMonths = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth() + n, 1);
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const monthLabel = (d: Date, long = true) => `${(long ? MONTHS_LONG : MONTHS)[d.getMonth()]} ${d.getFullYear()}`;
export const shortMonth = (d: Date) => MONTHS[d.getMonth()];
export const dayLabel = (iso: string) => {
  const d = parseISODate(iso);
  const today = toISODate(new Date());
  const yesterday = toISODate(addDays(new Date(), -1));
  if (iso === today) return 'Today';
  if (iso === yesterday) return 'Yesterday';
  const wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()];
  return `${wd}, ${d.getDate()} ${MONTHS[d.getMonth()]}`;
};
export const daysInMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();

export const formatMoney = (amount: number, currency: string) => {
  // Whole numbers for anything over 100 keeps totals easy to scan; paise only on small amounts.
  const rounded = Math.abs(amount) >= 100 ? Math.round(amount) : Math.round(amount * 100) / 100;
  const [int, dec] = rounded.toFixed(2).split('.');
  const withCommas = int.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const body = dec === '00' ? withCommas : `${withCommas}.${dec}`;
  return currency.length > 1 ? `${currency} ${body}` : `${currency}${body}`;
};

// ---------- store hook ----------
export function useStore() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [settings, setSettingsState] = useState<Settings>(DEFAULT_SETTINGS);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [e, s] = await Promise.all([AsyncStorage.getItem(EXPENSES_KEY), AsyncStorage.getItem(SETTINGS_KEY)]);
        if (e) setExpenses(JSON.parse(e));
        if (s) setSettingsState({ ...DEFAULT_SETTINGS, ...JSON.parse(s) });
      } finally {
        setLoaded(true);
      }
    })();
  }, []);

  // A ref keeps the latest list so async callers (auto-import) never work on a stale copy.
  const expensesRef = useRef<Expense[]>([]);
  const settingsRef = useRef<Settings>(DEFAULT_SETTINGS);
  useEffect(() => { expensesRef.current = expenses; }, [expenses]);
  useEffect(() => { settingsRef.current = settings; }, [settings]);

  const saveExpenses = useCallback((next: Expense[]) => {
    expensesRef.current = next;
    setExpenses(next);
    AsyncStorage.setItem(EXPENSES_KEY, JSON.stringify(next));
  }, []);

  const upsertExpense = useCallback((exp: Expense) => {
    const cur = expensesRef.current;
    const exists = cur.some((e) => e.id === exp.id);
    saveExpenses(exists ? cur.map((e) => (e.id === exp.id ? exp : e)) : [exp, ...cur]);
  }, [saveExpenses]);

  const deleteExpense = useCallback((id: string) => saveExpenses(expensesRef.current.filter((e) => e.id !== id)), [saveExpenses]);

  // Adds many at once, skipping ones that look already recorded. Returns the ones added.
  const addMany = useCallback((items: Expense[]) => {
    const cur = expensesRef.current;
    const seen = new Set(cur.map(dupKey));
    const refs = new Set(cur.map((e) => e.ref).filter(Boolean));
    const fresh: Expense[] = [];
    for (const e of items) {
      if ((e.ref && refs.has(e.ref)) || seen.has(dupKey(e))) continue;
      fresh.push(e);
      seen.add(dupKey(e));
      if (e.ref) refs.add(e.ref);
    }
    if (fresh.length) saveExpenses([...fresh, ...cur]);
    return fresh;
  }, [saveExpenses]);

  const clearAll = useCallback(() => saveExpenses([]), [saveExpenses]);

  const setSettings = useCallback((s: Settings | ((prev: Settings) => Settings)) => {
    const next = typeof s === 'function' ? s(settingsRef.current) : s;
    settingsRef.current = next;
    setSettingsState(next);
    AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
  }, []);

  return { expenses, settings, loaded, upsertExpense, deleteExpense, addMany, clearAll, setSettings };
}

export const dupKey = (e: Expense) => `${e.date}|${e.amount.toFixed(2)}|${e.note.trim().toLowerCase()}`;

export const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

// ---------- analytics ----------
export const expensesInMonth = (expenses: Expense[], month: Date) => {
  const key = monthKey(month);
  return expenses.filter((e) => e.date.startsWith(key));
};

export const sum = (list: Expense[]) => list.reduce((t, e) => t + e.amount, 0);

export type CategoryTotal = { category: Category; total: number; count: number; share: number };

export const byCategory = (list: Expense[]): CategoryTotal[] => {
  const total = sum(list);
  const map = new Map<string, { total: number; count: number }>();
  for (const e of list) {
    const cur = map.get(e.category) ?? { total: 0, count: 0 };
    cur.total += e.amount;
    cur.count += 1;
    map.set(e.category, cur);
  }
  return [...map.entries()]
    .map(([key, v]) => ({ category: categoryOf(key), total: v.total, count: v.count, share: total ? v.total / total : 0 }))
    .sort((a, b) => b.total - a.total);
};

export const monthlyTrend = (expenses: Expense[], endMonth: Date, months = 6) =>
  Array.from({ length: months }, (_, i) => {
    const m = addMonths(endMonth, i - (months - 1));
    return { month: m, total: sum(expensesInMonth(expenses, m)) };
  });

export const byMethod = (list: Expense[]) => {
  const total = sum(list);
  const map = new Map<PaymentMethod, number>();
  for (const e of list) {
    const k = e.method ?? 'other';
    map.set(k, (map.get(k) ?? 0) + e.amount);
  }
  return [...map.entries()]
    .map(([k, v]) => ({ method: methodOf(k), total: v, share: total ? v / total : 0 }))
    .sort((a, b) => b.total - a.total);
};

export const toCSV = (list: Expense[]) => {
  const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
  const rows = [...list]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((e) => [e.date, esc(categoryOf(e.category).label), e.amount.toFixed(2), methodOf(e.method).label, esc(e.note)].join(','));
  return ['Date,Category,Amount,Method,Note', ...rows].join('\n');
};
