import Image from "next/image";
import type { ComponentProps, ReactNode } from "react";
import type { SignIn } from "@clerk/nextjs";
import styles from "./auth-entry.module.css";

/** One theme contract for every step of Clerk's sign-in and sign-up flows. */
export const authAppearance = {
  variables: {
    colorPrimary: "var(--qv-primary)",
    colorPrimaryForeground: "var(--qv-on-primary)",
    colorForeground: "var(--qv-text)",
    colorMutedForeground: "var(--qv-text-soft)",
    colorBackground: "var(--qv-surface)",
    colorInput: "var(--qv-surface)",
    colorInputForeground: "var(--qv-text)",
    colorMuted: "var(--qv-surface-soft)",
    colorNeutral: "var(--qv-text)",
    colorBorder: "var(--qv-border-strong)",
    colorRing: "var(--qv-primary)",
    colorDanger: "var(--qv-danger)",
    colorSuccess: "var(--qv-success)",
    colorWarning: "var(--qv-warning)",
    borderRadius: "var(--qv-radius-md)",
    fontFamily: "var(--qv-font-body)",
    fontSize: "var(--qv-font-sm)",
  },
  elements: {
    rootBox: styles.widget,
    cardBox: styles.cardBox,
    card: styles.card,
    header: styles.widgetHeader,
    headerTitle: styles.widgetTitle,
    headerSubtitle: styles.muted,
    form: styles.form,
    formFieldLabel: styles.label,
    formFieldInput: styles.input,
    otpCodeFieldInput: styles.input,
    formButtonPrimary: styles.primary,
    socialButtonsBlockButton: styles.social,
    socialButtonsBlockButtonText: styles.label,
    dividerText: styles.muted,
    footer: styles.footer,
    footerActionText: styles.muted,
    footerActionLink: styles.link,
    identityPreviewText: styles.label,
  },
} satisfies NonNullable<ComponentProps<typeof SignIn>["appearance"]>;

export default function AuthEntry({ mode, children }: { mode: "sign-in" | "sign-up"; children: ReactNode }) {
  const signingIn = mode === "sign-in";
  return <main className={styles.shell} id="main-content">
    <section className={styles.intro} aria-labelledby="auth-entry-title">
      <a className={styles.brand} href="/" aria-label="Qivaya home">
        <Image className={styles.logoLight} src="/brand/qivaya-logo-primary.png" alt="Qivaya" width={180} height={58} priority />
        <Image className={styles.logoDark} src="/brand/qivaya-logo-reversed.png" alt="Qivaya" width={180} height={58} priority />
      </a>
      <p className={styles.eyebrow}>Care, intelligently connected</p>
      <h1 id="auth-entry-title">{signingIn ? "Welcome to Qivaya" : "Your care journey starts here"}</h1>
      <p className={styles.description}>{signingIn ? "Continue to your private healthcare workspace." : "One secure account for appointments, records, and care coordination."}</p>
      <a className={styles.help} href="/support">Need help?</a>
    </section>
    <div className={styles.stage}>{children}</div>
  </main>;
}
