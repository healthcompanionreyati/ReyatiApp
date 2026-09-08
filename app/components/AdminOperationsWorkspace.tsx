import type { ReactNode } from "react";

import {
  ActionLink,
  InlineNote,
  PageHeading,
  Workspace,
} from "@/app/ui/Workspace";
import ui from "@/app/ui/operations.module.css";
import styles from "./admin-operations-workspace.module.css";

type AdminOperationsWorkspaceProps = {
  arabic?: boolean;
  eyebrow: string;
  title: string;
  description: string;
  boundaryTitle: string;
  boundaryDescription: string;
  companionHref?: string;
  companionLabel?: string;
  actions?: ReactNode;
  bodyClassName?: string;
  children: ReactNode;
};

export default function AdminOperationsWorkspace({
  arabic = false,
  eyebrow,
  title,
  description,
  boundaryTitle,
  boundaryDescription,
  companionHref,
  companionLabel,
  actions,
  bodyClassName = "",
  children,
}: AdminOperationsWorkspaceProps) {
  return (
    <main
      id="main-content"
      className={`${ui.page} ${styles.root}`}
      dir={arabic ? "rtl" : "ltr"}
      data-ui-admin-operations
    >
      <Workspace>
        <div className={ui.stack}>
          <PageHeading
            eyebrow={eyebrow}
            title={title}
            description={description}
            actions={
              <>
                <ActionLink href="/admin" icon="home">
                  {arabic ? "مركز العمليات" : "Operations centre"}
                </ActionLink>
                {companionHref && companionLabel ? (
                  <ActionLink href={companionHref} icon="arrow" variant="quiet">
                    {companionLabel}
                  </ActionLink>
                ) : null}
                {actions}
              </>
            }
          />
          <InlineNote icon="shield">
            <b>{boundaryTitle}</b>
            <p>{boundaryDescription}</p>
          </InlineNote>
          <div className={`${styles.body} ${bodyClassName}`}>{children}</div>
        </div>
      </Workspace>
    </main>
  );
}
