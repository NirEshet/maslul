import { useState } from 'react';
import { NotebookPen, Pencil, Plus, Trash2 } from 'lucide-react';
import type { JournalEntry, JournalType } from '../domain/models';
import { JOURNAL_TYPE } from '../domain/labels';
import { fmtDateTime } from '../logic/dates';
import { deleteJournal, saveJournal } from '../logic/actions';
import { uid, nowISO } from '../logic/ids';
import { useStore } from '../state/store';
import { useFeedback } from '../ui/feedback';
import { Badge, Chips, EmptyState, Field, SearchBox, useFormGuard } from '../ui/kit';
import { Modal } from '../ui/Modal';

export function Journal() {
  const { data, commit } = useStore();
  const { toast, confirm } = useFeedback();
  const [q, setQ] = useState('');
  const [type, setType] = useState<JournalType | 'all'>('all');
  const [form, setForm] = useState<JournalEntry | JournalType | null>(null);

  const term = q.trim().toLowerCase();
  const list = data.journal
    .filter((e) => (type === 'all' || e.type === type) && (!term || `${e.title} ${e.content}`.toLowerCase().includes(term)))
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

  const remove = async (e: JournalEntry) => {
    if (await confirm({ title: 'למחוק את הרשומה?', body: 'הרשומה תימחק לצמיתות.', confirmLabel: 'מחיקה', danger: true })) {
      commit((d) => deleteJournal(d, e.id));
      toast('הרשומה נמחקה');
    }
  };

  return (
    <>
      <div className="page-head">
        <div className="page-title">
          <span className="page-icon"><NotebookPen size={24} strokeWidth={1.8} /></span>
          <div>
          <h1>יומן אישי</h1>
          <p>מחשבות, הצלחות, אתגרים ותובנות – עם תאריך ושעה</p>
          </div>
        </div>
        <div className="page-actions">
          <button className="btn" onClick={() => setForm('weekly')}>סיכום שבועי</button>
          <button className="btn primary" onClick={() => setForm('thought')}><Plus size={18} />רשומה חדשה</button>
        </div>
      </div>

      {data.journal.length > 0 && (
        <>
          <div className="toolbar"><SearchBox value={q} onChange={setQ} placeholder="חיפוש ביומן…" /></div>
          <div style={{ marginBottom: 18 }}>
            <Chips label="סינון לפי סוג" value={type} onChange={setType}
              options={[{ value: 'all', label: 'הכל' }, ...Object.entries(JOURNAL_TYPE).map(([k, l]) => ({ value: k as JournalType, label: l }))]} />
          </div>
        </>
      )}

      {data.journal.length === 0 ? (
        <div className="card"><EmptyState icon={<NotebookPen size={20} />} title="היומן ריק" text="כמה שורות בסוף יום או שבוע עוזרות לראות את הדרך." action={<button className="btn primary" onClick={() => setForm('thought')}><Plus size={16} />רשומה ראשונה</button>} /></div>
      ) : list.length === 0 ? (
        <div className="card"><EmptyState icon={<NotebookPen size={20} />} title="לא נמצאו רשומות" /></div>
      ) : (
        <div className="stack" style={{ gap: 12, maxWidth: 820 }}>
          {list.map((e) => (
            <article key={e.id} className="card">
              <div className="row between" style={{ alignItems: 'flex-start', flexWrap: 'nowrap' }}>
                <div className="stack" style={{ gap: 4 }}>
                  <div className="row" style={{ gap: 8 }}>
                    <Badge kind="area">{JOURNAL_TYPE[e.type]}</Badge>
                    <span className="tiny muted num">{fmtDateTime(e.createdAt)}{e.updatedAt !== e.createdAt ? ' · נערך' : ''}</span>
                  </div>
                  {e.title && <h3>{e.title}</h3>}
                </div>
                <div className="row" style={{ gap: 0, flexWrap: 'nowrap' }}>
                  <button className="icon-btn" onClick={() => setForm(e)} aria-label="עריכת רשומה"><Pencil size={16} /></button>
                  <button className="icon-btn" onClick={() => remove(e)} aria-label="מחיקת רשומה"><Trash2 size={16} /></button>
                </div>
              </div>
              <p style={{ whiteSpace: 'pre-wrap', marginTop: 8 }}>{e.content}</p>
            </article>
          ))}
        </div>
      )}

      {form && <JournalForm entry={typeof form === 'string' ? undefined : form} type={typeof form === 'string' ? form : undefined} onClose={() => setForm(null)} />}
    </>
  );
}

const PROMPTS: Partial<Record<JournalType, string>> = {
  weekly: 'מה הלך טוב השבוע?\nמה היה קשה?\nמה הדבר החשוב לשבוע הבא?',
  monthly: 'מה השגתי החודש?\nמה למדתי?\nעל מה אני רוצה להתמקד בחודש הבא?',
};

function JournalForm({ entry, type, onClose }: { entry?: JournalEntry; type?: JournalType; onClose: () => void }) {
  const { commit } = useStore();
  const { toast } = useFeedback();
  const isNew = !entry;
  const f = useFormGuard<JournalEntry>(entry ?? { id: uid(), type: type ?? 'thought', title: '', content: '', createdAt: '', updatedAt: '' });
  const [err, setErr] = useState('');
  const v = f.value;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!v.content.trim()) { setErr('יש לכתוב תוכן לרשומה'); return; }
    const t = nowISO();
    // חותמת הזמן נקבעת ברגע השמירה, לא בפתיחת הטופס
    commit((d) => saveJournal(d, { ...v, title: v.title.trim(), createdAt: v.createdAt || t, updatedAt: t }));
    toast(isNew ? 'הרשומה נשמרה' : 'הרשומה עודכנה');
    onClose();
  };

  return (
    <Modal size="lg" title={isNew ? 'רשומה חדשה' : 'עריכת רשומה'} onClose={() => f.guardClose(onClose)} footer={
      <>
        <button className="btn primary" type="submit" form="j-form">שמירה</button>
        <button className="btn ghost" type="button" onClick={() => f.guardClose(onClose)}>ביטול</button>
      </>
    }>
      <form id="j-form" className="form-grid" onSubmit={submit} noValidate>
        <Field label="סוג" htmlFor="j-type">
          <select id="j-type" className="select" value={v.type} onChange={(e) => f.set('type', e.target.value as JournalType)}>
            {Object.entries(JOURNAL_TYPE).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </Field>
        <Field label="כותרת" hint="לא חובה" htmlFor="j-title">
          <input id="j-title" className="input" value={v.title} onChange={(e) => f.set('title', e.target.value)} />
        </Field>
        <Field label="תוכן" error={err} full htmlFor="j-content">
          <textarea id="j-content" className="textarea" rows={10} value={v.content} placeholder={PROMPTS[v.type] ?? 'מה עובר עליך?'}
            onChange={(e) => { f.set('content', e.target.value); setErr(''); }} aria-invalid={!!err} autoFocus />
        </Field>
      </form>
    </Modal>
  );
}
