/** דף פתיחה לגרסת המוצר – מציג את הערך ומוביל לתהליך ההגדרה */
import { ArrowLeft, BookOpen, CalendarDays, Lock, Repeat, Sparkles, Target, Wallet, Check } from 'lucide-react';
import { Brand, YearLandscape } from '../ui/art';
import { defaultPlanYear } from '../data/seed';

const FEATURES = [
  { icon: Target, cls: 'a-career', title: 'יעדים בארבעה תחומי חיים', text: 'קריירה, עסק, כסף וחיים אישיים – כל יעד עם אבני דרך ומשימות, וההתקדמות מחושבת לבד.' },
  { icon: CalendarDays, cls: 'a-business', title: '12 חודשים, תוכנית אחת', text: 'כל חודש עם מטרות, משימות, אירועים ולוח שנה. רואים בבירור מה חשוב עכשיו.' },
  { icon: Repeat, cls: 'a-personal', title: 'הרגלים שנשארים', text: 'סימון יומי בלחיצה, אחוז עמידה ורצף שמזכיר לא לשבור את השרשרת.' },
  { icon: Wallet, cls: 'a-finance', title: 'כסף, ספרים, יומן ונסיעות', text: 'יעד חיסכון שנתי, ספריית קריאה, יומן אישי ולוח חוויות – הכל במקום אחד.' },
];

export function Welcome({ onStart, onRestore }: { onStart: () => void; onRestore: () => void }) {
  const year = defaultPlanYear();
  return (
    <div className="welcome">
      <header className="wl-hero">
        <div className="wl-inner">
          <nav className="wl-nav">
            <Brand />
            <button className="btn sm" style={{ background: 'rgba(255,255,255,.12)', color: '#fff', borderColor: 'rgba(255,255,255,.25)' }} onClick={onStart}>
              מתחילים
            </button>
          </nav>
          <div className="wl-grid">
            <div>
              <h1>השנה שלך,<br /><em>במסלול.</em></h1>
              <p className="wl-lead">מתכנן שנתי אישי שהופך יעדים גדולים לצעדים קטנים – ומראה בכל בוקר איפה עומדים ומה הצעד הבא.</p>
              <div className="wl-cta">
                <button className="btn sun lg" onClick={onStart}>בונים את {year} שלי <ArrowLeft size={18} /></button>
                <span className="wl-note"><Lock size={14} />בלי הרשמה · הנתונים נשארים אצלך</span>
              </div>
              <button className="btn ghost sm" style={{ marginTop: 14, color: '#dce8de', paddingInline: 0 }} onClick={onRestore}>
                כבר יש לי תוכנית? שחזור מקובץ גיבוי
              </button>
            </div>
            <div className="wl-art">
              <YearLandscape elapsed={38} progress={46} labels={false} />
              <div style={{
                position: 'absolute', insetInlineEnd: '6%', bottom: '10%', background: 'rgba(255,253,248,.96)', color: 'var(--ink)',
                borderRadius: 18, padding: '14px 16px', boxShadow: '0 18px 40px rgba(0,0,0,.25)', width: 'min(230px, 60%)',
              }}>
                <div className="tiny muted">דוגמה · יעד בתהליך</div>
                <div style={{ fontWeight: 600, margin: '2px 0 8px' }}>חיסכון לדירה</div>
                <div className="bar a-finance"><i style={{ width: '62%' }} /></div>
                <div className="row between tiny" style={{ marginTop: 8 }}><span className="muted">3 מתוך 5 אבני דרך</span><b className="num">62%</b></div>
              </div>
            </div>
          </div>
        </div>
      </header>

      <section className="wl-band">
        <div className="wl-inner">
          <h2>כל מה שצריך כדי שהשנה תזוז</h2>
          <p className="lead">בלי טבלאות מסובכות ובלי עומס. מסך אחד שמראה תוך שניות מה מצב ההתקדמות ומה חשוב לעשות עכשיו.</p>
          <div className="grid g4 wl-features" style={{ marginTop: 28 }}>
            {FEATURES.map((f) => (
              <div key={f.title} className={`card feature ${f.cls}`}>
                <span className="icon-tile"><f.icon size={22} strokeWidth={1.9} /></span>
                <h3>{f.title}</h3>
                <p>{f.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="wl-band" style={{ paddingTop: 0 }}>
        <div className="wl-inner">
          <h2>מתחילים בחמש דקות</h2>
          <p className="lead">תהליך הגדרה קצר בונה עבורך מערכת מותאמת אישית.</p>
          <div className="steps" style={{ marginTop: 24 }}>
            <div className="step"><b>1</b><h3>מגדירים מה חשוב</h3><p className="small muted" style={{ marginTop: 6 }}>שם, שנה ותחומי החיים שלך – במילים שלך.</p></div>
            <div className="step"><b>2</b><h3>בוחרים יעדים והרגלים</h3><p className="small muted" style={{ marginTop: 6 }}>לפחות יעד אחד לכל תחום והרגלים יומיים או שבועיים. יש הצעות מוכנות.</p></div>
            <div className="step"><b>3</b><h3>מתקדמים כל יום</h3><p className="small muted" style={{ marginTop: 6 }}>מסמנים משימות והרגלים – ההתקדמות, הרצפים והמדדים מתעדכנים לבד.</p></div>
          </div>
        </div>
      </section>

      <section className="wl-band" style={{ paddingTop: 0 }}>
        <div className="wl-inner">
          <div className="grid g2" style={{ alignItems: 'center' }}>
            <div>
              <h2>הפרטיות שלך, בבית שלך</h2>
              <p className="lead">המידע נשמר בדפדפן שלך בלבד – לא בשרת, לא בענן ולא אצל אף אחד אחר. גיבוי מלא לקובץ בלחיצה אחת.</p>
            </div>
            <ul className="stack" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              {['בלי חשבון ובלי סיסמה', 'בלי פרסומות ובלי מעקב', 'ייצוא וייבוא גיבוי מלא', 'עובד במחשב ובטלפון, בעברית מלאה'].map((t) => (
                <li key={t} className="row" style={{ flexWrap: 'nowrap' }}>
                  <span className="icon-tile sm"><Check size={16} strokeWidth={2.5} /></span>{t}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="wl-band" style={{ paddingTop: 0 }}>
        <div className="wl-inner">
          <div className="wl-final">
            <div>
              <h2><Sparkles size={22} style={{ verticalAlign: '-3px', marginInlineEnd: 8 }} />{year} מתחילה מתוכנית טובה</h2>
              <p style={{ opacity: .85, marginTop: 6 }}>חמש דקות של הגדרה, שנה שלמה של בהירות.</p>
            </div>
            <button className="btn sun lg" onClick={onStart}>בונים את התוכנית <ArrowLeft size={18} /></button>
          </div>
          <p className="tiny faint row" style={{ marginTop: 20, justifyContent: 'center', gap: 6 }}><BookOpen size={13} />מסלול · מתכנן השנה האישי</p>
        </div>
      </section>
    </div>
  );
}
