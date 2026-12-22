"use client";

import Link from "next/link";
import { Bell } from "lucide-react";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import "./engagement.css";

export default function NotificationBell() {
  const pathname = usePathname();

  const [visible, setVisible] = useState(false);
  const [count, setCount] = useState(0);

  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;

    setVisible(false);
    setCount(0);

    async function refresh() {
      try {
        const response = await fetch("/api/backend/notifications", {
          cache: "no-store",
        });

        if (!response.ok) {
          if (!stopped) setVisible(false);
          return;
        }

        const data = await response.json();

        if (!stopped && Array.isArray(data)) {
          setVisible(true);
          setCount(
            data.filter((item: { read: boolean }) => !item.read).length
          );
        }
      } catch {
        if (!stopped) setVisible(false);
      }
    }

    async function poll() {
      await refresh();

      if (!stopped) {
        timer = setTimeout(poll, 10000);
      }
    }

    poll();

    window.addEventListener("motivo:notifications", refresh);

    return () => {
      stopped = true;
      clearTimeout(timer);
      window.removeEventListener("motivo:notifications", refresh);
    };
  }, [pathname]);

  if (!visible) return null;

  return (
    <Link
      href="/notifications"
      className="eng-bell"
      aria-label={`Notifications, ${count} unread`}
    >
      <Bell size={20} strokeWidth={1.6} />

      {count > 0 && (
        <span className="eng-bell-count">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}
