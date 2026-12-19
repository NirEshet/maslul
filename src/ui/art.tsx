/** איורים ומותג: לוגו, נוף השנה (קשת השמש), ואייקונים לתחומי החיים */
import { Briefcase, Heart, PiggyBank, Rocket } from 'lucide-react';
import type { LifeArea } from '../domain/models';
import { BRAND } from '../config/edition';

export const AREA_ICON: Record<LifeArea, typeof Briefcase> = {
  career: Briefcase,
  business: Rocket,
  finance: PiggyBank,
  personal: Heart,
};
export const areaClass = (a: LifeArea) => `a-${a}`;

export function LogoMark({ size = 38 }: { size?: number }) {
  return (
    <svg className="brand-mark" width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <rect width="40" height="40" rx="12" fill="#2c5441" />
      <path d="M7 30 C 14 30, 15 21, 21 21 S 29 13, 33 11" fill="none" stroke="#9cc4a6" strokeWidth="3" strokeLinecap="round" />
      <circle cx="33" cy="11" r="4" fill="#eeb35a" />
      <circle cx="7" cy="30" r="2.4" fill="#f5f1e8" />
    </svg>
  );
}

export function Brand({ sub }: { sub?: string }) {
  return (
    <div className="brand">
      <LogoMark />
      <div><b>{BRAND.name}</b><span>{sub ?? BRAND.tagline}</span></div>
    </div>
  );
}

/**
 * נוף השנה: השמש נעה על קשת מימין (ינואר) לשמאל (דצמבר) לפי הזמן שחלף,
 * ודגל מסמן כמה מהיעדים הושגו. אם הדגל לפני השמש – בקצב; אם מאחוריה – יש פער.
 * wide: גרסה רחבה לרקע ההירו במחשב (הקשת בחצי השמאלי, הגבעות לכל הרוחב).
 */
export function YearLandscape({ elapsed, progress, variant = 'tall', labels = true }: {
  elapsed: number; progress: number; variant?: 'wide' | 'banner' | 'tall'; labels?: boolean;
}) {
  const wide = variant === 'wide';
  const W = wide ? 1000 : 400;
  const H = wide ? 400 : variant === 'banner' ? 250 : 320;
  const A = wide ? { x0: 430, x1: 60, cx: 245, cy: -30, y0: 300 }
    : variant === 'banner' ? { x0: 366, x1: 34, cx: 200, cy: -60, y0: 172 }
    : { x0: 366, x1: 34, cx: 200, cy: -20, y0: 226 };
  const pt = (pct: number) => {
    const t = Math.max(0.035, Math.min(0.965, pct / 100));
    const x = (1 - t) ** 2 * A.x0 + 2 * (1 - t) * t * A.cx + t ** 2 * A.x1;
    const y = (1 - t) ** 2 * A.y0 + 2 * (1 - t) * t * A.cy + t ** 2 * A.y0;
    return { x, y };
  };
  const sun = pt(elapsed);
  const flag = pt(progress);
  const arc = `M${A.x0},${A.y0} Q${A.cx},${A.cy} ${A.x1},${A.y0}`;
  const k = W / 400; // קנה מידה אופקי לגבעות
  const hy = wide ? 70 : variant === 'banner' ? -72 : 0; // הזזת הגבעות לפי הגרסה
  const hill = (d: string) => d.replace(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g, (_, x, y) => `${(+x * k).toFixed(1)},${+y + hy}`);
  const trees = wide
    ? [[120, 322, 1.1], [160, 330, .85], [610, 316, 1], [660, 324, 1.25], [880, 312, .9], [925, 318, 1.15]]
    : [[58, 258, 1], [84, 262, .8], [318, 250, .9], [346, 246, 1.1]].map(([x, y, sc]) => [x, y + hy, sc]);
  const id = variant[0];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" role="img"
      aria-label={`חלף ${elapsed}% מהשנה, הושגו ${progress}% מהיעדים`}>
      <defs>
        <radialGradient id={`glow-${id}`} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#ffd48a" stopOpacity=".55" />
          <stop offset="1" stopColor="#ffd48a" stopOpacity="0" />
        </radialGradient>
        <clipPath id={`trail-${id}`}><rect x={sun.x} y="0" width={W - sun.x} height={H} /></clipPath>
      </defs>
      <path d={arc} fill="none" stroke="rgba(255,255,255,.24)" strokeWidth="2" strokeDasharray="2 8" strokeLinecap="round" />
      <path d={arc} fill="none" stroke="#f3c77c" strokeWidth="2.5" strokeLinecap="round" clipPath={`url(#trail-${id})`} opacity=".9" />
      <circle cx={sun.x} cy={sun.y} r="48" fill={`url(#glow-${id})`} />
      <circle cx={sun.x} cy={sun.y} r="15" fill="#f6bd5c" />
      <circle cx={sun.x - 4} cy={sun.y - 4} r="6" fill="#ffd98f" opacity=".8" />
      <g transform={`translate(${flag.x},${flag.y})`}>
        <line x1="0" y1="0" x2="0" y2="-26" stroke="#fbf7ea" strokeWidth="2" />
        <path d="M0,-26 L-16,-21 L0,-15 Z" fill="#fbf7ea" />
        <circle r="4" fill="#fbf7ea" />
      </g>
      <path d={hill('M0,232 C70,206 120,214 190,228 S320,206 400,222 L400,330 L0,330 Z')} fill="#6f9b7d" opacity=".5" />
      <path d={hill('M0,258 C60,238 140,236 210,252 S330,246 400,236 L400,330 L0,330 Z')} fill="#4f8064" />
      <path d={hill('M0,282 C90,264 170,270 250,284 S360,276 400,270 L400,330 L0,330 Z')} fill="#3a6a50" />
      <path d={hill('M396,312 C330,300 300,286 250,288 S170,300 120,292')} fill="none" stroke="#e9dcbc" strokeWidth="3" strokeLinecap="round" strokeDasharray="1 9" opacity=".7" />
      {trees.map(([x, y, sc], i) => (
        <g key={i} transform={`translate(${x},${y}) scale(${sc})`}>
          <rect x="-1.5" y="-2" width="3" height="9" fill="#2a4a39" />
          <path d="M0,-22 C8,-14 9,-6 0,-2 C-9,-6 -8,-14 0,-22 Z" fill="#2f5a45" />
          <path d="M0,-22 C8,-14 9,-6 0,-2 Z" fill="#3c6f55" />
        </g>
      ))}
      {labels && (
        <>
          <text x={A.x0} y={A.y0 + 20} fill="rgba(255,255,255,.6)" fontSize="12" textAnchor="middle">ינואר</text>
          <text x={A.x1} y={A.y0 + 20} fill="rgba(255,255,255,.6)" fontSize="12" textAnchor="middle">דצמבר</text>
        </>
      )}
    </svg>
  );
}
