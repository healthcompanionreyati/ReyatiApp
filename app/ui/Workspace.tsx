"use client";

import { useEffect, useRef, type ButtonHTMLAttributes, type AnchorHTMLAttributes, type ReactNode } from "react";
import Icon, { type IconName } from "./Icon";
import styles from "./workspace.module.css";

export function Workspace({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Legacy accessibility enhancements must not mutate streamed React markup
    // before this workspace has hydrated.
    if (root.current) root.current.dataset.qvHydrated = "true";
    window.dispatchEvent(new Event("qivaya:workspace-ready"));
  }, []);
  return <div ref={root} className={styles.workspace} data-qv-workspace>{children}</div>;
}
export function PageHeading({ eyebrow, title, description, actions }: { eyebrow?: string; title: string; description?: string; actions?: ReactNode }) {
  return <header className={styles.pageHeading} data-qv-heading>
    <div>{eyebrow && <p className={styles.eyebrow}>{eyebrow}</p>}<h1 id="qivaya-page-content" tabIndex={-1}>{title}</h1>{description && <p className={styles.description}>{description}</p>}</div>
    {actions && <div className={styles.actions}>{actions}</div>}
  </header>;
}
type ActionStyle = { variant?: "primary" | "secondary" | "quiet"; icon?: IconName };
export function Action({ variant = "secondary", icon, children, className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & ActionStyle) {
  return <button type="button" {...props} className={`${styles.action} ${styles[variant]} ${className}`} data-qv-action>{icon && <Icon name={icon} />}{children}</button>;
}
export function ActionLink({ variant = "secondary", icon, children, className = "", ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & ActionStyle) {
  return <a {...props} className={`${styles.action} ${styles[variant]} ${className}`} data-qv-action>{icon && <Icon name={icon} />}{children}</a>;
}
export function EmptyState({ icon = "records", title, description, children, busy = false }: { icon?: IconName; title: string; description?: string; children?: ReactNode; busy?: boolean }) {
  return <div className={styles.empty} role="status" aria-busy={busy}>
    <span className={styles.emptyIcon}><Icon name={icon} /></span><h3>{title}</h3>{description && <p>{description}</p>}{children && <div className={styles.actions}>{children}</div>}
  </div>;
}

type WorkspaceStateProps = {
  tone?: "loading" | "restricted" | "error" | "empty" | "success";
  title: string;
  description?: string;
  actionHref?: string;
  actionLabel?: string;
  onAction?: () => void;
};

export function WorkspaceState({ tone = "empty", title, description, actionHref, actionLabel, onAction }: WorkspaceStateProps) {
  const urgent = tone === "restricted" || tone === "error";
  const icon: IconName = tone === "loading" ? "refresh" : tone === "success" ? "check" : tone === "empty" ? "records" : "shield";
  return <section className={`${styles.workspaceState} ${styles[`workspaceState_${tone}`]}`} data-qv-workspace-state={tone} role={urgent ? "alert" : "status"} aria-live={urgent ? "assertive" : "polite"} aria-busy={tone === "loading" || undefined}>
    <span className={styles.workspaceStateIcon} aria-hidden="true"><Icon name={icon}/></span>
    <div><h2>{title}</h2>{description && <p>{description}</p>}</div>
    {actionLabel && actionHref ? <ActionLink variant={urgent ? "primary" : "secondary"} href={actionHref}>{actionLabel}</ActionLink> : null}
    {actionLabel && onAction ? <Action variant={urgent ? "primary" : "secondary"} onClick={onAction}>{actionLabel}</Action> : null}
  </section>;
}
export function InlineNote({ children, icon = "shield" }: { children: ReactNode; icon?: IconName }) {
  return <div className={styles.note}><Icon name={icon} /><div>{children}</div></div>;
}

export function Surface({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`${styles.surface} ${className}`} data-qv-surface>{children}</section>;
}

export function SectionHeading({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return <header className={styles.sectionHeading}>
    <div><h2>{title}</h2>{description && <p>{description}</p>}</div>
    {action && <div className={styles.actions}>{action}</div>}
  </header>;
}

export function StatusBadge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "success" | "warning" | "danger" }) {
  return <span className={`${styles.status} ${styles[`status_${tone}`]}`}>{children}</span>;
}

export function ProgressMeter({ value, max = 100, label, orientation = "horizontal", className = "" }: { value: number; max?: number; label: string; orientation?: "horizontal" | "vertical"; className?: string }) {
  const safeMax = Number.isFinite(max) && max > 0 ? max : 100;
  const safeValue = Number.isFinite(value) ? Math.min(Math.max(value, 0), safeMax) : 0;
  return <progress
    className={`${styles.meter} ${styles[`meter_${orientation}`]} ${className}`}
    value={safeValue}
    max={safeMax}
    aria-label={label}
    data-qv-progress
  >{Math.round((safeValue / safeMax) * 100)}%</progress>;
}
