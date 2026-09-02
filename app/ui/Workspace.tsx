import type { ButtonHTMLAttributes, AnchorHTMLAttributes, ReactNode } from "react";
import Icon, { type IconName } from "./Icon";
import styles from "./workspace.module.css";

export function Workspace({ children }: { children: ReactNode }) {
  return <div className={styles.workspace} data-qv-workspace>{children}</div>;
}
export function PageHeading({ eyebrow, title, description, actions }: { eyebrow?: string; title: string; description?: string; actions?: ReactNode }) {
  return <div className={styles.pageHeading} data-qv-heading>
    <div>{eyebrow && <p className={styles.eyebrow}>{eyebrow}</p>}<h1>{title}</h1>{description && <p className={styles.description}>{description}</p>}</div>
    {actions && <div className={styles.actions}>{actions}</div>}
  </div>;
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
export function InlineNote({ children, icon = "shield" }: { children: ReactNode; icon?: IconName }) {
  return <div className={styles.note}><Icon name={icon} /><div>{children}</div></div>;
}
