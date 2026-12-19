/**
 * Business Logic – חישובי התקדמות ליעדים, חודשים ושנה.
 * פונקציות טהורות בלבד (ללא תופעות לוואי) כדי שיהיה קל לבדוק ולהעביר לשרת בעתיד.
 */
import type { AppData, Goal, ISODate, LifeArea, MonthNumber, Task } from '../domain/models';
import { addDaysISO, todayISO } from './dates';

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

/** משימות שנספרות בחישוב (משימה שנדחתה לא נספרת) */
const countable = (t: Task) => t.status !== 'postponed';

export function goalProgress(goal: Goal, tasks: Task[]): number {
  if (goal.status === 'completed') return 100;
  if (goal.progressMode === 'manual') return clamp(goal.manualProgress);
  const linked = tasks.filter((t) => t.goalId === goal.id && countable(t));
  const total = goal.milestones.length + linked.length;
  if (total === 0) return 0;
  const done = goal.milestones.filter((m) => m.done).length + linked.filter((t) => t.status === 'done').length;
  return clamp((done / total) * 100);
}

/** מדד התקדמות שנתי – ממוצע התקדמות היעדים (ללא יעדים בהשהיה) */
export function yearProgress(data: Pick<AppData, 'goals' | 'tasks'>): number {
  const active = data.goals.filter((g) => g.status !== 'paused');
  if (!active.length) return 0;
  return clamp(active.reduce((s, g) => s + goalProgress(g, data.tasks), 0) / active.length);
}

export function areaSummary(data: Pick<AppData, 'goals' | 'tasks'>, area: LifeArea) {
  const goals = data.goals.filter((g) => g.area === area);
  const active = goals.filter((g) => g.status !== 'paused');
  const avg = active.length ? clamp(active.reduce((s, g) => s + goalProgress(g, data.tasks), 0) / active.length) : 0;
  return {
    total: goals.length,
    completed: goals.filter((g) => g.status === 'completed').length,
    inProgress: goals.filter((g) => g.status === 'in_progress').length,
    progress: avg,
  };
}

/** מדד ביצוע חודשי – אחוז המשימות שהושלמו (ללא משימות שנדחו) */
export function monthProgress(tasks: Task[], month: MonthNumber) {
  const list = tasks.filter((t) => t.month === month && countable(t));
  const done = list.filter((t) => t.status === 'done').length;
  return { total: list.length, done, pct: list.length ? clamp((done / list.length) * 100) : 0 };
}

/**
 * מעדכן את היסטוריית ההתקדמות של כל יעד שהתקדמותו השתנתה.
 * שינוי באותו יום מחליף את הנקודה של אותו יום, כדי שההיסטוריה תהיה נקודה אחת ליום.
 */
export function syncProgressHistory(data: AppData, today: ISODate = todayISO()): AppData {
  let changed = false;
  const goals = data.goals.map((g) => {
    const value = goalProgress(g, data.tasks);
    const hist = g.progressHistory;
    const last = hist[hist.length - 1];
    if (last && last.value === value) return g;
    if (!last && value === 0) return g;
    changed = true;
    const next = last && last.date === today ? [...hist.slice(0, -1), { date: today, value }] : [...hist, { date: today, value }];
    // אם חזרנו לאותו ערך כמו הנקודה הקודמת באותו יום – מצמצמים
    const prev = next[next.length - 2];
    const compact = prev && prev.value === value ? next.slice(0, -1) : next;
    return { ...g, progressHistory: compact };
  });
  return changed ? { ...data, goals } : data;
}

/** משימות קרובות: באיחור + ב-14 הימים הקרובים, שלא הושלמו */
export function upcomingTasks(tasks: Task[], today: ISODate = todayISO(), horizonDays = 14) {
  const lim = addDaysISO(today, horizonDays);
  return tasks
    .filter((t) => t.dueDate && t.status !== 'done' && t.status !== 'postponed' && t.dueDate <= lim)
    .sort((a, b) => (a.dueDate! < b.dueDate! ? -1 : 1));
}

export const isOverdue = (t: Task, today: ISODate = todayISO()) =>
  !!t.dueDate && t.dueDate < today && t.status !== 'done' && t.status !== 'postponed';
