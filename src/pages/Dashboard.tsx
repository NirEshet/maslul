import { useMemo, useState } from 'react';
import { ArrowLeft, CalendarCheck, Flame, Quote, RefreshCw, Target, Plane } from 'lucide-react';
import { AREAS, PLAN_YEAR, countLabel, monthName } from '../domain/labels';
import type { MonthNumber, Task } from '../domain/models';
import { daysBetween, fmtDate, fmtLong, focusMonth, monthEnd, monthStart, overlaps, todayISO, yearElapsedPct } from '../logic/dates';
import { areaSummary, goalProgress, monthProgress, upcomingTasks, yearProgress } from '../logic/progress';
import { streak } from '../logic/habits';
import { useStore } from '../state/store';
import { Link } from '../state/router';
import { Badge, EmptyState, ProgressBar, Ring } from '../ui/kit';
import { TaskRow } from '../ui/TaskRow';
import { TaskForm } from '../ui/forms/TaskForm';
import { GoalDetail } from '../ui/GoalDetail';
import { AREA_ICON, YearLandscape, areaClass } from '../ui/art';

function greeting() {
  const h = new Date().getHours();
  if (h < 5) return 'לילה טוב';
  if (h < 12) return 'בוקר טוב';
  if (h < 17) return 'צהריים טובים';
  if (h < 21) return 'ערב טוב';
  return 'לילה טוב';
}

export function Dashboard() {
  const { data } = useStore();
  const today = todayISO();
  const [quoteShift, setQuoteShift] = useState(0);
  const [editTask, setEditTask] = useState<Task | null>(null);
  const [goalId, setGoalId] = useState<string | null>(null);

  const yp = yearProgress(data);
  const elapsed = yearElapsedPct(today);
  const fm = focusMonth(today) as MonthNumber;
  const mp = monthProgress(data.tasks, fm);
  const beforeYear = today < `${PLAN_YEAR}-01-01`;
  // לפני תחילת השנה מציגים את המשימות של השבועיים הראשונים של שנת התכנון
  const upcoming = upcomingTasks(data.tasks, beforeYear ? `${PLAN_YEAR}-01-01` : today).slice(0, 6);
  const inProgress = data.goals.filter((g) => g.status === 'in_progress');
  const daysToStart = daysBetween(today, `${PLAN_YEAR}-01-01`);
  const daysLeft = daysBetween(today, `${PLAN_YEAR}-12-31`);

  const quotes = data.profile.quotes.filter((q) => q.trim());
  const dayIndex = Math.floor(new Date(today).getTime() / 86400000);
  const quote = quotes.length ? quotes[(dayIndex + quoteShift) % quotes.length] : '';

  const monthEvents = useMemo(() => {
    const s = monthStart(fm), e = monthEnd(fm);
    return data.events.filter((ev) => ev.status !== 'cancelled' && overlaps(ev.startDate, ev.endDate, s, e));
  }, [data.events, fm]);
  const nextEvent = data.events
    .filter((e) => e.status !== 'cancelled' && e.endDate >= today)
    .sort((a, b) => (a.startDate < b.startDate ? -1 : 1))[0];
  const bestStreak = data.habits.reduce((best, h) => {
    const s = streak(h, today);
    return s > best.n ? { n: s, name: h.name } : best;
  }, { n: 0, name: '' });

  const pace = beforeYear ? `השנה מתחילה בעוד ${daysToStart} ימים`
    : elapsed >= 100 ? 'השנה הסתיימה'
    : yp >= elapsed ? 'בקצב טוב – הדגל לפני השמש' : `פער של ${elapsed - yp} נק׳ מהקצב`;

  return (
    <>
      <section className="hero" aria-label="תמונת מצב שנתית">
        <div className="hero-bg" aria-hidden="true"><YearLandscape variant="wide" elapsed={elapsed} progress={yp} /></div>
        <div className="hero-art"><YearLandscape variant="banner" elapsed={elapsed} progress={yp} /></div>
        <div className="hero-text">
          <div>
            <div className="date">{fmtLong(new Date())}</div>
            <h1 style={{ marginTop: 6 }}>{greeting()}{data.profile.name ? `, ${data.profile.name}` : ''}</h1>
          </div>
          <div className="hero-stat">
            <b className="num">{yp}%</b>
            <span>מהיעדים של {PLAN_YEAR} כבר בדרך להגשמה</span>
          </div>
          <div className="hero-chips">
            <span className="hero-chip"><i style={{ background: '#f6bd5c' }} />חלף {elapsed}% מהשנה</span>
            <span className="hero-chip"><i style={{ background: '#fbf7ea' }} />{pace}</span>
            {!beforeYear && daysLeft > 0 && <span className="hero-chip">{daysLeft} ימים נותרו</span>}
          </div>
          {quote && (
            <div className="hero-quote">
              <Quote size={18} style={{ flex: 'none', marginTop: 3, opacity: .7 }} />
              <span style={{ flex: 1 }}>{quote}</span>
              {quotes.length > 1 && <button className="icon-btn" onClick={() => setQuoteShift((s) => s + 1)} aria-label="משפט אחר"><RefreshCw size={16} /></button>}
            </div>
          )}
        </div>
      </section>

      <div className="grid g4">
        {AREAS.map((a) => {
          const s = areaSummary(data, a.id);
          const Icon = AREA_ICON[a.id];
          return (
            <Link key={a.id} to={{ page: 'goals' }} className={`card hoverable tile area-card ${areaClass(a.id)}`} aria-label={`${a.label}: ${s.progress}%`}>
              <div className="row between" style={{ flexWrap: 'nowrap', alignItems: 'flex-start' }}>
                <span className="icon-tile"><Icon size={21} strokeWidth={1.9} /></span>
                <Ring value={s.progress} size={54} />
              </div>
              <div>
                <div style={{ fontWeight: 600, fontFamily: 'var(--font-display)', fontSize: 17 }}>{a.short}</div>
                <div className="tiny muted" style={{ minHeight: 40 }}>{a.label}</div>
              </div>
              <div className="tiny muted">{countLabel(s.total, 'יעד', 'יעדים')} · {s.completed} הושלמו</div>
            </Link>
          );
        })}
      </div>

      <div className="grid g3 section">
        <div className="card row" style={{ flexWrap: 'nowrap', gap: 14 }}>
          <span className="icon-tile"><CalendarCheck size={21} /></span>
          <div><div className="kpi num">{mp.done}/{mp.total}</div><div className="kpi-label">משימות הושלמו ב{monthName(fm)}</div></div>
        </div>
        <Link to={{ page: 'habits' }} className="card hoverable tile row" style={{ flexWrap: 'nowrap', gap: 14 }}>
          <span className="icon-tile" style={{ background: 'var(--sun-soft)', color: 'var(--st-hold)' }}><Flame size={21} /></span>
          <div><div className="kpi num">{bestStreak.n}</div><div className="kpi-label">{bestStreak.n ? `הרצף הארוך: ${bestStreak.name}` : 'רצף הרגלים – מתחילים היום'}</div></div>
        </Link>
        <Link to={{ page: 'events' }} className="card hoverable tile row a-personal" style={{ flexWrap: 'nowrap', gap: 14 }}>
          <span className="icon-tile"><Plane size={21} /></span>
          <div>
            {nextEvent ? (
              <>
                <div style={{ fontWeight: 600 }}>{nextEvent.name} {nextEvent.tentative && <Badge kind="outline">לא ודאי</Badge>}</div>
                <div className="kpi-label num">{nextEvent.startDate <= today ? 'עכשיו' : `בעוד ${daysBetween(today, nextEvent.startDate)} ימים · ${fmtDate(nextEvent.startDate)}`}</div>
              </>
            ) : <><div style={{ fontWeight: 600 }}>אין אירוע קרוב</div><div className="kpi-label">הוספת נסיעה או חוויה</div></>}
          </div>
        </Link>
      </div>

      <div className="grid g2 section">
        <section className="card">
          <div className="card-head">
            <h2>{beforeYear ? 'משימות לפתיחת השנה' : 'משימות קרובות'}</h2>
            <Link to={{ page: 'month', month: fm }} className="small row" style={{ gap: 4 }}>לחודש {monthName(fm)} <ArrowLeft size={14} /></Link>
          </div>
          {upcoming.length === 0
            ? <EmptyState icon={<CalendarCheck size={22} />} title="השבועיים הקרובים פנויים" text="משימות עם תאריך יעד יופיעו כאן." />
            : <div className="list">{upcoming.map((t) => <TaskRow key={t.id} task={t} onEdit={setEditTask} />)}</div>}
        </section>

        <section className="card">
          <div className="card-head">
            <h2>יעדים בתהליך</h2>
            <Link to={{ page: 'goals' }} className="small row" style={{ gap: 4 }}>כל היעדים <ArrowLeft size={14} /></Link>
          </div>
          {inProgress.length === 0
            ? <EmptyState icon={<Target size={22} />} title="עוד אין יעדים בתהליך" text="סימון אבן דרך או משימה ראשונה מעביר יעד לתהליך." />
            : (
              <div className="list">
                {inProgress.map((g) => {
                  const p = goalProgress(g, data.tasks);
                  const Icon = AREA_ICON[g.area];
                  return (
                    <button key={g.id} className={`list-item plain-btn ${areaClass(g.area)}`} style={{ borderBottom: '1px solid var(--line)' }} onClick={() => setGoalId(g.id)}>
                      <span className="icon-tile sm"><Icon size={16} /></span>
                      <div className="grow stack" style={{ gap: 6 }}>
                        <div className="row between"><span className="title">{g.title}</span><span className="small num">{p}%</span></div>
                        <ProgressBar value={p} label={g.title} />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
        </section>
      </div>

      <section className="card section">
        <div className="card-head">
          <h2>{monthName(fm)} {PLAN_YEAR}</h2>
          <Link to={{ page: 'month', month: fm }} className="btn sm">פתיחת החודש</Link>
        </div>
        <div className="grid g2" style={{ alignItems: 'center' }}>
          <div className="row" style={{ flexWrap: 'nowrap', gap: 18 }}>
            <Ring value={mp.pct} size={92} />
            <div>
              <div style={{ fontWeight: 600 }}>מדד ביצוע חודשי</div>
              <div className="small muted">{mp.done} מתוך {mp.total} משימות הושלמו</div>
            </div>
          </div>
          <div className="stack" style={{ gap: 6 }}>
            <span className="kpi-label">אירועים בחודש</span>
            {monthEvents.length === 0 ? <span className="small muted">אין אירועים</span> : monthEvents.map((e) => (
              <div key={e.id} className="row small" style={{ gap: 6 }}>
                <span style={{ fontWeight: 500 }}>{e.name}</span>
                <span className="muted num">{fmtDate(e.startDate)}</span>
                {e.tentative && <Badge kind="outline">לא ודאי</Badge>}
              </div>
            ))}
          </div>
        </div>
      </section>

      {editTask && <TaskForm task={editTask} onClose={() => setEditTask(null)} />}
      {goalId && <GoalDetail goalId={goalId} onClose={() => setGoalId(null)} />}
    </>
  );
}
