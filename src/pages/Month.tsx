import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, LayoutList, CalendarDays, Plus, Trash2, ListChecks, Target } from 'lucide-react';
import type { MonthNumber, Task, TaskStatus } from '../domain/models';
import { PLAN_YEAR, TASK_STATUS, WEEKDAYS_SHORT, monthName, EVENT_STATUS } from '../domain/labels';
import { fmtDate, fromISO, monthEnd, monthGrid, monthStart, overlaps, todayISO } from '../logic/dates';
import { monthProgress } from '../logic/progress';
import { getMonthPlan, patchGoal, saveMonthPlan } from '../logic/actions';
import { uid } from '../logic/ids';
import { useStore } from '../state/store';
import { Link } from '../state/router';
import { useFeedback } from '../ui/feedback';
import { Badge, EmptyState, ProgressBar, SearchBox, Segmented, Tick } from '../ui/kit';
import { TaskRow } from '../ui/TaskRow';
import { TaskForm } from '../ui/forms/TaskForm';
import { GoalDetail } from '../ui/GoalDetail';

export function Month({ month }: { month: number }) {
  const m = month as MonthNumber;
  const { data, commit } = useStore();
  const { toast, confirm } = useFeedback();
  const [view, setView] = useState<'list' | 'calendar'>('list');
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<TaskStatus | 'all'>('all');
  const [form, setForm] = useState<{ task?: Task; dueDate?: string } | null>(null);
  const [focusText, setFocusText] = useState('');
  const [goalId, setGoalId] = useState<string | null>(null);

  const plan = getMonthPlan(data, m);
  const progress = monthProgress(data.tasks, m);
  const s = monthStart(m), e = monthEnd(m);
  const today = todayISO();

  const allTasks = useMemo(() => data.tasks.filter((t) => t.month === m).sort((a, b) => a.order - b.order), [data.tasks, m]);
  const term = q.trim().toLowerCase();
  const tasks = allTasks.filter((t) => (status === 'all' || t.status === status) && (!term || `${t.title} ${t.description}`.toLowerCase().includes(term)));
  const filtering = status !== 'all' || !!term;

  const milestones = data.goals.flatMap((g) => g.milestones.filter((x) => x.dueDate && x.dueDate >= s && x.dueDate <= e).map((x) => ({ ...x, goal: g })))
    .sort((a, b) => (a.dueDate! < b.dueDate! ? -1 : 1));
  const events = data.events.filter((ev) => overlaps(ev.startDate, ev.endDate, s, e)).sort((a, b) => (a.startDate < b.startDate ? -1 : 1));

  const addFocus = (ev: React.FormEvent) => {
    ev.preventDefault();
    const t = focusText.trim();
    if (!t) return;
    commit((d) => saveMonthPlan(d, { ...plan, focus: [...plan.focus, { id: uid(), text: t, done: false }] }));
    setFocusText('');
  };
  const removeFocus = async (id: string, text: string) => {
    if (await confirm({ title: 'למחוק את המטרה?', body: `"${text}" תוסר מהחודש.`, confirmLabel: 'מחיקה', danger: true })) {
      commit((d) => saveMonthPlan(d, { ...plan, focus: plan.focus.filter((f) => f.id !== id) }));
      toast('המטרה הוסרה');
    }
  };

  const prev = m > 1 ? m - 1 : null;
  const next = m < 12 ? m + 1 : null;

  return (
    <>
      <div className="page-head">
        <div>
          <div className="row" style={{ gap: 4 }}>
            <Link to={{ page: 'months' }} className="small">תכנון חודשי</Link>
            <span className="faint small">/</span>
          </div>
          <div className="row" style={{ gap: 6, marginTop: 4 }}>
            {prev ? <Link to={{ page: 'month', month: prev }} className="icon-btn" aria-label={`ל${monthName(prev)}`}><ChevronRight size={20} /></Link> : <span className="icon-btn" aria-hidden />}
            <h1>{monthName(m)} {PLAN_YEAR}</h1>
            {next ? <Link to={{ page: 'month', month: next }} className="icon-btn" aria-label={`ל${monthName(next)}`}><ChevronLeft size={20} /></Link> : <span className="icon-btn" aria-hidden />}
          </div>
        </div>
        <div className="page-actions">
          <Segmented label="תצוגה" value={view} onChange={setView} options={[
            { value: 'list', label: <><LayoutList size={16} />רשימה</> },
            { value: 'calendar', label: <><CalendarDays size={16} />לוח חודשי</> },
          ]} />
          <button className="btn primary" onClick={() => setForm({})}><Plus size={18} />משימה</button>
        </div>
      </div>

      <section className="card" style={{ marginBottom: 16 }}>
        <div className="row between" style={{ marginBottom: 8 }}>
          <span className="small muted">מדד ביצוע חודשי</span>
          <span className="num"><b>{progress.pct}%</b> <span className="small muted">· {progress.done} מתוך {progress.total} משימות</span></span>
        </div>
        <ProgressBar value={progress.pct} lg label="מדד ביצוע חודשי" />
      </section>

      {view === 'calendar' ? (
        <CalendarView month={m} tasks={allTasks} today={today}
          onDay={(d) => setForm({ dueDate: d })} onTask={(t) => setForm({ task: t })}
          events={events} milestones={milestones} />
      ) : (
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))', alignItems: 'start' }}>
          <section className="card" style={{ gridColumn: '1 / -1' }}>
            <div className="card-head"><h2>משימות</h2><span className="small muted">{allTasks.length} משימות</span></div>
            {allTasks.length > 0 && (
              <div className="toolbar">
                <SearchBox value={q} onChange={setQ} placeholder="חיפוש משימה…" />
                <select className="select" value={status} onChange={(ev) => setStatus(ev.target.value as TaskStatus | 'all')} aria-label="סינון לפי סטטוס">
                  <option value="all">כל הסטטוסים</option>
                  {Object.entries(TASK_STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                </select>
              </div>
            )}
            {allTasks.length === 0 ? (
              <EmptyState icon={<ListChecks size={20} />} title="אין משימות בחודש הזה" text="אפשר להוסיף משימה ולשייך אותה ליעד שנתי."
                action={<button className="btn primary" onClick={() => setForm({})}><Plus size={16} />משימה ראשונה</button>} />
            ) : tasks.length === 0 ? (
              <p className="small muted">לא נמצאו משימות תואמות.</p>
            ) : (
              <div className="list">
                {tasks.map((t, i) => (
                  <TaskRow key={t.id} task={t} onEdit={(x) => setForm({ task: x })}
                    reorder={filtering ? undefined : { first: i === 0, last: i === tasks.length - 1 }} />
                ))}
              </div>
            )}
          </section>

          <section className="card">
            <div className="card-head"><h2>מטרות החודש</h2></div>
            {plan.focus.length === 0 && <p className="small muted" style={{ marginBottom: 8 }}>מה הדבר החשוב ביותר להשיג החודש?</p>}
            <div className="list">
              {plan.focus.map((f) => (
                <div key={f.id} className={`list-item ${f.done ? 'done' : ''}`}>
                  <Tick round on={f.done} label={f.text}
                    onClick={() => commit((d) => saveMonthPlan(d, { ...plan, focus: plan.focus.map((x) => (x.id === f.id ? { ...x, done: !x.done } : x)) }))} />
                  <div className="grow title">{f.text}</div>
                  <button className="icon-btn" onClick={() => removeFocus(f.id, f.text)} aria-label={`מחיקת ${f.text}`}><Trash2 size={16} /></button>
                </div>
              ))}
            </div>
            <form className="row" onSubmit={addFocus} style={{ marginTop: 8, flexWrap: 'nowrap' }}>
              <input className="input" value={focusText} onChange={(ev) => setFocusText(ev.target.value)} placeholder="מטרה חדשה לחודש" aria-label="מטרה חדשה לחודש" maxLength={200} />
              <button className="btn" type="submit" disabled={!focusText.trim()}><Plus size={16} />הוספה</button>
            </form>
          </section>

          <section className="card">
            <div className="card-head"><h2>אבני דרך</h2></div>
            {milestones.length === 0 ? <p className="small muted">אין אבני דרך עם תאריך בחודש הזה. מוסיפים אותן מתוך מסך היעד.</p> : (
              <div className="list">
                {milestones.map((x) => (
                  <div key={x.id} className={`list-item ${x.done ? 'done' : ''}`}>
                    <Tick round on={x.done} label={x.title}
                      onClick={() => commit((d) => patchGoal(d, x.goal.id, {
                        milestones: x.goal.milestones.map((mm) => (mm.id === x.id ? { ...mm, done: !mm.done } : mm)),
                        status: x.goal.status === 'not_started' ? 'in_progress' : x.goal.status,
                      }))} />
                    <div className="grow">
                      <div className="title">{x.title}</div>
                      <div className="meta"><span className="num">{fmtDate(x.dueDate)}</span>
                        <button className="btn ghost sm" style={{ minHeight: 24, padding: '0 6px' }} onClick={() => setGoalId(x.goal.id)}><Target size={13} />{x.goal.title}</button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="card">
            <div className="card-head"><h2>אירועים ותאריכים חשובים</h2><Link to={{ page: 'events' }} className="small">ניהול</Link></div>
            {events.length === 0 ? <p className="small muted">אין אירועים בחודש הזה.</p> : (
              <div className="list">
                {events.map((ev) => (
                  <div key={ev.id} className="list-item">
                    <div className="grow">
                      <div className="title">{ev.name}</div>
                      <div className="meta">
                        <span className="num">{fmtDate(ev.startDate)} – {fmtDate(ev.endDate)}</span>
                        {ev.tentative ? <Badge kind="tentative">לא ודאי</Badge> : <Badge kind={ev.status}>{EVENT_STATUS[ev.status]}</Badge>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="card">
            <div className="card-head"><h2>הערות חודשיות</h2></div>
            <textarea className="textarea" rows={6} value={plan.notes} aria-label="הערות חודשיות"
              placeholder="מחשבות, דגשים ותזכורות לחודש…"
              onChange={(ev) => { const v = ev.target.value; commit((d) => saveMonthPlan(d, { ...getMonthPlan(d, m), notes: v })); }} />
            <p className="tiny faint" style={{ marginTop: 6 }}>נשמר אוטומטית</p>
          </section>
        </div>
      )}

      {form && <TaskForm task={form.task} defaults={{ month: m, dueDate: form.dueDate }} onClose={() => setForm(null)} />}
      {goalId && <GoalDetail goalId={goalId} onClose={() => setGoalId(null)} />}
    </>
  );
}

function CalendarView({ month, tasks, today, onDay, onTask, events, milestones }: {
  month: MonthNumber; tasks: Task[]; today: string;
  onDay: (d: string) => void; onTask: (t: Task) => void;
  events: { id: string; name: string; startDate: string; endDate: string; tentative: boolean; status: string }[];
  milestones: { id: string; title: string; dueDate?: string }[];
}) {
  const weeks = monthGrid(month);
  const undated = tasks.filter((t) => !t.dueDate);
  return (
    <>
      <div className="cal" role="grid" aria-label={`לוח ${monthName(month)}`}>
        {WEEKDAYS_SHORT.map((d) => <div key={d} className="cal-dow" role="columnheader">{d}</div>)}
        {weeks.flat().map((d, i) => {
          if (!d) return <div key={`x${i}`} className="cal-day out" />;
          const dayTasks = tasks.filter((t) => t.dueDate === d);
          const dayEvents = events.filter((ev) => ev.status !== 'cancelled' && ev.startDate <= d && ev.endDate >= d);
          const dayMs = milestones.filter((x) => x.dueDate === d);
          return (
            <div key={d} className={`cal-day ${d === today ? 'today' : ''}`} role="gridcell"
              onClick={(e) => { if (e.target === e.currentTarget) onDay(d); }}>
              <button className="cal-num" style={{ background: 'none', border: 0, padding: 0, textAlign: 'start', cursor: 'pointer' }} onClick={() => onDay(d)} aria-label={`הוספת משימה ל-${fmtDate(d)}`}>
                {fromISO(d).getDate()}
              </button>
              {dayEvents.map((ev) => <span key={ev.id} className={`cal-item event ${ev.tentative ? 'tentative' : ''}`} title={ev.name}>{ev.name}</span>)}
              {dayMs.map((x) => <span key={x.id} className="cal-item ms" title={x.title}>◆ {x.title}</span>)}
              {dayTasks.map((t) => (
                <button key={t.id} className={`cal-item ${t.status === 'done' ? 'done' : ''}`} onClick={() => onTask(t)} title={t.title}>{t.title}</button>
              ))}
            </div>
          );
        })}
      </div>
      <div className="row tiny muted" style={{ marginTop: 10, gap: 14 }}>
        <span className="row" style={{ gap: 6 }}><span className="cal-item event" style={{ width: 14, height: 10, padding: 0 }} />אירוע</span>
        <span className="row" style={{ gap: 6 }}><span className="cal-item event tentative" style={{ width: 14, height: 10, padding: 0 }} />אירוע לא ודאי</span>
        <span className="row" style={{ gap: 6 }}><span className="cal-item ms" style={{ width: 14, height: 10, padding: 0 }} />אבן דרך</span>
        <span>לחיצה על יום מוסיפה משימה בתאריך זה</span>
      </div>
      {undated.length > 0 && (
        <section className="card section">
          <div className="card-head"><h2>משימות ללא תאריך</h2></div>
          <div className="list">
            {undated.map((t) => (
              <button key={t.id} className="list-item" onClick={() => onTask(t)} style={{ background: 'none', border: 0, borderBottom: '1px solid var(--line)', width: '100%', textAlign: 'start', cursor: 'pointer' }}>
                <span className="grow title">{t.title}</span>
                <Badge kind={t.status}>{TASK_STATUS[t.status]}</Badge>
              </button>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
