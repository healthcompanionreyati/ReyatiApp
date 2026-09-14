"use client";

import type { ReactNode } from "react";
import { useReyatiLocale } from "./ReyatiLocaleProvider";

import {
  ActionLink,
  InlineNote,
  PageHeading,
  Workspace,
} from "@/app/ui/Workspace";
import ui from "@/app/ui/operations.module.css";
import styles from "./admin-operations-workspace.module.css";

type AdminOperationsWorkspaceProps = {
  role?: "admin" | "partner";
  arabic?: boolean;
  eyebrow?: string;
  title: string;
  description?: string;
  boundaryTitle?: string;
  boundaryDescription?: string;
  companionHref?: string;
  companionLabel?: string;
  actions?: ReactNode;
  summary?: ReactNode;
  bodyClassName?: string;
  children: ReactNode;
};

export function OperationsWorkspace({
  role = "admin",
  arabic: suppliedArabic,
  eyebrow,
  title,
  description,
  boundaryTitle,
  boundaryDescription,
  companionHref,
  companionLabel,
  actions,
  summary,
  bodyClassName = "",
  children,
}: AdminOperationsWorkspaceProps) {
  const { lang } = useReyatiLocale();
  const arabic = suppliedArabic ?? lang === "ar";
  return (
    <main
      id="main-content"
      className={`${ui.page} ${styles.root}`}
      dir={arabic ? "rtl" : "ltr"}
      data-ui-admin-operations={role === "admin" || undefined}
      data-ui-partner-operations={role === "partner" || undefined}
    >
      <Workspace>
        <div className={ui.stack}>
          <PageHeading
            eyebrow={eyebrow}
            title={title}
            description={description}
            actions={
              <>
                <ActionLink
                  href={role === "admin" ? "/admin" : "/partner"}
                  icon="home"
                >
                  {role === "admin"
                    ? arabic
                      ? "مركز العمليات"
                      : "Operations centre"
                    : arabic
                      ? "مساحة الشريك"
                      : "Partner workspace"}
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
          {summary ? <div className={styles.summary}>{summary}</div> : null}
          {boundaryTitle || boundaryDescription ? (
            <InlineNote icon="shield">
              {boundaryTitle ? <b>{boundaryTitle}</b> : null}
              {boundaryDescription ? <p>{boundaryDescription}</p> : null}
            </InlineNote>
          ) : null}
          <div className={`${styles.body} ${bodyClassName}`}>{children}</div>
        </div>
      </Workspace>
    </main>
  );
}

export default function AdminOperationsWorkspace(
  props: Omit<AdminOperationsWorkspaceProps, "role">,
) {
  return <OperationsWorkspace {...props} role="admin" />;
}
