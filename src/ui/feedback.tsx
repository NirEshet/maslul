/**
 * הודעות (Toast) ודיאלוג אישור – מוטמעים בעמוד (ללא alert/confirm של הדפדפן).
 */
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Modal } from './Modal';

interface ToastItem { id: number; text: string; kind: 'ok' | 'error'; action?: { label: string; run: () => void } }
interface ConfirmOpts { title: string; body?: ReactNode; confirmLabel?: string; danger?: boolean }

interface FeedbackCtx {
  toast: (text: string, opts?: { kind?: 'ok' | 'error'; action?: ToastItem['action'] }) => void;
  confirm: (opts: ConfirmOpts) => Promise<boolean>;
}
const Ctx = createContext<FeedbackCtx | null>(null);

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [dialog, setDialog] = useState<ConfirmOpts | null>(null);
  const resolver = useRef<((v: boolean) => void) | null>(null);
  const seq = useRef(0);

  const toast = useCallback<FeedbackCtx['toast']>((text, opts) => {
    const id = ++seq.current;
    setToasts((t) => [...t.slice(-2), { id, text, kind: opts?.kind ?? 'ok', action: opts?.action }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), opts?.action ? 6000 : 2800);
  }, []);

  const confirm = useCallback((opts: ConfirmOpts) => new Promise<boolean>((resolve) => {
    resolver.current = resolve;
    setDialog(opts);
  }), []);

  const close = (v: boolean) => {
    resolver.current?.(v);
    resolver.current = null;
    setDialog(null);
  };

  return (
    <Ctx.Provider value={{ toast, confirm }}>
      {children}
      <div className="toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.kind === 'error' ? 'error' : ''}`} role={t.kind === 'error' ? 'alert' : 'status'}>
            <span>{t.text}</span>
            {t.action && (
              <button onClick={() => { t.action!.run(); setToasts((x) => x.filter((y) => y.id !== t.id)); }}>
                {t.action.label}
              </button>
            )}
          </div>
        ))}
      </div>
      {dialog && (
        <Modal
          size="sm"
          title={dialog.title}
          onClose={() => close(false)}
          footer={
            <>
              <button className={`btn ${dialog.danger ? 'danger solid' : 'primary'}`} onClick={() => close(true)} autoFocus>
                {dialog.confirmLabel ?? 'אישור'}
              </button>
              <button className="btn ghost" onClick={() => close(false)}>ביטול</button>
            </>
          }
        >
          <div className="row" style={{ alignItems: 'flex-start', flexWrap: 'nowrap' }}>
            {dialog.danger && <AlertTriangle size={20} style={{ color: 'var(--st-warn)', flex: 'none', marginTop: 2 }} />}
            <div className="muted">{dialog.body ?? 'הפעולה אינה ניתנת לביטול.'}</div>
          </div>
        </Modal>
      )}
    </Ctx.Provider>
  );
}

export function useFeedback() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useFeedback outside provider');
  return v;
}
