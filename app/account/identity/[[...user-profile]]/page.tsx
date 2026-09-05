import { UserProfile } from "@clerk/nextjs";
import { ActionLink, InlineNote, PageHeading, Workspace } from "@/app/ui/Workspace";
import styles from "./identity.module.css";

export const metadata = { title: "Password and MFA" };

export default function AccountIdentityPage() {
  return <main id="main-content">
    <Workspace>
      <PageHeading eyebrow="Secure identity" title="Password and multi-factor authentication" description="Manage the sign-in methods protecting your Qivaya account. Sensitive credentials are handled by the identity service and are never stored or displayed by Qivaya." actions={<><ActionLink href="/account/security">Security sessions</ActionLink><ActionLink href="/account/profile" variant="quiet">Account profile</ActionLink></>} />
      <InlineNote><div><b>Identity-service boundary</b><p>Credential and recovery changes are completed inside the protected identity panel below.</p></div></InlineNote>
      <section className={styles.profile} aria-label="Identity settings">
      <UserProfile
        path="/account/identity"
        routing="path"
        appearance={{ variables: { colorPrimary: "var(--qv-primary)", borderRadius: "var(--qv-radius-md)", fontFamily: "var(--qv-font-body)" } }}
      />
      </section>
    </Workspace>
  </main>;
}
