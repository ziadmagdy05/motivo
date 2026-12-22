"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowUpRight, CheckCircle2 } from "lucide-react";

type Reservation = {
  _id: string;
  vehicleName: string;
  rentalDays: number;
  dailyRate: number;
  totalPrice: number;
  status: string;
};

function nextDay(date: string) {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + 1);
  return value.toISOString().slice(0, 10);
}

export default function BookingForm({
  vehicleId,
  dailyRate,
  available,
  onReserved,
}: {
  vehicleId: string;
  dailyRate: number;
  available: boolean;
  onReserved: () => void;
}) {
  const today = new Date().toISOString().slice(0, 10);

  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(nextDay(today));

  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [reservation, setReservation] = useState<Reservation | null>(null);

  const submitting = useRef(false);

  useEffect(() => {
    fetch("/api/session", { cache: "no-store" })
      .then((response) => response.json())
      .then((data) => setAuthenticated(Boolean(data.user)))
      .catch(() => setAuthenticated(false));
  }, []);

  const difference =
    new Date(`${endDate}T00:00:00Z`).getTime() -
    new Date(`${startDate}T00:00:00Z`).getTime();

  const rentalDays =
    Number.isFinite(difference)
      ? Math.max(0, Math.ceil(difference / 86400000))
      : 0;

  const totalPrice =
    Math.round(rentalDays * dailyRate * 100) / 100;

  async function handleBooking(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submitting.current || reservation || !available) return;

    setError("");

    if (!authenticated) {
      setError("PLEASE SIGN IN FIRST.");
      return;
    }

    if (!startDate || !endDate || startDate < today || rentalDays < 1) {
      setError("PLEASE SELECT VALID RENTAL DATES.");
      return;
    }

    submitting.current = true;
    setLoading(true);

    try {
      const response = await fetch("/api/backend/reservations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          vehicleId,
          startDate,
          endDate,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (response.status === 401) {
        setAuthenticated(false);
        throw new Error("YOUR SESSION HAS EXPIRED. PLEASE SIGN IN AGAIN.");
      }

      if (!response.ok) {
        throw new Error(
          Array.isArray(data.message)
            ? data.message.join(", ")
            : data.message || "RESERVATION COULD NOT BE CREATED."
        );
      }

      setReservation(data);
      onReserved();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "COULD NOT CONFIRM THE RESERVATION."
      );
    } finally {
      submitting.current = false;
      setLoading(false);
    }
  }

  if (reservation) {
    return (
      <div className="booking-success">
        <CheckCircle2 size={38} strokeWidth={1.2} />

        <h2>RESERVATION CONFIRMED.</h2>

        <p>{reservation.vehicleName}</p>

        <div className="booking-summary-row">
          <span>REFERENCE</span>
          <strong>{reservation._id}</strong>
        </div>

        <div className="booking-summary-row">
          <span>RENTAL DAYS</span>
          <strong>{reservation.rentalDays}</strong>
        </div>

        <div className="booking-summary-row">
          <span>STATUS</span>
          <strong>{reservation.status}</strong>
        </div>

        <div className="booking-total">
          <span>CONFIRMED TOTAL</span>
          <strong>{reservation.totalPrice.toLocaleString()} EGP</strong>
        </div>

        <Link href="/fleet" className="btn btn-dark">
          BACK TO COLLECTION
        </Link>
      </div>
    );
  }

  if (!available) {
    return (
      <div className="booking-unavailable">
        THIS VEHICLE IS CURRENTLY UNAVAILABLE.
      </div>
    );
  }

  return (
    <form className="booking-form" onSubmit={handleBooking}>
      <h2>RESERVE YOUR DRIVE.</h2>

      <div className="booking-dates">
        <div>
          <label htmlFor="startDate">PICKUP DATE</label>
          <input
            id="startDate"
            type="date"
            min={today}
            value={startDate}
            onChange={(event) => {
              const value = event.target.value;

              setStartDate(value);

              if (value && endDate <= value) {
                setEndDate(nextDay(value));
              }
            }}
            required
          />
        </div>

        <div>
          <label htmlFor="endDate">RETURN DATE</label>
          <input
            id="endDate"
            type="date"
            min={startDate ? nextDay(startDate) : today}
            value={endDate}
            onChange={(event) => setEndDate(event.target.value)}
            required
          />
        </div>
      </div>

      <div className="booking-summary-row">
        <span>DAILY RATE</span>
        <strong>{dailyRate.toLocaleString()} EGP</strong>
      </div>

      <div className="booking-summary-row">
        <span>RENTAL DURATION</span>
        <strong>{rentalDays} DAY(S)</strong>
      </div>

      <div className="booking-total">
        <span>ESTIMATED TOTAL</span>
        <strong>{totalPrice.toLocaleString()} EGP</strong>
      </div>

      {error && <p className="error" role="alert">{error}</p>}

      {authenticated === false ? (
        <Link
          href={`/login?returnTo=${encodeURIComponent(`/fleet/${vehicleId}`)}`}
          className="btn btn-primary"
        >
          SIGN IN TO RESERVE <ArrowUpRight size={18} />
        </Link>
      ) : (
        <button
          type="submit"
          className="btn btn-primary"
          disabled={loading || rentalDays < 1 || authenticated === null}
        >
          {loading
            ? "CONFIRMING RESERVATION..."
            : authenticated === null
              ? "CHECKING SESSION..."
              : "CONFIRM RESERVATION"}

          <ArrowUpRight size={18} />
        </button>
      )}
    </form>
  );
}
