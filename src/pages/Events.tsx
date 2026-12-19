import { useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, LayoutList, MapPin, Pencil, Plane, Plus, Trash2 } from 'lucide-react';
import type { EventStatus, LifeEvent } from '../domain/models';
import { EVENT_STATUS, PLAN_YEAR, WEEKDAYS_SHORT, monthName } from '../domain/labels';
import { daysBetween, fmtDate, focusMonth, fromISO, isValidISO, monthEnd, monthGrid, monthStart, overlaps, todayISO } from '../logic/dates';
import { fmtMoney } from '../logic/finance';
import { deleteEvent, saveEvent } from '../logic/actions';
import { uid, nowISO } from '../logic/ids';
import { useStore } from '../state/store';
import { useFeedback } from '../ui/feedback';
import { Badge, EmptyState, Field, SearchBox, Segmented, toNum, useFormGuard } from '../ui/kit';
import { Modal } from '../ui/Modal';

export function Events() {
  const { data, commit } = useStore();
  const { toast, confirm } = useFeedback();
  const [view, setView] = useState<'list' | 'calendar'>('list');
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<EventStatus | 'all' | 'tentative'>('all');
  const [form, setForm] = useState<LifeEvent | { startDate?: string } | null>(null);
  const [calMonth, setCalMonth] = useState(focusMonth());

  const term = q.trim().toLowerCase();
  const list = data.events
    .filter((e) => status === 'all' || (status === 'tentative' ? e.tentative : e.status === status))
    .filter((e) => !term || `${e.name} ${e.location} ${e.description}`.toLowerCase().includes(term))
    .sort((a, b) => (a.startDate < b.startDate ? -1 : 1));
  const totalBudget = data.events.filter((e) => e.status !== 'cancelled').reduce((s, e) => s + e.budget, 0);

  const remove = async (e: LifeEvent) => {
    if (await confirm({ title: 'למחוק את האירוע?', body: `"${e.name}" יימחק.`, confirmLabel: 'מחיקה', danger: true })) {
      commit((d) => deleteEvent(d, e.id));
      toast('האירוע נמחק');
    }
  };

  return (
    <>
      <div className="page-head">
        <div className="page-title">
          <span className="page-icon"><Plane size={24} strokeWidth={1.8} /></span>
          <div>
          <h1>נסיעות ואירועים</h1>
          <p>{data.events.filter((e) => e.status !== 'cancelled').length} אירועים מתוכננים{totalBudget ? ` · תקציב משוער ${fmtMoney(totalBudget)}` : ''}</p>
          </div>
        </div>
        <div className="page-actions">
          <Segmented label="תצוגה" value={view} onChange={setView} options={[
            { value: 'list', label: <><LayoutList size={16} />רשימה</> },
            { value: 'calendar', label: <><CalendarDays size={16} />לוח שנה</> },
          ]} />
          <button className="btn primary" onClick={() => setForm({})}><Plus size={18} />אירוע חדש</button>
        </div>
      </div>

      {view === 'list' ? (
        <>
          {data.events.length > 0 && (
            <div className="toolbar">
              <SearchBox value={q} onChange={setQ} placeholder="חיפוש אירוע או מיקום…" />
              <select className="select" value={status} onChange={(e) => setStatus(e.target.value as typeof status)} aria-label="סינון לפי סטטוס">
                <option value="all">כל האירועים</option>
                <option value="tentative">לא ודאיים</option>
                {Object.entries(EVENT_STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </select>
            </div>
          )}
          {data.events.length === 0 ? (
            <div className="card"><EmptyState icon={<Plane size={20} />} title="אין אירועים" text="נסיעות, כנסים, חוויות ותאריכים חשובים." action={<button className="btn primary" onClick={() => setForm({})}><Plus size={16} />אירוע ראשון</button>} /></div>
          ) : list.length === 0 ? (
            <div className="card"><EmptyState icon={<Plane size={20} />} title="לא נמצאו אירועים" /></div>
          ) : (
            <div className="grid g2" style={{ alignItems: 'start' }}>
              {list.map((e) => {
                const days = daysBetween(e.startDate, e.endDate) + 1;
                return (
                  <section key={e.id} className="card" style={e.tentative ? { borderStyle: 'dashed', borderColor: 'var(--st-hold)' } : undefined}>
                    <div className="row between" style={{ alignItems: 'flex-start', flexWrap: 'nowrap' }}>
                      <div>
                        <h3 style={e.status === 'cancelled' ? { textDecoration: 'line-through', color: 'var(--faint)' } : undefined}>{e.name}</h3>
                        {e.location && <p className="small muted row" style={{ gap: 4 }}><MapPin size={13} />{e.location}</p>}
                      </div>
                      <div className="row" style={{ gap: 0, flexWrap: 'nowrap' }}>
                        <button className="icon-btn" onClick={() => setForm(e)} aria-label={`עריכת ${e.name}`}><Pencil size={16} /></button>
                        <button className="icon-btn" onClick={() => remove(e)} aria-label={`מחיקת ${e.name}`}><Trash2 size={16} /></button>
                      </div>
                    </div>
                    <div className="meta" style={{ marginTop: 10 }}>
                      {e.tentative && <Badge kind="outline">לא ודאי</Badge>}
                      <Badge kind={e.status}>{EVENT_STATUS[e.status]}</Badge>
                      <span className="num">{fmtDate(e.startDate)}{e.endDate !== e.startDate ? ` – ${fmtDate(e.endDate)}` : ''}</span>
                      <span>· {days} ימים</span>
                      {e.budget > 0 && <span className="num">· {fmtMoney(e.budget)}</span>}
                    </div>
                    {e.description && <p className="small" style={{ marginTop: 10, whiteSpace: 'pre-wrap' }}>{e.description}</p>}
                  </section>
                );
              })}
            </div>
          )}
        </>
      ) : (
        <section className="card">
          <div className="card-head">
            <div className="row" style={{ gap: 4 }}>
              <button className="icon-btn" disabled={calMonth === 1} onClick={() => setCalMonth(calMonth - 1)} aria-label="חודש קודם"><ChevronRight size={18} /></button>
              <h2 style={{ minWidth: 110, textAlign: 'center' }}>{monthName(calMonth)} {PLAN_YEAR}</h2>
              <button className="icon-btn" disabled={calMonth === 12} onClick={() => setCalMonth(calMonth + 1)} aria-label="חודש הבא"><ChevronLeft size={18} /></button>
            </div>
          </div>
          <div className="cal">
            {WEEKDAYS_SHORT.map((d) => <div key={d} className="cal-dow">{d}</div>)}
            {monthGrid(calMonth).flat().map((d, i) => {
              if (!d) return <div key={`x${i}`} className="cal-day out" />;
              const evs = data.events.filter((e) => e.startDate <= d && e.endDate >= d);
              return (
                <div key={d} className={`cal-day ${d === todayISO() ? 'today' : ''}`}>
                  <button className="cal-num" style={{ background: 'none', border: 0, padding: 0, textAlign: 'start', cursor: 'pointer' }} onClick={() => setForm({ startDate: d })} aria-label={`אירוע חדש ב-${fmtDate(d)}`}>{fromISO(d).getDate()}</button>
                  {evs.map((e) => (
                    <button key={e.id} className={`cal-item event ${e.tentative ? 'tentative' : ''} ${e.status === 'cancelled' ? 'done' : ''}`} onClick={() => setForm(e)} title={e.name}>{e.name}</button>
                  ))}
                </div>
              );
            })}
          </div>
          <div className="stack small" style={{ marginTop: 14, gap: 6 }}>
            {data.events.filter((e) => overlaps(e.startDate, e.endDate, monthStart(calMonth), monthEnd(calMonth))).map((e) => (
              <div key={e.id} className="row" style={{ gap: 8 }}>
                <b>{e.name}</b><span className="muted num">{fmtDate(e.startDate)} – {fmtDate(e.endDate)}</span>
                {e.tentative && <Badge kind="outline">לא ודאי</Badge>}
              </div>
            ))}
          </div>
        </section>
      )}

      {form && <EventForm event={'id' in form ? form : undefined} startDate={'id' in form ? undefined : form.startDate} onClose={() => setForm(null)} />}
    </>
  );
}

function EventForm({ event, startDate, onClose }: { event?: LifeEvent; startDate?: string; onClose: () => void }) {
  const { commit } = useStore();
  const { toast } = useFeedback();
  const isNew = !event;
  const f = useFormGuard(event
    ? { ...event, budgetText: event.budget ? String(event.budget) : '' }
    : { id: uid(), name: '', location: '', startDate: startDate ?? '', endDate: startDate ?? '', description: '', budget: 0, budgetText: '', status: 'planned' as EventStatus, tentative: false, createdAt: nowISO() });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const v = f.value;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!v.name.trim()) errs.name = 'יש להזין שם';
    if (!isValidISO(v.startDate)) errs.start = 'יש לבחור תאריך התחלה';
    if (!isValidISO(v.endDate)) errs.end = 'יש לבחור תאריך סיום';
    else if (isValidISO(v.startDate) && v.endDate < v.startDate) errs.end = 'תאריך הסיום מוקדם מתאריך ההתחלה';
    const budget = toNum(v.budgetText || '0');
    if (Number.isNaN(budget) || budget < 0) errs.budget = 'סכום לא תקין';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const { budgetText: _b, ...rest } = v;
    void _b;
    commit((d) => saveEvent(d, { ...rest, name: v.name.trim(), budget: Math.round(budget) }));
    toast(isNew ? 'האירוע נוסף' : 'האירוע עודכן');
    onClose();
  };

  return (
    <Modal title={isNew ? 'אירוע חדש' : 'עריכת אירוע'} onClose={() => f.guardClose(onClose)} footer={
      <>
        <button className="btn primary" type="submit" form="ev-form">{isNew ? 'הוספה' : 'שמירה'}</button>
        <button className="btn ghost" type="button" onClick={() => f.guardClose(onClose)}>ביטול</button>
      </>
    }>
      <form id="ev-form" className="form-grid" onSubmit={submit} noValidate>
        <Field label="שם" error={errors.name} htmlFor="ev-name">
          <input id="ev-name" className="input" value={v.name} onChange={(e) => f.set('name', e.target.value)} aria-invalid={!!errors.name} autoFocus />
        </Field>
        <Field label="מיקום" htmlFor="ev-loc">
          <input id="ev-loc" className="input" value={v.location} onChange={(e) => f.set('location', e.target.value)} />
        </Field>
        <Field label="תאריך התחלה" error={errors.start} htmlFor="ev-start">
          <input id="ev-start" className="input" type="date" value={v.startDate} onChange={(e) => { f.set('startDate', e.target.value); if (!v.endDate || v.endDate < e.target.value) f.set('endDate', e.target.value); }} aria-invalid={!!errors.start} />
        </Field>
        <Field label="תאריך סיום" error={errors.end} htmlFor="ev-end">
          <input id="ev-end" className="input" type="date" value={v.endDate} min={v.startDate || undefined} onChange={(e) => f.set('endDate', e.target.value)} aria-invalid={!!errors.end} />
        </Field>
        <Field label="סטטוס" htmlFor="ev-status">
          <select id="ev-status" className="select" value={v.status} onChange={(e) => {
            const s = e.target.value as EventStatus;
            f.set('status', s);
            if (s === 'confirmed' || s === 'done') f.set('tentative', false);
          }}>
            {Object.entries(EVENT_STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </Field>
        <Field label="תקציב משוער (₪)" error={errors.budget} htmlFor="ev-budget">
          <input id="ev-budget" className="input num" inputMode="numeric" value={v.budgetText} placeholder="0" onChange={(e) => f.set('budgetText', e.target.value)} />
        </Field>
        <div className="field full">
          <label className="check">
            <input type="checkbox" checked={v.tentative} onChange={(e) => { f.set('tentative', e.target.checked); if (e.target.checked && v.status === 'confirmed') f.set('status', 'planned'); }} />
            אירוע לא ודאי (בכפוף לאישור / קבלה)
          </label>
        </div>
        <Field label="תיאור" full htmlFor="ev-desc">
          <textarea id="ev-desc" className="textarea" rows={3} value={v.description} onChange={(e) => f.set('description', e.target.value)} />
        </Field>
      </form>
    </Modal>
  );
}
