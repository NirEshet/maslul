/**
 * Domain Models – מבני הנתונים של המערכת.
 * כל התאריכים נשמרים כמחרוזת ISO מקומית (yyyy-MM-dd) וכל חותמות הזמן כ-ISO מלא.
 * אין כאן תלות ב-UI או באחסון.
 */

export type ISODate = string; // yyyy-MM-dd
export type ISODateTime = string; // full ISO timestamp
export type ID = string;
export type MonthNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

export type LifeArea = 'career' | 'business' | 'finance' | 'personal';

export type GoalStatus = 'not_started' | 'in_progress' | 'completed' | 'paused';
export type ProgressMode = 'auto' | 'manual';

export interface Milestone {
  id: ID;
  title: string;
  dueDate?: ISODate;
  done: boolean;
  doneAt?: ISODateTime;
}

export interface ProgressPoint {
  date: ISODate;
  value: number; // 0-100
}

export interface Goal {
  id: ID;
  title: string;
  description: string;
  area: LifeArea;
  targetDate?: ISODate;
  status: GoalStatus;
  progressMode: ProgressMode;
  manualProgress: number; // 0-100, בשימוש כאשר progressMode === 'manual'
  milestones: Milestone[];
  notes: string;
  progressHistory: ProgressPoint[];
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export type TaskStatus = 'todo' | 'in_progress' | 'done' | 'postponed';

export interface Subtask {
  id: ID;
  title: string;
  done: boolean;
}

export interface Task {
  id: ID;
  title: string;
  description: string;
  month: MonthNumber;
  dueDate?: ISODate;
  status: TaskStatus;
  goalId?: ID;
  order: number;
  subtasks: Subtask[];
  createdAt: ISODateTime;
  completedAt?: ISODateTime;
}

export interface MonthFocusItem {
  id: ID;
  text: string;
  done: boolean;
}

export interface MonthPlan {
  month: MonthNumber;
  focus: MonthFocusItem[]; // מטרות החודש
  notes: string;
}

export type HabitFrequency = 'daily' | 'weekly';

export interface Habit {
  id: ID;
  name: string;
  description: string;
  frequency: HabitFrequency;
  /** ימים בשבוע (0=ראשון ... 6=שבת) – להרגל יומי */
  days: number[];
  /** מספר פעמים בשבוע – להרגל שבועי */
  weeklyTarget: number;
  startDate: ISODate;
  completions: ISODate[];
  createdAt: ISODateTime;
}

export interface FinanceMonth {
  month: MonthNumber;
  income: number;
  sideIncome: number;
  expenses: number;
  savings: number;
  investments: number;
  notes: string;
}

export interface FinanceSettings {
  annualSavingsGoal: number;
  currency: 'ILS';
}

export type BookStatus = 'planned' | 'reading' | 'done';

export interface Book {
  id: ID;
  title: string;
  author: string;
  month?: MonthNumber;
  status: BookStatus;
  startDate?: ISODate;
  endDate?: ISODate;
  summary: string;
  insights: string;
  createdAt: ISODateTime;
}

export type JournalType = 'thought' | 'success' | 'challenge' | 'insight' | 'new_goal' | 'weekly' | 'monthly';

export interface JournalEntry {
  id: ID;
  type: JournalType;
  title: string;
  content: string;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export type EventStatus = 'planned' | 'confirmed' | 'done' | 'cancelled';

export interface LifeEvent {
  id: ID;
  name: string;
  location: string;
  startDate: ISODate;
  endDate: ISODate;
  description: string;
  budget: number;
  status: EventStatus;
  /** אירוע לא ודאי – בכפוף לאישור/קבלה. מוצג בנפרד ולא כאירוע מאושר. */
  tentative: boolean;
  createdAt: ISODateTime;
}

export interface AreaConfig {
  id: LifeArea;
  label: string;
  short: string;
}

export interface Profile {
  name: string;
  /** שנת התכנון (למשל 2027) */
  year: number;
  /** שמות ארבעת תחומי החיים – ניתנים להתאמה אישית */
  areas: AreaConfig[];
  booksTarget: number;
  quotes: string[];
  /** האם המשתמש השלים את תהליך ההגדרה הראשוני */
  onboarded: boolean;
}

export interface AppData {
  schemaVersion: number;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
  profile: Profile;
  goals: Goal[];
  tasks: Task[];
  months: MonthPlan[];
  habits: Habit[];
  finance: { settings: FinanceSettings; months: FinanceMonth[] };
  books: Book[];
  journal: JournalEntry[];
  events: LifeEvent[];
}
