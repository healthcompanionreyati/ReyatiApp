"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";

import { primary, groups, type NavItem } from "@/lib/ui-navigation-admin";

function NavLink({ item, ar, active }: { item: NavItem; ar: boolean; active: boolean }) {
  return <a className={`admin-verification-link${active ? " active" : ""}`} href={item.href} aria-current={active ? "page" : undefined}>
    <span aria-hidden="true">{item.icon}</span><b>{ar ? item.ar : item.en}</b>
  </a>;
}

export default function AdminNavigation({ ar }: { ar: boolean }) {
  const path = usePathname();
  const [query, setQuery] = useState("");
  const normalized = query.trim().toLocaleLowerCase(ar ? "ar" : "en");
  const filteredPrimary = primary.filter((item) => `${item.en} ${item.ar}`.toLocaleLowerCase().includes(normalized));
  const filtered = groups.map((group) => ({ ...group, items: group.items.filter((item) => `${item.en} ${item.ar}`.toLocaleLowerCase().includes(normalized)) })).filter((group) => group.items.length);
  const resultCount = filteredPrimary.length + filtered.reduce((count, group) => count + group.items.length, 0);

  return <nav className="admin-navigation" aria-label={ar ? "تنقل عمليات المنصة" : "Platform operations navigation"}>
    <div className="admin-nav-search">
      <span aria-hidden="true">⌕</span>
      <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => { if (event.key === "Escape") { event.preventDefault(); setQuery(""); } }} placeholder={ar ? "ابحث في الأدوات" : "Find a workspace"} aria-label={ar ? "ابحث في الأدوات" : "Find a workspace"}/>
      {query && <button type="button" onClick={() => setQuery("")} aria-label={ar ? "مسح البحث" : "Clear workspace search"}>×</button>}
    </div>
    {normalized && <p className="admin-nav-results" role="status">{ar ? `${resultCount} نتيجة` : `${resultCount} ${resultCount === 1 ? "workspace" : "workspaces"} found`}</p>}
    {filteredPrimary.length > 0 && <div className="admin-nav-primary">{filteredPrimary.map((item) => <NavLink key={item.href} item={item} ar={ar} active={item.href === "/admin" ? path === item.href : path === item.href || path.startsWith(`${item.href}/`)}/>)}</div>}
    <div className="admin-nav-groups">
      {filtered.map((group) => <details key={`${group.en}:${normalized ? "search" : "browse"}:${path}`} open={Boolean(normalized) || group.items.some((item) => path === item.href || path.startsWith(`${item.href}/`))}>
        <summary><span>{ar ? group.ar : group.en}</span><i aria-hidden="true">⌄</i></summary>
        <div>{group.items.map((item) => <NavLink key={item.href} item={item} ar={ar} active={path === item.href || path.startsWith(`${item.href}/`)}/>)}</div>
      </details>)}
      {normalized && resultCount === 0 && <p className="admin-nav-empty">{ar ? "لا توجد أدوات مطابقة" : "No matching workspaces"}</p>}
    </div>
  </nav>;
}
