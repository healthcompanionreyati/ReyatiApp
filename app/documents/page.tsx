"use client";

import ModalLayer from "@/app/ui/ModalLayer";
import { type ChangeEvent, type FormEvent, useCallback, useEffect, useState } from "react";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import { reyatiDate, reyatiLabel, reyatiNumber } from "@/lib/reyati-i18n";
import Icon from "@/app/ui/Icon";
import { Action, EmptyState, PageHeading, SectionHeading, StatusBadge, Surface, Workspace as QivayaWorkspace } from "@/app/ui/Workspace";
import ui from "@/app/ui/operations.module.css";

type DocumentItem = {
  id: string;
  category: string;
  status: string;
  verificationStatus: string;
  contentType: string;
  sizeBytes: number;
  pageCount: number | null;
  capturedAt: string | null;
  malwareScanStatus: string;
  retentionState: string;
  createdAt: string;
};
type Share = { id: string; documentId: string; providerName: string; organizationName: string | null; purpose: string; status: string; expiresAt: string; revokedAt: string | null };
type Provider = { id: string; name: string; specialty: string; organizationName: string };
type Workspace = {
  documents: DocumentItem[];
  shares: Share[];
  eligibleProviders: Provider[];
  readiness: { uploadEnabled: boolean; deliveryEnabled: boolean; storageConfigured: boolean; malwareScannerConfigured: boolean };
  limits: { maxFileBytes: number; maxPages: number; maxShareDays: number; acceptedTypes: string[] };
};
type UploadSession = { id: string; version: number; status: string; expiresAt: string };

const categories = ["laboratory_report", "radiology_report", "prescription", "discharge_summary", "referral_letter", "vaccination_record", "medical_certificate", "insurance_card", "other"];

function size(bytes: number, lang: "en" | "ar") {
  return bytes < 1024 * 1024
    ? `${reyatiNumber(Math.ceil(bytes / 1024), lang)} KB`
    : `${reyatiNumber(bytes / 1024 / 1024, lang, { maximumFractionDigits: 1 })} MB`;
}

function documentExtension(contentType: string) {
  if (contentType === "application/pdf") return "pdf";
  if (contentType === "image/jpeg") return "jpg";
  return "png";
}

export default function MedicalDocumentsPage() {
  const [lang] = useReyatiLocale();
  const ar = lang === "ar";
  const title = useCallback((value: string) => reyatiLabel(value, lang), [lang]);
  const date = useCallback((value: string | null) => value ? reyatiDate(value, lang, { dateStyle: "medium" }) : ar ? "غير مسجل" : "Not recorded", [ar, lang]);
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [revoking, setRevoking] = useState("");
  const [downloading, setDownloading] = useState("");
  const [sharingDocument, setSharingDocument] = useState<DocumentItem | null>(null);
  const [providerId, setProviderId] = useState("");
  const [purpose, setPurpose] = useState("continuity_of_care");
  const [expiryDays, setExpiryDays] = useState(7);
  const [sharing, setSharing] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadCategory, setUploadCategory] = useState("other");
  const [uploading, setUploading] = useState(false);
  const [uploadStage, setUploadStage] = useState("");

  const load = useCallback(async (signal?: AbortSignal, quiet = false) => {
    if (!quiet) setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/patient/documents", { cache: "no-store", signal });
      if (response.status === 401) { window.location.assign("/sign-in?redirect_url=/documents"); return; }
      const payload = await response.json().catch(() => ({})) as { data?: Workspace; message?: string };
      if (!response.ok || !payload.data) throw new Error(ar ? "مستنداتك الطبية غير متاحة مؤقتاً." : payload.message || "Your medical documents are temporarily unavailable.");
      setWorkspace(payload.data);
    } catch (caught) {
      if (caught instanceof DOMException && caught.name === "AbortError") return;
      setError(ar ? "مستنداتك الطبية غير متاحة مؤقتاً." : caught instanceof Error ? caught.message : "Your medical documents are temporarily unavailable.");
    } finally {
      if (!signal?.aborted && !quiet) setLoading(false);
    }
  }, [ar]);

  useEffect(() => {
    const controller = new AbortController();
    queueMicrotask(() => void load(controller.signal));
    return () => controller.abort();
  }, [load]);

  const hasProcessingDocument = workspace?.documents.some((document) => document.status === "scanning" || document.malwareScanStatus === "pending") ?? false;
  useEffect(() => {
    if (!hasProcessingDocument) return;
    const timer = window.setInterval(() => void load(undefined, true), 8_000);
    return () => window.clearInterval(timer);
  }, [hasProcessingDocument, load]);

  async function revoke(shareId: string) {
    setRevoking(shareId); setError("");
    try {
      const response = await fetch("/api/patient/documents", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "revoke_share", shareId }) });
      const payload = await response.json().catch(() => ({})) as { message?: string };
      if (!response.ok) throw new Error(ar ? "تعذر إلغاء الوصول." : payload.message || "The share could not be revoked.");
      setNotice(ar ? "تم إلغاء وصول مقدم الرعاية فوراً." : "Provider access was revoked immediately.");
      await load(undefined, true);
    } catch (caught) { setError(ar ? "تعذر إلغاء الوصول." : caught instanceof Error ? caught.message : "The share could not be revoked."); }
    finally { setRevoking(""); }
  }

  async function share(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!sharingDocument || !providerId) return;
    setSharing(true); setError("");
    try {
      const response = await fetch("/api/patient/documents", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "share", documentId: sharingDocument.id, providerId, purpose, expiryDays }) });
      const payload = await response.json().catch(() => ({})) as { message?: string };
      if (!response.ok) throw new Error(ar ? "تعذر منح الوصول." : payload.message || "Access could not be granted.");
      setSharingDocument(null); setProviderId("");
      setNotice(ar ? "تم منح وصول محدد المدة وتسجيله في سجل التدقيق." : "Time-limited provider access granted and recorded in the audit ledger.");
      await load(undefined, true);
    } catch (caught) { setError(ar ? "تعذر منح الوصول." : caught instanceof Error ? caught.message : "Access could not be granted."); }
    finally { setSharing(false); }
  }

  function selectFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    setError("");
    if (!file || !workspace) { setUploadFile(file); return; }
    if (!workspace.limits.acceptedTypes.includes(file.type)) {
      setUploadFile(null);
      setError(ar ? "اختر ملف PDF أو JPEG أو PNG." : "Choose a PDF, JPEG, or PNG file.");
      event.target.value = "";
      return;
    }
    if (file.size < 1 || file.size > workspace.limits.maxFileBytes) {
      setUploadFile(null);
      setError(ar ? "يجب ألا يتجاوز حجم المستند 10 ميغابايت." : "The document must be no larger than 10 MB.");
      event.target.value = "";
      return;
    }
    setUploadFile(file);
  }

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!uploadFile || !workspace?.readiness.uploadEnabled) return;
    setUploading(true); setError(""); setUploadStage(ar ? "جارٍ إنشاء جلسة رفع محمية…" : "Creating protected upload session…");
    let session: UploadSession | null = null;
    try {
      const requestResponse = await fetch("/api/patient/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "request_upload", idempotencyKey: crypto.randomUUID(), category: uploadCategory, contentType: uploadFile.type, sizeBytes: uploadFile.size }),
      });
      const requestPayload = await requestResponse.json().catch(() => ({})) as { data?: UploadSession; message?: string };
      if (!requestResponse.ok || !requestPayload.data) throw new Error(requestPayload.message || (ar ? "تعذر بدء الرفع." : "The upload could not be started."));
      session = requestPayload.data;
      setUploadStage(ar ? "جارٍ تشفير النقل وتخزين المستند بشكل خاص…" : "Transferring securely to private storage…");
      const uploadResponse = await fetch("/api/documents/upload", {
        method: "POST",
        headers: { "Content-Type": uploadFile.type, "x-qivaya-upload-session-id": session.id, "x-qivaya-upload-version": String(session.version) },
        body: uploadFile,
      });
      const uploadPayload = await uploadResponse.json().catch(() => ({})) as { data?: { documentId: string }; error?: string };
      if (!uploadResponse.ok || !uploadPayload.data) throw new Error(uploadPayload.error || (ar ? "تعذر إكمال الرفع." : "The upload could not be completed."));
      setUploadOpen(false); setUploadFile(null); setUploadCategory("other");
      setNotice(ar ? "تم رفع المستند. يتم فحصه الآن قبل إتاحته." : "Document uploaded. It is being scanned before it becomes available.");
      await load(undefined, true);
    } catch (caught) {
      if (session) {
        await fetch("/api/patient/documents", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "cancel_upload", uploadSessionId: session.id, expectedVersion: session.version }) }).catch(() => undefined);
      }
      setError(caught instanceof Error ? caught.message : ar ? "تعذر رفع المستند." : "The document could not be uploaded.");
    } finally { setUploading(false); setUploadStage(""); }
  }

  async function download(document: DocumentItem) {
    setDownloading(document.id); setError("");
    try {
      const grantResponse = await fetch("/api/documents/access", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ documentId: document.id }) });
      const grant = await grantResponse.json().catch(() => ({})) as { data?: { token: string }; error?: string };
      if (!grantResponse.ok || !grant.data) throw new Error(grant.error || (ar ? "تعذر فتح المستند." : "The document could not be opened."));
      const contentResponse = await fetch("/api/documents/content", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token: grant.data.token }) });
      if (!contentResponse.ok) throw new Error(ar ? "تعذر تنزيل المستند." : "The document could not be downloaded.");
      const url = URL.createObjectURL(await contentResponse.blob());
      const anchor = window.document.createElement("a");
      anchor.href = url; anchor.download = `qivaya-${document.category}.${documentExtension(document.contentType)}`; anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
    } catch (caught) { setError(caught instanceof Error ? caught.message : ar ? "تعذر تنزيل المستند." : "The document could not be downloaded."); }
    finally { setDownloading(""); }
  }

  const uploadEnabled = workspace?.readiness.uploadEnabled ?? false;
  const deliveryEnabled = workspace?.readiness.deliveryEnabled ?? false;

  return <main className={ui.page} dir={ar ? "rtl" : "ltr"} id="main-content">
    <QivayaWorkspace><div className={ui.stack}>
      <PageHeading eyebrow={ar ? "خزنة مستندات مملوكة للمريض" : "Patient-owned document vault"} title={ar ? "مستنداتك الطبية، تحت سيطرتك" : "Your medical documents, under your control"} description={ar ? "ارفع المستندات بأمان، تابع فحصها، وشاركها لفترة محددة مع مقدمي الرعاية الموثّقين." : "Upload securely, follow every scan, and share for a limited time with verified care providers."} actions={<Action variant="primary" icon="records" disabled={!uploadEnabled} onClick={() => setUploadOpen(true)}>{uploadEnabled ? (ar ? "رفع مستند" : "Upload document") : (ar ? "الرفع غير متاح" : "Upload unavailable")}</Action>} />
      <div className={ui.note}><span className={ui.noteIcon}><Icon name={uploadEnabled ? "check" : "info"}/></span><div><b>{uploadEnabled ? (ar ? "مسار المستند المحمي نشط" : "Protected document path is active") : (ar ? "الخزنة تعمل بوضع القراءة فقط" : "Document vault is in read-only mode")}</b><p>{uploadEnabled ? (ar ? "تُخزن الملفات بشكل خاص وتُفحص قبل إتاحتها." : "Files are stored privately and scanned before access; public storage links are never exposed.") : (ar ? "يبقى الرفع مغلقاً حتى اكتمال الفاحص وضوابط المعالجة." : "Uploads remain closed until scanner and processing gates are configured.")}</p></div></div>
      {notice && <div className={`${ui.feedback} ${ui.feedbackSuccess}`} role="status"><p>{notice}</p><Action variant="quiet" onClick={() => setNotice("")}>{ar ? "إغلاق" : "Dismiss"}</Action></div>}
      {error && <div className={`${ui.feedback} ${ui.feedbackError}`} role="alert"><p>{error}</p><Action onClick={() => setError("")}>{ar ? "إغلاق" : "Dismiss"}</Action></div>}
      {loading ? <Surface><EmptyState busy icon="refresh" title={ar ? "جارٍ تحميل مساحة مستنداتك" : "Loading your document vault"}/></Surface> : workspace && <>
        <div className={ui.statGrid}><article className={ui.statCard}><span className={ui.statIcon}><Icon name="records"/></span><div><b>{reyatiNumber(workspace.documents.length, lang)}</b><p>{ar ? "المستندات" : "Documents"}</p><small>{size(workspace.limits.maxFileBytes, lang)} {ar ? "لكل ملف" : "per file"}</small></div></article><article className={ui.statCard}><span className={ui.statIcon}><Icon name="shield"/></span><div><b>{workspace.readiness.malwareScannerConfigured ? (ar ? "نشط" : "Active") : (ar ? "معلق" : "Pending")}</b><p>{ar ? "الفحص الأمني" : "Security scanning"}</p><small>{ar ? "قبل التنزيل أو المشاركة" : "Before download or sharing"}</small></div></article><article className={ui.statCard}><span className={ui.statIcon}><Icon name="users"/></span><div><b>{reyatiNumber(workspace.shares.filter((item) => item.status === "active").length, lang)}</b><p>{ar ? "وصول نشط" : "Active access grants"}</p><small>{ar ? "محدد المدة وقابل للإلغاء" : "Time-limited and revocable"}</small></div></article></div>
        <div className={ui.twoColumn}><div className={ui.stack}>
          <Surface><SectionHeading title={ar ? "المستندات المملوكة لك" : "Your documents"} description={`${reyatiNumber(workspace.documents.length, lang)} ${ar ? "عنصر" : "items"}`}/>{workspace.documents.length === 0 ? <EmptyState icon="records" title={ar ? "لا توجد مستندات بعد" : "No documents yet"} description={uploadEnabled ? (ar ? "ارفع أول مستند لتبدأ خزنتك." : "Upload your first document to start your vault.") : (ar ? "سيظهر مستندك الأول عند تفعيل الرفع." : "Your first document will appear when upload is activated.")}/> : <div className={ui.list}>{workspace.documents.map((document) => { const ready=document.status==="ready"&&document.malwareScanStatus==="clean"&&document.retentionState==="active"; const processing=document.status==="scanning"||document.malwareScanStatus==="pending"; return <article className={ui.row} key={document.id}><span className={ui.statIcon}><Icon name="records"/></span><div className={ui.rowCopy}><b>{title(document.category)}</b><small>{date(document.capturedAt||document.createdAt)} · {size(document.sizeBytes,lang)}{document.pageCount?` · ${reyatiNumber(document.pageCount,lang)} ${ar?"صفحة":"pages"}`:""}</small></div><StatusBadge tone={ready?"success":processing?"warning":"neutral"}>{processing?(ar?"قيد الفحص":"Scanning"):title(document.status)}</StatusBadge><div className={ui.rowActions}>{ready&&deliveryEnabled&&<Action disabled={downloading===document.id} onClick={()=>void download(document)}>{downloading===document.id?(ar?"جارٍ الفتح…":"Opening…"):(ar?"تنزيل":"Download")}</Action>}{ready&&workspace.eligibleProviders.length>0&&<Action variant="quiet" onClick={()=>setSharingDocument(document)}>{ar?"مشاركة":"Share"}</Action>}</div></article>; })}</div>}</Surface>
          <Surface><SectionHeading title={ar ? "وصول مقدم الرعاية" : "Provider access"} description={ar ? "موافقة محددة المدة وقابلة للإلغاء" : "Time-limited, revocable consent"}/>{workspace.shares.length===0?<EmptyState icon="users" title={ar?"لم تمنح وصولاً بعد":"No access granted"} description={ar?"يمكنك المشاركة فقط مع مقدمي الرعاية الموثّقين المرتبطين بمواعيدك.":"You can share only with verified providers connected to your appointments."}/>:<div className={ui.list}>{workspace.shares.map((share)=><article className={ui.row} key={share.id}><span className={ui.avatar}>{share.providerName.slice(0,2).toUpperCase()}</span><div className={ui.rowCopy}><b>{share.providerName}</b><small>{share.organizationName||(ar?"مقدم رعاية موثّق":"Verified provider")} · {title(share.purpose)} · {share.status==="active"?`${ar?"ينتهي":"Expires"} ${date(share.expiresAt)}`:title(share.status)}</small></div><StatusBadge tone={share.status==="active"?"success":"neutral"}>{title(share.status)}</StatusBadge><div className={ui.rowActions}>{share.status==="active"&&<Action variant="quiet" disabled={revoking===share.id} onClick={()=>void revoke(share.id)}>{revoking===share.id?(ar?"جارٍ الإلغاء…":"Revoking…"):(ar?"إلغاء":"Revoke")}</Action>}</div></article>)}</div>}</Surface>
        </div><Surface><SectionHeading title={ar ? "حالة مسار المستند" : "Document pipeline status"} description={ar ? "حماية المستند" : "Document protection"}/><div className={ui.panelBody}><div className={ui.choiceList}>{[[workspace.readiness.storageConfigured,ar?"تخزين خاص":"Private storage",ar?"R2 متصل من الخادم فقط":"Server-only R2"],[workspace.readiness.malwareScannerConfigured,ar?"فحص وحجر":"Scan and quarantine",ar?"فاحص خاص":"Private scanner"],[deliveryEnabled,ar?"تسليم مصرح به":"Authorized delivery",ar?"تنزيلات قصيرة العمر":"Short-lived downloads"]] .map(([ready,name,text])=><div className={ui.choiceRow} key={String(name)}><div><b>{name}</b><small>{text}</small></div><StatusBadge tone={ready?"success":"warning"}>{ready?(ar?"جاهز":"Ready"):(ar?"معلق":"Pending")}</StatusBadge></div>)}</div><div className={ui.policy}>PDF, JPEG, PNG · {size(workspace.limits.maxFileBytes,lang)} · {reyatiNumber(workspace.limits.maxPages,lang)} {ar?"صفحة كحد أقصى":"pages maximum"}</div></div></Surface></div>
      </>}
    </div></QivayaWorkspace>

    {uploadOpen&&workspace?<ModalLayer onMouseDown={(event)=>event.target===event.currentTarget&&!uploading&&setUploadOpen(false)}><form className={`${ui.drawer} ${ui.formGrid} modal`} onSubmit={upload}><button className="modal-close" type="button" disabled={uploading} onClick={()=>setUploadOpen(false)} aria-label={ar?"إغلاق":"Close"}>×</button><p className={ui.drawerEyebrow}>{ar?"رفع خاص وآمن":"Private, secure upload"}</p><h2>{ar?"إضافة مستند طبي":"Add a medical document"}</h2><div className={ui.policy}>{ar?"لن يصبح المستند قابلاً للفتح أو المشاركة حتى يكتمل الفحص الأمني.":"The document cannot be opened or shared until its security scan completes."}</div><label>{ar?"نوع المستند":"Document type"}<select value={uploadCategory} disabled={uploading} onChange={(event)=>setUploadCategory(event.target.value)}>{categories.map((category)=><option key={category} value={category}>{title(category)}</option>)}</select></label><label>{ar?"الملف":"File"}<input type="file" required disabled={uploading} accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" onChange={selectFile}/><small>{uploadFile?`${uploadFile.name} · ${size(uploadFile.size,lang)}`:(ar?"اختر PDF أو JPEG أو PNG":"Choose PDF, JPEG or PNG")}</small></label>{uploadStage&&<div className={ui.feedback} role="status"><p>{uploadStage}</p></div>}<div className={ui.drawerActions}><Action disabled={uploading} onClick={()=>setUploadOpen(false)}>{ar?"إلغاء":"Cancel"}</Action><Action type="submit" variant="primary" disabled={uploading||!uploadFile}>{uploading?(ar?"جارٍ الرفع…":"Uploading…"):(ar?"رفع وفحص":"Upload and scan")}</Action></div></form></ModalLayer>:null}
    {sharingDocument&&workspace?<ModalLayer onMouseDown={(event)=>event.target===event.currentTarget&&setSharingDocument(null)}><form className={`${ui.drawer} ${ui.formGrid} modal`} onSubmit={share}><button className="modal-close" type="button" onClick={()=>setSharingDocument(null)} aria-label={ar?"إغلاق":"Close"}>×</button><p className={ui.drawerEyebrow}>{ar?"موافقة محددة المدة":"Time-limited consent"}</p><h2>{ar?`مشاركة ${title(sharingDocument.category)}`:`Share ${title(sharingDocument.category)}`}</h2><label>{ar?"مقدم الرعاية الموثّق":"Verified provider"}<select required value={providerId} onChange={(event)=>setProviderId(event.target.value)}><option value="">{ar?"اختر مقدم رعاية مرتبطاً بموعد":"Choose an appointment-linked provider"}</option>{workspace.eligibleProviders.map((provider)=><option key={provider.id} value={provider.id}>{provider.name} · {provider.specialty} · {provider.organizationName}</option>)}</select></label><label>{ar?"الغرض":"Purpose"}<select value={purpose} onChange={(event)=>setPurpose(event.target.value)}><option value="continuity_of_care">{title("continuity_of_care")}</option><option value="follow_up">{title("follow_up")}</option><option value="second_opinion">{title("second_opinion")}</option></select></label><label>{ar?"مدة الوصول":"Access duration"}<select value={expiryDays} onChange={(event)=>setExpiryDays(Number(event.target.value))}>{[1,7,14,30].map((days)=><option key={days} value={days}>{reyatiNumber(days,lang)} {ar?(days===1?"يوم":"أيام"):days===1?"day":"days"}</option>)}</select></label><div className={ui.drawerActions}><Action onClick={()=>setSharingDocument(null)}>{ar?"إلغاء":"Cancel"}</Action><Action type="submit" variant="primary" disabled={sharing||!providerId}>{sharing?(ar?"جارٍ المنح…":"Granting…"):(ar?"منح الوصول":"Grant access")}</Action></div></form></ModalLayer>:null}
  </main>;
}
