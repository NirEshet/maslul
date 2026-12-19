import { useState } from 'react';
import { ArrowDown, ArrowUp, ChevronDown, ChevronUp, Pencil } from 'lucide-react';
import type { Task } from '../domain/models';
import { TASK_STATUS, monthName } from '../domain/labels';
import { fmtDate } from '../logic/dates';
import { isOverdue } from '../logic/progress';
import { moveTask, setTaskStatus, toggleSubtask } from '../logic/actions';
import { useStore } from '../state/store';
import { useFeedback } from './feedback';
import { Badge, Tick } from './kit';

interface Props {
  task: Task;
  onEdit: (t: Task) => void;
  showMonth?: boolean;
  showGoal?: boolean;
  reorder?: { first: boolean; last: boolean };
}

export function TaskRow({ task: t, onEdit, showMonth, showGoal = true, reorder }: Props) {
  const { data, commit } = useStore();
  const { toast } = useFeedback();
  const [open, setOpen] = useState(false);
  const goal = t.goalId ? data.goals.find((g) => g.id === t.goalId) : undefined;
  const done = t.status === 'done';
  const subDone = t.subtasks.filter((s) => s.done).length;

  const toggle = () => {
    const prev = t.status;
    commit((d) => setTaskStatus(d, t.id, done ? 'todo' : 'done'));
    if (!done) toast('המשימה סומנה כהושלמה', { action: { label: 'ביטול', run: () => commit((d) => setTaskStatus(d, t.id, prev)) } });
  };

  return (
    <div className={`list-item ${done ? 'done' : ''}`}>
      <Tick on={done} onClick={toggle} label={done ? `סמן "${t.title}" כלא הושלם` : `סמן "${t.title}" כהושלם`} />
      <div className="grow">
        <div className="title">{t.title}</div>
        <div className="meta">
          {t.status !== 'todo' && t.status !== 'done' && <Badge kind={t.status}>{TASK_STATUS[t.status]}</Badge>}
          {isOverdue(t) && <Badge kind="overdue">באיחור</Badge>}
          {t.dueDate && <span className="num">{fmtDate(t.dueDate)}</span>}
          {showMonth && <span>{monthName(t.month)}</span>}
          {showGoal && goal && <span>· {goal.title}</span>}
          {t.subtasks.length > 0 && (
            <button className="btn ghost sm" style={{ minHeight: 26, padding: '0 6px' }} onClick={() => setOpen(!open)} aria-expanded={open}>
              {subDone}/{t.subtasks.length} תתי-משימות {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
          )}
        </div>
        {open && (
          <div className="stack" style={{ gap: 6, marginTop: 8 }}>
            {t.subtasks.map((s) => (
              <div key={s.id} className="row" style={{ flexWrap: 'nowrap', gap: 8 }}>
                <Tick round on={s.done} onClick={() => commit((d) => toggleSubtask(d, t.id, s.id))} label={`תת-משימה ${s.title}`} />
                <span className={`small ${s.done ? 'faint' : ''}`} style={s.done ? { textDecoration: 'line-through' } : undefined}>{s.title}</span>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="row" style={{ gap: 0, flexWrap: 'nowrap' }}>
        {reorder && (
          <>
            <button className="icon-btn" disabled={reorder.first} onClick={() => commit((d) => moveTask(d, t.id, -1))} aria-label="הזזה למעלה"><ArrowUp size={16} /></button>
            <button className="icon-btn" disabled={reorder.last} onClick={() => commit((d) => moveTask(d, t.id, 1))} aria-label="הזזה למטה"><ArrowDown size={16} /></button>
          </>
        )}
        <button className="icon-btn" onClick={() => onEdit(t)} aria-label={`עריכת ${t.title}`}><Pencil size={16} /></button>
      </div>
    </div>
  );
}
