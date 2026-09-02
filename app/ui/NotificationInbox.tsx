import Icon from "./Icon";
import { Workspace, PageHeading, Action, ActionLink, EmptyState, InlineNote } from "./Workspace";
import styles from "./inbox.module.css";

export type Notice = { id: string; type: string; title: string; body: string; actionPath: string | null; resourceType: string | null; resourceId: string | null; status: string; readAt: string | null; createdAt: string };
type Props = {
  ar: boolean; items: Notice[]; unreadCount: number | null; filter: "all" | "unread";
  loading: boolean; loadingMore: boolean; saving: boolean; error: string; notice: string; hasMore: boolean;
  onFilter: (filter: "all" | "unread") => void; onRefresh: () => void;
  onRead: (item: Notice) => void; onReadAll: () => void; onMore: () => void; onDismiss: () => void;
};
const types: Record<string, [string, string]> = {
  appointment: ["Appointment", "موعد"], provider_verification: ["Provider verification", "التحقق من مقدم الرعاية"],
  account: ["Account", "الحساب"], support: ["Support", "الدعم"], payment: ["Payment", "الدفع"],
};

export default function NotificationInbox(props: Props) {
  const { ar, items, unreadCount, filter, loading, loadingMore, saving, error, notice, hasMore, onFilter, onRefresh, onRead, onReadAll, onMore, onDismiss } = props;
  const number = (n: number) => n.toLocaleString(ar ? "ar-QA" : "en-QA");
  return <Workspace>
    <PageHeading eyebrow={ar ? "ابقَ على اطلاع" : "Stay connected"} title={ar ? "الإشعارات" : "Notifications"}
      description={ar ? "آخر التحديثات حول مواعيدك وحسابك ورحلة رعايتك." : "The latest on your appointments, account, and care journey."}
      actions={<ActionLink href="/settings/communications" icon="settings">{ar ? "تفضيلات التواصل" : "Communication preferences"}</ActionLink>} />
    {notice && <div className={styles.feedback} role="status"><Icon name="check" /><p>{ar ? "تم تحديد كل الإشعارات كمقروءة" : notice}</p><Action variant="quiet" icon="close" onClick={onDismiss} aria-label={ar ? "إغلاق الرسالة" : "Dismiss message"} /></div>}
    {error && <div className={styles.feedback} data-error role="alert"><Icon name="info" /><p>{ar ? "تعذر تحديث الإشعارات. حاول مرة أخرى." : error}</p><Action onClick={onRefresh} disabled={loading}>{ar ? "حاول مرة أخرى" : "Try again"}</Action></div>}
    <div className={styles.layout}>
      <section className={styles.inbox} aria-labelledby="qv-inbox-title" aria-busy={loading}>
        <div className={styles.inboxHeading}><div><h2 id="qv-inbox-title">{ar ? "صندوق الوارد" : "Your inbox"}</h2><p>{unreadCount === null ? (ar ? "جارٍ التحقق من التحديثات…" : "Checking for updates…") : unreadCount ? `${number(unreadCount)} ${ar ? "غير مقروء" : "unread"}` : (ar ? "لا توجد إشعارات غير مقروءة" : "All caught up")}</p></div><Action variant="quiet" icon="refresh" onClick={onRefresh} disabled={loading || loadingMore || saving}>{ar ? "تحديث" : "Refresh"}</Action></div>
        <div className={styles.toolbar}>
          <div className={styles.filters} role="group" aria-label={ar ? "تصفية الإشعارات" : "Filter notifications"}>
            <button type="button" aria-pressed={filter === "all"} onClick={() => onFilter("all")} disabled={loading || loadingMore || saving}>{ar ? "الكل" : "All updates"}</button>
            <button type="button" aria-pressed={filter === "unread"} onClick={() => onFilter("unread")} disabled={loading || loadingMore || saving}>{ar ? "غير مقروء" : "Unread"}{unreadCount !== null && <span>{number(unreadCount)}</span>}</button>
          </div>
          {Boolean(unreadCount) && <Action variant="quiet" icon="check" disabled={saving || loading || loadingMore} onClick={onReadAll}>{ar ? "تحديد الكل كمقروء" : "Mark all read"}</Action>}
        </div>
        {loading ? <EmptyState icon="refresh" busy title={ar ? "جارٍ تحميل إشعاراتك…" : "Loading your updates…"} />
          : error && !items.length ? <EmptyState icon="info" title={ar ? "الإشعارات غير متاحة" : "Your updates couldn’t be loaded"} description={ar ? "حاول مرة أخرى للحصول على أحدث المعلومات." : "Try again to see the latest information."} />
          : items.length ? <div className={styles.list}>{items.map(item => <article key={item.id} className={styles.item} data-unread={item.status === "unread"}>
            <span className={styles.itemIcon}><Icon name={item.type === "appointment" ? "calendar" : "bell"} /></span>
            <div className={styles.itemBody}><div className={styles.meta}><span>{types[item.type]?.[ar ? 1 : 0] || item.type.replaceAll("_", " ")}</span><time dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleString(ar ? "ar-QA" : "en-QA", { timeZone: "Asia/Qatar", dateStyle: "medium", timeStyle: "short" })}</time></div><h3>{item.title}</h3><p>{item.body}</p><div className={styles.itemActions}>{item.actionPath && <ActionLink variant="quiet" href={item.actionPath} onClick={() => onRead(item)}>{ar ? "عرض التفاصيل" : "View details"}<Icon name="arrow" /></ActionLink>}{item.status === "unread" && <Action variant="quiet" onClick={() => onRead(item)} disabled={saving}>{ar ? "تحديد كمقروء" : "Mark as read"}</Action>}</div></div>
            {item.status === "unread" && <span className={styles.unreadDot} aria-label={ar ? "غير مقروء" : "Unread"} />}
          </article>)}</div>
          : <EmptyState icon={filter === "unread" ? "check" : "bell"} title={filter === "unread" ? (ar ? "أنت على اطلاع بكل جديد" : "You’re all caught up") : (ar ? "لا توجد تحديثات بعد" : "No updates just yet")}
              description={filter === "unread" ? (ar ? "لقد قرأت كل إشعاراتك. يمكنك مراجعتها في كل التحديثات." : "You’ve read every notification. You can still find them in All updates.") : (ar ? "ستظهر هنا تحديثات مواعيدك وحسابك عند وجود نشاط جديد." : "Appointment and account updates will appear here when there’s something new.")}
            >{filter === "unread" ? <Action onClick={() => onFilter("all")}>{ar ? "عرض كل التحديثات" : "View all updates"}</Action> : <ActionLink href="/appointments">{ar ? "عرض المواعيد" : "View appointments"}</ActionLink>}</EmptyState>}
        {hasMore && <div className={styles.loadMore}><Action disabled={loadingMore || loading || saving} onClick={onMore}>{loadingMore ? (ar ? "جارٍ التحميل…" : "Loading…") : (ar ? "عرض المزيد" : "Show more updates")}</Action></div>}
        <div className={styles.privacy}><InlineNote><p>{ar ? "تفاصيلك الصحية لا تظهر في معاينات الإشعارات." : "Your health details stay out of notification previews."}</p><details><summary>{ar ? "كيف تعمل الخصوصية" : "How this works"}</summary><p>{ar ? "لا تتضمن الإشعارات تشخيصات أو نتائج فحوصات أو ملاحظات سريرية أو أدلة تحقق. افتح مساحة العمل المحمية لعرض التفاصيل المسموح بها." : "Notifications do not contain diagnoses, test results, clinical notes, or verification evidence. Open the protected workspace to view permitted details."}</p></details></InlineNote></div>
      </section>
      <aside className={styles.side} aria-label={ar ? "روابط مفيدة" : "Helpful links"}>
        <div className={styles.sideHeader}><Icon name="settings" /><h2>{ar ? "ابقَ على اتصال" : "Stay in the loop"}</h2></div>
        <p>{ar ? "اختر كيف تتلقى التحديثات، أو عد إلى خطوات رعايتك." : "Manage how you hear from Qivaya, or pick up your next care step."}</p>
        {[{ href: "/notification-preferences", icon: "bell" as const, en: "Notification settings", ar: "إعدادات الإشعارات", detail: "Choose categories and channels", detailAr: "اختر الفئات والقنوات" }, { href: "/appointments", icon: "calendar" as const, en: "Your appointments", ar: "مواعيدك", detail: "Review your care schedule", detailAr: "راجع جدول رعايتك" }, { href: "/support", icon: "help" as const, en: "Need a hand?", ar: "تحتاج إلى مساعدة؟", detail: "Contact the support team", detailAr: "تواصل مع فريق الدعم" }].map(link => <a className={styles.sideLink} href={link.href} key={link.href}><Icon name={link.icon} /><span><b>{ar ? link.ar : link.en}</b><small>{ar ? link.detailAr : link.detail}</small></span><Icon name="chevron" /></a>)}
      </aside>
    </div>
  </Workspace>;
}
