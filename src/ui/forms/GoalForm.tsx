import { useState } from 'react';
import type { Goal, GoalStatus, LifeArea, ProgressMode } from '../../domain/models';
import { AREAS, GOAL_STATUS, PLAN_YEAR } from '../../domain/labels';
import { isValidISO } from '../../logic/dates';
import { uid, nowISO } from '../../logic/ids';
import { saveGoal } from '../../logic/actions';
import { useStore } from '../../state/store';
import { useFeedback } from '../feedback';
import { Field, useFormGuard } from '../kit';
import { Modal } from '../Modal';

export function newGoal(area: LifeArea = 'career'): Goal {
  const t = nowISO();
  return {
    id: uid(), title: '', description: '', area, targetDate: `${PLAN_YEAR}-12-31`, status: 'not_started',
    progressMode: 'auto', manualProgress: 0, milestones: [], notes: '', progressHistory: [], createdAt: t, updatedAt: t,
  };
}

export function GoalForm({ goal, onClose, onSaved }: { goal?: Goal; onClose: () => void; onSaved?: (g: Goal) => void }) {
  const { commit } = useStore();
  const { toast } = useFeedback();
  const isNew = !goal;
  const f = useFormGuard<Goal>(goal ?? newGoal());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const v = f.value;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!v.title.trim()) errs.title = 'יש להזין שם ליעד';
    if (v.targetDate && !isValidISO(v.targetDate)) errs.targetDate = 'תאריך לא תקין';
    if (v.progressMode === 'manual' && (v.manualProgress < 0 || v.manualProgress > 100 || Number.isNaN(v.manualProgress))) errs.manual = 'ערך בין 0 ל-100';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const g = { ...v, title: v.title.trim() };
    commit((d) => saveGoal(d, g));
    toast(isNew ? 'היעד נוצר' : 'היעד עודכן');
    onSaved?.(g);
    onClose();
  };

  return (
    <Modal
      title={isNew ? 'יעד חדש' : 'עריכת יעד'}
      onClose={() => f.guardClose(onClose)}
      footer={
        <>
          <button className="btn primary" type="submit" form="goal-form">{isNew ? 'יצירה' : 'שמירה'}</button>
          <button className="btn ghost" type="button" onClick={() => f.guardClose(onClose)}>ביטול</button>
        </>
      }
    >
      <form id="goal-form" className="form-grid" onSubmit={submit} noValidate>
        <Field label="שם היעד" error={errors.title} full htmlFor="g-title">
          <input id="g-title" className="input" value={v.title} onChange={(e) => f.set('title', e.target.value)} aria-invalid={!!errors.title} maxLength={200} autoFocus />
        </Field>
        <Field label="תחום חיים" htmlFor="g-area">
          <select id="g-area" className="select" value={v.area} onChange={(e) => f.set('area', e.target.value as LifeArea)}>
            {AREAS.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
          </select>
        </Field>
        <Field label="תאריך יעד" error={errors.targetDate} htmlFor="g-date">
          <input id="g-date" className="input" type="date" value={v.targetDate ?? ''} onChange={(e) => f.set('targetDate', e.target.value || undefined)} aria-invalid={!!errors.targetDate} />
        </Field>
        <Field label="סטטוס" htmlFor="g-status">
          <select id="g-status" className="select" value={v.status} onChange={(e) => f.set('status', e.target.value as GoalStatus)}>
            {Object.entries(GOAL_STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </Field>
        <Field label="חישוב התקדמות" htmlFor="g-mode" hint={v.progressMode === 'auto' ? 'לפי אבני דרך ומשימות מקושרות שהושלמו' : 'עדכון ידני של האחוז'}>
          <select id="g-mode" className="select" value={v.progressMode} onChange={(e) => f.set('progressMode', e.target.value as ProgressMode)}>
            <option value="auto">אוטומטי</option>
            <option value="manual">ידני</option>
          </select>
        </Field>
        {v.progressMode === 'manual' && (
          <Field label={`אחוז התקדמות: ${v.manualProgress}%`} error={errors.manual} full htmlFor="g-pct">
            <input id="g-pct" type="range" min={0} max={100} step={5} value={v.manualProgress} onChange={(e) => f.set('manualProgress', Number(e.target.value))} style={{ accentColor: 'var(--sage)' }} />
          </Field>
        )}
        <Field label="תיאור" full htmlFor="g-desc">
          <textarea id="g-desc" className="textarea" rows={3} value={v.description} onChange={(e) => f.set('description', e.target.value)} />
        </Field>
        <Field label="הערות" full htmlFor="g-notes">
          <textarea id="g-notes" className="textarea" rows={3} value={v.notes} onChange={(e) => f.set('notes', e.target.value)} />
        </Field>
      </form>
    </Modal>
  );
}
