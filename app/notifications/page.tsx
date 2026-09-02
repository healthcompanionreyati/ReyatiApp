"use client";

import { useCallback, useEffect, useState } from "react";
import { useReyatiLocale } from "@/app/components/useReyatiLocale";
import NotificationInbox, { type Notice } from "@/app/ui/NotificationInbox";

type InboxData = { notifications: Notice[]; unreadCount: number; nextCursor: string | null };
type Filter = "all" | "unread";

async function api(url: string, init?: RequestInit) {
  const response = await fetch(url, init);
  const payload = await response.json().catch(() => ({})) as { data?: unknown; message?: string; error?: string };
  if (response.status === 401) {
    window.location.assign("/sign-in?redirect_url=/notifications");
    throw new Error("Authentication required");
  }
  if (!response.ok) throw new Error(payload.message || payload.error || "Request failed");
  return payload.data;
}

export default function Notifications() {
  const [lang] = useReyatiLocale();
  const [data, setData] = useState<InboxData | null>(null);
  const [items, setItems] = useState<Notice[]>([]);
  const [filter, setFilter] = useState<Filter>("all");
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const url = useCallback((cursor?: string | null) => {
    const params = new URLSearchParams();
    if (filter === "unread") params.set("status", "unread");
    if (cursor) params.set("cursor", cursor);
    return `/api/notifications?${params}`;
  }, [filter]);
  const load = useCallback(async (signal?: AbortSignal) => {
    setLoading(true); setError("");
    try {
      const next = await api(url(), { signal, cache: "no-store" }) as InboxData;
      if (!signal?.aborted) { setData(next); setItems(next.notifications); }
    } catch (caught) {
      if (!signal?.aborted) setError(caught instanceof Error ? caught.message : "Notifications unavailable");
    } finally { if (!signal?.aborted) setLoading(false); }
  }, [url]);
  useEffect(() => {
    const controller = new AbortController();
    queueMicrotask(() => { if (!controller.signal.aborted) void load(controller.signal); });
    return () => controller.abort();
  }, [load]);

  async function markRead(item: Notice) {
    if (item.status !== "unread" || saving) return;
    setSaving(true); setError("");
    try {
      await api("/api/notifications", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "mark_read", notificationId: item.id }) });
      setItems(current => filter === "unread" ? current.filter(row => row.id !== item.id) : current.map(row => row.id === item.id ? { ...row, status: "read", readAt: new Date().toISOString() } : row));
      setData(current => current ? { ...current, unreadCount: Math.max(0, current.unreadCount - 1) } : current);
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Notification could not be updated"); }
    finally { setSaving(false); }
  }
  async function markAll() {
    if (saving) return;
    setSaving(true); setError("");
    try {
      await api("/api/notifications", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "mark_all_read" }) });
      setItems(current => filter === "unread" ? [] : current.map(row => ({ ...row, status: "read", readAt: new Date().toISOString() })));
      setData(current => current ? { ...current, unreadCount: 0, nextCursor: filter === "unread" ? null : current.nextCursor } : current); setNotice("All notifications marked as read");
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Notifications could not be updated"); }
    finally { setSaving(false); }
  }
  async function more() {
    if (!data?.nextCursor || loadingMore) return;
    setLoadingMore(true); setError("");
    try {
      const next = await api(url(data.nextCursor)) as InboxData;
      setItems(current => [...current, ...next.notifications]);
      setData(current => current ? { ...next, unreadCount: current.unreadCount } : next);
    } catch (caught) { setError(caught instanceof Error ? caught.message : "More notifications could not be loaded"); }
    finally { setLoadingMore(false); }
  }

  return <main id="main-content" dir={lang === "ar" ? "rtl" : "ltr"}>
    <NotificationInbox ar={lang === "ar"} items={items} unreadCount={data?.unreadCount ?? null} filter={filter}
      loading={loading} loadingMore={loadingMore} saving={saving} error={error} notice={notice} hasMore={Boolean(data?.nextCursor)}
      onFilter={setFilter} onRefresh={() => void load()} onRead={item => void markRead(item)} onReadAll={() => void markAll()} onMore={() => void more()} onDismiss={() => setNotice("")} />
  </main>;
}
