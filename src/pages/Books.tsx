import { useState } from 'react';
import { BookOpen, Pencil, Plus, Trash2 } from 'lucide-react';
import type { Book, BookStatus, MonthNumber } from '../domain/models';
import { BOOK_STATUS, MONTH_NAMES, monthName } from '../domain/labels';
import { fmtDate, isValidISO, todayISO } from '../logic/dates';
import { deleteBook, saveBook } from '../logic/actions';
import { uid, nowISO } from '../logic/ids';
import { useStore } from '../state/store';
import { useFeedback } from '../ui/feedback';
import { Badge, Chips, EmptyState, Field, ProgressBar, SearchBox, useFormGuard } from '../ui/kit';
import { Modal } from '../ui/Modal';

export function Books() {
  const { data, commit } = useStore();
  const { toast, confirm } = useFeedback();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<BookStatus | 'all'>('all');
  const [form, setForm] = useState<Book | 'new' | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  const target = data.profile.booksTarget;
  const done = data.books.filter((b) => b.status === 'done').length;
  const reading = data.books.filter((b) => b.status === 'reading').length;
  const term = q.trim().toLowerCase();
  const list = data.books
    .filter((b) => (status === 'all' || b.status === status) && (!term || `${b.title} ${b.author} ${b.summary} ${b.insights}`.toLowerCase().includes(term)))
    .sort((a, b) => (a.month ?? 13) - (b.month ?? 13) || a.title.localeCompare(b.title, 'he'));

  const remove = async (b: Book) => {
    if (await confirm({ title: 'למחוק את הספר?', body: `"${b.title}" והסיכום שלו יימחקו.`, confirmLabel: 'מחיקה', danger: true })) {
      commit((d) => deleteBook(d, b.id));
      toast('הספר נמחק');
    }
  };

  return (
    <>
      <div className="page-head">
        <div className="page-title">
          <span className="page-icon"><BookOpen size={24} strokeWidth={1.8} /></span>
          <div>
          <h1>ספריית קריאה</h1>
          <p>יעד: {target} ספרים במהלך השנה</p>
          </div>
        </div>
        <button className="btn primary" onClick={() => setForm('new')}><Plus size={18} />ספר חדש</button>
      </div>

      <section className="card" style={{ marginBottom: 20 }}>
        <div className="row between" style={{ marginBottom: 8, alignItems: 'baseline' }}>
          <span><span className="kpi num">{done}</span> <span className="muted">/ {target} ספרים הושלמו</span></span>
          <span className="small muted">{reading} בקריאה · {data.books.filter((b) => b.status === 'planned').length} מתוכננים</span>
        </div>
        <ProgressBar value={Math.round((done / Math.max(1, target)) * 100)} lg label="התקדמות ליעד הקריאה" />
      </section>

      {data.books.length > 0 && (
        <div className="toolbar">
          <SearchBox value={q} onChange={setQ} placeholder="חיפוש ספר, מחבר או תובנה…" />
          <Chips label="סינון לפי סטטוס" value={status} onChange={setStatus}
            options={[{ value: 'all', label: 'הכל' }, ...Object.entries(BOOK_STATUS).map(([k, l]) => ({ value: k as BookStatus, label: l }))]} />
        </div>
      )}

      {data.books.length === 0 ? (
        <div className="card"><EmptyState icon={<BookOpen size={20} />} title="הספרייה ריקה" text="אפשר להוסיף ספרים שמתוכננים לשנה ולשבץ אותם בחודשים." action={<button className="btn primary" onClick={() => setForm('new')}><Plus size={16} />ספר ראשון</button>} /></div>
      ) : list.length === 0 ? (
        <div className="card"><EmptyState icon={<BookOpen size={20} />} title="לא נמצאו ספרים" /></div>
      ) : (
        <div className="grid g2">
          {list.map((b) => (
            <section key={b.id} className="card">
              <div className="row between" style={{ alignItems: 'flex-start', flexWrap: 'nowrap' }}>
                <div>
                  <h3>{b.title}</h3>
                  <p className="small muted">{b.author || 'מחבר לא צוין'}</p>
                </div>
                <div className="row" style={{ gap: 0, flexWrap: 'nowrap' }}>
                  <button className="icon-btn" onClick={() => setForm(b)} aria-label={`עריכת ${b.title}`}><Pencil size={16} /></button>
                  <button className="icon-btn" onClick={() => remove(b)} aria-label={`מחיקת ${b.title}`}><Trash2 size={16} /></button>
                </div>
              </div>
              <div className="meta" style={{ marginTop: 8 }}>
                <Badge kind={b.status}>{BOOK_STATUS[b.status]}</Badge>
                {b.month && <span>{monthName(b.month)}</span>}
                {b.startDate && <span className="num">· {fmtDate(b.startDate)}{b.endDate ? ` – ${fmtDate(b.endDate)}` : ''}</span>}
              </div>
              {(b.summary || b.insights) && (
                <>
                  <button className="btn ghost sm" style={{ marginTop: 8, paddingInline: 0 }} onClick={() => setOpen(open === b.id ? null : b.id)} aria-expanded={open === b.id}>
                    {open === b.id ? 'הסתרת סיכום' : 'סיכום ותובנות'}
                  </button>
                  {open === b.id && (
                    <div className="stack small" style={{ marginTop: 6 }}>
                      {b.summary && <div><b>סיכום אישי</b><p style={{ whiteSpace: 'pre-wrap' }}>{b.summary}</p></div>}
                      {b.insights && <div><b>תובנות מרכזיות</b><p style={{ whiteSpace: 'pre-wrap' }}>{b.insights}</p></div>}
                    </div>
                  )}
                </>
              )}
            </section>
          ))}
        </div>
      )}

      {form && <BookForm book={form === 'new' ? undefined : form} onClose={() => setForm(null)} />}
    </>
  );
}

function BookForm({ book, onClose }: { book?: Book; onClose: () => void }) {
  const { commit } = useStore();
  const { toast } = useFeedback();
  const isNew = !book;
  const f = useFormGuard<Book>(book ?? { id: uid(), title: '', author: '', status: 'planned', summary: '', insights: '', createdAt: nowISO() });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const v = f.value;

  const setStatus = (s: BookStatus) => {
    f.set('status', s);
    if (s === 'reading' && !v.startDate) f.set('startDate', todayISO());
    if (s === 'done' && !v.endDate) f.set('endDate', todayISO());
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!v.title.trim()) errs.title = 'יש להזין שם ספר';
    if (v.startDate && !isValidISO(v.startDate)) errs.start = 'תאריך לא תקין';
    if (v.endDate && !isValidISO(v.endDate)) errs.end = 'תאריך לא תקין';
    if (v.startDate && v.endDate && v.endDate < v.startDate) errs.end = 'תאריך הסיום מוקדם מתאריך ההתחלה';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    commit((d) => saveBook(d, { ...v, title: v.title.trim(), author: v.author.trim() }));
    toast(isNew ? 'הספר נוסף' : 'הספר עודכן');
    onClose();
  };

  return (
    <Modal title={isNew ? 'ספר חדש' : 'עריכת ספר'} onClose={() => f.guardClose(onClose)} footer={
      <>
        <button className="btn primary" type="submit" form="book-form">{isNew ? 'הוספה' : 'שמירה'}</button>
        <button className="btn ghost" type="button" onClick={() => f.guardClose(onClose)}>ביטול</button>
      </>
    }>
      <form id="book-form" className="form-grid" onSubmit={submit} noValidate>
        <Field label="שם הספר" error={errors.title} htmlFor="b-title">
          <input id="b-title" className="input" value={v.title} onChange={(e) => f.set('title', e.target.value)} aria-invalid={!!errors.title} autoFocus />
        </Field>
        <Field label="שם המחבר" htmlFor="b-author">
          <input id="b-author" className="input" value={v.author} onChange={(e) => f.set('author', e.target.value)} />
        </Field>
        <Field label="חודש קריאה" htmlFor="b-month">
          <select id="b-month" className="select" value={v.month ?? ''} onChange={(e) => f.set('month', e.target.value ? (Number(e.target.value) as MonthNumber) : undefined)}>
            <option value="">לא שובץ</option>
            {MONTH_NAMES.map((n, i) => <option key={n} value={i + 1}>{n}</option>)}
          </select>
        </Field>
        <Field label="סטטוס" htmlFor="b-status">
          <select id="b-status" className="select" value={v.status} onChange={(e) => setStatus(e.target.value as BookStatus)}>
            {Object.entries(BOOK_STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </Field>
        <Field label="תאריך התחלה" error={errors.start} htmlFor="b-start">
          <input id="b-start" className="input" type="date" value={v.startDate ?? ''} onChange={(e) => f.set('startDate', e.target.value || undefined)} />
        </Field>
        <Field label="תאריך סיום" error={errors.end} htmlFor="b-end">
          <input id="b-end" className="input" type="date" value={v.endDate ?? ''} onChange={(e) => f.set('endDate', e.target.value || undefined)} aria-invalid={!!errors.end} />
        </Field>
        <Field label="סיכום אישי" full htmlFor="b-sum">
          <textarea id="b-sum" className="textarea" rows={4} value={v.summary} onChange={(e) => f.set('summary', e.target.value)} />
        </Field>
        <Field label="תובנות מרכזיות" full htmlFor="b-ins">
          <textarea id="b-ins" className="textarea" rows={3} value={v.insights} onChange={(e) => f.set('insights', e.target.value)} />
        </Field>
      </form>
    </Modal>
  );
}
