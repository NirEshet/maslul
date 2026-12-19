import { useState } from 'react';
import { Info, Pencil, Wallet } from 'lucide-react';
import type { FinanceMonth, MonthNumber } from '../domain/models';
import { PLAN_YEAR, monthName } from '../domain/labels';
import { fmtMoney, monthNet, savingsGoalPct, yearTotals } from '../logic/finance';
import { focusMonth } from '../logic/dates';
import { saveFinanceMonth, setSavingsGoal } from '../logic/actions';
import { useStore } from '../state/store';
import { useFeedback } from '../ui/feedback';
import { Field, ProgressBar, toNum, useFormGuard } from '../ui/kit';
import { Modal } from '../ui/Modal';

const FIELDS: { key: keyof Omit<FinanceMonth, 'month' | 'notes'>; label: string }[] = [
  { key: 'income', label: 'הכנסות' },
  { key: 'sideIncome', label: 'הכנסה מעסק צדדי' },
  { key: 'expenses', label: 'הוצאות' },
  { key: 'savings', label: 'חיסכון' },
  { key: 'investments', label: 'השקעות' },
];

export function Finance() {
  const { data, commit } = useStore();
  const { toast } = useFeedback();
  const months = Array.from({ length: 12 }, (_, i) => data.finance.months.find((m) => m.month === i + 1)
    ?? { month: (i + 1) as MonthNumber, income: 0, sideIncome: 0, expenses: 0, savings: 0, investments: 0, notes: '' });
  const totals = yearTotals(months);
  const goal = data.finance.settings.annualSavingsGoal;
  const pct = savingsGoalPct(months, goal);
  const [edit, setEdit] = useState<FinanceMonth | null>(null);
  const [goalInput, setGoalInput] = useState(goal ? String(goal) : '');
  const [goalErr, setGoalErr] = useState('');
  const fm = focusMonth();

  const saveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const n = toNum(goalInput || '0');
    if (Number.isNaN(n) || n < 0) { setGoalErr('יש להזין סכום חיובי'); return; }
    setGoalErr('');
    commit((d) => setSavingsGoal(d, Math.round(n)));
    toast('יעד החיסכון עודכן');
  };

  return (
    <>
      <div className="page-head">
        <div className="page-title">
          <span className="page-icon"><Wallet size={24} strokeWidth={1.8} /></span>
          <div>
          <h1>ניהול פיננסי</h1>
          <p>מעקב ידני אחר הכנסות, הוצאות, חיסכון והשקעות ב-{PLAN_YEAR}</p>
          </div>
        </div>
        <button className="btn primary" onClick={() => setEdit(months[fm - 1])}><Pencil size={16} />עדכון {monthName(fm)}</button>
      </div>

      <div className="hero">
        <section className="card">
          <div className="card-head"><h2>יעד חיסכון שנתי</h2><span className="num small muted">{goal ? `${pct}%` : ''}</span></div>
          {goal > 0 ? (
            <>
              <div className="row between" style={{ alignItems: 'baseline', marginBottom: 8 }}>
                <span className="kpi num">{fmtMoney(totals.savings + totals.investments)}</span>
                <span className="small muted num">מתוך {fmtMoney(goal)}</span>
              </div>
              <ProgressBar value={pct} lg label="התקדמות ליעד החיסכון" />
              <p className="tiny muted" style={{ marginTop: 8 }}>נספרים חיסכון + השקעות שהופקדו במהלך השנה. נותרו {fmtMoney(Math.max(0, goal - totals.savings - totals.investments))}.</p>
            </>
          ) : <p className="small muted" style={{ marginBottom: 10 }}>עדיין לא הוגדר יעד חיסכון.</p>}
          <form className="row" onSubmit={saveGoal} style={{ marginTop: 14, alignItems: 'flex-start' }} noValidate>
            <label htmlFor="sg" className="sr">יעד חיסכון שנתי בשקלים</label>
            <input id="sg" className="input" style={{ flex: '1 1 160px', maxWidth: 220 }} inputMode="numeric" placeholder="לדוגמה 60000" value={goalInput} onChange={(e) => setGoalInput(e.target.value)} aria-invalid={!!goalErr} />
            <button className="btn" type="submit">{goal ? 'עדכון יעד' : 'הגדרת יעד'}</button>
          </form>
          {goalErr && <p className="tiny" style={{ color: 'var(--st-warn)', marginTop: 4 }}>{goalErr}</p>}
        </section>
        <section className="card">
          <div className="card-head"><h2>סיכום שנתי</h2><span className="tiny muted">{totals.filledMonths} חודשים עם נתונים</span></div>
          <div className="grid g2" style={{ gap: 14 }}>
            <div><div className="kpi num">{fmtMoney(totals.income + totals.sideIncome)}</div><div className="kpi-label">סה״כ הכנסות</div></div>
            <div><div className="kpi num">{fmtMoney(totals.expenses)}</div><div className="kpi-label">סה״כ הוצאות</div></div>
            <div><div className="kpi num" style={{ color: totals.net < 0 ? 'var(--st-warn)' : undefined }}>{fmtMoney(totals.net)}</div><div className="kpi-label">יתרה (הכנסות פחות הוצאות)</div></div>
            <div><div className="kpi num">{totals.savingsRate}%</div><div className="kpi-label">שיעור חיסכון והשקעה</div></div>
          </div>
        </section>
      </div>

      <section className="card">
        <div className="card-head"><h2>סיכום חודשי</h2><span className="tiny muted">לחיצה על חודש לעדכון</span></div>
        <div className="table-wrap">
          <table className="t num">
            <thead>
              <tr><th>חודש</th>{FIELDS.map((f) => <th key={f.key}>{f.label}</th>)}<th>יתרה</th></tr>
            </thead>
            <tbody>
              {months.map((m) => {
                const net = monthNet(m);
                const empty = FIELDS.every((f) => !m[f.key]);
                return (
                  <tr key={m.month} className="clickable" onClick={() => setEdit(m)} tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter') setEdit(m); }}>
                    <td style={{ fontWeight: 500 }}>{monthName(m.month)}{m.month === fm && <span className="tiny muted"> · נוכחי</span>}</td>
                    {FIELDS.map((f) => <td key={f.key} className={empty ? 'faint' : ''}>{empty ? '—' : fmtMoney(m[f.key])}</td>)}
                    <td style={{ color: net < 0 ? 'var(--st-warn)' : undefined }}>{empty ? '—' : fmtMoney(net)}</td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr><td>סה״כ</td>{FIELDS.map((f) => <td key={f.key}>{fmtMoney(totals[f.key])}</td>)}<td>{fmtMoney(totals.net)}</td></tr>
            </tfoot>
          </table>
        </div>
      </section>

      <p className="tiny muted row section" style={{ gap: 6, alignItems: 'flex-start' }}>
        <Info size={14} style={{ marginTop: 3 }} />כל הנתונים מוזנים ידנית. המערכת אינה מתחברת לבנק או לחשבונות השקעה.
      </p>

      {edit && <FinanceMonthForm month={edit} onClose={() => setEdit(null)} />}
    </>
  );
}

function FinanceMonthForm({ month, onClose }: { month: FinanceMonth; onClose: () => void }) {
  const { commit } = useStore();
  const { toast } = useFeedback();
  const initial = Object.fromEntries(FIELDS.map((f) => [f.key, month[f.key] ? String(month[f.key]) : ''])) as Record<string, string>;
  const f = useFormGuard<Record<string, string>>({ ...initial, notes: month.notes });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    const nums: Record<string, number> = {};
    for (const fl of FIELDS) {
      const n = toNum(f.value[fl.key] || '0');
      if (Number.isNaN(n)) errs[fl.key] = 'מספר לא תקין';
      else if (n < 0) errs[fl.key] = 'סכום לא יכול להיות שלילי';
      else nums[fl.key] = Math.round(n);
    }
    setErrors(errs);
    if (Object.keys(errs).length) return;
    commit((d) => saveFinanceMonth(d, { month: month.month, notes: f.value.notes, ...nums } as FinanceMonth));
    toast(`הנתונים של ${monthName(month.month)} נשמרו`);
    onClose();
  };

  return (
    <Modal title={`${monthName(month.month)} ${PLAN_YEAR}`} onClose={() => f.guardClose(onClose)} footer={
      <>
        <button className="btn primary" type="submit" form="fin-form">שמירה</button>
        <button className="btn ghost" type="button" onClick={() => f.guardClose(onClose)}>ביטול</button>
      </>
    }>
      <form id="fin-form" className="form-grid" onSubmit={submit} noValidate>
        {FIELDS.map((fl, i) => (
          <Field key={fl.key} label={`${fl.label} (₪)`} error={errors[fl.key]} htmlFor={`fin-${fl.key}`}>
            <input id={`fin-${fl.key}`} className="input num" inputMode="decimal" placeholder="0" value={f.value[fl.key]}
              onChange={(e) => f.set(fl.key, e.target.value)} aria-invalid={!!errors[fl.key]} autoFocus={i === 0} />
          </Field>
        ))}
        <Field label="הערות" full htmlFor="fin-notes">
          <textarea id="fin-notes" className="textarea" rows={2} value={f.value.notes} onChange={(e) => f.set('notes', e.target.value)} />
        </Field>
      </form>
    </Modal>
  );
}
