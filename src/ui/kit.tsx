/** רכיבי ממשק רב-פעמיים */
import { useCallback, useState, type ReactNode } from 'react';
import { Check, Search } from 'lucide-react';
import { useFeedback } from './feedback';

export function ProgressBar({ value, lg, label }: { value: number; lg?: boolean; label?: string }) {
  return (
    <div className={`bar ${lg ? 'lg' : ''}`} role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <i style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

export function Ring({ value, size = 120 }: { value: number; size?: number }) {
  return (
    <div className="ring" style={{ ['--p' as string]: value, ['--size' as string]: `${size}px` }} role="img" aria-label={`${value}%`}>
      <b className="num">{value}%</b>
    </div>
  );
}

export function Badge({ kind, children }: { kind?: string; children: ReactNode }) {
  return <span className={`badge ${kind ?? ''}`}>{children}</span>;
}

export function Tick({ on, onClick, label, round }: { on: boolean; onClick: () => void; label: string; round?: boolean }) {
  return (
    <button type="button" className={`tick ${on ? 'on' : ''} ${round ? 'round' : ''}`} onClick={onClick} aria-pressed={on} aria-label={label}>
      {on && <Check size={14} strokeWidth={3} />}
    </button>
  );
}

export function EmptyState({ icon, title, text, action }: { icon: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="empty">
      <div className="ico">{icon}</div>
      <h3>{title}</h3>
      {text && <p className="small">{text}</p>}
      {action}
    </div>
  );
}

export function SearchBox({ value, onChange, placeholder = 'חיפוש…' }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div className="search">
      <Search size={16} />
      <input className="input" type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
    </div>
  );
}

export function Field({ label, error, hint, children, full, htmlFor }: {
  label: string; error?: string; hint?: string; children: ReactNode; full?: boolean; htmlFor?: string;
}) {
  return (
    <div className={`field ${full ? 'full' : ''}`}>
      <label htmlFor={htmlFor}>{label}</label>
      {children}
      {error ? <span className="err" role="alert">{error}</span> : hint ? <span className="hint">{hint}</span> : null}
    </div>
  );
}

export function Segmented<T extends string>({ value, options, onChange, label }: {
  value: T; options: { value: T; label: ReactNode }[]; onChange: (v: T) => void; label: string;
}) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}>{o.label}</button>
      ))}
    </div>
  );
}

export function Chips<T extends string>({ value, options, onChange, label }: {
  value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string;
}) {
  return (
    <div className="chips" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" className="chip" aria-pressed={value === o.value} onClick={() => onChange(o.value)}>{o.label}</button>
      ))}
    </div>
  );
}

/**
 * ניהול טופס עם הגנה מאובדן נתונים: אם יש שינויים שלא נשמרו – מבקש אישור לפני סגירה.
 */
export function useFormGuard<T>(initial: T) {
  const [value, setValue] = useState<T>(initial);
  const [dirty, setDirty] = useState(false);
  const { confirm } = useFeedback();
  const set = useCallback(<K extends keyof T>(k: K, v: T[K]) => {
    setValue((s) => ({ ...s, [k]: v }));
    setDirty(true);
  }, []);
  const replace = useCallback((v: T) => { setValue(v); setDirty(true); }, []);
  const guardClose = useCallback(async (close: () => void) => {
    if (!dirty || (await confirm({ title: 'לסגור בלי לשמור?', body: 'השינויים שהוזנו בטופס יאבדו.', confirmLabel: 'סגירה בלי שמירה', danger: true }))) close();
  }, [dirty, confirm]);
  return { value, set, replace, dirty, guardClose };
}

/** המרת קלט מספרי בטוחה */
export const toNum = (s: string) => {
  const n = Number(String(s).replace(/[,\s₪]/g, ''));
  return Number.isFinite(n) ? n : NaN;
};
