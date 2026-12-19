/**
 * Data Layer – גרסת Schema, אימות תקינות ומיגרציות.
 * כל שינוי מבני בנתונים בעתיד: להעלות SCHEMA_VERSION ולהוסיף צעד ל-MIGRATIONS.
 */
import { z } from 'zod';
import type { AppData } from '../domain/models';
import { DEFAULT_AREAS } from '../domain/labels';

export const SCHEMA_VERSION = 2;

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'תאריך לא תקין');
const month = z.number().int().min(1).max(12);
const pct = z.number().min(0).max(100);
const money = z.number().finite();

const milestone = z.object({
  id: z.string(), title: z.string(), dueDate: isoDate.optional(), done: z.boolean(), doneAt: z.string().optional(),
});

const goal = z.object({
  id: z.string(),
  title: z.string().min(1),
  description: z.string(),
  area: z.enum(['career', 'business', 'finance', 'personal']),
  targetDate: isoDate.optional(),
  status: z.enum(['not_started', 'in_progress', 'completed', 'paused']),
  progressMode: z.enum(['auto', 'manual']),
  manualProgress: pct,
  milestones: z.array(milestone),
  notes: z.string(),
  progressHistory: z.array(z.object({ date: isoDate, value: pct })),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const task = z.object({
  id: z.string(),
  title: z.string().min(1),
  description: z.string(),
  month,
  dueDate: isoDate.optional(),
  status: z.enum(['todo', 'in_progress', 'done', 'postponed']),
  goalId: z.string().optional(),
  order: z.number(),
  subtasks: z.array(z.object({ id: z.string(), title: z.string(), done: z.boolean() })),
  createdAt: z.string(),
  completedAt: z.string().optional(),
});

const monthPlan = z.object({
  month,
  focus: z.array(z.object({ id: z.string(), text: z.string(), done: z.boolean() })),
  notes: z.string(),
});

const habit = z.object({
  id: z.string(),
  name: z.string().min(1),
  description: z.string(),
  frequency: z.enum(['daily', 'weekly']),
  days: z.array(z.number().int().min(0).max(6)),
  weeklyTarget: z.number().int().min(1).max(7),
  startDate: isoDate,
  completions: z.array(isoDate),
  createdAt: z.string(),
});

const financeMonth = z.object({
  month, income: money, sideIncome: money, expenses: money, savings: money, investments: money, notes: z.string(),
});

const book = z.object({
  id: z.string(),
  title: z.string().min(1),
  author: z.string(),
  month: month.optional(),
  status: z.enum(['planned', 'reading', 'done']),
  startDate: isoDate.optional(),
  endDate: isoDate.optional(),
  summary: z.string(),
  insights: z.string(),
  createdAt: z.string(),
});

const journal = z.object({
  id: z.string(),
  type: z.enum(['thought', 'success', 'challenge', 'insight', 'new_goal', 'weekly', 'monthly']),
  title: z.string(),
  content: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const lifeEvent = z.object({
  id: z.string(),
  name: z.string().min(1),
  location: z.string(),
  startDate: isoDate,
  endDate: isoDate,
  description: z.string(),
  budget: money,
  status: z.enum(['planned', 'confirmed', 'done', 'cancelled']),
  tentative: z.boolean(),
  createdAt: z.string(),
});

export const appDataSchema = z.object({
  schemaVersion: z.number().int(),
  createdAt: z.string(),
  updatedAt: z.string(),
  profile: z.object({
    name: z.string(),
    year: z.number().int().min(2000).max(2100),
    areas: z.array(z.object({
      id: z.enum(['career', 'business', 'finance', 'personal']),
      label: z.string().min(1),
      short: z.string().min(1),
    })).length(4),
    booksTarget: z.number().int().min(1).max(500),
    quotes: z.array(z.string()),
    onboarded: z.boolean(),
  }),
  goals: z.array(goal),
  tasks: z.array(task),
  months: z.array(monthPlan),
  habits: z.array(habit),
  finance: z.object({
    settings: z.object({ annualSavingsGoal: money, currency: z.literal('ILS') }),
    months: z.array(financeMonth),
  }),
  books: z.array(book),
  journal: z.array(journal),
  events: z.array(lifeEvent),
});

/** מיגרציות לפי גרסה: MIGRATIONS[n] ממיר נתונים מגרסה n לגרסה n+1 */
const MIGRATIONS: Record<number, (d: Record<string, unknown>) => Record<string, unknown>> = {
  // v1 → v2: שנת תכנון, תחומי חיים הניתנים להתאמה ודגל הגדרה ראשונית
  1: (d) => ({
    ...d,
    schemaVersion: 2,
    profile: {
      ...(d.profile as object),
      year: 2027,
      areas: DEFAULT_AREAS,
      onboarded: true,
    },
  }),
};

export function migrate(raw: unknown): unknown {
  if (!raw || typeof raw !== 'object') return raw;
  let d = raw as Record<string, unknown>;
  let v = typeof d.schemaVersion === 'number' ? d.schemaVersion : 0;
  while (v < SCHEMA_VERSION && MIGRATIONS[v]) {
    d = MIGRATIONS[v](d);
    v = d.schemaVersion as number;
  }
  return d;
}

export type ValidationResult =
  | { ok: true; data: AppData }
  | { ok: false; errors: string[] };

/** מאמת נתונים (אחרי מיגרציה) ומחזיר הודעות שגיאה ברורות בעברית */
export function validateAppData(raw: unknown): ValidationResult {
  const migrated = migrate(raw);
  if (migrated && typeof migrated === 'object') {
    const v = (migrated as { schemaVersion?: unknown }).schemaVersion;
    if (typeof v === 'number' && v > SCHEMA_VERSION) {
      return { ok: false, errors: [`הקובץ נוצר בגרסה חדשה יותר של המערכת (גרסה ${v}). יש לעדכן את המערכת לפני הייבוא.`] };
    }
  }
  const res = appDataSchema.safeParse(migrated);
  if (res.success) {
    const data = res.data as AppData;
    // בדיקות עקביות שאינן ניתנות לביטוי ב-schema
    const errors: string[] = [];
    const goalIds = new Set(data.goals.map((g) => g.id));
    for (const t of data.tasks) if (t.goalId && !goalIds.has(t.goalId)) t.goalId = undefined; // תיקון רך
    for (const e of data.events) if (e.endDate < e.startDate) errors.push(`באירוע "${e.name}" תאריך הסיום מוקדם מתאריך ההתחלה`);
    if (errors.length) return { ok: false, errors };
    return { ok: true, data };
  }
  const errors = res.error.issues.slice(0, 8).map((i) => `${i.path.join(' › ') || 'שורש'}: ${i.message}`);
  return { ok: false, errors };
}
