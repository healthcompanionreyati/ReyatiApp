"use client";
import Image from "next/image";
import { useRef, useState } from "react";
import Wayfinding from "./Wayfinding";
import "./patient-bar.css";

const links = [
  { key: "home", href: "/", en: "Home", ar: "الرئيسية" },
  { key: "care", href: "/providers", en: "Find care", ar: "البحث عن رعاية" },
  { key: "appointments", href: "/appointments", en: "Appointments", ar: "المواعيد" },
  { key: "health", href: "/wallet", en: "Health records", ar: "السجلات" },
  { key: "messages", href: "/notifications", en: "Updates", ar: "التحديثات" },
  { key: "account", href: "/auth", en: "Account", ar: "الحساب" },
  { key: "navigator", href: "/navigator", en: "Care Navigator", ar: "موجّه الرعاية" }
] as const;
type Props = { ar:boolean; displayName:string; onLocaleChange:()=>void; active?:typeof links[number]["key"] };
export default function PatientHeader({ar, onLocaleChange, active="home"}:Props) {
  const [open,setOpen]=useState(false);
  const toggle=useRef<HTMLButtonElement>(null);
  const i = ar ? "ar" : "en";
  const selected=links.find(l=>l.key===active) || links[0];
  return <>
    <header className="qv-bar" dir={ar?"rtl":"ltr"} onKeyDown={e=>{if(e.key==="Escape"){setOpen(false);toggle.current?.focus();}}}
      onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setOpen(false);}}>
      <a href="/" className="qv-logo" aria-label={ar?"كيفايا الرئيسية":"Qivaya home"}><Image src="/brand/qivaya-logo-primary.png" alt="Qivaya" width={144} height={46} priority/></a>
      <button type="button" ref={toggle} className="qv-menu" aria-controls="qv-links" aria-expanded={open} onClick={()=>setOpen(!open)}>{open?(ar?"إغلاق":"Close"):(ar?"القائمة":"Menu")}</button>
      <nav id="qv-links" data-open={open} aria-label={ar ? "التنقل الرئيسي" : "Primary navigation"}>
        {links.slice(0,5).map(l=><a key={l.key} href={l.href} aria-current={l.key===active?"page":undefined}>{l[i]}</a>)}
      </nav>
      <button type="button" className="app-locale" onClick={onLocaleChange} lang={ar?"en":"ar"}>{ar?"English":"العربية"}</button>
      <a className={`app-account ${active === "account" ? "active" : ""}`} aria-current={active === "account" ? "page" : undefined} href="/auth">{links[5][i]}</a>
    </header>
    <Wayfinding ar={ar} title={selected[i]}/>
  </>;
}
