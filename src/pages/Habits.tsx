import { useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Flame, Pencil, Plus, Repeat, Trash2 } from 'lucide-react';
import type { Habit, HabitFrequency } from '../domain/models';
import { HABIT_FREQ, WEEKDAYS, WEEKDAYS_SHORT, MONTH_NAMES, PLAN_YEAR } from '../domain/labels';
import { addDaysISO, fmtDate, fmtShort, isValidISO, monthGrid, todayISO, weekStart } from '../logic/dates';
import { compliance, isDone, scheduledOn, streak, toggleCompletion, weekCount } from '../logic/habits';
import { deleteHabit, saveHabit } from '../logic/actions';
import { uid, nowISO } from '../logic/ids';
import { useStore } from '../state/store';
import { useFeedback } from '../ui/feedback';
import { EmptyState, Field, useFormGuard } from '../ui/kit';
import { Modal } from '../ui/Modal';

const freqText = (h: Habit) =>
  h.frequency === 'weekly' ? `${h.weeklyTarget} פעמים בשבוע`
    : h.days.length === 7 ? 'כל יום' : h.days.map((d) => WEEKDAYS_SHORT[d]).join(' ');

export function Habits() {
  const { data, commit } = useStore();
  const { toast, confirm } = useFeedback();
  const today = todayISO();
  const [ws, setWs] = useState(weekStart(today));
  const [form, setForm] = useState<Habit | 'new' | null>(null);
  const [historyOf, setHistoryOf] = useState<Habit | null>(null);
  const days = Array.from({ length: 7 }, (_, i) => addDaysISO(ws, i));

  const toggle = (h: Habit, d: string) => commit((x) => saveHabit(x, toggleCompletion(h, d)));
  const remove = async (h: Habit) => {
    if (await confirm({ title: 'למחוק את ההרגל?', body: `"${h.name}" וכל היסטוריית הסימון שלו יימחקו.`, confirmLabel: 'מחיקה', danger: true })) {
      commit((x) => deleteHabit(x, h.id));
      toast('ההרגל נמחק');
    }
  };

  return (
    <>
      <div className="page-head">
        <div className="page-title">
          <span className="page-icon"><Repeat size={24} strokeWidth={1.8} /></span>
          <div>
          <h1>מעקב הרגלים</h1>
          <p>סימון יומי ושבועי, אחוז עמידה ורצף ביצוע</p>
          </div>
        </div>
        <button className="btn primary" onClick={() => setForm('new')}><Plus size={18} />הרגל חדש</button>
      </div>

      {data.habits.length === 0 ? (
        <div className="card"><EmptyState icon={<Repeat size={20} />} title="אין הרגלים" text="הרגל קטן ועקבי שווה יותר מתוכנית גדולה." action={<button className="btn primary" onClick={() => setForm('new')}><Plus size={16} />הרגל ראשון</button>} /></div>
      ) : (
        <>
          {data.habits.every((h) => h.startDate > today) && (
            <div className="banner" style={{ marginBottom: 16 }}>
              <Repeat size={18} />
              <span>ההרגלים מתחילים ב-{fmtDate(data.habits.map((h) => h.startDate).sort()[0])}. אפשר להקדים את תאריך ההתחלה בעריכת ההרגל.</span>
            </div>
          )}
          <section className="card">
            <div className="card-head">
              <div className="row" style={{ gap: 4 }}>
                <button className="icon-btn" onClick={() => setWs(addDaysISO(ws, -7))} aria-label="שבוע קודם"><ChevronRight size={18} /></button>
                <h2 className="num" style={{ fontSize: 16 }}>{fmtShort(days[0])} – {fmtDate(days[6])}</h2>
                <button className="icon-btn" onClick={() => setWs(addDaysISO(ws, 7))} aria-label="שבוע הבא"><ChevronLeft size={18} /></button>
              </div>
              {ws !== weekStart(today) && <button className="btn sm" onClick={() => setWs(weekStart(today))}>השבוע</button>}
            </div>
            <div className="week-grid">
              <div className="h hdr-name" style={{ textAlign: 'start' }}>הרגל</div>
              {days.map((d, i) => <div key={d} className={`h ${d === today ? 'today' : ''}`}>{WEEKDAYS_SHORT[i]}<br /><span className="tiny num">{fmtShort(d)}</span></div>)}
              <div className="h hdr-stat">השבוע</div>
              {data.habits.map((h) => {
                const wc = weekCount(h, ws);
                const scheduledThisWeek = days.filter((d) => scheduledOn(h, d)).length;
                return (
                  <HabitRow key={h.id}>
                    <div className="name">
                      <div style={{ fontWeight: 500 }}>{h.name}</div>
                      <div className="tiny muted">{freqText(h)}</div>
                    </div>
                    {days.map((d) => {
                      const on = isDone(h, d);
                      const before = d < h.startDate;
                      const future = d > today;
                      const sched = h.frequency === 'weekly' || scheduledOn(h, d);
                      const disabled = before || future;
                      return (
                        <div key={d} className="c">
                          <button className={`hcell ${on ? 'on' : ''} ${!sched ? 'off' : ''}`} disabled={disabled}
                            onClick={() => toggle(h, d)} aria-pressed={on}
                            aria-label={`${h.name} ${WEEKDAYS[new Date(d + 'T00:00').getDay()]} ${fmtDate(d)}${before ? ' (לפני תחילת ההרגל)' : ''}`}
                            title={before ? `ההרגל מתחיל ב-${fmtDate(h.startDate)}` : future ? 'יום עתידי' : undefined}
                            style={disabled ? { opacity: 0.3 } : undefined}>
                            {on && <Check size={16} strokeWidth={3} />}
                          </button>
                        </div>
                      );
                    })}
                    <div className="stat tiny muted num" style={{ textAlign: 'center' }}>
                      {h.frequency === 'weekly' ? `${wc}/${h.weeklyTarget}` : `${wc}/${scheduledThisWeek}`}
                    </div>
                  </HabitRow>
                );
              })}
            </div>
            <p className="tiny faint" style={{ marginTop: 10 }}>מסגרת מקווקוות = יום שאינו מוגדר כיום ביצוע. ניתן לסמן ימים שעברו, לא ימים עתידיים.</p>
          </section>

          <div className="grid g3 section">
            {data.habits.map((h) => {
              const c = compliance(h, today);
              const s = streak(h, today);
              return (
                <section key={h.id} className="card">
                  <div className="row between" style={{ alignItems: 'flex-start', flexWrap: 'nowrap' }}>
                    <div>
                      <h3>{h.name}</h3>
                      <p className="tiny muted">{HABIT_FREQ[h.frequency]} · {freqText(h)}</p>
                    </div>
                    <div className="row" style={{ gap: 0, flexWrap: 'nowrap' }}>
                      <button className="icon-btn" onClick={() => setForm(h)} aria-label={`עריכת ${h.name}`}><Pencil size={16} /></button>
                      <button className="icon-btn" onClick={() => remove(h)} aria-label={`מחיקת ${h.name}`}><Trash2 size={16} /></button>
                    </div>
                  </div>
                  {h.description && <p className="small muted" style={{ marginTop: 6 }}>{h.description}</p>}
                  <div className="grid g2" style={{ marginTop: 14, gap: 8 }}>
                    <div>
                      <div className="kpi num">{c == null ? '—' : `${c}%`}</div>
                      <div className="kpi-label">עמידה ביעד</div>
                    </div>
                    <div>
                      <div className="kpi num row" style={{ gap: 4 }}><Flame size={20} style={{ color: 'var(--st-hold)' }} />{s}</div>
                      <div className="kpi-label">רצף ({h.frequency === 'daily' ? 'ימים' : 'שבועות'})</div>
                    </div>
                  </div>
                  {c == null && <p className="tiny faint" style={{ marginTop: 8 }}>מתחיל ב-{fmtDate(h.startDate)}</p>}
                  <button className="btn sm" style={{ marginTop: 14 }} onClick={() => setHistoryOf(h)}>היסטוריית סימון</button>
                </section>
              );
            })}
          </div>
        </>
      )}

      {form && <HabitForm habit={form === 'new' ? undefined : form} onClose={() => setForm(null)} />}
      {historyOf && <HabitHistory habitId={historyOf.id} onClose={() => setHistoryOf(null)} />}
    </>
  );
}

const HabitRow = ({ children }: { children: React.ReactNode }) => <div style={{ display: 'contents' }}>{children}</div>;

function HabitHistory({ habitId, onClose }: { habitId: string; onClose: () => void }) {
  const { data, commit } = useStore();
  const h = data.habits.find((x) => x.id === habitId);
  const today = todayISO();
  const [year, setYear] = useState(() => Math.max(PLAN_YEAR, Number(today.slice(0, 4))));
  if (!h) return null;
  const done = h.completions.filter((c) => c.startsWith(String(year))).length;
  return (
    <Modal title={`היסטוריה · ${h.name}`} onClose={onClose} size="lg">
      <div className="row between" style={{ marginBottom: 14 }}>
        <div className="row" style={{ gap: 4 }}>
          <button className="icon-btn" onClick={() => setYear(year - 1)} aria-label="שנה קודמת"><ChevronRight size={18} /></button>
          <b className="num">{year}</b>
          <button className="icon-btn" onClick={() => setYear(year + 1)} aria-label="שנה הבאה"><ChevronLeft size={18} /></button>
        </div>
        <span className="small muted">{done} סימונים בשנה זו · סה״כ {h.completions.length}</span>
      </div>
      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 18 }}>
        {MONTH_NAMES.map((name, i) => (
          <div key={name}>
            <div className="small" style={{ marginBottom: 6 }}>{name}</div>
            <div className="heat">
              {monthGrid(i + 1, year).flat().map((d, k) => d
                ? <i key={d} className={`${isDone(h, d) ? 'on' : ''} ${h.frequency === 'daily' && scheduledOn(h, d) ? 'sched' : ''}`}
                    title={fmtDate(d)} onClick={() => { if (d <= today && d >= h.startDate) commit((x) => saveHabit(x, toggleCompletion(h, d))); }}
                    style={{ cursor: d <= today && d >= h.startDate ? 'pointer' : 'default' }} />
                : <i key={`e${k}`} className="empty" />)}
            </div>
          </div>
        ))}
      </div>
      <p className="tiny faint" style={{ marginTop: 14 }}>ריבוע ירוק = בוצע. אפשר ללחוץ על יום שעבר כדי לתקן סימון.</p>
    </Modal>
  );
}

function HabitForm({ habit, onClose }: { habit?: Habit; onClose: () => void }) {
  const { commit } = useStore();
  const { toast } = useFeedback();
  const isNew = !habit;
  const f = useFormGuard<Habit>(habit ?? {
    id: uid(), name: '', description: '', frequency: 'daily', days: [0, 1, 2, 3, 4, 5, 6], weeklyTarget: 3,
    startDate: todayISO() < `${PLAN_YEAR}-01-01` ? `${PLAN_YEAR}-01-01` : todayISO(), completions: [], createdAt: nowISO(),
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const v = f.value;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!v.name.trim()) errs.name = 'יש להזין שם להרגל';
    if (v.frequency === 'daily' && v.days.length === 0) errs.days = 'יש לבחור לפחות יום אחד';
    if (v.frequency === 'weekly' && (v.weeklyTarget < 1 || v.weeklyTarget > 7)) errs.target = 'בין 1 ל-7';
    if (!isValidISO(v.startDate)) errs.start = 'תאריך לא תקין';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    commit((d) => saveHabit(d, { ...v, name: v.name.trim() }));
    toast(isNew ? 'ההרגל נוסף' : 'ההרגל עודכן');
    onClose();
  };

  const toggleDay = (d: number) => f.set('days', v.days.includes(d) ? v.days.filter((x) => x !== d) : [...v.days, d].sort());

  return (
    <Modal title={isNew ? 'הרגל חדש' : 'עריכת הרגל'} onClose={() => f.guardClose(onClose)} footer={
      <>
        <button className="btn primary" type="submit" form="habit-form">{isNew ? 'הוספה' : 'שמירה'}</button>
        <button className="btn ghost" type="button" onClick={() => f.guardClose(onClose)}>ביטול</button>
      </>
    }>
      <form id="habit-form" className="form-grid" onSubmit={submit} noValidate>
        <Field label="שם ההרגל" error={errors.name} full htmlFor="h-name">
          <input id="h-name" className="input" value={v.name} onChange={(e) => f.set('name', e.target.value)} aria-invalid={!!errors.name} maxLength={100} autoFocus />
        </Field>
        <Field label="תיאור" full htmlFor="h-desc">
          <input id="h-desc" className="input" value={v.description} onChange={(e) => f.set('description', e.target.value)} />
        </Field>
        <Field label="תדירות" htmlFor="h-freq">
          <select id="h-freq" className="select" value={v.frequency} onChange={(e) => f.set('frequency', e.target.value as HabitFrequency)}>
            <option value="daily">יומי – בימים קבועים</option>
            <option value="weekly">שבועי – מספר פעמים בשבוע</option>
          </select>
        </Field>
        <Field label="תאריך התחלה" error={errors.start} htmlFor="h-start">
          <input id="h-start" className="input" type="date" value={v.startDate} onChange={(e) => f.set('startDate', e.target.value)} />
        </Field>
        {v.frequency === 'daily' ? (
          <div className="field full">
            <span className="label">ימי ביצוע</span>
            <div className="chips">
              {WEEKDAYS.map((d, i) => (
                <button key={d} type="button" className="chip" aria-pressed={v.days.includes(i)} onClick={() => toggleDay(i)}>{d}</button>
              ))}
            </div>
            {errors.days && <span className="err">{errors.days}</span>}
          </div>
        ) : (
          <Field label="יעד שבועי (פעמים)" error={errors.target} htmlFor="h-target">
            <input id="h-target" className="input" type="number" min={1} max={7} value={v.weeklyTarget} onChange={(e) => f.set('weeklyTarget', Number(e.target.value))} />
          </Field>
        )}
      </form>
    </Modal>
  );
}
