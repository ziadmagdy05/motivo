"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import {
  LayoutDashboard,
  CarFront,
  CalendarCheck,
  CreditCard,
  MapPin,
  Wrench,
  Users,
  ShieldCheck,
  FileText,
  ClipboardCheck,
  Headset,
  Star,
  LogOut,
  ArrowUpRight,
  Menu,
  X,
} from "lucide-react";

import NotificationBell from "../notification-bell";

const navigation = [
  {
    title: "WORKSPACE",
    links: [
      {
        name: "OVERVIEW",
        href: "/admin",
        icon: LayoutDashboard,
      },
    ],
  },
  {
    title: "RENTAL OPERATIONS",
    links: [
      {
        name: "FLEET",
        href: "/admin/vehicles",
        icon: CarFront,
      },
      {
        name: "RESERVATIONS",
        href: "/admin/reservations",
        icon: CalendarCheck,
      },
      {
        name: "PAYMENTS & INVOICES",
        href: "/admin/payments",
        icon: CreditCard,
      },
      {
        name: "RENTAL CONTRACTS",
        href: "/admin/rental-contracts",
        icon: FileText,
      },
      {
        name: "INSPECTIONS",
        href: "/admin/inspections",
        icon: ClipboardCheck,
      },
    ],
  },
  {
    title: "MANAGEMENT",
    links: [
      {
        name: "BRANCHES",
        href: "/admin/branches",
        icon: MapPin,
      },
      {
        name: "MAINTENANCE",
        href: "/admin/maintenance",
        icon: Wrench,
      },
      {
        name: "CUSTOMERS",
        href: "/admin/customers",
        icon: Users,
      },
      {
        name: "LICENSES",
        href: "/admin/licenses",
        icon: ShieldCheck,
      },
    ],
  },
  {
    title: "CUSTOMER EXPERIENCE",
    links: [
      {
        name: "SUPPORT DESK",
        href: "/admin/support",
        icon: Headset,
      },
      {
        name: "REVIEWS",
        href: "/admin/reviews",
        icon: Star,
      },
    ],
  },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const [access, setAccess] = useState("checking");
  const [name, setName] = useState("ADMINISTRATOR");
  const [menuOpen, setMenuOpen] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let stopped = false;

    async function checkSession() {
      try {
        const response = await fetch("/api/session", {
          cache: "no-store",
        });

        const data = await response.json();

        if (!stopped) {
          const allowed =
            response.ok && data?.user?.role === "admin";

          setAccess(allowed ? "allowed" : "denied");

          if (allowed) {
            setName(data.user.name || "ADMINISTRATOR");
          }
        }
      } catch {
        if (!stopped) setAccess("denied");
      }
    }

    checkSession();
    setMenuOpen(false);

    window.addEventListener("focus", checkSession);

    return () => {
      stopped = true;
      window.removeEventListener("focus", checkSession);
    };
  }, [pathname]);

  async function logout() {
    setError("");

    try {
      const response = await fetch("/api/session", {
        method: "DELETE",
      });

      if (!response.ok) throw new Error("Sign-out failed");

      setAccess("denied");
      router.push("/");
      router.refresh();
    } catch {
      setError("UNABLE TO SIGN OUT.");
    }
  }

  const currentPage = navigation
    .flatMap(group => group.links)
    .find(link => link.href === pathname)?.name || "MANAGEMENT";

  if (access !== "allowed") {
    return (
      <main className="motivo-access">
        <Link href="/" className="motivo-logo">
          MOTIVO<span>.</span>
        </Link>

        <h1>
          {access === "checking"
            ? "VERIFYING ACCESS..."
            : "ADMIN ACCESS REQUIRED."}
        </h1>

        {access === "denied" && (
          <Link href="/login" className="motivo-gold-button">
            SIGN IN
          </Link>
        )}
      </main>
    );
  }

  return (
    <div className="motivo-admin-shell">

      {menuOpen && (
        <button
          className="motivo-sidebar-overlay"
          aria-label="Close navigation"
          onClick={() => setMenuOpen(false)}
        />
      )}

      <aside className={`motivo-sidebar ${menuOpen ? "open" : ""}`}>

        <div className="motivo-sidebar-brand">
          <Link href="/admin" className="motivo-logo">
            MOTIVO<span>.</span>
          </Link>
        </div>

        <nav className="motivo-sidebar-navigation">
          {navigation.map(group => (
            <section key={group.title}>
              <h3>{group.title}</h3>

              {group.links.map(link => {
                const Icon = link.icon;
                const active = pathname === link.href;

                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`motivo-sidebar-link ${active ? "active" : ""}`}
                    aria-current={active ? "page" : undefined}
                  >
                    <Icon size={17} strokeWidth={1.6} />
                    <span>{link.name}</span>
                  </Link>
                );
              })}
            </section>
          ))}
        </nav>

        <div className="motivo-sidebar-bottom">
          <Link href="/">
            <ArrowUpRight size={17} />
            VIEW WEBSITE
          </Link>

          <button onClick={logout}>
            <LogOut size={17} />
            SIGN OUT
          </button>

          {error && <p role="alert">{error}</p>}
        </div>
      </aside>

      <div className="motivo-admin-main">

        <header className="motivo-admin-topbar">
          <div className="motivo-admin-breadcrumb">
            <button
              className="motivo-admin-toggle"
              aria-label="Toggle admin navigation"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(!menuOpen)}
            >
              {menuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>

            <span>ADMINISTRATION</span>

            <span className="motivo-breadcrumb-divider">/</span>

            <strong>{currentPage}</strong>
          </div>

          <div className="motivo-admin-user">
            <NotificationBell />

            <div className="motivo-user-avatar">
              {name.charAt(0).toUpperCase()}
            </div>

            <div className="motivo-user-details">
              <strong>{name}</strong>
              <span>ADMINISTRATOR</span>
            </div>
          </div>
        </header>

        <div className="motivo-admin-content">
          {children}
        </div>
      </div>
    </div>
  );
}
