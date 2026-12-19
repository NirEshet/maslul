/**
 * נתוני דוגמה (createSeedData) – תוכנית שנתית כללית לבדיקות ולהדגמה,
 * ונתונים ריקים (createBlankData) שמהם מתחיל כל משתמש חדש בתהליך ההגדרה.
 */
import type {
  AppData, FinanceMonth, Goal, Habit, LifeArea, LifeEvent, Milestone, MonthNumber, MonthPlan, Task,
} from '../domain/models';
import { SCHEMA_VERSION } from './schema';
import { DEFAULT_AREAS } from '../domain/labels';
import { uid, nowISO } from '../logic/ids';

const ms = (title: string, dueDate?: string): Milestone => ({ id: uid(), title, dueDate, done: false });

function goal(
  title: string, area: LifeArea, description: string, targetDate: string,
  milestones: Milestone[] = [], notes = '',
): Goal {
  const t = nowISO();
  return {
    id: uid(), title, description, area, targetDate, status: 'not_started',
    progressMode: 'auto', manualProgress: 0, milestones, notes,
    progressHistory: [], createdAt: t, updatedAt: t,
  };
}

const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
const WEEKDAYS = [0, 1, 2, 3, 4];

function habit(name: string, description: string, opts: Partial<Habit>): Habit {
  return {
    id: uid(), name, description, frequency: 'daily', days: ALL_DAYS, weeklyTarget: 3,
    startDate: '2027-01-01', completions: [], createdAt: nowISO(), ...opts,
  };
}

function event(
  name: string, location: string, startDate: string, endDate: string,
  description: string, tentative: boolean,
): LifeEvent {
  return {
    id: uid(), name, location, startDate, endDate, description, budget: 0,
    status: 'planned', tentative, createdAt: nowISO(),
  };
}

export function createSeedData(): AppData {
  const t = nowISO();
  const months12 = Array.from({ length: 12 }, (_, i) => (i + 1) as MonthNumber);

  const career = goal('התקדמות לתפקיד הבא', 'career',
    'לבנות ידע וניסיון ולהתקדם לתפקיד הבא.', '2027-12-31', [
      ms('בחירת קורס מקצועי', '2027-01-31'),
      ms('פרויקט ראשון בתיק העבודות', '2027-04-30'),
      ms('עדכון קורות חיים ופרופיל מקצועי', '2027-06-30'),
      ms('שיחת קידום / ראיונות', '2027-09-30'),
    ]);
  const saas = goal('השקת מוצר ראשון', 'business',
    'לפתח מוצר קטן, להשיק אותו ולהגיע ללקוחות ראשונים.', '2027-12-31', [
      ms('הגדרת בעיה וקהל יעד', '2027-01-31'),
      ms('MVP עובד', '2027-04-30'),
      ms('10 משתמשי בטא', '2027-07-31'),
      ms('לקוח משלם ראשון', '2027-10-31'),
    ]);
  const finance = goal('שיפור חיסכון והשקעות', 'finance',
    'להגדיל את שיעור החיסכון ולבנות תיק השקעות מסודר.', '2027-12-31', [
      ms('הגדרת יעד חיסכון שנתי ותקציב חודשי', '2027-01-31'),
      ms('הוראת קבע לחיסכון / השקעה', '2027-02-28'),
      ms('בדיקת מצב חצי שנתית', '2027-06-30'),
    ]);
  const social = goal('הרחבת המעגל החברתי', 'personal',
    'להכיר אנשים חדשים ולחזק קשרים קיימים.', '2027-12-31');
  const trips = goal('לפחות 2–3 נסיעות במהלך השנה', 'personal',
    'לתכנן ולצאת ל-2–3 נסיעות וחוויות במהלך השנה.', '2027-12-31', [
      ms('חופשת אביב', '2027-05-01'),
      ms('סופ"ש בחו"ל (לא ודאי)', '2027-05-31'),
      ms('קורס קיץ (בכפוף לקבלה)', '2027-08-31'),
    ]);
  const books = goal('קריאת 12 ספרים', 'personal',
    'ספר אחד בחודש. המעקב המפורט נמצא בספריית הקריאה.', '2027-12-31');
  books.progressMode = 'manual';
  books.notes = 'אפשר לעדכן את אחוז ההתקדמות לפי מספר הספרים שהושלמו בספריית הקריאה.';
  const networking = goal('השתתפות בלפחות 6 מפגשי יזמות ונטוורקינג', 'business',
    'להשתתף לפחות ב-6 מפגשי יזמות, כנסים או מיטאפים.', '2027-12-31',
    Array.from({ length: 6 }, (_, i) => ms(`מפגש ${i + 1}`)));
  const studies = goal('התקדמות בלימודים', 'career',
    'לבחון מסלולי לימוד ולהתקדם בהתאם לכדאיות ולזמן הפנוי.', '2027-12-31');
  studies.progressMode = 'manual';

  const goals = [career, saas, finance, social, trips, books, networking, studies];

  const task = (title: string, month: MonthNumber, goalId: string | undefined, dueDate?: string): Task => ({
    id: uid(), title, description: '', month, dueDate, status: 'todo', goalId,
    order: 0, subtasks: [], createdAt: t,
  });
  const tasks: Task[] = [
    task('לבחור קורס מקצועי', 1, career.id, '2027-01-20'),
    task('לכתוב תיאור בעיה וקהל יעד למוצר', 1, saas.id, '2027-01-25'),
    task('להגדיר יעד חיסכון שנתי במודול הכספים', 1, finance.id, '2027-01-10'),
    task('לבחור את הספר הראשון לשנה', 1, books.id, '2027-01-05'),
    task('לבדוק מפגשי יזמות קרובים', 1, networking.id, '2027-01-31'),
    task('הכנות לחופשת האביב: ביטוח ומסלול', 3, trips.id, '2027-03-31'),
  ].map((x, i) => ({ ...x, order: i }));

  const months: MonthPlan[] = months12.map((m) => ({ month: m, focus: [], notes: '' }));
  months[0].focus = [
    { id: uid(), text: 'להגדיר את התוכנית לשנה ולהתחיל את ההרגלים', done: false },
  ];

  const habits: Habit[] = [
    habit('קריאה', '20 דקות קריאה ביום', { days: ALL_DAYS }),
    habit('למידה מקצועית', 'קורס, תרגול או קריאה מקצועית', { days: WEEKDAYS }),
    habit('עבודה על מיזם אישי', 'זמן ממוקד על המוצר', { frequency: 'weekly', weeklyTarget: 3, days: [] }),
    habit('פעילות גופנית', 'אימון או הליכה', { frequency: 'weekly', weeklyTarget: 3, days: [] }),
    habit('קשרים חברתיים', 'מפגש, שיחה או יציאה עם חברים', { frequency: 'weekly', weeklyTarget: 1, days: [] }),
    habit('מעקב פיננסי', 'עדכון הוצאות והכנסות', { frequency: 'weekly', weeklyTarget: 1, days: [] }),
  ];

  const financeMonths: FinanceMonth[] = months12.map((m) => ({
    month: m, income: 0, sideIncome: 0, expenses: 0, savings: 0, investments: 0, notes: '',
  }));

  const events: LifeEvent[] = [
    event('חופשת אביב', 'יוון', '2027-04-14', '2027-05-01', '', false),
    event('סופ"ש בחו"ל', 'רומא, איטליה', '2027-05-12', '2027-05-18',
      'בכפוף לאישור. התאריכים משוערים.', true),
    event('קורס קיץ', 'תל אביב', '2027-06-01', '2027-08-31',
      'בכפוף לקבלה ולתאריכים הסופיים.', true),
  ];

  return {
    schemaVersion: SCHEMA_VERSION,
    createdAt: t,
    updatedAt: t,
    profile: {
      name: '',
      year: 2027,
      areas: DEFAULT_AREAS,
      onboarded: true,
      booksTarget: 12,
      quotes: [
        'צעד קטן כל יום עדיף על תוכנית מושלמת שלא מתחילה.',
        'מה הדבר האחד שיקדם אותך היום?',
        'עקביות מנצחת מוטיבציה.',
        'שנה טובה נבנית מחודשים טובים, וחודש טוב – מימים טובים.',
        'לא צריך לעשות הכל. צריך לעשות את מה שחשוב.',
      ],
    },
    goals,
    tasks,
    months,
    habits,
    finance: { settings: { annualSavingsGoal: 0, currency: 'ILS' }, months: financeMonths },
    books: [],
    journal: [],
    events,
  };
}

/** נתונים ריקים לגרסת המוצר – המשתמש מגדיר הכל בתהליך ההגדרה */
export function createBlankData(year: number): AppData {
  const t = nowISO();
  const months12 = Array.from({ length: 12 }, (_, i) => (i + 1) as MonthNumber);
  return {
    schemaVersion: SCHEMA_VERSION,
    createdAt: t,
    updatedAt: t,
    profile: { name: '', year, areas: DEFAULT_AREAS, onboarded: false, booksTarget: 12, quotes: [] },
    goals: [],
    tasks: [],
    months: months12.map((m) => ({ month: m, focus: [], notes: '' })),
    habits: [],
    finance: {
      settings: { annualSavingsGoal: 0, currency: 'ILS' },
      months: months12.map((m) => ({ month: m, income: 0, sideIncome: 0, expenses: 0, savings: 0, investments: 0, notes: '' })),
    },
    books: [],
    journal: [],
    events: [],
  };
}

/** שנת תכנון ברירת מחדל: מאוקטובר מציעים את השנה הבאה */
export function defaultPlanYear(now = new Date()) {
  return now.getMonth() >= 9 ? now.getFullYear() + 1 : now.getFullYear();
}
