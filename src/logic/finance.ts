/** Business Logic – סיכומים פיננסיים חודשיים ושנתיים */
import type { FinanceMonth } from '../domain/models';

export const monthNet = (m: FinanceMonth) => m.income + m.sideIncome - m.expenses;

export function yearTotals(months: FinanceMonth[]) {
  const sum = (k: keyof Omit<FinanceMonth, 'month' | 'notes'>) => months.reduce((s, m) => s + (m[k] || 0), 0);
  const filled = months.filter((m) => m.income || m.sideIncome || m.expenses || m.savings || m.investments);
  const income = sum('income');
  const sideIncome = sum('sideIncome');
  const expenses = sum('expenses');
  return {
    income,
    sideIncome,
    expenses,
    savings: sum('savings'),
    investments: sum('investments'),
    net: income + sideIncome - expenses,
    filledMonths: filled.length,
    savingsRate: income + sideIncome ? Math.round(((sum('savings') + sum('investments')) / (income + sideIncome)) * 100) : 0,
  };
}

/** התקדמות ליעד החיסכון השנתי – חיסכון + השקעות שהופקדו */
export function savingsGoalPct(months: FinanceMonth[], goal: number) {
  if (!goal) return 0;
  const t = yearTotals(months);
  return Math.min(100, Math.round(((t.savings + t.investments) / goal) * 100));
}

const nf = new Intl.NumberFormat('he-IL', { maximumFractionDigits: 0 });
export const fmtMoney = (n: number) => `₪${nf.format(n)}`;
