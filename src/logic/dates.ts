/**
 * עזרי תאריכים. כל התאריכים מטופלים כתאריכים מקומיים (לא UTC)
 * כדי למנוע הזזה של יום בשעון ישראל.
 */
import { format, parseISO, isValid, addDays, differenceInCalendarDays } from 'date-fns';
import { he } from 'date-fns/locale';
import type { ISODate } from '../domain/models';
import { PLAN_YEAR } from '../domain/labels';

export const toISO = (d: Date): ISODate => format(d, 'yyyy-MM-dd');
export const todayISO = (): ISODate => toISO(new Date());
export const fromISO = (s: ISODate): Date => parseISO(s); // parseISO מפרש yyyy-MM-dd כמקומי

export const isValidISO = (s?: string): s is ISODate =>
  !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && isValid(parseISO(s));

/** פורמט ישראלי: 14/04/2027 */
export const fmtDate = (s?: ISODate) => (isValidISO(s) ? format(fromISO(s), 'dd/MM/yyyy') : '');
/** פורמט קצר: 14/04 */
export const fmtShort = (s?: ISODate) => (isValidISO(s) ? format(fromISO(s), 'dd/MM') : '');
export const fmtLong = (d: Date) => format(d, "EEEE, d בMMMM yyyy", { locale: he });
export const fmtDateTime = (iso: string) => {
  const d = new Date(iso);
  return isValid(d) ? format(d, 'dd/MM/yyyy · HH:mm') : '';
};

export const monthOf = (s: ISODate) => fromISO(s).getMonth() + 1;
export const yearOf = (s: ISODate) => fromISO(s).getFullYear();

export const monthStart = (m: number, y = PLAN_YEAR): ISODate => toISO(new Date(y, m - 1, 1));
export const monthEnd = (m: number, y = PLAN_YEAR): ISODate => toISO(new Date(y, m, 0));

/** האם טווח [a1,a2] חופף לטווח [b1,b2] */
export const overlaps = (a1: ISODate, a2: ISODate, b1: ISODate, b2: ISODate) => a1 <= b2 && b1 <= a2;

export const daysBetween = (a: ISODate, b: ISODate) => differenceInCalendarDays(fromISO(b), fromISO(a));
export const addDaysISO = (s: ISODate, n: number) => toISO(addDays(fromISO(s), n));

/** ראשון של השבוע (השבוע הישראלי מתחיל ביום ראשון) */
export const weekStart = (s: ISODate): ISODate => {
  const d = fromISO(s);
  return toISO(addDays(d, -d.getDay()));
};

/** אחוז השנה שחלף (0 לפני 2027, 100 אחרי) */
export const yearElapsedPct = (today: ISODate = todayISO()) => {
  const start = `${PLAN_YEAR}-01-01`;
  const end = `${PLAN_YEAR}-12-31`;
  if (today < start) return 0;
  if (today > end) return 100;
  return Math.round(((daysBetween(start, today) + 1) / 365) * 100);
};

/** החודש הרלוונטי לתצוגה: החודש הנוכחי ב-2027, ינואר לפני השנה, דצמבר אחריה */
export const focusMonth = (today: ISODate = todayISO()) => {
  if (yearOf(today) < PLAN_YEAR) return 1;
  if (yearOf(today) > PLAN_YEAR) return 12;
  return monthOf(today);
};

/** רשת לוח שנה לחודש: מערך שבועות, בכל שבוע 7 תאים (null מחוץ לחודש) */
export const monthGrid = (m: number, y = PLAN_YEAR): (ISODate | null)[][] => {
  const first = new Date(y, m - 1, 1);
  const days = new Date(y, m, 0).getDate();
  const cells: (ISODate | null)[] = Array(first.getDay()).fill(null);
  for (let d = 1; d <= days; d++) cells.push(toISO(new Date(y, m - 1, d)));
  while (cells.length % 7) cells.push(null);
  const weeks: (ISODate | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
};
