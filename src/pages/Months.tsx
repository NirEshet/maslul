import { CalendarDays } from 'lucide-react';
import type { MonthNumber } from '../domain/models';
import { MONTH_NAMES, PLAN_YEAR } from '../domain/labels';
import { focusMonth, monthEnd, monthStart, overlaps, todayISO } from '../logic/dates';
import { monthProgress } from '../logic/progress';
import { getMonthPlan } from '../logic/actions';
import { useStore } from '../state/store';
import { Link } from '../state/router';
import { Badge, ProgressBar } from '../ui/kit';

export function Months() {
  const { data } = useStore();
  const current = todayISO().startsWith(String(PLAN_YEAR)) ? focusMonth() : 0;

  return (
    <>
      <div className="page-head">
        <div className="page-title">
          <span className="page-icon"><CalendarDays size={24} strokeWidth={1.8} /></span>
          <div>
          <h1>תכנון חודשי</h1>
          <p>12 חודשים של {PLAN_YEAR}. כל חודש עם משימות, מטרות, אבני דרך ואירועים.</p>
          </div>
        </div>
      </div>
      <div className="grid g3">
        {MONTH_NAMES.map((name, i) => {
          const m = (i + 1) as MonthNumber;
          const p = monthProgress(data.tasks, m);
          const plan = getMonthPlan(data, m);
          const s = monthStart(m), e = monthEnd(m);
          const events = data.events.filter((ev) => ev.status !== 'cancelled' && overlaps(ev.startDate, ev.endDate, s, e));
          const ms = data.goals.flatMap((g) => g.milestones).filter((x) => x.dueDate && x.dueDate >= s && x.dueDate <= e);
          return (
            <Link key={name} to={{ page: 'month', month: m }} className={`card hoverable tile month-tile ${current === m ? 'current' : ''}`}>
              <div className="row between" style={{ marginBottom: 12 }}>
                <h2 style={{ fontSize: 18 }}>{name}</h2>
                {current === m ? <Badge kind="area">החודש</Badge> : <CalendarDays size={18} className="faint" />}
              </div>
              <div className="row between small" style={{ marginBottom: 6 }}>
                <span className="muted">{p.done}/{p.total} משימות</span>
                <span className="num">{p.pct}%</span>
              </div>
              <ProgressBar value={p.pct} label={`ביצוע ${name}`} />
              <div className="meta" style={{ marginTop: 12 }}>
                {plan.focus.length > 0 && <span>{plan.focus.length} מטרות</span>}
                {ms.length > 0 && <span>· {ms.length} אבני דרך</span>}
                {events.map((ev) => <span key={ev.id}>· {ev.name}{ev.tentative ? ' (לא ודאי)' : ''}</span>)}
                {!plan.focus.length && !ms.length && !events.length && !p.total && <span className="faint">עדיין לא תוכנן</span>}
              </div>
            </Link>
          );
        })}
      </div>
    </>
  );
}
