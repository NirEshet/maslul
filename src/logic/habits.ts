/**
 * Business Logic – הרגלים: אחוז עמידה ביעד ורצף ביצוע.
 * הרגל יומי: נספרים רק הימים שהוגדרו כימי ביצוע.
 * הרגל שבועי: שבוע נחשב מוצלח אם בוצעו בו לפחות weeklyTarget סימונים.
 */
import type { Habit, ISODate } from '../domain/models';
import { addDaysISO, fromISO, todayISO, weekStart } from './dates';

const isScheduled = (h: Habit, d: ISODate) => h.days.includes(fromISO(d).getDay());

export const isDone = (h: Habit, d: ISODate) => h.completions.includes(d);

export function toggleCompletion(h: Habit, d: ISODate): Habit {
  const completions = isDone(h, d) ? h.completions.filter((x) => x !== d) : [...h.completions, d].sort();
  return { ...h, completions };
}

export function weekCount(h: Habit, anyDayInWeek: ISODate) {
  const ws = weekStart(anyDayInWeek);
  const we = addDaysISO(ws, 6);
  return h.completions.filter((c) => c >= ws && c <= we).length;
}

/**
 * אחוז עמידה ביעד מתאריך ההתחלה ועד היום.
 * היום הנוכחי / השבוע הנוכחי נספרים רק אם כבר הושלמו (כדי לא "להעניש" על יום שעוד לא נגמר).
 * מחזיר null אם ההרגל עוד לא התחיל.
 */
export function compliance(h: Habit, today: ISODate = todayISO()): number | null {
  if (today < h.startDate) return null;
  if (h.frequency === 'daily') {
    let due = 0;
    let done = 0;
    for (let d = h.startDate; d <= today; d = addDaysISO(d, 1)) {
      if (!isScheduled(h, d)) continue;
      const ok = isDone(h, d);
      if (d === today && !ok) continue;
      due++;
      if (ok) done++;
    }
    return due ? Math.round((done / due) * 100) : null;
  }
  let due = 0;
  let done = 0;
  const current = weekStart(today);
  for (let w = weekStart(h.startDate); w <= current; w = addDaysISO(w, 7)) {
    const ok = weekCount(h, w) >= h.weeklyTarget;
    if (w === current && !ok) continue;
    due++;
    if (ok) done++;
  }
  return due ? Math.round((done / due) * 100) : null;
}

/** רצף ביצוע נוכחי (ימים להרגל יומי, שבועות להרגל שבועי) */
export function streak(h: Habit, today: ISODate = todayISO()): number {
  let n = 0;
  if (h.frequency === 'daily') {
    let d = today;
    // היום עדיין פתוח – אם לא סומן, מתחילים לספור מאתמול
    if (isScheduled(h, d) && !isDone(h, d)) d = addDaysISO(d, -1);
    for (let i = 0; i < 800 && d >= h.startDate; i++, d = addDaysISO(d, -1)) {
      if (!isScheduled(h, d)) continue;
      if (!isDone(h, d)) break;
      n++;
    }
    return n;
  }
  let w = weekStart(today);
  if (weekCount(h, w) < h.weeklyTarget) w = addDaysISO(w, -7);
  for (let i = 0; i < 120 && addDaysISO(w, 6) >= h.startDate; i++, w = addDaysISO(w, -7)) {
    if (weekCount(h, w) < h.weeklyTarget) break;
    n++;
  }
  return n;
}

export const scheduledOn = isScheduled;
