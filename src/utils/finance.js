import { format, startOfMonth, endOfMonth, isWithinInterval, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export const CATEGORIES = {
  income: [
    { value: 'salary', label: 'Salário', color: '#10b981' },
    { value: 'freelance', label: 'Freelance', color: '#06b6d4' },
    { value: 'investments', label: 'Investimentos', color: '#8b5cf6' },
    { value: 'other_income', label: 'Outros', color: '#6b7280' },
  ],
  expense: [
    { value: 'food', label: 'Alimentação', color: '#f59e0b' },
    { value: 'transport', label: 'Transporte', color: '#3b82f6' },
    { value: 'housing', label: 'Moradia', color: '#ef4444' },
    { value: 'health', label: 'Saúde', color: '#ec4899' },
    { value: 'education', label: 'Educação', color: '#8b5cf6' },
    { value: 'entertainment', label: 'Lazer', color: '#06b6d4' },
    { value: 'shopping', label: 'Compras', color: '#f97316' },
    { value: 'bills', label: 'Contas', color: '#64748b' },
    { value: 'subscriptions', label: 'Assinaturas', color: '#a855f7' },
    { value: 'other_expense', label: 'Outros', color: '#6b7280' },
  ]
};

export const ALL_CATEGORIES = [...CATEGORIES.income, ...CATEGORIES.expense];

export function getCategoryInfo(value) {
  return ALL_CATEGORIES.find(c => c.value === value) || { value, label: value, color: '#6b7280' };
}

export function formatCurrency(amount) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(amount);
}

export function formatDate(date) {
  return format(parseISO(date), "dd 'de' MMM", { locale: ptBR });
}

export function getMonthTransactions(transactions, month) {
  const start = startOfMonth(month);
  const end = endOfMonth(month);
  return transactions.filter(t => {
    const d = parseISO(t.date);
    return isWithinInterval(d, { start, end });
  });
}

export function calculateTotals(transactions) {
  const income = transactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + Math.abs(t.amount), 0);
  const expenses = transactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + Math.abs(t.amount), 0);
  return { income, expenses, balance: income - expenses };
}

export function getRule503020(income) {
  return {
    needs: income * 0.5,
    wants: income * 0.3,
    savings: income * 0.2,
  };
}

export const PAYMENT_METHODS = [
  { value: 'cash', label: 'Dinheiro' },
  { value: 'debit_card', label: 'Cartão de Débito' },
  { value: 'credit_card', label: 'Cartão de Crédito' },
  { value: 'pix', label: 'Pix' },
  { value: 'transfer', label: 'Transferência' },
  { value: 'other', label: 'Outro' },
];