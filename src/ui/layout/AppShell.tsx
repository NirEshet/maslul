import { useState, type ReactNode } from 'react';
import {
  BookOpen, CalendarDays, Home, MoreHorizontal, NotebookPen, Plane, Repeat, Settings, Target, Wallet, HardDrive,
} from 'lucide-react';
import { Link, type Route } from '../../state/router';
import { useStore } from '../../state/store';
import { Modal } from '../Modal';
import { Brand } from '../art';
import { PLAN_YEAR } from '../../domain/labels';
import { yearProgress } from '../../logic/progress';

type NavItem = { to: Route; label: string; short: string; icon: typeof Home; match: Route['page'][] };
const PLAN: NavItem[] = [
  { to: { page: 'dashboard' }, label: 'מבט על', short: 'בית', icon: Home, match: ['dashboard'] },
  { to: { page: 'goals' }, label: 'יעדים שנתיים', short: 'יעדים', icon: Target, match: ['goals'] },
  { to: { page: 'months' }, label: 'תכנון חודשי', short: 'חודשים', icon: CalendarDays, match: ['months', 'month'] },
  { to: { page: 'habits' }, label: 'הרגלים', short: 'הרגלים', icon: Repeat, match: ['habits'] },
];
const LIFE: NavItem[] = [
  { to: { page: 'finance' }, label: 'כספים', short: 'כספים', icon: Wallet, match: ['finance'] },
  { to: { page: 'books' }, label: 'ספריית קריאה', short: 'ספרים', icon: BookOpen, match: ['books'] },
  { to: { page: 'journal' }, label: 'יומן אישי', short: 'יומן', icon: NotebookPen, match: ['journal'] },
  { to: { page: 'events' }, label: 'נסיעות ואירועים', short: 'אירועים', icon: Plane, match: ['events'] },
];
const SETTINGS: NavItem = { to: { page: 'settings' }, label: 'הגדרות וגיבוי', short: 'הגדרות', icon: Settings, match: ['settings'] };
const ALL = [...PLAN, ...LIFE, SETTINGS];

function SaveStatus() {
  const { saveState, retrySave } = useStore();
  const text = saveState === 'saved' ? 'נשמר בדפדפן' : saveState === 'pending' ? 'שומר…' : 'שגיאת שמירה';
  return (
    <span className={`save-pill ${saveState}`} role="status">
      <span className="dot" />
      {text}
      {saveState === 'error' && <button className="btn ghost sm" onClick={retrySave}>נסה שוב</button>}
    </span>
  );
}

export function AppShell({ route, children }: { route: Route; children: ReactNode }) {
  const [more, setMore] = useState(false);
  const { data, storageDescription } = useStore();
  const active = (m: Route['page'][]) => m.includes(route.page);
  const name = data.profile.name.trim();
  const yp = yearProgress(data);
  const navLink = (n: NavItem, onClick?: () => void) => (
    <Link key={n.label} to={n.to} className="nav-link" onClick={onClick} aria-current={active(n.match) ? 'page' : undefined}>
      <n.icon size={19} strokeWidth={1.8} />{n.label}
    </Link>
  );

  return (
    <div className="shell">
      <aside className="sidebar" aria-label="ניווט ראשי">
        <Brand sub={`השנה שלי · ${PLAN_YEAR}`} />
        <nav>
          <div className="nav-group">תכנון</div>
          {PLAN.map((n) => navLink(n))}
          <div className="nav-group">חיים</div>
          {LIFE.map((n) => navLink(n))}
          <div style={{ height: 8 }} />
          {navLink(SETTINGS)}
        </nav>
        <div className="sidebar-foot stack" style={{ gap: 10 }}>
          <div className="me">
            <span className="avatar">{name ? name[0] : PLAN_YEAR.toString().slice(2)}</span>
            <div style={{ flex: 1 }}>
              <div className="small" style={{ fontWeight: 500 }}>{name || 'השנה שלי'}</div>
              <div className="row" style={{ gap: 6, flexWrap: 'nowrap' }}>
                <div className="bar" style={{ flex: 1, height: 5 }}><i style={{ width: `${yp}%` }} /></div>
                <span className="tiny muted num">{yp}%</span>
              </div>
            </div>
          </div>
          <SaveStatus />
          <p className="tiny faint" style={{ display: 'flex', gap: 6 }}>
            <HardDrive size={14} style={{ flex: 'none', marginTop: 3 }} />
            <span>הנתונים נשמרים מקומית בדפדפן זה ואינם מסתנכרנים בין מכשירים.</span>
          </p>
        </div>
      </aside>

      <header className="topbar">
        <Brand sub={`השנה שלי · ${PLAN_YEAR}`} />
        <SaveStatus />
      </header>

      <main className="main" id="main">{children}</main>

      <nav className="bottomnav" aria-label="ניווט">
        {PLAN.map((n) => (
          <Link key={n.label} to={n.to} aria-current={active(n.match) ? 'page' : undefined}>
            <n.icon size={21} strokeWidth={1.8} />{n.short}
          </Link>
        ))}
        <button onClick={() => setMore(true)} aria-current={!PLAN.some((n) => active(n.match)) ? 'page' : undefined}>
          <MoreHorizontal size={21} />עוד
        </button>
      </nav>

      {more && (
        <Modal title="כל המסכים" onClose={() => setMore(false)} size="sm">
          <div className="stack" style={{ gap: 2 }}>
            {ALL.map((n) => navLink(n, () => setMore(false)))}
          </div>
          <p className="tiny muted" style={{ marginTop: 14 }}>{storageDescription} · הנתונים לא מסתנכרנים בין מכשירים.</p>
        </Modal>
      )}
    </div>
  );
}
