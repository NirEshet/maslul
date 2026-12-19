/**
 * תהליך הגדרה לגרסת המוצר. המשתמש חייב להגדיר את כל המשתנים לפני הכניסה למערכת:
 * פרטים ושנה, שמות ארבעת תחומי החיים, לפחות יעד אחד לכל תחום, הרגלים, יעדים מספריים,
 * משפטים אישיים ואישור שהנתונים נשמרים מקומית.
 */
import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Plus, X, Sparkles } from 'lucide-react';
import type { AppData, Goal, Habit, LifeArea } from '../domain/models';
import { AREA_IDS, DEFAULT_AREAS, WEEKDAYS, countLabel } from '../domain/labels';
import { createBlankData, defaultPlanYear } from '../data/seed';
import { uid, nowISO } from '../logic/ids';
import { todayISO } from '../logic/dates';
import { STORAGE_PREFIX } from '../config/edition';
import { AREA_ICON, Brand, areaClass } from '../ui/art';
import { Field, Tick, toNum } from '../ui/kit';

const AREA_SUGGEST: Record<LifeArea, { label: string; short: string }[]> = {
  career: [{ label: 'קריירה והתפתחות מקצועית', short: 'קריירה' }, { label: 'לימודים והשכלה', short: 'לימודים' }, { label: 'עבודה ומקצוע', short: 'עבודה' }],
  business: [{ label: 'יזמות ועסק עצמאי', short: 'יזמות' }, { label: 'פרויקטים ותחביבים', short: 'פרויקטים' }, { label: 'יצירה ופיתוח אישי', short: 'יצירה' }],
  finance: [{ label: 'עצמאות כלכלית', short: 'כלכלה' }, { label: 'חיסכון והשקעות', short: 'חיסכון' }, { label: 'בריאות וכושר', short: 'בריאות' }],
  personal: [{ label: 'חיים אישיים, זוגיות, חברים וחוויות', short: 'אישי' }, { label: 'משפחה וקשרים', short: 'משפחה' }, { label: 'חוויות ונסיעות', short: 'חוויות' }],
};

const GOAL_SUGGEST: Record<LifeArea, string[]> = {
  career: ['קידום לתפקיד הבא', 'לסיים קורס מקצועי', 'לבנות תיק עבודות'],
  business: ['להשיק מוצר ראשון', 'להגיע ללקוח משלם ראשון', '6 מפגשי נטוורקינג'],
  finance: ['לחסוך קרן חירום', 'להתחיל להשקיע כל חודש', 'לצמצם הוצאות קבועות'],
  personal: ['2–3 נסיעות השנה', 'לקרוא 12 ספרים', 'להרחיב את המעגל החברתי'],
};

const HABIT_SUGGEST: Omit<Habit, 'id' | 'startDate' | 'completions' | 'createdAt'>[] = [
  { name: 'קריאה', description: '20 דקות ביום', frequency: 'daily', days: [0, 1, 2, 3, 4, 5, 6], weeklyTarget: 7 },
  { name: 'פעילות גופנית', description: 'אימון או הליכה', frequency: 'weekly', days: [], weeklyTarget: 3 },
  { name: 'למידה מקצועית', description: 'קורס, תרגול או קריאה מקצועית', frequency: 'daily', days: [0, 1, 2, 3, 4], weeklyTarget: 5 },
  { name: 'עבודה על פרויקט אישי', description: 'זמן ממוקד', frequency: 'weekly', days: [], weeklyTarget: 3 },
  { name: 'קשרים חברתיים', description: 'מפגש או שיחה עם חברים', frequency: 'weekly', days: [], weeklyTarget: 1 },
  { name: 'מעקב פיננסי', description: 'עדכון הוצאות והכנסות', frequency: 'weekly', days: [], weeklyTarget: 1 },
  { name: 'מדיטציה / נשימות', description: '10 דקות', frequency: 'daily', days: [0, 1, 2, 3, 4, 5, 6], weeklyTarget: 7 },
  { name: 'שינה לפני 23:30', description: '', frequency: 'daily', days: [0, 1, 2, 3, 4, 5, 6], weeklyTarget: 7 },
];

const QUOTE_SUGGEST = [
  'צעד קטן כל יום עדיף על תוכנית מושלמת שלא מתחילה.',
  'מה הדבר האחד שיקדם אותי היום?',
  'עקביות מנצחת מוטיבציה.',
  'לא צריך לעשות הכל. צריך לעשות את מה שחשוב.',
];

type DraftHabit = Omit<Habit, 'id' | 'startDate' | 'completions' | 'createdAt'>;
interface Draft {
  name: string;
  year: number;
  areas: { id: LifeArea; label: string; short: string }[];
  goals: Record<LifeArea, string[]>;
  habits: DraftHabit[];
  savings: string;
  books: string;
  quotes: string[];
  ack: boolean;
}

const STEPS = ['קצת עליך', 'תחומי החיים', 'יעדים לשנה', 'הרגלים', 'מספרים ויעדים', 'השראה ואישור'];
const DRAFT_KEY = `${STORAGE_PREFIX}:onboarding-draft`;

const emptyDraft = (): Draft => ({
  name: '', year: defaultPlanYear(),
  areas: AREA_IDS.map((id) => ({ id, label: '', short: '' })),
  goals: { career: [], business: [], finance: [], personal: [] },
  habits: [], savings: '', books: '', quotes: [], ack: false,
});

function loadDraft(): Draft {
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    if (raw) return { ...emptyDraft(), ...JSON.parse(raw) };
  } catch { /* ignore */ }
  return emptyDraft();
}

export function Onboarding({ onDone, onBack }: { onDone: (d: AppData) => void; onBack: () => void }) {
  const [d, setD] = useState<Draft>(loadDraft);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<string[]>([]);
  const [goalInput, setGoalInput] = useState<Record<LifeArea, string>>({ career: '', business: '', finance: '', personal: '' });
  const [customHabit, setCustomHabit] = useState({ name: '', frequency: 'weekly' as 'daily' | 'weekly', weeklyTarget: '3' });
  const [quoteInput, setQuoteInput] = useState('');

  // שמירת טיוטה – כדי שלא יאבד כלום אם סוגרים באמצע
  useEffect(() => {
    try { window.localStorage.setItem(DRAFT_KEY, JSON.stringify(d)); } catch { /* ignore */ }
  }, [d]);
  useEffect(() => { window.scrollTo({ top: 0 }); }, [step]);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => { setD((x) => ({ ...x, [k]: v })); setErrors([]); };
  const areaName = (id: LifeArea) => d.areas.find((a) => a.id === id)?.short || DEFAULT_AREAS.find((a) => a.id === id)!.short;

  const validate = (s: number): string[] => {
    const e: string[] = [];
    if (s === 0) {
      if (!d.name.trim()) e.push('איך לקרוא לך? יש להזין שם.');
      if (!d.year) e.push('יש לבחור שנת תכנון.');
    }
    if (s === 1) d.areas.forEach((a, i) => { if (!a.label.trim() || !a.short.trim()) e.push(`יש להגדיר שם ושם קצר לתחום ${i + 1}.`); });
    if (s === 2) AREA_IDS.forEach((id) => { if (!d.goals[id].length) e.push(`יש להוסיף לפחות יעד אחד לתחום "${areaName(id)}".`); });
    if (s === 3 && !d.habits.length) e.push('יש לבחור לפחות הרגל אחד.');
    if (s === 4) {
      const sv = toNum(d.savings);
      if (d.savings.trim() === '' || Number.isNaN(sv) || sv < 0) e.push('יש להזין יעד חיסכון שנתי (אפשר 0).');
      const b = Number(d.books);
      if (!Number.isInteger(b) || b < 1 || b > 500) e.push('יש להזין יעד ספרים – מספר שלם בין 1 ל-500.');
    }
    if (s === 5) {
      if (!d.quotes.length) e.push('יש להוסיף לפחות משפט אישי אחד.');
      if (!d.ack) e.push('יש לאשר שהנתונים נשמרים בדפדפן הזה בלבד.');
    }
    return e;
  };

  const next = () => {
    const e = validate(step);
    if (e.length) { setErrors(e); return; }
    if (step < STEPS.length - 1) { setStep(step + 1); return; }
    finish();
  };

  const finish = () => {
    const base = createBlankData(d.year);
    const t = nowISO();
    const start = todayISO() < `${d.year}-01-01` ? `${d.year}-01-01` : todayISO();
    const goals: Goal[] = AREA_IDS.flatMap((area) => d.goals[area].map((title) => ({
      id: uid(), title, description: '', area, targetDate: `${d.year}-12-31`, status: 'not_started' as const,
      progressMode: 'auto' as const, manualProgress: 0, milestones: [], notes: '', progressHistory: [], createdAt: t, updatedAt: t,
    })));
    const habits: Habit[] = d.habits.map((h) => ({ ...h, id: uid(), startDate: start, completions: [], createdAt: t }));
    const data: AppData = {
      ...base,
      profile: {
        name: d.name.trim(), year: d.year, onboarded: true,
        areas: d.areas.map((a) => ({ ...a, label: a.label.trim(), short: a.short.trim() })),
        booksTarget: Number(d.books), quotes: d.quotes,
      },
      goals, habits,
      finance: { ...base.finance, settings: { ...base.finance.settings, annualSavingsGoal: Math.round(toNum(d.savings)) } },
    };
    try { window.localStorage.removeItem(DRAFT_KEY); } catch { /* ignore */ }
    onDone(data);
  };

  const addGoal = (area: LifeArea, title: string) => {
    const t = title.trim();
    if (!t || d.goals[area].includes(t)) return;
    set('goals', { ...d.goals, [area]: [...d.goals[area], t] });
    setGoalInput({ ...goalInput, [area]: '' });
  };
  const toggleHabit = (h: DraftHabit) => {
    const has = d.habits.some((x) => x.name === h.name);
    set('habits', has ? d.habits.filter((x) => x.name !== h.name) : [...d.habits, h]);
  };
  const addCustomHabit = () => {
    const n = customHabit.name.trim();
    const wt = Math.min(7, Math.max(1, Number(customHabit.weeklyTarget) || 1));
    if (!n || d.habits.some((x) => x.name === n)) return;
    set('habits', [...d.habits, customHabit.frequency === 'daily'
      ? { name: n, description: '', frequency: 'daily', days: [0, 1, 2, 3, 4, 5, 6], weeklyTarget: 7 }
      : { name: n, description: '', frequency: 'weekly', days: [], weeklyTarget: wt }]);
    setCustomHabit({ ...customHabit, name: '' });
  };
  const addQuote = (q: string) => {
    const t = q.trim();
    if (!t || d.quotes.includes(t)) return;
    set('quotes', [...d.quotes, t]);
    setQuoteInput('');
  };

  const thisYear = new Date().getFullYear();
  const pct = Math.round(((step) / STEPS.length) * 100);

  return (
    <div className="ob">
      <aside className="ob-side">
        <Brand sub="הגדרת השנה שלך" />
        <div className="ob-steps">
          {STEPS.map((s, i) => (
            <div key={s} className={`ob-step ${i < step ? 'done' : ''} ${i === step ? 'active' : ''}`}>
              <i>{i < step ? <Check size={14} strokeWidth={3} /> : i + 1}</i>{s}
            </div>
          ))}
        </div>
        <p className="small" style={{ marginTop: 'auto', color: '#cfe0d2', position: 'relative', zIndex: 1 }}>
          הכל נשמר כטיוטה תוך כדי, וניתן לשנות כל פרט בהמשך מתוך המערכת.
        </p>
      </aside>

      <div>
        <div className="ob-progress">
          <div className="row between small" style={{ marginBottom: 8 }}>
            <b>{STEPS[step]}</b><span className="muted">שלב {step + 1} מתוך {STEPS.length}</span>
          </div>
          <div className="bar"><i style={{ width: `${pct + 100 / STEPS.length}%` }} /></div>
        </div>

        <main className="ob-main">
          {step === 0 && (
            <>
              <h1>נעים להכיר</h1>
              <p className="lead">שני פרטים קטנים כדי שהמערכת תרגיש שלך.</p>
              <div className="form-grid">
                <Field label="איך לקרוא לך?" htmlFor="ob-name" hint="יופיע בברכה במסך הראשי">
                  <input id="ob-name" className="input" value={d.name} maxLength={40} autoFocus placeholder="השם שלך"
                    onChange={(e) => set('name', e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') next(); }} />
                </Field>
                <div className="field">
                  <span className="label">לאיזו שנה מתכננים?</span>
                  <div className="chips">
                    {[thisYear, thisYear + 1].map((y) => (
                      <button key={y} type="button" className="chip" aria-pressed={d.year === y} onClick={() => set('year', y)}>{y}</button>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <h1>ארבעת תחומי החיים שלך</h1>
              <p className="lead">כל יעד שייך לאחד מארבעה תחומים. איך הם נקראים אצלך? אפשר לבחור הצעה או לכתוב בעצמך.</p>
              <div className="stack" style={{ gap: 14 }}>
                {d.areas.map((a, i) => {
                  const Icon = AREA_ICON[a.id];
                  const upd = (p: Partial<typeof a>) => set('areas', d.areas.map((x, k) => (k === i ? { ...x, ...p } : x)));
                  return (
                    <div key={a.id} className={`area-block ${areaClass(a.id)}`}>
                      <div className="row" style={{ flexWrap: 'nowrap', marginBottom: 10 }}>
                        <span className="icon-tile"><Icon size={21} /></span>
                        <b>תחום {i + 1}</b>
                      </div>
                      <div className="form-grid">
                        <Field label="שם התחום" htmlFor={`ar-${a.id}`}>
                          <input id={`ar-${a.id}`} className="input" value={a.label} placeholder={DEFAULT_AREAS[i].label} onChange={(e) => upd({ label: e.target.value })} />
                        </Field>
                        <Field label="שם קצר (לתפריטים)" htmlFor={`ars-${a.id}`}>
                          <input id={`ars-${a.id}`} className="input" value={a.short} maxLength={14} placeholder={DEFAULT_AREAS[i].short} onChange={(e) => upd({ short: e.target.value })} />
                        </Field>
                      </div>
                      <div className="suggest">
                        {AREA_SUGGEST[a.id].map((s) => <button key={s.label} type="button" onClick={() => upd(s)}>{s.label}</button>)}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <h1>מה הכי חשוב להשיג השנה?</h1>
              <p className="lead">לפחות יעד אחד לכל תחום. אבני דרך ומשימות מוסיפים אחר כך, מתוך היעד.</p>
              <div className="stack" style={{ gap: 14 }}>
                {AREA_IDS.map((id) => {
                  const Icon = AREA_ICON[id];
                  return (
                    <div key={id} className={`area-block ${areaClass(id)}`}>
                      <div className="row" style={{ flexWrap: 'nowrap', marginBottom: 10 }}>
                        <span className="icon-tile sm"><Icon size={17} /></span>
                        <b>{d.areas.find((a) => a.id === id)?.label}</b>
                        <span className="badge area" style={{ marginInlineStart: 'auto' }}>{countLabel(d.goals[id].length, 'יעד', 'יעדים')}</span>
                      </div>
                      {d.goals[id].map((g) => (
                        <div key={g} className="list-item" style={{ padding: '8px 0' }}>
                          <span className="grow">{g}</span>
                          <button className="icon-btn" onClick={() => set('goals', { ...d.goals, [id]: d.goals[id].filter((x) => x !== g) })} aria-label={`הסרת ${g}`}><X size={16} /></button>
                        </div>
                      ))}
                      <form className="row" style={{ flexWrap: 'nowrap', marginTop: 6 }} onSubmit={(e) => { e.preventDefault(); addGoal(id, goalInput[id]); }}>
                        <input className="input" value={goalInput[id]} placeholder="יעד חדש…" aria-label={`יעד חדש ל${areaName(id)}`}
                          onChange={(e) => setGoalInput({ ...goalInput, [id]: e.target.value })} />
                        <button className="btn" type="submit" disabled={!goalInput[id].trim()}><Plus size={16} />הוספה</button>
                      </form>
                      <div className="suggest">
                        {GOAL_SUGGEST[id].filter((s) => !d.goals[id].includes(s)).map((s) => <button key={s} type="button" onClick={() => addGoal(id, s)}>+ {s}</button>)}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <h1>אילו הרגלים יבנו את השנה?</h1>
              <p className="lead">הרגלים קטנים ועקביים הם המנוע של היעדים. עדיף מעט ואמיתי.</p>
              <div className="grid g2">
                {[...HABIT_SUGGEST, ...d.habits.filter((h) => !HABIT_SUGGEST.some((s) => s.name === h.name))].map((h) => {
                  const on = d.habits.some((x) => x.name === h.name);
                  return (
                    <button key={h.name} type="button" className="pick" aria-pressed={on} onClick={() => toggleHabit(h)}>
                      <Tick on={on} onClick={() => undefined} label={h.name} />
                      <span>
                        <b style={{ fontWeight: 500 }}>{h.name}</b>
                        <span className="tiny muted" style={{ display: 'block' }}>
                          {h.frequency === 'daily' ? (h.days.length === 7 ? 'כל יום' : h.days.map((x) => WEEKDAYS[x]).join(', ')) : `${h.weeklyTarget} פעמים בשבוע`}
                          {h.description ? ` · ${h.description}` : ''}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="area-block" style={{ marginTop: 16 }}>
                <b>הרגל משלך</b>
                <form className="row" style={{ marginTop: 10, alignItems: 'flex-end' }} onSubmit={(e) => { e.preventDefault(); addCustomHabit(); }}>
                  <Field label="שם" htmlFor="ch-name"><input id="ch-name" className="input" value={customHabit.name} onChange={(e) => setCustomHabit({ ...customHabit, name: e.target.value })} /></Field>
                  <Field label="תדירות" htmlFor="ch-f">
                    <select id="ch-f" className="select" value={customHabit.frequency} onChange={(e) => setCustomHabit({ ...customHabit, frequency: e.target.value as 'daily' | 'weekly' })}>
                      <option value="daily">כל יום</option><option value="weekly">X פעמים בשבוע</option>
                    </select>
                  </Field>
                  {customHabit.frequency === 'weekly' && (
                    <Field label="פעמים" htmlFor="ch-t"><input id="ch-t" className="input" type="number" min={1} max={7} style={{ width: 90 }} value={customHabit.weeklyTarget} onChange={(e) => setCustomHabit({ ...customHabit, weeklyTarget: e.target.value })} /></Field>
                  )}
                  <button className="btn" type="submit" disabled={!customHabit.name.trim()}><Plus size={16} />הוספה</button>
                </form>
              </div>
            </>
          )}

          {step === 4 && (
            <>
              <h1>שני מספרים שמכוונים את השנה</h1>
              <p className="lead">יעדים מדידים הופכים לכוונה ממשית. אפשר לעדכן אותם בכל רגע.</p>
              <div className="form-grid">
                <div className="area-block a-finance">
                  <Field label="יעד חיסכון והשקעה שנתי (₪)" htmlFor="ob-sv" hint="הסכום להפרשה השנה לחיסכון והשקעות. אפשר 0.">
                    <input id="ob-sv" className="input num" inputMode="numeric" value={d.savings} placeholder="לדוגמה 40,000" onChange={(e) => set('savings', e.target.value)} />
                  </Field>
                  <div className="suggest">{['12000', '24000', '40000', '60000'].map((v) => <button key={v} type="button" onClick={() => set('savings', v)}>₪{Number(v).toLocaleString('he-IL')}</button>)}</div>
                </div>
                <div className="area-block a-personal">
                  <Field label="כמה ספרים לקרוא השנה?" htmlFor="ob-bk" hint="ספר בחודש = 12">
                    <input id="ob-bk" className="input num" type="number" min={1} max={500} value={d.books} placeholder="12" onChange={(e) => set('books', e.target.value)} />
                  </Field>
                  <div className="suggest">{['6', '12', '24'].map((v) => <button key={v} type="button" onClick={() => set('books', v)}>{v} ספרים</button>)}</div>
                </div>
              </div>
            </>
          )}

          {step === 5 && (
            <>
              <h1>משהו שיזכיר לך למה</h1>
              <p className="lead">משפט אישי אחד או יותר יופיע במסך הראשי – בכל יום משפט אחר.</p>
              <div className="stack" style={{ gap: 8 }}>
                {d.quotes.map((q) => (
                  <div key={q} className="list-item" style={{ padding: '8px 0' }}>
                    <span className="grow">{q}</span>
                    <button className="icon-btn" onClick={() => set('quotes', d.quotes.filter((x) => x !== q))} aria-label="הסרה"><X size={16} /></button>
                  </div>
                ))}
                <form className="row" style={{ flexWrap: 'nowrap' }} onSubmit={(e) => { e.preventDefault(); addQuote(quoteInput); }}>
                  <input className="input" value={quoteInput} placeholder="משפט משלך…" aria-label="משפט אישי" onChange={(e) => setQuoteInput(e.target.value)} />
                  <button className="btn" type="submit" disabled={!quoteInput.trim()}><Plus size={16} />הוספה</button>
                </form>
                <div className="suggest">{QUOTE_SUGGEST.filter((q) => !d.quotes.includes(q)).map((q) => <button key={q} type="button" onClick={() => addQuote(q)}>+ {q}</button>)}</div>
              </div>

              <div className="area-block" style={{ marginTop: 22 }}>
                <label className="check" style={{ alignItems: 'flex-start' }}>
                  <input type="checkbox" checked={d.ack} onChange={(e) => set('ack', e.target.checked)} style={{ marginTop: 4 }} />
                  <span>
                    <b>הבנתי שהנתונים נשמרים בדפדפן הזה בלבד.</b>
                    <span className="small muted" style={{ display: 'block' }}>אין שרת ואין סנכרון בין מכשירים. כדי לא לאבד מידע מומלץ לייצא גיבוי מדי פעם, ממסך ההגדרות.</span>
                  </span>
                </label>
              </div>

              <div className="card" style={{ marginTop: 22, background: 'var(--sage-softer)' }}>
                <div className="row" style={{ marginBottom: 8 }}><Sparkles size={18} style={{ color: 'var(--brand)' }} /><b>התוכנית שלך ל-{d.year}</b></div>
                <div className="row small muted" style={{ gap: 16 }}>
                  <span>{AREA_IDS.reduce((s, id) => s + d.goals[id].length, 0)} יעדים</span>
                  <span>{d.habits.length} הרגלים</span>
                  <span>יעד חיסכון ₪{Math.round(toNum(d.savings || '0') || 0).toLocaleString('he-IL')}</span>
                  <span>{d.books || 0} ספרים</span>
                </div>
              </div>
            </>
          )}

          {errors.length > 0 && (
            <div className="banner warn" role="alert" style={{ marginTop: 20 }}>
              <X size={18} />
              <div>{errors.map((e) => <div key={e}>{e}</div>)}</div>
            </div>
          )}

          <div className="ob-foot">
            <button className="btn ghost" onClick={() => (step === 0 ? onBack() : (setStep(step - 1), setErrors([])))}>
              <ArrowRight size={16} />{step === 0 ? 'חזרה' : 'הקודם'}
            </button>
            <span className="spacer" />
            <button className="btn primary lg" onClick={next}>
              {step === STEPS.length - 1 ? <>יוצאים לדרך <Sparkles size={18} /></> : <>המשך <ArrowLeft size={18} /></>}
            </button>
          </div>
        </main>
      </div>
    </div>
  );
}
