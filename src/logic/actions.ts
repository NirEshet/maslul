/**
 * Business Logic – פעולות על הנתונים (Immutable).
 * כל פעולה מקבלת AppData ומחזירה AppData חדש. ה-UI קורא לפעולות האלה דרך ה-Store.
 */
import type {
  AppData, Book, FinanceMonth, Goal, Habit, ID, JournalEntry, LifeEvent, MonthNumber, MonthPlan, Task, TaskStatus,
} from '../domain/models';
import { nowISO } from './ids';

const upsert = <T extends { id: ID }>(list: T[], item: T) =>
  list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item];

// ---------- Goals ----------
export const saveGoal = (d: AppData, g: Goal): AppData => ({ ...d, goals: upsert(d.goals, { ...g, updatedAt: nowISO() }) });

export const deleteGoal = (d: AppData, id: ID): AppData => ({
  ...d,
  goals: d.goals.filter((g) => g.id !== id),
  // משימות מקושרות נשמרות, רק מנותקות מהיעד
  tasks: d.tasks.map((t) => (t.goalId === id ? { ...t, goalId: undefined } : t)),
});

export const patchGoal = (d: AppData, id: ID, patch: Partial<Goal>): AppData => ({
  ...d,
  goals: d.goals.map((g) => (g.id === id ? { ...g, ...patch, updatedAt: nowISO() } : g)),
});

export const toggleMilestone = (d: AppData, goalId: ID, msId: ID): AppData => ({
  ...d,
  goals: d.goals.map((g) =>
    g.id !== goalId ? g : {
      ...g,
      updatedAt: nowISO(),
      status: g.status === 'not_started' ? 'in_progress' : g.status,
      milestones: g.milestones.map((m) => (m.id === msId ? { ...m, done: !m.done, doneAt: !m.done ? nowISO() : undefined } : m)),
    }),
});

// ---------- Tasks ----------
export function saveTask(d: AppData, t: Task): AppData {
  const exists = d.tasks.find((x) => x.id === t.id);
  let task = t;
  if (!exists) {
    const max = Math.max(-1, ...d.tasks.filter((x) => x.month === t.month).map((x) => x.order));
    task = { ...t, order: max + 1 };
  } else if (exists.month !== t.month) {
    const max = Math.max(-1, ...d.tasks.filter((x) => x.month === t.month).map((x) => x.order));
    task = { ...t, order: max + 1 };
  }
  if (task.status === 'done' && !task.completedAt) task = { ...task, completedAt: nowISO() };
  if (task.status !== 'done' && task.completedAt) task = { ...task, completedAt: undefined };
  return markGoalStarted({ ...d, tasks: upsert(d.tasks, task) }, task);
}

export const deleteTask = (d: AppData, id: ID): AppData => ({ ...d, tasks: d.tasks.filter((t) => t.id !== id) });

export function setTaskStatus(d: AppData, id: ID, status: TaskStatus): AppData {
  const t = d.tasks.find((x) => x.id === id);
  return t ? saveTask(d, { ...t, status }) : d;
}

export function toggleSubtask(d: AppData, taskId: ID, subId: ID): AppData {
  const t = d.tasks.find((x) => x.id === taskId);
  if (!t) return d;
  const subtasks = t.subtasks.map((s) => (s.id === subId ? { ...s, done: !s.done } : s));
  const status: TaskStatus = t.status === 'todo' && subtasks.some((s) => s.done) ? 'in_progress' : t.status;
  return saveTask(d, { ...t, subtasks, status });
}

/** הזזת משימה מעלה/מטה בתוך החודש */
export function moveTask(d: AppData, id: ID, dir: -1 | 1): AppData {
  const t = d.tasks.find((x) => x.id === id);
  if (!t) return d;
  const list = d.tasks.filter((x) => x.month === t.month).sort((a, b) => a.order - b.order);
  const i = list.findIndex((x) => x.id === id);
  const j = i + dir;
  if (j < 0 || j >= list.length) return d;
  [list[i], list[j]] = [list[j], list[i]];
  const order = new Map(list.map((x, k) => [x.id, k]));
  return { ...d, tasks: d.tasks.map((x) => (order.has(x.id) ? { ...x, order: order.get(x.id)! } : x)) };
}

/** כאשר משימה מקושרת מתקדמת – יעד שטרם התחיל עובר ל"בתהליך" */
function markGoalStarted(d: AppData, t: Task): AppData {
  if (!t.goalId || (t.status !== 'done' && t.status !== 'in_progress')) return d;
  return {
    ...d,
    goals: d.goals.map((g) => (g.id === t.goalId && g.status === 'not_started' ? { ...g, status: 'in_progress' } : g)),
  };
}

// ---------- Months ----------
export const saveMonthPlan = (d: AppData, plan: MonthPlan): AppData => ({
  ...d,
  months: d.months.some((m) => m.month === plan.month)
    ? d.months.map((m) => (m.month === plan.month ? plan : m))
    : [...d.months, plan],
});

export const getMonthPlan = (d: AppData, month: MonthNumber): MonthPlan =>
  d.months.find((m) => m.month === month) ?? { month, focus: [], notes: '' };

// ---------- Habits ----------
export const saveHabit = (d: AppData, h: Habit): AppData => ({ ...d, habits: upsert(d.habits, h) });
export const deleteHabit = (d: AppData, id: ID): AppData => ({ ...d, habits: d.habits.filter((h) => h.id !== id) });

// ---------- Finance ----------
export const saveFinanceMonth = (d: AppData, m: FinanceMonth): AppData => ({
  ...d,
  finance: {
    ...d.finance,
    months: d.finance.months.some((x) => x.month === m.month)
      ? d.finance.months.map((x) => (x.month === m.month ? m : x))
      : [...d.finance.months, m].sort((a, b) => a.month - b.month),
  },
});
export const setSavingsGoal = (d: AppData, amount: number): AppData => ({
  ...d,
  finance: { ...d.finance, settings: { ...d.finance.settings, annualSavingsGoal: amount } },
});

// ---------- Books / Journal / Events ----------
export const saveBook = (d: AppData, b: Book): AppData => ({ ...d, books: upsert(d.books, b) });
export const deleteBook = (d: AppData, id: ID): AppData => ({ ...d, books: d.books.filter((b) => b.id !== id) });

export const saveJournal = (d: AppData, e: JournalEntry): AppData => ({ ...d, journal: upsert(d.journal, e) });
export const deleteJournal = (d: AppData, id: ID): AppData => ({ ...d, journal: d.journal.filter((e) => e.id !== id) });

export const saveEvent = (d: AppData, e: LifeEvent): AppData => ({ ...d, events: upsert(d.events, e) });
export const deleteEvent = (d: AppData, id: ID): AppData => ({ ...d, events: d.events.filter((e) => e.id !== id) });
