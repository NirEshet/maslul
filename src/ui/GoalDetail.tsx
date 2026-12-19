import { useState } from 'react';
import { Plus, Trash2, Pencil, Flag } from 'lucide-react';
import type { Goal, GoalStatus, Task } from '../domain/models';
import { GOAL_STATUS, areaLabel } from '../domain/labels';
import { fmtDate, focusMonth, isValidISO } from '../logic/dates';
import { goalProgress } from '../logic/progress';
import { deleteGoal, patchGoal, toggleMilestone } from '../logic/actions';
import { uid } from '../logic/ids';
import { useStore } from '../state/store';
import { useFeedback } from './feedback';
import { Badge, EmptyState, ProgressBar, Tick } from './kit';
import { Modal } from './Modal';
import { GoalForm } from './forms/GoalForm';
import { TaskForm } from './forms/TaskForm';
import { TaskRow } from './TaskRow';

function HistoryChart({ goal }: { goal: Goal }) {
  const pts = goal.progressHistory;
  if (pts.length < 1) return <p className="small muted">עדיין אין היסטוריה. היא תיווצר אוטומטית כשההתקדמות תשתנה.</p>;
  const w = 100, h = 36;
  const xs = (i: number) => (pts.length === 1 ? w / 2 : (i / (pts.length - 1)) * w);
  const ys = (v: number) => h - (v / 100) * h;
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${xs(i)},${ys(p.value)}`).join(' ');
  return (
    <div className="stack" style={{ gap: 8 }}>
      <svg viewBox={`-2 -2 ${w + 4} ${h + 4}`} preserveAspectRatio="none" style={{ width: '100%', height: 72, transform: 'scaleX(-1)' }} aria-label="גרף היסטוריית התקדמות" role="img">
        <path d={d} fill="none" stroke="var(--sage)" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
        {pts.map((p, i) => <circle key={i} cx={xs(i)} cy={ys(p.value)} r={1.4} fill="var(--sage)" />)}
      </svg>
      <div className="row tiny muted" style={{ gap: 14 }}>
        {pts.slice(-6).reverse().map((p) => <span key={p.date} className="num">{fmtDate(p.date)}: <b style={{ color: 'var(--ink)' }}>{p.value}%</b></span>)}
      </div>
    </div>
  );
}

export function GoalDetail({ goalId, onClose }: { goalId: string; onClose: () => void }) {
  const { data, commit } = useStore();
  const { toast, confirm } = useFeedback();
  const goal = data.goals.find((g) => g.id === goalId);
  const [editing, setEditing] = useState(false);
  const [taskForm, setTaskForm] = useState<Task | 'new' | null>(null);
  const [msTitle, setMsTitle] = useState('');
  const [msDate, setMsDate] = useState('');
  const [msErr, setMsErr] = useState('');

  if (!goal) return null;
  const progress = goalProgress(goal, data.tasks);
  const tasks = data.tasks.filter((t) => t.goalId === goal.id).sort((a, b) => a.month - b.month || a.order - b.order);

  const addMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!msTitle.trim()) { setMsErr('יש להזין שם לאבן הדרך'); return; }
    if (msDate && !isValidISO(msDate)) { setMsErr('תאריך לא תקין'); return; }
    commit((d) => patchGoal(d, goal.id, { milestones: [...goal.milestones, { id: uid(), title: msTitle.trim(), dueDate: msDate || undefined, done: false }] }));
    setMsTitle(''); setMsDate(''); setMsErr('');
    toast('אבן הדרך נוספה');
  };

  const removeMilestone = async (id: string, title: string) => {
    if (await confirm({ title: 'למחוק את אבן הדרך?', body: `"${title}" תימחק מהיעד.`, confirmLabel: 'מחיקה', danger: true })) {
      commit((d) => patchGoal(d, goal.id, { milestones: goal.milestones.filter((m) => m.id !== id) }));
    }
  };

  const remove = async () => {
    const ok = await confirm({
      title: 'למחוק את היעד?',
      body: <>היעד "{goal.title}" ואבני הדרך שלו יימחקו. {tasks.length > 0 && `${tasks.length} משימות מקושרות יישארו בחודשים שלהן ללא שיוך.`}</>,
      confirmLabel: 'מחיקת היעד', danger: true,
    });
    if (ok) { commit((d) => deleteGoal(d, goal.id)); toast('היעד נמחק'); onClose(); }
  };

  return (
    <>
      <Modal
        size="lg"
        title={goal.title}
        onClose={onClose}
        footer={
          <>
            <button className="btn" onClick={() => setEditing(true)}><Pencil size={16} />עריכת יעד</button>
            <span className="spacer" />
            <button className="btn danger" onClick={remove}><Trash2 size={16} />מחיקה</button>
          </>
        }
      >
        <div className="stack" style={{ gap: 20 }}>
          <div className="row">
            <Badge kind="area">{areaLabel(goal.area)}</Badge>
            {goal.targetDate && <span className="small muted num">תאריך יעד: {fmtDate(goal.targetDate)}</span>}
          </div>
          {goal.description && <p>{goal.description}</p>}

          <div className="card" style={{ padding: 16 }}>
            <div className="row between" style={{ marginBottom: 10 }}>
              <div>
                <div className="kpi num">{progress}%</div>
                <div className="kpi-label">{goal.progressMode === 'auto' ? 'מחושב לפי אבני דרך ומשימות' : 'עדכון ידני'}</div>
              </div>
              <label className="field" style={{ minWidth: 150 }}>
                <span className="tiny muted">סטטוס</span>
                <select className="select" value={goal.status} onChange={(e) => { commit((d) => patchGoal(d, goal.id, { status: e.target.value as GoalStatus })); toast('הסטטוס עודכן'); }}>
                  {Object.entries(GOAL_STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                </select>
              </label>
            </div>
            <ProgressBar value={progress} lg label="התקדמות היעד" />
            {goal.progressMode === 'manual' && goal.status !== 'completed' && (
              <div className="field" style={{ marginTop: 14 }}>
                <label htmlFor="gd-pct" className="small">עדכון התקדמות</label>
                <input id="gd-pct" type="range" min={0} max={100} step={5} value={goal.manualProgress}
                  onChange={(e) => commit((d) => patchGoal(d, goal.id, { manualProgress: Number(e.target.value), status: goal.status === 'not_started' ? 'in_progress' : goal.status }))}
                  style={{ accentColor: 'var(--sage)' }} />
              </div>
            )}
          </div>

          <section>
            <h3 style={{ marginBottom: 6 }}>אבני דרך</h3>
            {goal.milestones.length === 0 && <p className="small muted">אין עדיין אבני דרך.</p>}
            <div className="list">
              {goal.milestones.map((m) => (
                <div key={m.id} className={`list-item ${m.done ? 'done' : ''}`}>
                  <Tick round on={m.done} onClick={() => commit((d) => toggleMilestone(d, goal.id, m.id))} label={`אבן דרך ${m.title}`} />
                  <div className="grow">
                    <div className="title">{m.title}</div>
                    {m.dueDate && <div className="meta num">{fmtDate(m.dueDate)}</div>}
                  </div>
                  <button className="icon-btn" onClick={() => removeMilestone(m.id, m.title)} aria-label={`מחיקת ${m.title}`}><Trash2 size={16} /></button>
                </div>
              ))}
            </div>
            <form className="row" onSubmit={addMilestone} style={{ marginTop: 8, alignItems: 'flex-start' }} noValidate>
              <input className="input" style={{ flex: '2 1 180px' }} placeholder="אבן דרך חדשה" value={msTitle} onChange={(e) => { setMsTitle(e.target.value); setMsErr(''); }} aria-label="שם אבן דרך" />
              <input className="input" style={{ flex: '1 1 140px' }} type="date" value={msDate} onChange={(e) => setMsDate(e.target.value)} aria-label="תאריך אבן דרך" />
              <button className="btn" type="submit"><Flag size={16} />הוספה</button>
            </form>
            {msErr && <p className="tiny" style={{ color: 'var(--st-warn)', marginTop: 4 }}>{msErr}</p>}
          </section>

          <section>
            <div className="row between" style={{ marginBottom: 6 }}>
              <h3>משימות מקושרות</h3>
              <button className="btn sm" onClick={() => setTaskForm('new')}><Plus size={16} />משימה</button>
            </div>
            {tasks.length === 0
              ? <EmptyState icon={<Flag size={20} />} title="אין משימות מקושרות" text="אפשר לפרק את היעד למשימות בחודשים השונים." />
              : <div className="list">{tasks.map((t) => <TaskRow key={t.id} task={t} onEdit={setTaskForm} showMonth showGoal={false} />)}</div>}
          </section>

          {goal.notes && (
            <section>
              <h3 style={{ marginBottom: 6 }}>הערות</h3>
              <p className="small" style={{ whiteSpace: 'pre-wrap' }}>{goal.notes}</p>
            </section>
          )}

          <section>
            <h3 style={{ marginBottom: 8 }}>היסטוריית התקדמות</h3>
            <HistoryChart goal={goal} />
          </section>
        </div>
      </Modal>
      {editing && <GoalForm goal={goal} onClose={() => setEditing(false)} />}
      {taskForm && (
        <TaskForm
          task={taskForm === 'new' ? undefined : taskForm}
          defaults={{ goalId: goal.id, month: focusMonth() as Task['month'] }}
          onClose={() => setTaskForm(null)}
        />
      )}
    </>
  );
}

