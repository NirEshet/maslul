/**
 * State – מחבר בין ה-UI לשכבת הנתונים.
 * - טוען נתונים בפתיחה (או יוצר נתונים ראשוניים)
 * - שמירה אוטומטית (debounce קצר) אחרי כל שינוי
 * - שמירה מיידית ביציאה מהדף, ואזהרה אם יש נתונים שלא נשמרו
 * - טיפול בשגיאות שמירה עם אפשרות "נסה שוב"
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { AppData } from '../domain/models';
import { createStorage, type StorageAdapter } from '../data/storage';
import { validateAppData } from '../data/schema';
import { createBlankData, createSeedData, defaultPlanYear } from '../data/seed';
import { setRuntimeConfig } from '../domain/labels';
import { IS_PRODUCT } from '../config/edition';
import { syncProgressHistory } from '../logic/progress';
import { nowISO } from '../logic/ids';

export type SaveState = 'saved' | 'pending' | 'error';

interface StoreValue {
  data: AppData;
  commit: (fn: (d: AppData) => AppData) => void;
  replaceAll: (d: AppData) => void;
  resetToSeed: () => void;
  clearAll: () => void;
  saveState: SaveState;
  saveError: string | null;
  retrySave: () => void;
  storageDescription: string;
  loadWarning: string | null;
}

const Ctx = createContext<StoreValue | null>(null);

/** נתוני פתיחה לפי גרסה: התוכנית האישית, או נתונים ריקים שמחייבים תהליך הגדרה */
const initialData = (): AppData => (IS_PRODUCT ? createBlankData(defaultPlanYear()) : createSeedData());

const emptyData = (): AppData => {
  if (IS_PRODUCT) return createBlankData(defaultPlanYear());
  const d = createSeedData();
  return { ...d, goals: [], tasks: [], habits: [], events: [], months: d.months.map((m) => ({ ...m, focus: [] })) };
};

export function StoreProvider({ children }: { children: ReactNode }) {
  const storage = useRef<StorageAdapter>(createStorage());
  const [data, setData] = useState<AppData | null>(null);
  const [saveState, setSaveState] = useState<SaveState>('saved');
  const [saveError, setSaveError] = useState<string | null>(null);
  const [loadWarning, setLoadWarning] = useState<string | null>(null);
  const latest = useRef<AppData | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const dirty = useRef(false);

  // טעינה ראשונית
  useEffect(() => {
    let alive = true;
    (async () => {
      let next: AppData;
      try {
        const raw = await storage.current.load();
        if (raw == null) {
          next = initialData();
          dirty.current = true;
        } else {
          const res = validateAppData(raw);
          if (res.ok) next = res.data;
          else {
            setLoadWarning('הנתונים השמורים פגומים ולא נטענו. אם יש לך גיבוי – אפשר לייבא אותו בהגדרות.');
            next = initialData();
          }
        }
      } catch {
        setLoadWarning('לא ניתן היה לקרוא את הנתונים מהדפדפן.');
        next = initialData();
      }
      if (!alive) return;
      setRuntimeConfig(next.profile);
      latest.current = next;
      setData(next);
      if (dirty.current) schedule();
    })();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const flush = useCallback(async () => {
    window.clearTimeout(timer.current);
    if (!dirty.current || !latest.current) return;
    try {
      await storage.current.save(latest.current);
      dirty.current = false;
      setSaveState('saved');
      setSaveError(null);
    } catch (e) {
      setSaveState('error');
      setSaveError(e instanceof Error ? e.message : 'שגיאה בשמירה');
    }
  }, []);

  const schedule = useCallback(() => {
    dirty.current = true;
    setSaveState((s) => (s === 'error' ? 'error' : 'pending'));
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(flush, 300);
  }, [flush]);

  // שמירה ביציאה מהדף ומניעת אובדן נתונים
  useEffect(() => {
    const onHide = () => { void flush(); };
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (dirty.current) {
        void flush();
        e.preventDefault();
      }
    };
    const onVis = () => { if (document.visibilityState === 'hidden') void flush(); };
    window.addEventListener('pagehide', onHide);
    window.addEventListener('beforeunload', onBeforeUnload);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('pagehide', onHide);
      window.removeEventListener('beforeunload', onBeforeUnload);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [flush]);

  const apply = useCallback((next: AppData) => {
    setRuntimeConfig(next.profile);
    const synced = syncProgressHistory({ ...next, updatedAt: nowISO() });
    latest.current = synced;
    setData(synced);
    schedule();
  }, [schedule]);

  const commit = useCallback((fn: (d: AppData) => AppData) => {
    if (!latest.current) return;
    apply(fn(latest.current));
  }, [apply]);

  const value = useMemo<StoreValue | null>(() => data && {
    data,
    commit,
    replaceAll: (d) => apply(d),
    resetToSeed: () => apply(initialData()),
    clearAll: () => apply(emptyData()),
    saveState,
    saveError,
    retrySave: () => { dirty.current = true; void flush(); },
    storageDescription: storage.current.description,
    loadWarning,
  }, [data, commit, apply, saveState, saveError, flush, loadWarning]);

  if (!value) {
    return <div className="boot" role="status">טוען את התוכנית…</div>;
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useStore must be used inside StoreProvider');
  return v;
}
