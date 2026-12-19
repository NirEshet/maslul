/** ייצוא וייבוא גיבוי JSON */
import type { AppData } from '../domain/models';
import { validateAppData, type ValidationResult } from './schema';
import { todayISO } from '../logic/dates';

export interface BackupFile {
  app: 'maslul';
  exportedAt: string;
  data: AppData;
}

export const backupFileName = () => `maslul-backup-${todayISO()}.json`;

export const toBackupJSON = (data: AppData) =>
  JSON.stringify({ app: 'maslul', exportedAt: new Date().toISOString(), data } satisfies BackupFile, null, 2);

/** מנסה להוריד קובץ. מחזיר false אם הסביבה חוסמת הורדות. */
export function downloadBackup(data: AppData): boolean {
  try {
    const blob = new Blob([toBackupJSON(data)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = backupFileName();
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    return true;
  } catch {
    return false;
  }
}

/** מפענח טקסט גיבוי ומאמת אותו. מקבל גם קובץ עטוף וגם AppData ישיר. */
export function parseBackup(text: string): ValidationResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, errors: ['הקובץ אינו קובץ JSON תקין.'] };
  }
  if (raw && typeof raw === 'object' && 'data' in raw && ['maslul', 'life-planner-2027'].includes((raw as { app?: string }).app ?? '')) {
    raw = (raw as BackupFile).data;
  }
  return validateAppData(raw);
}

export function summarize(d: AppData) {
  return [
    ['יעדים', d.goals.length],
    ['משימות', d.tasks.length],
    ['הרגלים', d.habits.length],
    ['ספרים', d.books.length],
    ['רשומות יומן', d.journal.length],
    ['אירועים', d.events.length],
  ] as const;
}
