"use client";
import { usePathname } from "next/navigation";
import "./wayfinding.css";

export function welcome(name: string | null | undefined, ar: boolean) {
  const clean = name?.trim() || "";
  const first = clean.split(/\s+/)[0];
  return clean.length <= 48 && !clean.includes("@") && /^[\p{L}][\p{L}\p{M}'’-]{0,17}$/u.test(first)
    ? (ar ? `مرحباً، ${first}` : `Welcome, ${first}`)
    : (ar ? "مرحباً بعودتك" : "Welcome back");
}

export function previousPage(ref: string, origin: string, current: string) {
  try {
    const url = new URL(ref);
    const path = url.pathname;
    if (url.origin === origin && path !== current && /^\/(providers|wallet|appointments|notifications|navigator|journeys|auth|saved-care|facilities|support|account|family|payments|messages|admin|provider|partner)(\/[a-z0-9_-]+)*\/?$/i.test(path)) return path;
  } catch { /* Direct entry or unavailable referrer. */ }
  return "/";
}

export default function Wayfinding({ar, title}: {ar: boolean; title: string}) {
  const path = usePathname() || "/";
  if (path === "/") return null;
  return <nav className="qv-way" dir={ar ? "rtl" : "ltr"} aria-label={ar ? "مسار الصفحة" : "Page navigation"}>
    <a href="/" onClick={e => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || e.defaultPrevented) return;
      const dest = previousPage(document.referrer, location.origin, path);
      const nav = (window as Window & { navigation?: { currentEntry?: { index: number }; entries(): { url?: string }[] } }).navigation;
      const index = nav?.currentEntry?.index ?? -1;
      const previous = index > 0 ? nav?.entries()[index - 1]?.url : undefined;
      if (previous && dest !== "/" && previousPage(previous, location.origin, path) === dest) {
        e.preventDefault();
        window.history.back();
      } else if (dest !== "/") {
        e.preventDefault();
        window.location.replace(dest);
      }
    }}><span aria-hidden="true">{ar ? "→" : "←"}</span> {ar ? "رجوع" : "Back"}</a>
    <a href="/">{ar ? "الرئيسية" : "Home"}</a>
    <span aria-hidden="true">{ar ? "‹" : "›"}</span><strong aria-current="page">{title}</strong>
  </nav>;
}
