"use client";

import { AlertTriangle, Bell, Clock3, CreditCard } from "lucide-react";

import Link from "next/link";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useQuery } from "@tanstack/react-query";

import { QUERY_KEYS } from "@/constants/queryKeys";
import { getNotifications } from "@/services/notificationService";

import { NotificationType } from "@/types/notification";

type NotificationBellProps = {
  userKey: string;
};

const SEEN_NOTIFICATIONS_CHANGED = "seen-notifications-changed";

function getNotificationIcon(type: NotificationType) {
  if (type === "failed-payment") {
    return <AlertTriangle size={17} strokeWidth={1.8} className="text-[var(--danger)]" />;
  }

  if (type === "pending-payment") {
    return <Clock3 size={17} strokeWidth={1.8} className="text-[var(--warning)]" />;
  }

  return <CreditCard size={17} strokeWidth={1.8} className="muted-text" />;
}

function getSeenNotificationsStorageKey(userKey: string) {
  return `seen-notifications:${userKey.trim().toLowerCase()}`;
}

function readSeenNotifications(storageKey: string) {
  try {
    return localStorage.getItem(storageKey) ?? "[]";
  } catch {
    return "[]";
  }
}

function parseSeenNotificationIds(storedValue: string): string[] {
  try {
    const parsedValue = JSON.parse(storedValue);

    if (!Array.isArray(parsedValue)) {
      return [];
    }

    return parsedValue.filter((value): value is string => typeof value === "string");
  } catch {
    return [];
  }
}

function subscribeToSeenNotifications(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(SEEN_NOTIFICATIONS_CHANGED, onChange);

  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(SEEN_NOTIFICATIONS_CHANGED, onChange);
  };
}

function saveSeenNotificationIds(storageKey: string, ids: string[]) {
  localStorage.setItem(storageKey, JSON.stringify(ids));

  window.dispatchEvent(new Event(SEEN_NOTIFICATIONS_CHANGED));
}

export default function NotificationBell({ userKey }: NotificationBellProps) {
  const [isOpen, setIsOpen] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);

  const storageKey = getSeenNotificationsStorageKey(userKey);

  const {
    data,
    isPending: isLoading,
    error,
  } = useQuery({
    queryKey: QUERY_KEYS.notifications,
    queryFn: ({ signal }) => getNotifications(signal),
  });

  const notifications = data?.notifications ?? [];
  const total = data?.total ?? 0;
  const errorMessage = error?.message ?? "";

  const storedSeenNotifications = useSyncExternalStore(
    subscribeToSeenNotifications,
    () => readSeenNotifications(storageKey),
    () => "[]"
  );

  const seenNotificationIds = useMemo(
    () => parseSeenNotificationIds(storedSeenNotifications),
    [storedSeenNotifications]
  );

  useEffect(() => {
    if (!data) return;

    const activeNotificationIds = new Set(
      data.notifications.map((notification) => notification.id)
    );

    const stillActiveSeenIds = seenNotificationIds.filter((id) => activeNotificationIds.has(id));

    if (stillActiveSeenIds.length !== seenNotificationIds.length) {
      saveSeenNotificationIds(storageKey, stillActiveSeenIds);
    }
  }, [data, seenNotificationIds, storageKey]);

  useEffect(() => {
    function handlePointerDown(e: PointerEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const seenNotificationIdSet = new Set(seenNotificationIds);

  const unseenCount = notifications.filter(
    (notification) => !seenNotificationIdSet.has(notification.id)
  ).length;

  const hasActiveAlerts = total > 0;

  const hasSeenActiveAlerts = hasActiveAlerts && unseenCount === 0;

  const badgeText = unseenCount > 99 ? "99+" : unseenCount.toString();

  function markCurrentNotificationsAsSeen() {
    if (notifications.length === 0) {
      return;
    }

    const currentNotificationIds = notifications.map((notification) => notification.id);

    const nextSeenIds = Array.from(new Set([...seenNotificationIds, ...currentNotificationIds]));

    saveSeenNotificationIds(storageKey, nextSeenIds);
  }

  function handleBellClick() {
    const willOpen = !isOpen;

    setIsOpen(willOpen);

    if (willOpen) {
      markCurrentNotificationsAsSeen();
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        className="icon-button relative"
        aria-label={
          unseenCount > 0
            ? `Open notifications. ${unseenCount} unseen ${unseenCount === 1 ? "alert" : "alerts"}.`
            : total > 0
              ? `Open notifications. ${total} active ${
                  total === 1 ? "alert" : "alerts"
                }, no unseen alerts.`
              : "Open notifications"
        }
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        onClick={handleBellClick}
      >
        <Bell size={18} strokeWidth={1.8} />

        {unseenCount > 0 && (
          <span className="absolute -right-1 -top-1 flex min-h-4 min-w-4 items-center justify-center rounded-full bg-[var(--danger)] px-1 text-[10px] font-bold leading-none text-white">
            {badgeText}
          </span>
        )}

        {hasSeenActiveAlerts && (
          <span
            className="absolute right-0.5 top-0.5 h-2 w-2 rounded-full bg-[var(--warning)]"
            aria-hidden="true"
          />
        )}
      </button>

      {isOpen && (
        <div
          className="popover-panel absolute right-0 z-50 mt-3 w-[calc(100vw-2rem)] max-w-96 overflow-hidden rounded-[12px]"
          role="dialog"
          aria-label="Notifications"
        >
          <div className="flex items-center justify-between border-b px-4 py-3">
            <div>
              <h2 className="font-semibold">Notifications</h2>

              <p className="mt-0.5 text-xs muted-text">
                {total === 0
                  ? "No active alerts"
                  : `${total} active ${total === 1 ? "alert" : "alerts"}`}
              </p>
            </div>

            <Bell size={17} strokeWidth={1.8} className="muted-text" />
          </div>

          <div className="max-h-96 overflow-y-auto">
            {isLoading && <p className="p-4 text-sm muted-text">Loading notifications...</p>}

            {!isLoading && errorMessage && (
              <p className="p-4 text-sm text-[var(--danger)]" role="alert">
                {errorMessage}
              </p>
            )}

            {!isLoading && !errorMessage && notifications.length === 0 && (
              <div className="p-6 text-center">
                <Bell size={28} className="mx-auto muted-text" />

                <p className="mt-3 text-sm font-medium">Everything looks good</p>

                <p className="mt-1 text-sm muted-text">
                  There are no payment or subscription alerts.
                </p>
              </div>
            )}

            {!isLoading &&
              !errorMessage &&
              notifications.map((notification) => (
                <Link
                  key={notification.id}
                  href={notification.href}
                  onClick={() => setIsOpen(false)}
                  className="flex gap-3 border-b px-4 py-3.5 last:border-b-0 hover:bg-[var(--hover)]"
                >
                  <div className="mt-0.5 shrink-0">{getNotificationIcon(notification.type)}</div>

                  <div className="min-w-0">
                    <p className="text-sm font-medium">{notification.title}</p>

                    <p className="mt-1 text-sm muted-text">{notification.message}</p>
                  </div>
                </Link>
              ))}
          </div>

          {!isLoading && !errorMessage && total > 0 && (
            <div className="border-t px-4 py-3 text-center text-xs muted-text">
              Alerts stay active until the related status changes.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
