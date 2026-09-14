"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Image from "next/image";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import ThemeController from "@/app/components/ThemeController";
import { navigationFor, workspaceFor, workspaceLabels, isActiveRoute, dockLabel, type Workspace, type NavItem } from "@/lib/ui-navigation";
import ModalLayer from "./ModalLayer";
import Icon, { navigationIcon } from "./Icon";
import styles from "./navigation.module.css";

function Navigation({ workspace, ar, path, onNavigate }: { workspace: Workspace; ar: boolean; path: string; onNavigate?: () => void }) {
  const [query, setQuery] = useState("");
  const search = query.trim().toLocaleLowerCase();
  const navigation = navigationFor(workspace);
  const matches = (item: NavItem) => `${item.en} ${item.ar}`.toLocaleLowerCase().includes(search);
  const primary = navigation.primary.filter(matches);
  const groups = navigation.groups.map(group => ({ ...group, items: group.items.filter(matches) })).filter(group => group.items.length);
  const link = (item: NavItem) => <a key={item.href} href={item.href} onClick={onNavigate} aria-current={isActiveRoute(path, item.href) ? "page" : undefined}><Icon name={navigationIcon(item.href)} /><span>{ar ? item.ar : item.en}</span></a>;
  return <nav className={styles.navigation} aria-label={ar ? "مساحات العمل" : "Workspaces"}>
    <label className={styles.search}><span>{ar ? "ابحث في الأدوات" : "Find a workspace"}</span><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder={ar ? "بحث…" : "Search…"} /></label>
    <div className={styles.links}>{primary.map(link)}</div>
    {groups.map(group => <details key={`${group.en}:${Boolean(search)}:${path}`} open={Boolean(search) || group.items.some(item => isActiveRoute(path, item.href))}>
      <summary>{ar ? group.ar : group.en}</summary><div className={styles.links}>{group.items.map(link)}</div>
    </details>)}
    {search && primary.length + groups.length === 0 && <p role="status">{ar ? "لا توجد نتائج" : "No matching workspaces"}</p>}
  </nav>;
}

export default function GlobalChrome() {
  const path = usePathname() || "/";
  const workspace = workspaceFor(path);
  const [locale, setLocale] = useReyatiLocale();
  const ar = locale === "ar";
  const [menuOpen, setMenuOpen] = useState(false);
  const [identity, setIdentity] = useState<string>("");
  useEffect(() => {
    if (!workspace) return;
    const controller = new AbortController();
    fetch("/api/me", { cache: "no-store", signal: controller.signal }).then(async response => {
      if (!response.ok) return;
      const payload = await response.json() as { user?: { displayName?: string; email?: string } };
      if (!controller.signal.aborted) setIdentity(payload.user?.displayName || payload.user?.email || "");
    }).catch(() => { /* Page-owned auth/error states remain authoritative. */ });
    return () => controller.abort();
  }, [workspace]);
  if (!workspace) return <div className={`${styles.authTheme} ${/^\/sign-(in|up)(\/|$)/.test(path) ? styles.authEntryTheme : ""}`}><ThemeController /></div>;
  const navigation = navigationFor(workspace);
  const title = workspaceLabels[workspace][ar ? "ar" : "en"];
  const identityInitials = identity.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join("").toLocaleUpperCase();
  return <>
    <header className={styles.header} data-global-chrome data-ui-role={workspace}>
      <button type="button" className={styles.menuButton} onClick={() => setMenuOpen(true)} aria-label={ar ? "فتح قائمة التنقل" : "Open navigation menu"} aria-expanded={menuOpen} aria-controls="qv-workspace-menu"><Icon name="menu" /></button>
      <a href="/" className={styles.brand} aria-label={ar ? "كيفايا الرئيسية" : "Qivaya home"}><Image className={styles.brandLight} src="/brand/qivaya-logo-primary.png" alt="Qivaya" width={144} height={46} priority /><Image className={styles.brandDark} src="/brand/qivaya-logo-reversed.png" alt="Qivaya" width={144} height={46} priority /></a>
      {workspace === "patient" ? <nav className={styles.primary} aria-label={ar ? "التنقل الرئيسي" : "Primary navigation"}>{navigation.primary.map(item => <a href={item.href} key={item.href} aria-current={isActiveRoute(path, item.href) ? "page" : undefined}>{ar ? item.ar : item.en}</a>)}</nav> : <span className={styles.context}>{title}</span>}
      <div className={styles.actions}>
        <ThemeController />
        <button type="button" className={styles.locale} onClick={() => setLocale(ar ? "en" : "ar")} lang={ar ? "en" : "ar"} aria-label={ar ? "Switch to English" : "التبديل إلى العربية"}><span className={styles.localeFull}>{ar ? "English" : "العربية"}</span><span className={styles.localeCompact}>{ar ? "EN" : "ع"}</span></button>
        <a className={styles.account} href="/auth" title={identity || undefined} aria-label={identity ? `${ar ? "فتح الحساب" : "Open account"}: ${identity}` : (ar ? "فتح الحساب" : "Open account")}>
          <span className={styles.accountAvatar} aria-hidden="true">{identityInitials || <Icon name="user" />}</span>
          <span className={styles.accountLabel}>{ar ? "الحساب" : "Account"}</span>
        </a>
      </div>
    </header>
    {workspace !== "patient" && <aside className={styles.sidebar} data-global-chrome><Navigation workspace={workspace} ar={ar} path={path} /><a href="/auth" className={styles.switcher}>{ar ? "تبديل مساحة العمل" : "Switch workspace"} →</a><small>{ar ? "الوصول خاضع للصلاحيات" : "Access is checked for every request"}</small></aside>}
    <nav className={styles.dock} data-global-chrome aria-label={ar ? "التنقل السريع" : "Quick navigation"}>
      {navigation.primary.slice(0, 4).map(item => <a key={item.href} href={item.href} aria-label={ar ? item.ar : item.en} aria-current={isActiveRoute(path, item.href) ? "page" : undefined}><Icon name={navigationIcon(item.href)} /><b>{dockLabel(item, ar ? "ar" : "en")}</b></a>)}
      <button type="button" onClick={() => setMenuOpen(true)} aria-expanded={menuOpen} aria-controls="qv-workspace-menu"><Icon name="menu" /><b>{ar ? "المزيد" : "More"}</b></button>
    </nav>
    {menuOpen && <ModalLayer className={styles.menuLayer} aria-label={title}><section id="qv-workspace-menu" className={styles.menu}>
      <div className={styles.menuHeading}><h2>{title}</h2><button type="button" data-modal-close onClick={() => setMenuOpen(false)} aria-label={ar ? "إغلاق القائمة" : "Close navigation"}><Icon name="close" /></button></div>
      <Navigation workspace={workspace} ar={ar} path={path} onNavigate={() => setMenuOpen(false)} />
      <a className={styles.switcher} href="/auth">{ar ? "تبديل مساحة العمل" : "Switch workspace"} →</a>
    </section></ModalLayer>}
  </>;
}
