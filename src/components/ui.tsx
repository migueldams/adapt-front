import { ReactNode, useEffect, useState } from "react";
import { Icon } from "./icons";

// ---------- Toasts (mini pub/sub) ----------
type Toast = { id: number; msg: string; err?: boolean };
let listeners: ((t: Toast[]) => void)[] = [];
let toasts: Toast[] = [];
let seq = 1;
export function toast(msg: string, err = false) {
  const t = { id: seq++, msg, err };
  toasts = [...toasts, t];
  listeners.forEach((l) => l(toasts));
  setTimeout(() => {
    toasts = toasts.filter((x) => x.id !== t.id);
    listeners.forEach((l) => l(toasts));
  }, 3200);
}
export function Toaster() {
  const [list, setList] = useState<Toast[]>([]);
  useEffect(() => {
    listeners.push(setList);
    return () => { listeners = listeners.filter((l) => l !== setList); };
  }, []);
  return (
    <>
      {list.map((t) => (
        <div key={t.id} className={"toast" + (t.err ? " err" : "")}>
          {t.err ? <Icon.warn /> : <Icon.check />} {t.msg}
        </div>
      ))}
    </>
  );
}

// ---------- Modale ----------
export function Modal({ title, onClose, children, footer }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal" onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Fermer"><Icon.close /></button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

export function Spinner({ ink }: { ink?: boolean }) {
  return <span className={"spinner" + (ink ? " ink" : "")} />;
}
