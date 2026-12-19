import { useState } from 'react';
import { Flag, Plus, Target } from 'lucide-react';
import type { GoalStatus, LifeArea } from '../domain/models';
import { AREAS, GOAL_STATUS } from '../domain/labels';
import { fmtDate } from '../logic/dates';
import { areaSummary, goalProgress } from '../logic/progress';
import { useStore } from '../state/store';
import { Badge, Chips, EmptyState, ProgressBar, SearchBox } from '../ui/kit';
import { GoalForm } from '../ui/forms/GoalForm';
import { GoalDetail } from '../ui/GoalDetail';
import { AREA_ICON, areaClass } from '../ui/art';

export function Goals() {
  const { data } = useStore();
  const [q, setQ] = useState('');
  const [area, setArea] = useState<LifeArea | 'all'>('all');
  const [status, setStatus] = useState<GoalStatus | 'all'>('all');
  const [creating, setCreating] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);

  const term = q.trim().toLowerCase();
  const filtered = data.goals.filter((g) =>
    (area === 'all' || g.area === area) &&
    (status === 'all' || g.status === status) &&
    (!term || `${g.title} ${g.description} ${g.notes}`.toLowerCase().includes(term)));

  const areas = AREAS.filter((a) => area === 'all' || a.id === area);

  return (
    <>
      <div className="page-head">
        <div className="page-title">
          <span className="page-icon"><Target size={24} strokeWidth={1.8} /></span>
          <div>
          <h1>יעדים שנתיים</h1>
          <p>{data.goals.length} יעדים בארבעה תחומי חיים</p>
          </div>
        </div>
        <button className="btn primary" onClick={() => setCreating(true)}><Plus size={18} />יעד חדש</button>
      </div>

      <div className="toolbar">
        <SearchBox value={q} onChange={setQ} placeholder="חיפוש יעד…" />
        <select className="select" value={status} onChange={(e) => setStatus(e.target.value as GoalStatus | 'all')} aria-label="סינון לפי סטטוס">
          <option value="all">כל הסטטוסים</option>
          {Object.entries(GOAL_STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
      </div>
      <div style={{ marginBottom: 20 }}>
        <Chips label="סינון לפי תחום" value={area} onChange={setArea}
          options={[{ value: 'all', label: 'כל התחומים' }, ...AREAS.map((a) => ({ value: a.id, label: a.short }))]} />
      </div>

      {data.goals.length === 0 ? (
        <div className="card"><EmptyState icon={<Target size={20} />} title="עדיין אין יעדים" text="כדאי להתחיל ביעד אחד לכל תחום חיים." action={<button className="btn primary" onClick={() => setCreating(true)}><Plus size={16} />יעד חדש</button>} /></div>
      ) : filtered.length === 0 ? (
        <div className="card"><EmptyState icon={<Target size={20} />} title="לא נמצאו יעדים" text="אפשר לשנות את החיפוש או הסינון." /></div>
      ) : (
        <div className="stack" style={{ gap: 28 }}>
          {areas.map((a) => {
            const goals = filtered.filter((g) => g.area === a.id);
            if (!goals.length) return null;
            const s = areaSummary(data, a.id);
            return (
              <section key={a.id} className={areaClass(a.id)}>
                <div className="row between" style={{ marginBottom: 14 }}>
                  <div className="row" style={{ flexWrap: 'nowrap' }}>
                    <span className="icon-tile">{(() => { const I = AREA_ICON[a.id]; return <I size={21} strokeWidth={1.9} />; })()}</span>
                    <h2>{a.label}</h2>
                  </div>
                  <span className="small muted num">{s.progress}% · {s.completed}/{s.total} הושלמו</span>
                </div>
                <div className="grid g2">
                  {goals.map((g) => {
                    const p = goalProgress(g, data.tasks);
                    const msDone = g.milestones.filter((m) => m.done).length;
                    const linked = data.tasks.filter((t) => t.goalId === g.id).length;
                    return (
                      <button key={g.id} className="card hoverable tile" onClick={() => setOpenId(g.id)}>
                        <div className="row between" style={{ alignItems: 'flex-start', flexWrap: 'nowrap', marginBottom: 12 }}>
                          <h3 style={{ fontSize: 16 }}>{g.title}</h3>
                          <Badge kind={g.status}>{GOAL_STATUS[g.status]}</Badge>
                        </div>
                        <div className="row between small" style={{ marginBottom: 6 }}>
                          <span className="muted">התקדמות</span><span className="num">{p}%</span>
                        </div>
                        <ProgressBar value={p} label={g.title} />
                        <div className="meta" style={{ marginTop: 12 }}>
                          {g.milestones.length > 0 && <span className="row" style={{ gap: 4 }}><Flag size={13} />{msDone}/{g.milestones.length} אבני דרך</span>}
                          {linked > 0 && <span>· {linked} משימות</span>}
                          {g.targetDate && <span className="num">· עד {fmtDate(g.targetDate)}</span>}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {creating && <GoalForm onClose={() => setCreating(false)} onSaved={(g) => setOpenId(g.id)} />}
      {openId && <GoalDetail goalId={openId} onClose={() => setOpenId(null)} />}
    </>
  );
}
