"use client";

import Image from "next/image";
import Icon from "./Icon";
import styles from "./system-state.module.css";

type SystemStateProps = {
  eyebrow: string;
  title: string;
  message: string;
  note: string;
  tone?: "loading" | "error";
  retry?: () => void;
  showDestinations?: boolean;
};

export default function SystemState({ eyebrow, title, message, note, tone = "error", retry, showDestinations = true }: SystemStateProps) {
  const loading = tone === "loading";
  return <main className={styles.shell} id="main-content" data-state={tone}>
    <section className={styles.card} role={loading ? "status" : "alert"} aria-live={loading ? "polite" : "assertive"} aria-busy={loading || undefined}>
      <Image className={styles.logo} src="/brand/qivaya-logo-primary.png" alt="Qivaya" width={132} height={50} priority />
      <span className={styles.mark} aria-hidden="true">{loading ? <><i/><i/><i/></> : <Icon name="info" />}</span>
      <p className={styles.eyebrow}>{eyebrow}</p>
      <h1>{title}</h1>
      <p className={styles.message}>{message}</p>
      {!loading && (retry || showDestinations) ? <div className={styles.actions}>
        {retry ? <button type="button" onClick={retry}><Icon name="refresh" />Try again</button> : null}
        {showDestinations ? <><a href="/"><Icon name="home" />Return home</a><a className={styles.secondary} href="/support"><Icon name="help" />Contact support</a></> : null}
      </div> : null}
      <small>{note}</small>
    </section>
  </main>;
}
