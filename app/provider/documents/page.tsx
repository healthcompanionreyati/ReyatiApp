"use client";

import { useCallback, useEffect, useState } from "react";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import ProviderClinicalWorkspace from "@/app/components/ProviderClinicalWorkspace";

type SharedDocument = { shareId: string; documentId: string; patientName: string; category: string; verificationStatus: string; contentType: string; sizeBytes: number; pageCount: number | null; capturedAt: string | null; purpose: string; expiresAt: string };
function label(value: string) { return value.replaceAll("_", " ").replace(/^./, (letter) => letter.toUpperCase()); }
function date(value: string | null, lang: "en" | "ar") { return value ? new Intl.DateTimeFormat(lang === "ar" ? "ar-QA" : "en-QA", { timeZone: "Asia/Qatar", dateStyle: "medium" }).format(new Date(value)) : (lang === "ar" ? "غير مسجل" : "Not recorded"); }

export default function ProviderDocumentsPage() {
  const [lang] = useReyatiLocale(); const ar = lang === "ar";
  const [documents, setDocuments] = useState<SharedDocument[]>([]); const [contentAccessEnabled, setContentAccessEnabled] = useState(false); const [loading, setLoading] = useState(true); const [error, setError] = useState(""); const [downloading, setDownloading] = useState("");
  const load = useCallback(async (signal?: AbortSignal) => {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/provider/documents", { cache: "no-store", signal });
      if (response.status === 401) { window.location.assign("/sign-in?redirect_url=/provider/documents"); return; }
      const payload = await response.json().catch(() => ({})) as { data?: { documents: SharedDocument[]; contentAccessEnabled: boolean } };
      if (!response.ok || !payload.data) throw new Error(response.status === 403 ? (ar ? "يلزم ملف مقدم رعاية موثّق." : "A verified provider profile is required.") : (ar ? "المستندات المشتركة غير متاحة مؤقتاً." : "Shared documents are temporarily unavailable."));
      setDocuments(payload.data.documents); setContentAccessEnabled(payload.data.contentAccessEnabled);
    } catch (caught) {
      if (caught instanceof DOMException && caught.name === "AbortError") return;
      setError(caught instanceof Error ? caught.message : (ar ? "المستندات المشتركة غير متاحة مؤقتاً." : "Shared documents are temporarily unavailable."));
    } finally { if (!signal?.aborted) setLoading(false); }
  }, [ar]);
  useEffect(() => { const controller = new AbortController(); queueMicrotask(() => void load(controller.signal)); return () => controller.abort(); }, [load]);

  async function download(document: SharedDocument) {
    setDownloading(document.documentId); setError("");
    try {
      const grantResponse = await fetch("/api/documents/access", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ documentId: document.documentId }) });
      const grant = await grantResponse.json().catch(() => ({})) as { data?: { token: string }; error?: string };
      if (!grantResponse.ok || !grant.data) throw new Error(grant.error || (ar ? "تعذر فتح المستند." : "The document could not be opened."));
      const contentResponse = await fetch("/api/documents/content", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token: grant.data.token }) });
      if (!contentResponse.ok) throw new Error(ar ? "تعذر تنزيل المستند." : "The document could not be downloaded.");
      const extension = document.contentType === "application/pdf" ? "pdf" : document.contentType === "image/jpeg" ? "jpg" : "png";
      const url = URL.createObjectURL(await contentResponse.blob()); const anchor = window.document.createElement("a");
      anchor.href = url; anchor.download = `qivaya-shared-${document.category}.${extension}`; anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
    } catch (caught) { setError(caught instanceof Error ? caught.message : ar ? "تعذر تنزيل المستند." : "The document could not be downloaded."); }
    finally { setDownloading(""); }
  }

  return <ProviderClinicalWorkspace
    arabic={ar}
    eyebrow={ar ? "وصول مصرح به من المريض" : "PATIENT-AUTHORIZED ACCESS"}
    title={ar ? "المستندات المشتركة" : "Shared documents"}
    description={ar ? "اعرض فقط بيانات المستند النشطة والمحددة زمنياً التي منحها مرضى مرتبطون بمواعيدك." : "See only active, time-limited document metadata granted by appointment-linked patients."}
    boundaryTitle={contentAccessEnabled ? (ar ? "تسليم المستند المحمي نشط" : "Protected delivery is active") : (ar ? "وصول إلى البيانات الوصفية فقط" : "Metadata-only access is active")}
    boundaryDescription={contentAccessEnabled ? (ar ? "يتطلب كل تنزيل منحة قصيرة العمر، ويعاد التحقق من الموافقة والدور قبل التسليم." : "Every download requires a short-lived grant, with consent and role rechecked before delivery.") : (ar ? "ستظهر أزرار التنزيل عند تفعيل بوابة التسليم الخاصة." : "Download controls appear only when private delivery is activated.")}
    companionHref="/provider/patients"
    companionLabel={ar ? "المرضى" : "Patients"}
  >
      <div className="provider-workspace provider-documents-workspace"><button type="button" onClick={() => void load()}>{ar ? "تحديث" : "Refresh"}</button>
        {error && <div className="provider-live-error"><span>{error}</span><button onClick={() => void load()}>{ar ? "حاول مرة أخرى" : "Try again"}</button></div>}
        {loading ? <div className="provider-live-state"><span>◌</span><h2>{ar ? "جارٍ تحميل منح الوصول النشطة" : "Loading active access grants"}</h2><p>{ar ? "جارٍ التحقق من الانتهاء والموافقة ونطاق مقدم الرعاية." : "Checking expiry, consent, and provider scope."}</p></div> : documents.length === 0 ? <div className="provider-live-card provider-live-state"><span>▤</span><h2>{ar ? "لا توجد مستندات مشتركة معك" : "No documents shared with you"}</h2><p>{ar ? "ستظهر بيانات المستند المعتمدة من المريض هنا أثناء سريان منحة الوصول." : "Patient-approved document metadata will appear here while its access grant is active."}</p></div> : <section className="provider-shared-documents">{documents.map((document) => <article key={document.shareId}><span className="document-icon">▤</span><div><p>{label(document.category)}</p><h2>{document.patientName}</h2><span>{document.pageCount ? `${document.pageCount} ${ar ? "صفحة" : "pages"} · ` : ""}{label(document.verificationStatus)} · {ar ? "التقاط" : "Captured"} {date(document.capturedAt, lang)}</span><small>{label(document.purpose)} · {ar ? "ينتهي الوصول" : "Access expires"} {date(document.expiresAt, lang)}</small></div>{contentAccessEnabled ? <button type="button" className="provider-document-download" disabled={downloading === document.documentId} onClick={() => void download(document)}>{downloading === document.documentId ? (ar ? "جارٍ الفتح…" : "Opening…") : (ar ? "تنزيل آمن" : "Secure download")}</button> : <span className="documents-status ready">{ar ? "بيانات فقط" : "Metadata only"}</span>}</article>)}</section>}
      </div>
  </ProviderClinicalWorkspace>;
}
