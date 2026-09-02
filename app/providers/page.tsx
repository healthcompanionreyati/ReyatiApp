"use client";

import ModalLayer from "@/app/ui/ModalLayer";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import { Workspace, PageHeading, Action } from "@/app/ui/Workspace";
import Icon from "@/app/ui/Icon";
import ui from "@/app/ui/care.module.css";
import { reyatiDate, reyatiNumber } from "@/lib/reyati-i18n";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type Service = {
  id: string;
  facilityId: string | null;
  facilityName: string | null;
  area: string | null;
  mode: string;
  feeQar: number;
  slotDurationMinutes: number;
};

type Provider = {
  id: string;
  name: string;
  specialty: string;
  gender: string | null;
  languages: string[];
  bioEn: string | null;
  bioAr: string | null;
  yearsExperience: number | null;
  services: Service[];
};

type Slot = {
  serviceLocationId: string;
  providerId: string;
  facilityId: string | null;
  mode: "in_person" | "video";
  scheduledStart: string;
  scheduledEnd: string;
  label: string;
};

type BookingState = "idle" | "submitting" | "requested" | "error";

const colors = ["coral", "blue", "mint", "gold", "violet"];

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0]).join("").toUpperCase();
}

function colorFor(id: string) {
  return colors[[...id].reduce((sum, character) => sum + character.charCodeAt(0), 0) % colors.length];
}

export default function ProviderDiscovery() {
  const [lang] = useReyatiLocale();
  const [providers, setProviders] = useState<Provider[]>([]);
  const [loading, setLoading] = useState(true);
  const [catalogError, setCatalogError] = useState(false);
  const [query, setQuery] = useState("");
  const resultsHeading = useRef<HTMLHeadingElement>(null);
  const [specialty, setSpecialty] = useState("All");
  const [gender, setGender] = useState("Any");
  const [sort, setSort] = useState("Recommended");
  const [selected, setSelected] = useState<Provider | null>(null);
  const [serviceId, setServiceId] = useState("");
  const [slots, setSlots] = useState<Slot[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [availabilityError, setAvailabilityError] = useState(false);
  const [availabilityRefresh, setAvailabilityRefresh] = useState(0);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [bookingKey, setBookingKey] = useState("");
  const [booking, setBooking] = useState<BookingState>("idle");
  const [bookingMessage, setBookingMessage] = useState("");
  const [subjectUserId, setSubjectUserId] = useState<string | null>(null);
  const ar = lang === "ar";
  const slotLabel = (value: string) => reyatiDate(value, lang, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

  const loadCatalog = useCallback(async (signal?: AbortSignal) => {
    try {
      setLoading(true); setCatalogError(false);
      const response = await fetch("/api/providers", { cache: "no-store", signal });
      const data = await response.json().catch(() => ({})) as { providers?: Provider[] };
      if (!response.ok) throw new Error("catalog unavailable");
      const nextProviders = Array.isArray(data.providers) ? data.providers : [];
      setProviders(nextProviders);
      const search = new URLSearchParams(window.location.search);
      setSubjectUserId(search.get("subjectUserId"));
      const navigatorSpecialty = search.get("specialty");
      if (navigatorSpecialty) setQuery(navigatorSpecialty);
      const requestedProvider = nextProviders.find((provider) => provider.id === search.get("providerId"));
      if (requestedProvider) {
        const requestedServiceId = search.get("serviceLocationId");
        const requestedService = requestedProvider.services.find((service) => service.id === requestedServiceId);
        setSelected(requestedProvider);
        setServiceId(requestedService?.id ?? requestedProvider.services[0]?.id ?? "");
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setProviders([]);
      setCatalogError(true);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    queueMicrotask(() => { if (!controller.signal.aborted) void loadCatalog(controller.signal); });
    return () => controller.abort();
  }, [loadCatalog]);

  useEffect(() => {
    if (!selected || !serviceId) return;
    const controller = new AbortController();
    async function loadAvailability() {
      try {
        setSlotsLoading(true);
        setAvailabilityError(false);
        setSlots([]);
        setSlot(null);
        setBooking("idle");
        const params = new URLSearchParams({ providerId: selected!.id, serviceLocationId: serviceId });
        const response = await fetch(`/api/providers?${params}`, { signal: controller.signal });
        if (!response.ok) throw new Error("availability unavailable");
        const data = await response.json().catch(() => ({})) as { slots?: Slot[] };
        setSlots(Array.isArray(data.slots) ? data.slots : []);
      } catch (error) {
        if ((error as Error).name !== "AbortError") {
          setSlots([]);
          setAvailabilityError(true);
          setBookingMessage(ar ? "تعذر تحميل المواعيد. حاول مرة أخرى." : "Availability could not be loaded. Please try again.");
        }
      } finally {
        if (!controller.signal.aborted) setSlotsLoading(false);
      }
    }
    loadAvailability();
    return () => controller.abort();
  }, [selected, serviceId, ar, availabilityRefresh]);

  const filtered = useMemo(() => providers
    .filter((provider) => specialty === "All" || provider.specialty === specialty)
    .filter((provider) => gender === "Any" || provider.gender === gender)
    .filter((provider) => {
      const text = `${provider.name} ${provider.specialty} ${provider.services.map((service) => `${service.facilityName ?? ""} ${service.area ?? ""}`).join(" ")}`;
      return text.toLowerCase().includes(query.trim().toLowerCase());
    })
    .sort((a, b) => {
      if (sort === "Price") return Math.min(...a.services.map((service) => service.feeQar)) - Math.min(...b.services.map((service) => service.feeQar));
      return a.name.localeCompare(b.name);
    }), [providers, specialty, gender, query, sort]);

  const activeService = selected?.services.find((service) => service.id === serviceId) ?? null;
  const hasFilters = Boolean(query.trim()) || specialty !== "All" || gender !== "Any";
  const clearFilters = () => { setSpecialty("All"); setGender("Any"); setQuery(""); };
  const countLabel = (count: number) => loading ? "…" : catalogError ? "—" : `${count}`;
  const discoveryStats = [
    { label: ar ? "موثّقون" : "Verified", value: countLabel(providers.length) },
    { label: ar ? "خيارات مباشرة" : "Live options", value: countLabel(filtered.length) },
    { label: ar ? "شفافية" : "Transparency", value: ar ? "سعر + توفر" : "Price + availability" },
  ];

  function openProvider(provider: Provider) {
    setSelected(provider);
    setServiceId(provider.services[0]?.id ?? "");
    setSlots([]);
    setSlot(null);
    setBooking("idle");
    setBookingMessage("");
  }

  function chooseSlot(nextSlot: Slot) {
    setSlot(nextSlot);
    setBookingKey(crypto.randomUUID());
    setBooking("idle");
    setBookingMessage("");
  }

  async function confirmBooking() {
    if (!selected || !slot || booking === "submitting") return;
    setBooking("submitting");
    setBookingMessage("");
    try {
      const response = await fetch("/api/appointments", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": bookingKey || crypto.randomUUID(),
        },
        body: JSON.stringify({
          providerId: selected.id,
          serviceLocationId: slot.serviceLocationId,
          facilityId: slot.facilityId,
          scheduledStart: slot.scheduledStart,
          scheduledEnd: slot.scheduledEnd,
          mode: slot.mode,
          subjectUserId,
        }),
      });
      const data = await response.json().catch(() => ({})) as { appointment?: { status?: string }; error?: string; message?: string };
      if (response.status === 401) {
        window.location.assign(`/sign-in?redirect_url=${encodeURIComponent(`/providers${window.location.search}`)}`);
        return;
      }
      if (!response.ok) throw new Error(data.message || data.error || "booking failed");
      setBooking("requested");
    } catch (error) {
      setBooking("error");
      setBookingMessage(error instanceof Error ? error.message : "booking failed");
    }
  }

  return <main className={`providers-shell ${ar ? "arabic" : ""}`} dir={ar ? "rtl" : "ltr"} id="main-content"><Workspace>

    {subjectUserId && <div className="providers-delegated-note"><b>{ar ? "الحجز بموافقة مفوّضة." : "Booking with delegated consent."}</b> {ar ? "سينتمي هذا الطلب إلى المريض الذي منح صلاحية المواعيد. سيتم إخطار المريض ومقدم الرعاية وحسابك وتدقيق الإجراء." : "This request will belong to the patient who granted appointment access. The patient, provider, and your account will be notified, and the action will be audited."}</div>}

    <PageHeading eyebrow={ar ? "خطوتك التالية في الرعاية" : "Your next care step"} title={ar ? "اعثر على الرعاية المناسبة لك" : "Find care that fits you"} description={ar ? "قارن مقدمي الرعاية والأسعار واختر موعداً يناسبك." : "Explore verified providers, compare prices, and find a time that works for you."} />
    <section className={ui.searchPanel}>
        <form className={ui.searchForm} role="search" aria-label={ar ? "البحث عن الرعاية" : "Search care"} onSubmit={(event) => { event.preventDefault(); resultsHeading.current?.focus({ preventScroll: true }); resultsHeading.current?.scrollIntoView({ block: "start" }); }}>
          <label className={ui.searchField}><Icon name="search" /><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={ar ? "الطبيب أو التخصص أو المنشأة" : "Search by provider, specialty, or facility"} aria-label={ar ? "البحث عن الرعاية" : "Search care"} /></label>
          <Action type="submit" variant="primary">{ar ? "بحث" : "Search care"}</Action>
        </form>
        <div className={ui.catalogueSummary}>{discoveryStats.map(item => <span key={item.label}><b>{item.value}</b> {item.label}</span>)}</div>
    </section>

    <section className="providers-workspace">
      <div className={ui.filters}>
        <label>{ar ? "التخصص" : "Specialty"}<select value={specialty} onChange={(event) => setSpecialty(event.target.value)}>
          <option value="All">{ar ? "كل التخصصات" : "All specialties"}</option>
          {[...new Set(providers.map((provider) => provider.specialty))].map((item) => <option key={item}>{item}</option>)}
        </select></label>
        <label>{ar ? "الجنس" : "Gender"}<select value={gender} onChange={(event) => setGender(event.target.value)}>
          <option value="Any">{ar ? "أي جنس" : "Any gender"}</option><option value="Female">{ar ? "طبيبة" : "Female"}</option><option value="Male">{ar ? "طبيب" : "Male"}</option>
        </select></label>
        <Action variant="quiet" onClick={clearFilters}>{ar ? "مسح الفلاتر" : "Clear filters"}</Action>
      </div>
      <div className="results-head">
        <div><h2 ref={resultsHeading} id="provider-search-results" tabIndex={-1} aria-live="polite">{loading ? (ar ? "جارٍ تحميل مقدمي الرعاية" : "Loading verified providers") : catalogError ? (ar ? "مقدمو الرعاية غير متاحين حاليًا" : "Provider directory unavailable") : `${filtered.length} ${ar ? "مقدمي رعاية موثّقين" : filtered.length === 1 ? "verified provider" : "verified providers"}`}</h2><p>{ar ? "يتم التحقق من الترخيص والانتماء قبل النشر." : "Licence and affiliation are checked before publication."}</p></div>
        <label>{ar ? "ترتيب" : "Sort"}<select value={sort} onChange={(event) => setSort(event.target.value)}><option value="Recommended">{ar ? "موصى به" : "Recommended"}</option><option value="Price">{ar ? "السعر" : "Price"}</option></select></label>
      </div>

      <div className="provider-results">
        <section className={ui.providerList} aria-live="polite">
          {catalogError && <article className="catalog-state error"><span>!</span><div><h2>{ar ? "تعذر تحميل مقدمي الرعاية" : "We couldn’t load providers"}</h2><p>{ar ? "حاول مرة أخرى لاسترداد أحدث الملفات المنشورة." : "Try again to retrieve the latest published profiles."}</p><button type="button" onClick={() => void loadCatalog()}>{ar ? "حاول مرة أخرى" : "Try again"}</button></div></article>}
          {!loading && !catalogError && filtered.length === 0 && <article className="catalog-state"><span aria-hidden="true">⌕</span><div><h2>{hasFilters ? (ar ? "لا توجد نتائج تطابق بحثك" : "No providers match your search") : (ar ? "لا يوجد مقدمو رعاية منشورون بعد" : "No providers are published yet")}</h2><p>{hasFilters ? (ar ? "جرّب اسمًا أو تخصصًا آخر أو امسح الفلاتر." : "Try another name or specialty, or clear your filters.") : (ar ? "ستظهر الملفات هنا بعد إكمال التحقق ونشر جدول المواعيد من المنشأة." : "Profiles will appear here after an organization completes verification and publishes real availability.")}</p>{hasFilters ? <button type="button" onClick={clearFilters}>{ar ? "عرض كل مقدمي الرعاية" : "Show all providers"}</button> : <a href="/support">{ar ? "احصل على الدعم" : "Get support"} →</a>}</div></article>}
          {!loading && !catalogError && filtered.map((provider) => {
            const service = provider.services[0];
            return <article className={ui.providerCard} key={provider.id}>
              <div className={ui.avatar} aria-hidden="true">{initials(provider.name)}</div>
              <div className={ui.providerInfo}><p className={ui.verified}><Icon name="check" />{ar ? "مقدم رعاية موثّق" : "Verified provider"}</p><h3><button type="button" className={ui.providerName} onClick={() => openProvider(provider)}>{provider.name}</button></h3><p>{provider.specialty}</p><p className={ui.facility}><Icon name="building" /><span>{service.facilityName ?? (ar ? "زيارة فيديو" : "Video consultation")}{service.area ? ` · ${service.area}` : ""}</span></p><div className={ui.tags}>{provider.languages.map((language) => <span key={language}>{language}</span>)}{service.mode === "in_person" && <span>{ar ? "تحقق من إمكانية الوصول" : "Accessibility details"}</span>}</div></div>
              <aside className={ui.providerDetails}><div><small>{ar ? "نوع الزيارة" : "Visit type"}</small><b>{service.mode === "video" ? (ar ? "فيديو" : "Video") : (ar ? "في العيادة" : "In person")}</b></div><div><strong>{reyatiNumber(service.feeQar, lang)} {ar ? "ر.ق" : "QAR"}</strong><small>{ar ? "السعر المنشور" : "published price"}</small></div><Action variant="primary" onClick={() => openProvider(provider)}>{ar ? "عرض الملف والمواعيد" : "View profile & times"}</Action></aside>
            </article>;
          })}
        </section>
        <aside className={ui.trust}><Icon name="shield" /><h2>{ar ? "رعاية، بوضوح" : "Care, with clarity"}</h2><p>{ar ? "نعرض فقط الملفات المنشورة لمقدمي الرعاية والمنشآت النشطين بعد التحقق." : "Only published profiles from active, verified providers and organizations appear here."}</p><ul><li><Icon name="check" /><div><b>{ar ? "ترخيص موثّق" : "Verified licence"}</b><small>{ar ? "قبل نشر الملف" : "Checked before publication"}</small></div></li><li><Icon name="check" /><div><b>{ar ? "سعر واضح" : "Clear pricing"}</b><small>{ar ? "من إعداد المنشأة" : "Published by the organization"}</small></div></li><li><Icon name="check" /><div><b>{ar ? "توفر فعلي" : "Real availability"}</b><small>{ar ? "مع منع الحجز المزدوج" : "Protected against double booking"}</small></div></li></ul></aside>
      </div>
    </section>

    {selected && <ModalLayer className="profile-layer" onMouseDown={(event) => event.target === event.currentTarget && setSelected(null)}><aside className="provider-profile" aria-label={ar ? "ملف مقدم الرعاية" : "Provider profile"}>
      <button className="drawer-close" onClick={() => setSelected(null)} aria-label={ar ? "إغلاق" : "Close"}>×</button>
      {booking === "requested" ? <div className="profile-confirmed profile-requested"><span>✓</span><p>{ar ? "تم إرسال الطلب" : "APPOINTMENT REQUEST SENT"}</p><h2>{ar ? "طلبك محفوظ وبانتظار المراجعة" : "Your request is saved and awaiting review"}</h2><b>{slot ? slotLabel(slot.scheduledStart) : ""} · {selected.name}</b><small>{ar ? (subjectUserId ? "تم حفظ الطلب بأمان في حساب المريض. سنعرض الحالة الجديدة بعد مراجعة مقدم الرعاية." : "تم حفظ الطلب بأمان في حسابك. سنعرض الحالة الجديدة بعد مراجعة مقدم الرعاية.") : subjectUserId ? "The request is securely saved to the patient account. Its status will update after the provider reviews it." : "The request is securely saved to your account. Its status will update after the provider reviews it."}</small><div className="profile-request-status"><i>1</i><b>{ar ? "تم إرسال الطلب" : "Request sent"}</b><span>→</span><i>2</i><b>{ar ? "مراجعة مقدم الرعاية" : "Provider review"}</b><span>→</span><i>3</i><b>{ar ? "التأكيد" : "Confirmation"}</b></div><a href={subjectUserId ? `/appointments?subjectUserId=${encodeURIComponent(subjectUserId)}` : "/appointments"}>{ar ? (subjectUserId ? "تتبع المواعيد المفوّضة" : "تتبع حالة الموعد") : subjectUserId ? "Track delegated appointment" : "Track appointment status"}</a></div> : <>
        <div className="profile-head"><div className={`provider-photo large ${colorFor(selected.id)}`}>{initials(selected.name)}<span>✓</span></div><div><p>✓ {ar ? "مقدم رعاية موثّق" : "Verified provider"}</p><h2>{selected.name}</h2><span>{selected.specialty}</span></div></div>
        <div className="verification-strip"><span>♙</span><p><b>{ar ? "تم التحقق من الترخيص والانتماء" : "Licence and affiliation verified"}</b>{ar ? "تم نشر الملف من منشأة نشطة" : "Published by an active organization"}</p></div>
        <section className="profile-about"><h3>{ar ? "عن مقدم الرعاية" : "About"}</h3><p>{ar ? selected.bioAr || selected.bioEn || "لم تُضف نبذة بعد." : selected.bioEn || "The provider has not added a public biography yet."}</p><div><article><b>{selected.yearsExperience ?? "—"}</b><small>{ar ? "سنوات خبرة" : "Years experience"}</small></article><article><b>{selected.languages.join(" · ") || "—"}</b><small>{ar ? "اللغات" : "Languages"}</small></article><article><b>✓</b><small>{ar ? "هوية موثقة" : "Verified identity"}</small></article></div></section>
        <section className="profile-location"><h3>{ar ? "الخدمة والموقع" : "Service & location"}</h3><select className="service-location-select" value={serviceId} onChange={(event) => setServiceId(event.target.value)} aria-label={ar ? "اختر الخدمة" : "Choose service"}>{selected.services.map((service) => <option value={service.id} key={service.id}>{service.mode === "video" ? (ar ? "زيارة فيديو" : "Video consultation") : service.facilityName} · {reyatiNumber(service.feeQar, lang)} {ar ? "ر.ق" : "QAR"}</option>)}</select>{activeService && <div><span>⌖</span><p><b>{activeService.facilityName ?? (ar ? "زيارة فيديو" : "Video consultation")}</b><small>{activeService.area ? `${activeService.area}, ${ar ? "الدوحة" : "Doha"} · ` : ""}{reyatiNumber(activeService.slotDurationMinutes, lang)} {ar ? "دقيقة" : "minutes"}</small></p><strong>{reyatiNumber(activeService.feeQar, lang)} {ar ? "ر.ق" : "QAR"}<small>{ar ? "السعر المنشور" : "published price"}</small></strong></div>}</section>
        <section className="profile-slots"><div><h3>{ar ? "اختر موعداً" : "Choose a time"}</h3><span>{ar ? "الأيام الـ ١٤ القادمة" : "Next 14 days"}</span></div><div>{slotsLoading ? <p className="slot-state">{ar ? "جارٍ تحميل المواعيد…" : "Loading availability…"}</p> : availabilityError ? <div className="slot-state error"><p>{ar ? "تعذر تحميل المواعيد. حاول مرة أخرى." : "Availability could not be loaded. Please try again."}</p><button type="button" onClick={() => setAvailabilityRefresh((value) => value + 1)}>{ar ? "حاول مرة أخرى" : "Try again"}</button></div> : slots.length ? slots.map((item) => <button className={slot?.scheduledStart === item.scheduledStart ? "active" : ""} key={`${item.serviceLocationId}-${item.scheduledStart}`} onClick={() => chooseSlot(item)}>{slotLabel(item.scheduledStart)}</button>) : <p className="slot-state">{ar ? "لا توجد مواعيد متاحة حالياً." : "No bookable times are currently available."}</p>}</div></section>
        {booking === "error" && <p className="booking-error" role="alert">{bookingMessage === "The requested time is no longer available" ? (ar ? "هذا الموعد لم يعد متاحاً. اختر موعداً آخر." : "That time was just booked. Please choose another slot.") : (ar ? "تعذر تأكيد الحجز. يرجى المحاولة مرة أخرى." : "We couldn’t confirm the booking. Please try again.")}</p>}
        <div className="booking-request-note"><span>i</span><p><b>{ar ? "هذا طلب موعد" : "This creates an appointment request"}</b>{ar ? "سيصبح الموعد مؤكداً فقط بعد موافقة مقدم الرعاية. سنخطرك عند تغير الحالة." : "The appointment becomes confirmed only after the provider accepts it. We’ll notify you when its status changes."}</p></div>
        <div className="profile-book"><div><small>{ar ? "الإجمالي" : "Total"}</small><b>{activeService ? reyatiNumber(activeService.feeQar, lang) : "—"} {ar ? "ر.ق" : "QAR"}</b></div><button disabled={!slot || booking === "submitting"} onClick={confirmBooking}>{booking === "submitting" ? (ar ? "جارٍ إرسال الطلب…" : "Sending request…") : slot ? (ar ? "إرسال طلب الموعد" : "Send appointment request") : (ar ? "اختر وقتاً للمتابعة" : "Select a time to continue")}</button></div>
      </>}
    </aside></ModalLayer>}
  </Workspace></main>;
}
