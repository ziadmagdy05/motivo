"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X, UserRound, LogOut } from "lucide-react";
import NotificationBell from "../app/notification-bell";

type User = {
  name?: string;
  email?: string;
  role: string;
};

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let stopped = false;

    async function loadSession() {
      try {
        const response = await fetch("/api/session", {
          cache: "no-store",
        });

        const data = await response.json();

        if (!stopped) {
          setUser(response.ok ? data.user || null : null);
        }
      } catch {
        if (!stopped) setUser(null);
      }
    }

    loadSession();
    setMenuOpen(false);

    window.addEventListener("focus", loadSession);

    return () => {
      stopped = true;
      window.removeEventListener("focus", loadSession);
    };
  }, [pathname]);

  async function logout() {
    setError("");

    try {
      const response = await fetch("/api/session", {
        method: "DELETE",
      });

      if (!response.ok) throw new Error("Sign-out failed");

      setUser(null);
      setMenuOpen(false);
      router.push("/");
      router.refresh();
    } catch {
      setError("UNABLE TO SIGN OUT. PLEASE TRY AGAIN.");
    }
  }

  if (pathname.startsWith("/admin")) {
    return null;
  }

  return (
    <header className="motivo-nav">

      <Link href="/" className="motivo-logo">
        MOTIVO<span>.</span>
      </Link>

      <nav className={`motivo-nav-links ${menuOpen ? "open" : ""}`}>
        <Link
          href="/fleet"
          className={pathname.startsWith("/fleet") ? "active" : ""}
        >
          OUR FLEET
        </Link>

        <Link href="/#experience">THE EXPERIENCE</Link>
        <Link href="/reviews">REVIEWS</Link>

        <Link href={user?.role === "admin" ? "/admin/support" : "/support"}>
          CONCIERGE
        </Link>

        {user ? (
          <div className="motivo-mobile-account">
            <Link href={user.role === "admin" ? "/admin" : "/dashboard"}>
              {user.role === "admin" ? "ADMIN DASHBOARD" : "MY ACCOUNT"}
            </Link>

            <button onClick={logout}>SIGN OUT</button>
          </div>
        ) : (
          <div className="motivo-mobile-account">
            <Link href="/login">SIGN IN</Link>
            <Link href="/register">GET STARTED</Link>
          </div>
        )}
      </nav>

      <div className="motivo-nav-actions">
        {user ? (
          <>
            <NotificationBell />

            <Link
              href={user.role === "admin" ? "/admin" : "/dashboard"}
              className="motivo-account-link"
            >
              <UserRound size={17} />
              {user.role === "admin" ? "ADMIN" : "MY ACCOUNT"}
            </Link>

            <button
              className="motivo-logout"
              onClick={logout}
              aria-label="Sign out"
              title="SIGN OUT"
            >
              <LogOut size={18} />
            </button>
          </>
        ) : (
          <>
            <Link href="/login" className="motivo-signin">
              SIGN IN
            </Link>

            <Link href="/register" className="motivo-gold-button">
              GET STARTED
            </Link>
          </>
        )}
      </div>

      <div className="motivo-mobile-actions">
        {user && <NotificationBell />}

        <button
          className="motivo-menu-button"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle navigation"
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {error && <div role="alert" className="motivo-nav-error">{error}</div>}
    </header>
  );
}
