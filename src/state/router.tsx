/**
 * ניתוב פשוט מבוסס hash (#goals, #month-4).
 * לא מוצג שום מידע אישי בכתובת – רק שם המסך ומספר החודש.
 */
import { useEffect, useState, type AnchorHTMLAttributes } from 'react';

export type Route =
  | { page: 'dashboard' } | { page: 'goals' } | { page: 'months' } | { page: 'month'; month: number }
  | { page: 'habits' } | { page: 'finance' } | { page: 'books' } | { page: 'journal' }
  | { page: 'events' } | { page: 'settings' };

const SIMPLE = ['dashboard', 'goals', 'months', 'habits', 'finance', 'books', 'journal', 'events', 'settings'] as const;

export function parseHash(hash: string): Route {
  const h = hash.replace(/^#\/?/, '');
  const m = /^month-(\d{1,2})$/.exec(h);
  if (m) {
    const n = Number(m[1]);
    if (n >= 1 && n <= 12) return { page: 'month', month: n };
  }
  if ((SIMPLE as readonly string[]).includes(h)) return { page: h as (typeof SIMPLE)[number] } as Route;
  return { page: 'dashboard' };
}

export const hrefOf = (r: Route) => (r.page === 'month' ? `#month-${r.month}` : `#${r.page}`);

export function navigate(r: Route) {
  window.location.hash = hrefOf(r);
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash));
  useEffect(() => {
    const on = () => {
      setRoute(parseHash(window.location.hash));
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}

export function Link({ to, ...rest }: { to: Route } & AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a href={hrefOf(to)} {...rest} />;
}
