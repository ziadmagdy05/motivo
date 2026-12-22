"use client";

import Link from "next/link";
import { Bell, Check, MessageCircle } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import "../engagement.css";

type Notification = {
  _id: string;
  title: string;
  message: string;
  source: string;
  referenceId: string;
  read: boolean;
  createdAt: string;
};

async function api<T>(path: string, method = "GET"): Promise<T> {
  const response = await fetch(`/api/backend/${path}`, {
    method,
    cache: "no-store",
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(data?.message || "Operation failed");
  }

  return data as T;
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [access, setAccess] = useState("checking");
  const [role, setRole] = useState("");
  const [filter, setFilter] = useState("all");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const loadNotifications = useCallback(async () => {
    const data = await api<Notification[]>("notifications");
    setNotifications(data);
  }, []);

  useEffect(() => {
    let stopped = false;

    async function checkSession() {
      try {
        const response = await fetch("/api/session", {
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok || !data?.user) {
          throw new Error("Sign in required");
        }

        if (!stopped) {
          setRole(data.user.role);
          setAccess("allowed");
        }
      } catch {
        if (!stopped) setAccess("denied");
      }
    }

    checkSession();

    return () => {
      stopped = true;
    };
  }, []);

  useEffect(() => {
    if (access !== "allowed") return;

    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;

    async function refresh() {
      try {
        await loadNotifications();
        if (!stopped) setError("");
      } catch (err) {
        if (!stopped) {
          setError(
            err instanceof Error ? err.message : "Could not load notifications"
          );
        }
      } finally {
        if (!stopped) {
          timer = setTimeout(refresh, 10000);
        }
      }
    }

    refresh();

    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [access, loadNotifications]);

  async function markAsRead(id: string) {
    setBusy(true);
    setError("");

    try {
      await api(`notifications/${id}/read`, "PATCH");

      setNotifications(previous =>
        previous.map(item =>
          item._id === id ? { ...item, read: true } : item
        )
      );

      window.dispatchEvent(new Event("motivo:notifications"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Operation failed");
    } finally {
      setBusy(false);
    }
  }

  async function markAllAsRead() {
    setBusy(true);
    setError("");

    try {
      const unread = notifications.filter(item => !item.read);

      const results = await Promise.allSettled(
        unread.map(item =>
          api(`notifications/${item._id}/read`, "PATCH")
        )
      );

      await loadNotifications();

      window.dispatchEvent(new Event("motivo:notifications"));

      if (results.some(result => result.status === "rejected")) {
        setError("Some notifications could not be marked as read.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Operation failed");
    } finally {
      setBusy(false);
    }
  }

  const unreadCount = notifications.filter(item => !item.read).length;

  const filtered = notifications.filter(item =>
    filter === "all" ||
    (filter === "unread" && !item.read) ||
    (filter === "read" && item.read)
  );

  if (access !== "allowed") {
    return (
      <main className="eng-page">
        <h1>
          {access === "checking" ? "VERIFYING ACCESS..." : "SIGN IN REQUIRED"}
        </h1>

        {access === "denied" && (
          <Link href="/login" className="eng-button">SIGN IN</Link>
        )}
      </main>
    );
  }

  return (
    <main className="eng-page">
      <header className="eng-heading">
        <div>
          <Link
            href={role === "admin" ? "/admin" : "/dashboard"}
            className="eng-back"
          >
            &larr; MY ACCOUNT
          </Link>

          <h1>NOTIFICATIONS.</h1>

          <p>
            {unreadCount} UNREAD UPDATE{unreadCount === 1 ? "" : "S"}
          </p>
        </div>

        <button
          className="eng-outline"
          disabled={busy || unreadCount === 0}
          onClick={markAllAsRead}
        >
          MARK ALL AS READ
        </button>
      </header>

      {error && <div className="eng-error">{error}</div>}

      <nav className="eng-filters">
        {["all", "unread", "read"].map(item => (
          <button
            key={item}
            className={filter === item ? "selected" : ""}
            onClick={() => setFilter(item)}
          >
            {item}
          </button>
        ))}
      </nav>

      <div className="eng-notifications">
        {filtered.map(notification => (
          <article
            key={notification._id}
            className={`eng-notification ${notification.read ? "" : "unread"}`}
          >
            <div className="eng-notification-icon">
              {notification.source === "support-tickets"
                ? <MessageCircle size={23} />
                : <Bell size={23} />}
            </div>

            <div className="eng-notification-content">
              <h3>{notification.title}</h3>
              <p>{notification.message}</p>

              <time>
                {new Date(notification.createdAt).toLocaleString("en-GB")}
              </time>

              <div className="eng-actions">
                {notification.source === "support-tickets" && (
                  <Link
                    className="eng-outline"
                    href={role === "admin" ? "/admin/support" : "/support"}
                  >
                    VIEW SUPPORT
                  </Link>
                )}

                {!notification.read && (
                  <button
                    className="eng-outline"
                    disabled={busy}
                    onClick={() => markAsRead(notification._id)}
                  >
                    <Check size={13} /> MARK AS READ
                  </button>
                )}
              </div>
            </div>

            {!notification.read && (
              <span className="eng-unread-dot" />
            )}
          </article>
        ))}
      </div>

      {!filtered.length && (
        <div className="eng-empty">
          <Bell size={38} strokeWidth={1} />
          <h2>YOU'RE ALL CAUGHT UP.</h2>
          <p>NO NOTIFICATIONS FOUND.</p>
        </div>
      )}
    </main>
  );
}
