"use client";

import ModalLayer from "@/app/ui/ModalLayer";
import type { ReyatiLocale } from "@/app/components/useReyatiLocale";

type ConfirmActionDialogProps = {
  open: boolean;
  title: string;
  description: string;
  consequence: string;
  confirmLabel: string;
  busyLabel: string;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  locale?: ReyatiLocale;
};

export default function ConfirmActionDialog({
  open, title, description, consequence, confirmLabel, busyLabel, busy = false, onCancel, onConfirm, locale = "en",
}: ConfirmActionDialogProps) {
  const ar = locale === "ar";
  if (!open) return null;
  return <ModalLayer className="confirm-action-layer" onMouseDown={(event) => event.target === event.currentTarget && !busy && onCancel()}>
    <section className="confirm-action-dialog">
      <button className="drawer-close" disabled={busy} onClick={onCancel} aria-label={ar ? "إغلاق التأكيد" : "Close confirmation"}>×</button>
      <span className="confirm-action-mark" aria-hidden="true">!</span>
      <p>{ar ? "تأكيد إجراء حساس" : "CONFIRM SENSITIVE ACTION"}</p>
      <h2>{title}</h2>
      <div className="confirm-action-copy"><p>{description}</p><strong>{consequence}</strong></div>
      <div className="confirm-action-buttons">
        <button type="button" disabled={busy} onClick={onCancel}>{ar ? "رجوع" : "Go back"}</button>
        <button type="button" className="danger-action" disabled={busy} onClick={onConfirm}>{busy ? busyLabel : confirmLabel}</button>
      </div>
    </section>
  </ModalLayer>;
}
