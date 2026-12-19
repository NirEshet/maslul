/**
 * Data Access Layer.
 * הממשק StorageAdapter הוא נקודת ההחלפה היחידה: כדי לעבור ל-Supabase / Backend אחר
 * מממשים Adapter חדש עם אותן פונקציות ומחליפים אותו ב-createStorage(). ה-UI לא משתנה.
 */
import type { AppData } from '../domain/models';

export interface StorageAdapter {
  /** מחזיר את הנתונים הגולמיים השמורים, או null אם אין נתונים */
  load(): Promise<unknown | null>;
  /** שומר את כל הנתונים. זורק שגיאה בכישלון (למשל חריגה ממכסת אחסון). */
  save(data: AppData): Promise<void>;
  /** מוחק את כל הנתונים */
  clear(): Promise<void>;
  /** תיאור מיקום האחסון להצגה למשתמש */
  readonly description: string;
}

import { STORAGE_PREFIX } from '../config/edition';

const KEY = `${STORAGE_PREFIX}:data`;
const BACKUP_KEY = `${STORAGE_PREFIX}:prev`;

export class LocalStorageAdapter implements StorageAdapter {
  readonly description = 'אחסון מקומי בדפדפן (LocalStorage)';

  async load() {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      // נתונים פגומים – ננסה את העותק הקודם
      const prev = window.localStorage.getItem(BACKUP_KEY);
      return prev ? JSON.parse(prev) : null;
    }
  }

  async save(data: AppData) {
    const json = JSON.stringify(data);
    const current = window.localStorage.getItem(KEY);
    try {
      window.localStorage.setItem(KEY, json);
    } catch (e) {
      throw new StorageError(
        e instanceof DOMException && e.name === 'QuotaExceededError'
          ? 'נגמר מקום האחסון בדפדפן. מומלץ לייצא גיבוי ולמחוק רשומות ישנות.'
          : 'הדפדפן חסם את השמירה (ייתכן שמדובר בחלון גלישה פרטית).',
      );
    }
    // עותק קודם אחד לשחזור במקרה של שמירה פגומה; כישלון כאן אינו קריטי
    if (current) {
      try { window.localStorage.setItem(BACKUP_KEY, current); } catch { /* ignore */ }
    }
  }

  async clear() {
    window.localStorage.removeItem(KEY);
    window.localStorage.removeItem(BACKUP_KEY);
  }
}

/** Adapter בזיכרון – בשימוש כאשר הדפדפן חוסם אחסון, ובבדיקות */
export class MemoryAdapter implements StorageAdapter {
  readonly description = 'זיכרון זמני (הנתונים לא יישמרו אחרי סגירה)';
  private data: AppData | null = null;
  async load() { return this.data ? structuredClone(this.data) : null; }
  async save(d: AppData) { this.data = structuredClone(d); }
  async clear() { this.data = null; }
}

export class StorageError extends Error {}

export function createStorage(): StorageAdapter {
  try {
    const t = '__lp_test__';
    window.localStorage.setItem(t, '1');
    window.localStorage.removeItem(t);
    return new LocalStorageAdapter();
  } catch {
    return new MemoryAdapter();
  }
}
