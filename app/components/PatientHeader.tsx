"use client";
import Image from "next/image";
import { useRef, useState } from "react";
import Wayfinding from "./Wayfinding";
import "./patient-bar.css";

const links = [
  ["home","/","Home","الرئيسية"],
  ["care","/providers","Find care","البحث عن رعاية"],
  ["appointments","/appointments","Appointments","المواعيد"],
  ["health","/wallet","Health records","السجلات"],
  ["messages","/notifications","Updates","التحديثات"],
  ["account","/auth","Account","الحساب"],
  ["navigator","/navigator","Care Navigator","موجّه الرعاية"]
] as const;
type Props = { ar:boolean; displayName:string; onLocaleChange:()=>void; active?:typeof links[number][0] };
export default function PatientHeader({ar, onLocaleChange, active="home"}:Props) {
  const [open,setOpen]=useState(false);
  const toggle=useRef<HTMLButtonElement>(null);
  const i=ar?3:2;
  const selected=links.find(l=>l[0]===active) || links[0];
  return <>
    <header className="qv-bar" dir={ar?"rtl":"ltr"} onKeyDown={e=>{if(e.key==="Escape"){setOpen(false);toggle.current?.focus();}}}
      onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setOpen(false);}}>
      <a href="/" className="qv-logo" aria-label={ar?"كيفايا الرئيسية":"Qivaya home"}><Image src="/brand/qivaya-logo-primary.png" alt="Qivaya" width={144} height={46} priority/></a>
      <button type="button" ref={toggle} className="qv-menu" aria-controls="qv-links" aria-expanded={open} onClick={()=>setOpen(!open)}>{open?(ar?"إغلاق":"Close"):(ar?"القائمة":"Menu")}</button>
      <nav id="qv-links" data-open={open} aria-label={ar?"التنقل الرئيسي":"Primary navigation"}>
        {links.slice(0,5).map(l=><a key={l[0]} href={l[1]} aria-current={l[0]===active?"page":undefined}>{l[i]}</a>)}
      </nav>
      <button type="button" className="qv-lang" onClick={onLocaleChange} lang={ar?"en":"ar"}>{ar?"English":"العربية"}</button>
      <a className="qv-account" href="/auth">{links[5][i]}</a>
    </header>
    <Wayfinding ar={ar} title={selected[i]}/>
  </>;
}
