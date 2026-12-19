import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { ID, MonthNumber, Subtask, Task, TaskStatus } from '../../domain/models';
import { MONTH_NAMES, PLAN_YEAR, TASK_STATUS } from '../../domain/labels';
import { isValidISO, monthOf, yearOf } from '../../logic/dates';
import { uid, nowISO } from '../../logic/ids';
import { useStore } from '../../state/store';
import { useFeedback } from '../feedback';
import { Field, useFormGuard } from '../kit';
import { Modal } from '../Modal';
import { deleteTask, saveTask } from '../../logic/actions';

interface Props {
  task?: Task;
  defaults?: { month?: MonthNumber; goalId?: ID; dueDate?: string };
  onClose: () => void;
}

export function newTask(month: MonthNumber, goalId?: ID, dueDate?: string): Task {
  return {
    id: uid(), title: '', description: '', month, dueDate, status: 'todo', goalId, order: 0, subtasks: [], createdAt: nowISO(),
  };
}

export function TaskForm({ task, defaults, onClose }: Props) {
  const { data, commit } = useStore();
  const { toast, confirm } = useFeedback();
  const isNew = !task;
  const f = useFormGuard<Task>(task ?? newTask(defaults?.month ?? 1, defaults?.goalId, defaults?.dueDate));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [newSub, setNewSub] = useState('');
  const v = f.value;

  const setDate = (s: string) => {
    f.set('dueDate', s || undefined);
    if (isValidISO(s) && yearOf(s) === PLAN_YEAR) f.set('month', monthOf(s) as MonthNumber);
  };

  const addSub = () => {
    const t = newSub.trim();
    if (!t) return;
    f.set('subtasks', [...v.subtasks, { id: uid(), title: t, done: false }]);
    setNewSub('');
  };
  const patchSub = (id: string, p: Partial<Subtask>) => f.set('subtasks', v.subtasks.map((s) => (s.id === id ? { ...s, ...p } : s)));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!v.title.trim()) errs.title = 'יש להזין שם למשימה';
    else if (v.title.length > 200) errs.title = 'השם ארוך מדי (עד 200 תווים)';
    if (v.dueDate) {
      if (!isValidISO(v.dueDate)) errs.dueDate = 'תאריך לא תקין';
      else if (yearOf(v.dueDate) !== PLAN_YEAR) errs.dueDate = `תאריך היעד צריך להיות בשנת ${PLAN_YEAR}`;
      else if (monthOf(v.dueDate) !== v.month) errs.dueDate = 'תאריך היעד לא נמצא בחודש שנבחר';
    }
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const subtasks = v.subtasks.filter((s) => s.title.trim());
    const pending = newSub.trim() ? [{ id: uid(), title: newSub.trim(), done: false }] : [];
    commit((d) => saveTask(d, { ...v, title: v.title.trim(), subtasks: [...subtasks, ...pending] }));
    toast(isNew ? 'המשימה נוספה' : 'המשימה עודכנה');
    onClose();
  };

  const remove = async () => {
    if (!task) return;
    if (await confirm({ title: 'למחוק את המשימה?', body: `"${task.title}" ותתי-המשימות שלה יימחקו.`, confirmLabel: 'מחיקה', danger: true })) {
      commit((d) => deleteTask(d, task.id));
      toast('המשימה נמחקה');
      onClose();
    }
  };

  return (
    <Modal
      title={isNew ? 'משימה חדשה' : 'עריכת משימה'}
      onClose={() => f.guardClose(onClose)}
      footer={
        <>
          <button className="btn primary" type="submit" form="task-form">{isNew ? 'הוספה' : 'שמירה'}</button>
          <button className="btn ghost" type="button" onClick={() => f.guardClose(onClose)}>ביטול</button>
          <span className="spacer" />
          {!isNew && <button className="btn danger" type="button" onClick={remove}><Trash2 size={16} />מחיקה</button>}
        </>
      }
    >
      <form id="task-form" className="form-grid" onSubmit={submit} noValidate>
        <Field label="שם המשימה" error={errors.title} full htmlFor="t-title">
          <input id="t-title" className="input" value={v.title} onChange={(e) => f.set('title', e.target.value)} aria-invalid={!!errors.title} maxLength={200} autoFocus />
        </Field>
        <Field label="חודש" htmlFor="t-month">
          <select id="t-month" className="select" value={v.month} onChange={(e) => f.set('month', Number(e.target.value) as MonthNumber)}>
            {MONTH_NAMES.map((n, i) => <option key={n} value={i + 1}>{n}</option>)}
          </select>
        </Field>
        <Field label="תאריך יעד" error={errors.dueDate} hint="לא חובה" htmlFor="t-date">
          <input id="t-date" className="input" type="date" min={`${PLAN_YEAR}-01-01`} max={`${PLAN_YEAR}-12-31`} value={v.dueDate ?? ''} onChange={(e) => setDate(e.target.value)} aria-invalid={!!errors.dueDate} />
        </Field>
        <Field label="סטטוס" htmlFor="t-status">
          <select id="t-status" className="select" value={v.status} onChange={(e) => f.set('status', e.target.value as TaskStatus)}>
            {Object.entries(TASK_STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </Field>
        <Field label="שיוך ליעד שנתי" htmlFor="t-goal">
          <select id="t-goal" className="select" value={v.goalId ?? ''} onChange={(e) => f.set('goalId', e.target.value || undefined)}>
            <option value="">ללא שיוך</option>
            {data.goals.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}
          </select>
        </Field>
        <Field label="תיאור" full htmlFor="t-desc">
          <textarea id="t-desc" className="textarea" rows={3} value={v.description} onChange={(e) => f.set('description', e.target.value)} />
        </Field>
        <div className="field full">
          <span className="label">תתי-משימות</span>
          <div className="stack" style={{ gap: 6 }}>
            {v.subtasks.map((s) => (
              <div key={s.id} className="row" style={{ flexWrap: 'nowrap' }}>
                <input type="checkbox" className="check" checked={s.done} onChange={() => patchSub(s.id, { done: !s.done })} aria-label="בוצע" style={{ width: 18, height: 18, accentColor: 'var(--sage)' }} />
                <input className="input" value={s.title} onChange={(e) => patchSub(s.id, { title: e.target.value })} aria-label="שם תת-משימה" />
                <button type="button" className="icon-btn" onClick={() => f.set('subtasks', v.subtasks.filter((x) => x.id !== s.id))} aria-label="הסרת תת-משימה"><Trash2 size={16} /></button>
              </div>
            ))}
            <div className="row" style={{ flexWrap: 'nowrap' }}>
              <input className="input" value={newSub} placeholder="תת-משימה חדשה" onChange={(e) => setNewSub(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addSub(); } }} aria-label="תת-משימה חדשה" />
              <button type="button" className="btn sm" onClick={addSub} disabled={!newSub.trim()}><Plus size={16} />הוספה</button>
            </div>
          </div>
        </div>
      </form>
    </Modal>
  );
}
