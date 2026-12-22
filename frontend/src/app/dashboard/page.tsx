"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { CalendarDays, CarFront, ArrowUpRight } from "lucide-react";

type User = {
  name: string;
  role: string;
};

type Reservation = {
  _id: string;
  vehicleId: string;
  vehicleName: string;
  startDate: string;
  endDate: string;
  rentalDays: number;
  totalPrice: number;
  status: string;
};

function reservationPhoto(name: string) {
  const vehicle = name.toLowerCase();

  if (vehicle.includes("bmw") && vehicle.includes("m4"))
    return "/images/bmw-m4.jpg";

  if (vehicle.includes("mercedes") && vehicle.includes("c200"))
    return "/images/mercedes-c200.jpg";

  if (vehicle.includes("cupra") && vehicle.includes("formentor"))
    return "/images/cupra-formentor.jpg";

  if (vehicle.includes("toyota") && vehicle.includes("corolla"))
    return "/images/toyota-corolla.jpg";

  return null;
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export default function DashboardPage() {
  const [user, setUser] = useState<User | null>(null);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [confirmId, setConfirmId] = useState("");
  const [cancellingId, setCancellingId] = useState("");

  const processing = useRef(false);

  useEffect(() => {
    async function loadDashboard() {
      try {
        const sessionResponse = await fetch("/api/session", {
          cache: "no-store",
        });

        const session = await sessionResponse.json();

        if (!session.user) return;

        setUser(session.user);

        const response = await fetch("/api/backend/reservations", {
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "COULD NOT LOAD RESERVATIONS.");
        }

        setReservations(data);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "COULD NOT LOAD DASHBOARD."
        );
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, []);

  async function cancelReservation(id: string) {
    if (processing.current) return;

    processing.current = true;
    setCancellingId(id);
    setError("");

    try {
      const response = await fetch(
        `/api/backend/reservations/${id}/cancel`,
        { method: "PATCH" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "CANCELLATION FAILED.");
      }

      setReservations((current) =>
        current.map((item) => item._id === id ? data : item)
      );

      setConfirmId("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "CANCELLATION FAILED."
      );
    } finally {
      processing.current = false;
      setCancellingId("");
    }
  }

  const confirmed = reservations.filter(
    (item) => item.status === "confirmed"
  );

  const cancelled = reservations.filter(
    (item) => item.status === "cancelled"
  );

  const displayed = reservations.filter(
    (item) => filter === "all" || item.status === filter
  );

  if (loading) {
    return <main className="section">LOADING YOUR ACCOUNT...</main>;
  }

  if (!user) {
    return (
      <main className="section">
        <h2>WELCOME TO MOTIVO.</h2>

        {error && <p className="error">{error}</p>}

        <p>PLEASE SIGN IN TO VIEW YOUR RESERVATIONS.</p>

        <Link href="/login" className="btn btn-dark">
          SIGN IN
        </Link>
      </main>
    );
  }

  const admin = user.role === "admin";

  return (
    <main className="dashboard-page">
      <section className="catalog-heading">
        <div className="eyebrow">
          {admin ? "MOTIVO ADMINISTRATION" : "YOUR MOTIVO ACCOUNT"}
        </div>

        <h1>WELCOME, {user.name.split(" ")[0]}.</h1>

        <p>
          {admin
            ? "MANAGE ALL RESERVATIONS."
            : "MANAGE YOUR RESERVATIONS AND UPCOMING JOURNEYS."}
        </p>
      </section>

      <section className="section dashboard-content">
        <div className="dashboard-stats">
          <div className="dashboard-stat">
            <span>TOTAL RESERVATIONS</span>
            <strong>{reservations.length}</strong>
          </div>

          <div className="dashboard-stat">
            <span>CONFIRMED</span>
            <strong>{confirmed.length}</strong>
          </div>

          <div className="dashboard-stat">
            <span>CANCELLED</span>
            <strong>{cancelled.length}</strong>
          </div>
        </div>

        <div className="section-header">
          <h2>
            {admin ? "ALL RESERVATIONS." : "YOUR RESERVATIONS."}
          </h2>

          <Link href="/fleet" className="btn btn-dark">
            EXPLORE FLEET <ArrowUpRight size={17} />
          </Link>
        </div>

        <div className="dashboard-filters">
          {["all", "confirmed", "cancelled"].map((item) => (
            <button
              key={item}
              className={filter === item ? "active" : ""}
              onClick={() => setFilter(item)}
            >
              {item.toUpperCase()}
            </button>
          ))}
        </div>

        {error && <p className="error" role="alert">{error}</p>}

        {!displayed.length && (
          <div className="catalog-empty">
            <CarFront size={45} strokeWidth={1} />
            <h3>NO RESERVATIONS FOUND.</h3>

            <Link href="/fleet" className="btn btn-dark">
              BROWSE VEHICLES
            </Link>
          </div>
        )}

        <div className="reservation-list">
          {displayed.map((item) => {
            const image = reservationPhoto(item.vehicleName);

            return (
              <article className="reservation-card" key={item._id}>
                <div className="reservation-image">
                  {image ? (
                    <Image
                      src={image}
                      alt={item.vehicleName}
                      fill
                      sizes="(max-width: 850px) 100vw, 300px"
                      className="reservation-car"
                    />
                  ) : (
                    <CarFront size={60} strokeWidth={1} />
                  )}
                </div>

                <div className="reservation-information">
                  <div className="reservation-reference">
                    REF: {item._id}
                  </div>

                  <h3>{item.vehicleName}</h3>

                  <span className={`status ${item.status}`}>
                    {item.status}
                  </span>

                  <div className="reservation-dates">
                    <CalendarDays size={18} strokeWidth={1.4} />

                    {formatDate(item.startDate)}
                    {" - "}
                    {formatDate(item.endDate)}
                  </div>

                  <p className="muted">
                    {item.rentalDays} RENTAL DAY(S)
                  </p>

                  {confirmId === item._id && (
                    <div className="cancel-confirmation">
                      <p>
                        CANCEL THIS RESERVATION?
                        THIS WILL RELEASE THE VEHICLE.
                        SIMULATED PAYMENTS ARE NOT AUTOMATICALLY REFUNDED.
                      </p>

                      <div className="cancel-actions">
                        <button
                          className="btn cancel-button"
                          disabled={Boolean(cancellingId)}
                          onClick={() => cancelReservation(item._id)}
                        >
                          {cancellingId === item._id
                            ? "CANCELLING..."
                            : "CONFIRM CANCELLATION"}
                        </button>

                        <button
                          disabled={Boolean(cancellingId)}
                          className="btn btn-dark"
                          onClick={() => setConfirmId("")}
                        >
                          KEEP RESERVATION
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="reservation-actions">
                  <strong>{item.totalPrice.toLocaleString()} EGP</strong>

                  <Link
                    href={`/fleet/${item.vehicleId}`}
                    className="btn btn-dark"
                  >
                    VIEW VEHICLE
                  </Link>

                  {item.status === "confirmed" && confirmId !== item._id && (
                    <button
                      className="cancel-link"
                      disabled={Boolean(cancellingId)}
                      onClick={() => setConfirmId(item._id)}
                    >
                      CANCEL RESERVATION
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </main>
  );
}
