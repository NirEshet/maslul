import type {
  AreaConfig, BookStatus, EventStatus, GoalStatus, HabitFrequency, JournalType, LifeArea, TaskStatus,
} from './models';

/**
 * תצורת ריצה: שנת התכנון ושמות תחומי החיים נקבעים לפי נתוני המשתמש
 * (live bindings – מתעדכנים ב-setRuntimeConfig בכל טעינה/שינוי של הפרופיל).
 */
export const DEFAULT_AREAS: AreaConfig[] = [
  { id: 'career', label: 'קריירה והתפתחות מקצועית', short: 'קריירה' },
  { id: 'business', label: 'יזמות ועסק עצמאי', short: 'יזמות' },
  { id: 'finance', label: 'עצמאות כלכלית', short: 'כלכלה' },
  { id: 'personal', label: 'חיים אישיים, זוגיות, חברים וחוויות', short: 'אישי' },
];
export const AREA_IDS: LifeArea[] = ['career', 'business', 'finance', 'personal'];

export let PLAN_YEAR = 2027;
export let AREAS: AreaConfig[] = DEFAULT_AREAS;

export function setRuntimeConfig(p: { year: number; areas: AreaConfig[] }) {
  PLAN_YEAR = p.year;
  AREAS = AREA_IDS.map((id) => p.areas.find((a) => a.id === id) ?? DEFAULT_AREAS.find((a) => a.id === id)!);
}
export const areaLabel = (a: LifeArea) => AREAS.find((x) => x.id === a)?.label ?? a;
export const areaShort = (a: LifeArea) => AREAS.find((x) => x.id === a)?.short ?? a;

export const GOAL_STATUS: Record<GoalStatus, string> = {
  not_started: 'טרם התחיל',
  in_progress: 'בתהליך',
  completed: 'הושלם',
  paused: 'בהשהיה',
};

export const TASK_STATUS: Record<TaskStatus, string> = {
  todo: 'לביצוע',
  in_progress: 'בתהליך',
  done: 'הושלם',
  postponed: 'נדחה',
};

export const BOOK_STATUS: Record<BookStatus, string> = {
  planned: 'מתוכנן',
  reading: 'בתהליך',
  done: 'הושלם',
};

export const EVENT_STATUS: Record<EventStatus, string> = {
  planned: 'מתוכנן',
  confirmed: 'אושר',
  done: 'הושלם',
  cancelled: 'בוטל',
};

export const JOURNAL_TYPE: Record<JournalType, string> = {
  thought: 'מחשבה',
  success: 'הצלחה',
  challenge: 'אתגר',
  insight: 'תובנה',
  new_goal: 'מטרה חדשה',
  weekly: 'סיכום שבועי',
  monthly: 'סיכום חודשי',
};

export const HABIT_FREQ: Record<HabitFrequency, string> = {
  daily: 'יומי',
  weekly: 'שבועי',
};

export const MONTH_NAMES = [
  'ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני',
  'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר',
];
export const monthName = (m: number) => MONTH_NAMES[m - 1] ?? '';

export const WEEKDAYS_SHORT = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];
export const WEEKDAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];

/** ניסוח ספירה בעברית: 'יעד אחד' / '3 יעדים' */
export const countLabel = (n: number, one: string, many: string) => (n === 1 ? `${one} אחד` : `${n} ${many}`);
