import type { ReactNode } from "react";
import {
  ActionLink,
  InlineNote,
  PageHeading,
  Workspace,
} from "@/app/ui/Workspace";
import ui from "@/app/ui/operations.module.css";
import styles from "./provider-governance-workspace.module.css";

type ProviderGovernanceWorkspaceProps = {
  arabic: boolean;
  eyebrow: string;
  title: string;
  description: string;
  boundaryTitle: string;
  boundaryDescription: string;
  companionHref: string;
  companionLabel: string;
  children: ReactNode;
};

export default function ProviderGovernanceWorkspace({
  arabic,
  eyebrow,
  title,
  description,
  boundaryTitle,
  boundaryDescription,
  companionHref,
  companionLabel,
  children,
}: ProviderGovernanceWorkspaceProps) {
  return (
    <main
      id="main-content"
      className={`${ui.page} ${styles.root}`}
      dir={arabic ? "rtl" : "ltr"}
      data-ui-provider-governance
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
                <ActionLink href={companionHref} icon="arrow" variant="quiet">
                  {companionLabel}
                </ActionLink>
              </>
            }
          />
          <InlineNote icon="shield">
            <b>{boundaryTitle}</b>
            <p>{boundaryDescription}</p>
          </InlineNote>
          <div className={styles.body}>{children}</div>
        </div>
      </Workspace>
    </main>
  );
}
