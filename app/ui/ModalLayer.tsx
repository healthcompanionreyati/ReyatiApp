"use client";

import { useEffect, useId, useRef, type ComponentProps } from "react";

/** Native top-layer dialog: browser-owned modality, focus containment and inert
 * background. Existing forms keep their business handlers and busy checks. */
export default function ModalLayer({ children, className = "", ...props }: ComponentProps<"dialog">) {
  const titleId = useId();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const heading = dialog.querySelector<HTMLElement>("h1, h2, h3");
    if (heading) {
      if (!heading.id) heading.id = titleId;
      if (!dialog.hasAttribute("aria-label")) dialog.setAttribute("aria-labelledby", heading.id);
      heading.tabIndex = -1;

    }
    dialog.showModal();
    heading?.focus({ preventScroll: true });
    return () => {
      dialog.close();
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, [titleId]);
  return <dialog {...props} ref={ref} className={`qv-modal-layer ${className}`} onCancel={(event) => {
    event.preventDefault();
    // Preserve the existing close handler, including disabled busy-state guards.
    ref.current?.querySelector<HTMLButtonElement>("[data-dialog-close='true'], .drawer-close, .drawer-x, .modal-close, [data-modal-close]")?.click();
  }}>{children}</dialog>;
}
