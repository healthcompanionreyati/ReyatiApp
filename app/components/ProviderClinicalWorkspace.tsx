import type { ReactNode } from "react";
import {
  ActionLink,
  InlineNote,
  PageHeading,
  Workspace,
} from "@/app/ui/Workspace";
import ui from "@/app/ui/operations.module.css";
import styles from "./provider-governance-workspace.module.css";

type ProviderClinicalWorkspaceProps = {
  arabic?: boolean;
  eyebrow: string;
  title: string;
  description: string;
  boundaryTitle?: string;
  boundaryDescription?: string;
  companionHref?: string;
  companionLabel?: string;
  className?: string;
  children: ReactNode;
};

export default function ProviderClinicalWorkspace({
  arabic = false,
  eyebrow,
  title,
  description,
  boundaryTitle,
  boundaryDescription,
  companionHref,
  companionLabel,
  className = "",
  children,
}: ProviderClinicalWorkspaceProps) {
  return (
    <main
      id="main-content"
      className={`${ui.page} ${styles.root} ${className}`}
      dir={arabic ? "rtl" : "ltr"}
      data-ui-provider-clinical
    >
      <Workspace>
        <div className={ui.stack}>
          <PageHeading
            eyebrow={eyebrow}
            title={title}
            description={description}
            actions={
              <>
                <ActionLink href="/provider" icon="home">
                  {arabic ? "مساحة مقدم الرعاية" : "Provider workspace"}
                </ActionLink>
                {companionHref && companionLabel ? (
                  <ActionLink href={companionHref} icon="arrow" variant="quiet">
                    {companionLabel}
                  </ActionLink>
                ) : null}
              </>
            }
          />
          {boundaryTitle && boundaryDescription ? (
            <InlineNote icon="shield">
              <b>{boundaryTitle}</b>
              <p>{boundaryDescription}</p>
            </InlineNote>
          ) : null}
          <div className={styles.body}>{children}</div>
        </div>
      </Workspace>
    </main>
  );
}
