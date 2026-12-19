import { useRef, useState } from 'react';
import { Download, HardDrive, RotateCcw, Upload, Copy, AlertTriangle, Settings2 } from 'lucide-react';
import type { AppData } from '../domain/models';
import { SCHEMA_VERSION } from '../data/schema';
import { downloadBackup, parseBackup, summarize, toBackupJSON } from '../data/backup';
import { fmtDateTime } from '../logic/dates';
import { useStore } from '../state/store';
import { useFeedback } from '../ui/feedback';
import { Field } from '../ui/kit';
import { Modal } from '../ui/Modal';
import { IS_PRODUCT } from '../config/edition';
import { AREAS } from '../domain/labels';
import { AREA_ICON, areaClass } from '../ui/art';

export function Settings() {
  const { data, commit, replaceAll, resetToSeed, clearAll, storageDescription, saveState, saveError, loadWarning } = useStore();
  const { toast, confirm } = useFeedback();
  const [name, setName] = useState(data.profile.name);
  const [quotes, setQuotes] = useState(data.profile.quotes.join('\n'));
  const [target, setTarget] = useState(String(data.profile.booksTarget));
  const [profileErr, setProfileErr] = useState('');
  const [areas, setAreas] = useState(AREAS.map((a) => ({ ...a })));
  const [year, setYear] = useState(String(data.profile.year));
  const [exportText, setExportText] = useState<string | null>(null);
  const [importOpen, setImportOpen] = useState(false);

  const saveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const t = Number(target);
    if (!Number.isInteger(t) || t < 1 || t > 500) { setProfileErr('יעד הספרים צריך להיות מספר שלם בין 1 ל-500'); return; }
    if (areas.some((a) => !a.label.trim() || !a.short.trim())) { setProfileErr('יש למלא שם ושם קצר לכל תחום חיים'); return; }
    const y = Number(year);
    if (!Number.isInteger(y) || y < 2000 || y > 2100) { setProfileErr('שנה לא תקינה'); return; }
    setProfileErr('');
    commit((d) => ({
      ...d,
      profile: {
        ...d.profile,
        name: name.trim().slice(0, 40), booksTarget: t, year: y,
        areas: areas.map((a) => ({ ...a, label: a.label.trim(), short: a.short.trim() })),
        quotes: quotes.split('\n').map((q) => q.trim()).filter(Boolean),
      },
    }));
    toast('ההגדרות נשמרו');
  };

  const doExport = () => {
    const ok = downloadBackup(data);
    // בסביבות שחוסמות הורדות – מציגים את הטקסט להעתקה
    setExportText(toBackupJSON(data));
    if (ok) toast('קובץ הגיבוי הוכן להורדה');
  };

  const reset = async (mode: 'seed' | 'empty') => {
    const ok = await confirm({
      title: mode === 'seed' ? 'לאפס לתוכנית ההתחלה?' : 'למחוק את כל הנתונים?',
      body: mode === 'seed'
        ? IS_PRODUCT ? 'כל הנתונים יימחקו ותהליך ההגדרה יתחיל מחדש. מומלץ לייצא גיבוי לפני.' : 'כל הנתונים הנוכחיים יוחלפו בנתוני הדוגמה. מומלץ לייצא גיבוי לפני.'
        : 'כל היעדים, המשימות, ההרגלים, הכספים, הספרים, היומן והאירועים יימחקו. מומלץ לייצא גיבוי לפני.',
      confirmLabel: mode === 'seed' ? 'איפוס' : 'מחיקת הכל',
      danger: true,
    });
    if (!ok) return;
    if (mode === 'seed') resetToSeed(); else clearAll();
    toast(mode === 'seed' ? 'הנתונים אופסו לתוכנית ההתחלה' : 'כל הנתונים נמחקו');
  };

  return (
    <>
      <div className="page-head">
        <div className="page-title">
          <span className="page-icon"><Settings2 size={24} strokeWidth={1.8} /></span>
          <div>
          <h1>הגדרות וגיבוי</h1>
          <p>פרופיל, גיבוי, שחזור ואיפוס נתונים</p>
          </div>
        </div>
      </div>

      <div className="stack" style={{ gap: 16, maxWidth: 820 }}>
        {loadWarning && <div className="banner warn"><AlertTriangle size={18} /><span>{loadWarning}</span></div>}

        <div className="banner">
          <HardDrive size={18} />
          <div>
            <b>הנתונים נשמרים מקומית בדפדפן הזה בלבד.</b> הם לא נשלחים לשום שרת ולא מסתנכרנים בין מכשירים או דפדפנים.
            מחיקת נתוני הגלישה תמחק גם אותם – לכן כדאי לייצא גיבוי באופן קבוע.
            <div className="tiny" style={{ marginTop: 4 }}>{storageDescription} · גרסת נתונים {SCHEMA_VERSION} · עדכון אחרון {fmtDateTime(data.updatedAt)}</div>
          </div>
        </div>
        {saveState === 'error' && <div className="banner warn"><AlertTriangle size={18} /><span>{saveError}</span></div>}

        <section className="card">
          <div className="card-head"><h2>פרופיל</h2></div>
          <form className="form-grid" onSubmit={saveProfile} noValidate>
            <Field label="שם לברכה" hint="מוצג במסך הראשי" htmlFor="s-name">
              <input id="s-name" className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} />
            </Field>
            <Field label="יעד ספרים לשנה" error={profileErr} htmlFor="s-books">
              <input id="s-books" className="input" type="number" min={1} max={500} value={target} onChange={(e) => setTarget(e.target.value)} />
            </Field>
            {IS_PRODUCT && (
              <Field label="שנת התכנון" hint="שינוי השנה מזיז את לוחות החודשים. משימות שומרות על החודש שלהן." htmlFor="s-year">
                <input id="s-year" className="input" type="number" min={2000} max={2100} value={year} onChange={(e) => setYear(e.target.value)} />
              </Field>
            )}
            <div className="field full">
              <span className="label">תחומי החיים</span>
              <div className="stack" style={{ gap: 8 }}>
                {areas.map((a, i) => {
                  const Icon = AREA_ICON[a.id];
                  return (
                    <div key={a.id} className={`row ${areaClass(a.id)}`} style={{ flexWrap: 'nowrap' }}>
                      <span className="icon-tile sm"><Icon size={17} /></span>
                      <input className="input" style={{ flex: 3 }} value={a.label} aria-label={`שם תחום ${i + 1}`}
                        onChange={(e) => setAreas(areas.map((x, k) => (k === i ? { ...x, label: e.target.value } : x)))} />
                      <input className="input" style={{ flex: 1.2 }} value={a.short} aria-label={`שם קצר לתחום ${i + 1}`} maxLength={14}
                        onChange={(e) => setAreas(areas.map((x, k) => (k === i ? { ...x, short: e.target.value } : x)))} />
                    </div>
                  );
                })}
              </div>
            </div>
            <Field label="משפטים אישיים מתחלפים" hint="משפט בכל שורה. מוצג משפט אחר בכל יום." full htmlFor="s-quotes">
              <textarea id="s-quotes" className="textarea" rows={5} value={quotes} onChange={(e) => setQuotes(e.target.value)} />
            </Field>
            <div className="full"><button className="btn primary" type="submit">שמירת הגדרות</button></div>
          </form>
        </section>

        <section className="card">
          <div className="card-head"><h2>גיבוי ושחזור</h2></div>
          <p className="small muted" style={{ marginBottom: 14 }}>
            הגיבוי הוא קובץ JSON מלא עם כל הנתונים. לפני ייבוא הקובץ נבדק, ומוצג סיכום לאישור לפני שהנתונים מוחלפים.
          </p>
          <div className="row">
            <button className="btn primary" onClick={doExport}><Download size={16} />ייצוא גיבוי</button>
            <button className="btn" onClick={() => setImportOpen(true)}><Upload size={16} />ייבוא גיבוי</button>
          </div>
          {exportText && <ExportBox text={exportText} />}
        </section>

        <section className="card">
          <div className="card-head"><h2>איפוס נתונים</h2></div>
          <div className="row">
            <button className="btn danger" onClick={() => reset('seed')}><RotateCcw size={16} />איפוס לתוכנית ההתחלה</button>
            <button className="btn danger" onClick={() => reset('empty')}>מחיקת כל הנתונים</button>
          </div>
        </section>
      </div>

      {importOpen && <ImportDialog onClose={() => setImportOpen(false)} onImport={(d) => { replaceAll(d); toast('הגיבוי שוחזר בהצלחה'); setImportOpen(false); }} />}
    </>
  );
}

function ExportBox({ text }: { text: string }) {
  const { toast } = useFeedback();
  const ref = useRef<HTMLTextAreaElement>(null);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      toast('הגיבוי הועתק. אפשר להדביק אותו בקובץ טקסט ולשמור בשם ‎.json');
    } catch {
      ref.current?.select();
      toast('לא ניתן היה להעתיק אוטומטית – הטקסט סומן, אפשר להעתיק ידנית', { kind: 'error' });
    }
  };
  return (
    <div className="stack" style={{ marginTop: 16, gap: 8 }}>
      <p className="tiny muted">אם ההורדה לא התחילה (יש סביבות שחוסמות הורדות), אפשר להעתיק את הגיבוי ולשמור אותו כקובץ:</p>
      <textarea ref={ref} className="textarea num" rows={5} readOnly value={text} dir="ltr" style={{ fontSize: 12, fontFamily: 'ui-monospace, monospace' }} aria-label="תוכן הגיבוי" />
      <div><button className="btn sm" onClick={copy}><Copy size={14} />העתקת הגיבוי</button></div>
    </div>
  );
}

export function ImportDialog({ onClose, onImport }: { onClose: () => void; onImport: (d: AppData) => void }) {
  const [text, setText] = useState('');
  const [errors, setErrors] = useState<string[]>([]);
  const [parsed, setParsed] = useState<AppData | null>(null);

  const check = (t: string) => {
    setParsed(null); setErrors([]);
    if (!t.trim()) return;
    const res = parseBackup(t);
    if (res.ok) setParsed(res.data); else setErrors(res.errors);
  };

  const onFile = async (file?: File) => {
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) { setErrors(['הקובץ גדול מדי.']); return; }
    const t = await file.text();
    setText(t);
    check(t);
  };

  return (
    <Modal title="ייבוא גיבוי" onClose={onClose} footer={
      <>
        <button className="btn primary" disabled={!parsed} onClick={() => parsed && onImport(parsed)}>החלפת הנתונים בגיבוי</button>
        <button className="btn ghost" onClick={onClose}>ביטול</button>
      </>
    }>
      <div className="stack">
        <div className="banner hold"><AlertTriangle size={18} /><span>הייבוא יחליף את כל הנתונים הנוכחיים. מומלץ לייצא גיבוי של המצב הנוכחי לפני.</span></div>
        <Field label="בחירת קובץ גיבוי (‎.json)" htmlFor="imp-file">
          <input id="imp-file" className="input" type="file" accept="application/json,.json" onChange={(e) => onFile(e.target.files?.[0])} />
        </Field>
        <Field label="או הדבקת תוכן הגיבוי" htmlFor="imp-text">
          <textarea id="imp-text" className="textarea" rows={4} dir="ltr" value={text} onChange={(e) => { setText(e.target.value); check(e.target.value); }} style={{ fontSize: 12, fontFamily: 'ui-monospace, monospace' }} />
        </Field>
        {errors.length > 0 && (
          <div className="banner warn" role="alert">
            <AlertTriangle size={18} />
            <div><b>הקובץ לא עבר אימות:</b><ul style={{ margin: '4px 0 0', paddingInlineStart: 18 }}>{errors.map((e) => <li key={e} dir="auto">{e}</li>)}</ul></div>
          </div>
        )}
        {parsed && (
          <div className="banner">
            <div>
              <b>הקובץ תקין.</b> נוצר: {fmtDateTime(parsed.updatedAt)}
              <div className="row tiny" style={{ marginTop: 6, gap: 12 }}>
                {summarize(parsed).map(([l, n]) => <span key={l}>{l}: <b>{n}</b></span>)}
              </div>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
