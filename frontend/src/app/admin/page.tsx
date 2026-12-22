"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import LiveAnalytics from "@/components/LiveAnalytics";

import {
  CarFront,
  CreditCard,
  CalendarCheck,
  Wallet,
  ArrowUpRight,
  RefreshCw,
  LayoutDashboard,
} from "lucide-react";

type Vehicle = {
  _id: string;
  brand: string;
  model: string;
  status: string;
};

type Reservation = {
  _id: string;
  vehicleName: string;
  totalPrice: number;
  status: string;
};

type Payment = {
  _id: string;
  vehicleName: string;
  amount: number;
  status: string;
};

type DashboardData = {
  vehicles: Vehicle[];
  reservations: Reservation[];
  payments: Payment[];
};

async function getData<T>(endpoint: string): Promise<T> {
  const response = await fetch(`/api/backend/${endpoint}`, {
    cache: "no-store",
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || `COULD NOT LOAD ${endpoint}`);
  }

  return data as T;
}

export default function AdminPage() {
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatedAt, setUpdatedAt] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const sessionResponse = await fetch("/api/session", {
        cache: "no-store",
      });

      const session = await sessionResponse.json();

      if (session.user?.role !== "admin") {
        setAuthorized(false);
        setData(null);
        return;
      }

      setAuthorized(true);

      const [vehicles, reservations, payments] = await Promise.all([
        getData<Vehicle[]>("vehicles"),
        getData<Reservation[]>("reservations"),
        getData<Payment[]>("payments"),
      ]);

      setData({ vehicles, reservations, payments });
      setUpdatedAt(new Date().toLocaleTimeString());
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "DASHBOARD UNAVAILABLE"
      );

      setAuthorized((current) => current ?? false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (authorized === null) {
    return <main className="section">LOADING ADMIN DASHBOARD...</main>;
  }

  if (!authorized) {
    return (
      <main className="section">
        <h2>ADMIN ACCESS REQUIRED.</h2>
        {error && <p className="error">{error}</p>}

        <Link href="/login" className="btn btn-dark">
          SIGN IN
        </Link>
      </main>
    );
  }

  if (!data) {
    return (
      <main className="section">
        <p>{loading ? "LOADING DATA..." : "DATA UNAVAILABLE."}</p>

        {error && <p className="error">{error}</p>}

        <button
          className="btn btn-dark"
          disabled={loading}
          onClick={loadDashboard}
        >
          RETRY
        </button>
      </main>
    );
  }

  const available = data.vehicles.filter(
    (item) => item.status === "available"
  ).length;

  const reserved = data.vehicles.filter(
    (item) => item.status === "reserved"
  ).length;

  const maintenance = data.vehicles.filter(
    (item) => item.status === "maintenance"
  ).length;

  const otherStatuses =
    data.vehicles.length - available - reserved - maintenance;

  const confirmed = data.reservations.filter(
    (item) => item.status === "confirmed"
  ).length;

  const paid = data.payments.filter(
    (item) => item.status === "paid"
  );

  const revenue = paid.reduce(
    (total, item) => total + item.amount,
    0
  );

  const revenueMap = paid.reduce<Record<string, number>>(
    (result, item) => {
      const name = item.vehicleName || "OTHER";
      result[name] = (result[name] || 0) + item.amount;
      return result;
    },
    {}
  );

  const revenueItems = Object.entries(revenueMap)
    .sort((a, b) => b[1] - a[1]);

  const maximumRevenue = Math.max(
    ...revenueItems.map((item) => item[1]),
    1
  );

  const statistics = [
    {
      label: "TOTAL VEHICLES",
      value: data.vehicles.length,
      icon: CarFront,
    },
    {
      label: "SIMULATED REVENUE",
      value: `${revenue.toLocaleString()} EGP`,
      icon: Wallet,
    },
    {
      label: "CONFIRMED BOOKINGS",
      value: confirmed,
      icon: CalendarCheck,
    },
    {
      label: "PAID PAYMENTS",
      value: paid.length,
      icon: CreditCard,
    },
  ];

  return (
    <main className="admin-page">
      <section className="catalog-heading admin-heading">
        <div className="eyebrow">MOTIVO ADMINISTRATION</div>
        <h1>OVERVIEW.</h1>
        <p>MANAGE YOUR ENTIRE RENTAL OPERATION.</p>
      </section>

      <section className="section admin-content">
        <div className="admin-toolbar">
          <div>
            <LayoutDashboard size={20} />
            <span>LAST UPDATED: {updatedAt}</span>
          </div>

          <button
            className="btn btn-dark"
            onClick={loadDashboard}
            disabled={loading}
          >
            <RefreshCw size={15} />
            {loading ? "REFRESHING..." : "REFRESH DATA"}
          </button>
        </div>

        {error && <p className="error">{error}</p>}

        <div className="admin-stat-grid">
          {statistics.map((stat) => {
            const Icon = stat.icon;

            return (
              <article className="admin-stat" key={stat.label}>
                <Icon size={25} strokeWidth={1.2} />
                <span>{stat.label}</span>
                <strong>{stat.value}</strong>
              </article>
            );
          })}
        </div>

        <LiveAnalytics onUpdate={loadDashboard} /><div className="admin-chart-grid">
          <article className="admin-panel">
            <h2>REVENUE BY VEHICLE</h2>

            {revenueItems.length === 0 && (
              <p className="muted">NO PAID PAYMENTS YET.</p>
            )}

            {revenueItems.map(([name, amount]) => (
              <div className="admin-revenue-item" key={name}>
                <div>
                  <span>{name}</span>
                  <strong>{amount.toLocaleString()} EGP</strong>
                </div>

                <div className="admin-bar-track">
                  <div
                    className="admin-bar-fill"
                    style={{
                      width: `${(amount / maximumRevenue) * 100}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </article>

          <article className="admin-panel">
            <h2>FLEET STATUS</h2>

            {[
              { name: "AVAILABLE", count: available, color: "#526b48" },
              { name: "RESERVED", count: reserved, color: "#b5a182" },
              { name: "MAINTENANCE", count: maintenance, color: "#936248" },
              { name: "OTHER", count: otherStatuses, color: "#77736d" },
            ].map((item) => (
              <div className="admin-fleet-row" key={item.name}>
                <span>
                  <i style={{ background: item.color }} />
                  {item.name}
                </span>

                <strong>{item.count}</strong>
              </div>
            ))}
          </article>
        </div>

        <div className="admin-management-grid">
          {[
            {
              title: "FLEET MANAGEMENT",
              href: "/admin/vehicles",
              icon: CarFront,
            },
            {
              title: "RESERVATION MANAGEMENT",
              href: "/admin/reservations",
              icon: CalendarCheck,
            },
            {
              title: "PAYMENTS AND INVOICES",
              href: "/admin/payments",
              icon: CreditCard,
            },
          ].map((item) => {
            const Icon = item.icon;

            return (
              <Link
                href={item.href}
                className="admin-management-card"
                key={item.href}
              >
                <Icon size={26} strokeWidth={1.2} />
                <strong>{item.title}</strong>
                <ArrowUpRight size={19} />
              </Link>
            );
          })}
        </div>

        <article className="admin-panel admin-recent">
          <h2>RECENT RESERVATIONS</h2>

          <div className="table-scroll">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>REFERENCE</th>
                  <th>VEHICLE</th>
                  <th>TOTAL AMOUNT</th>
                  <th>STATUS</th>
                </tr>
              </thead>

              <tbody>
                {data.reservations.slice(0, 6).map((item) => (
                  <tr key={item._id}>
                    <td>{item._id.slice(-10)}</td>
                    <td>{item.vehicleName}</td>
                    <td>{item.totalPrice.toLocaleString()} EGP</td>
                    <td>{item.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
      </section>
    </main>
  );
}



