"use client";

import Link from "next/link";
import { Star, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import "../engagement.css";

type Review = {
  _id: string;
  vehicleId: string;
  vehicleName: string;
  rating: number;
  comment: string;
  createdAt: string;
};

type Reservation = {
  _id: string;
  userId: string;
  vehicleName: string;
  status: string;
};

type User = {
  role: string;
  id?: string;
  _id?: string;
  sub?: string;
};

async function api<T>(
  path: string,
  method = "GET",
  body?: object
): Promise<T> {
  const res = await fetch(`/api/backend/${path}`, {
    method,
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    throw new Error(
      Array.isArray(data?.message)
        ? data.message.join(", ")
        : data?.message || `Request failed (${res.status})`
    );
  }

  return data as T;
}

function Stars({ rating }: { rating: number }) {
  return (
    <div className="eng-stars" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map(value => (
        <Star
          key={value}
          size={17}
          fill={value <= rating ? "currentColor" : "none"}
        />
      ))}
    </div>
  );
}

export default function ReviewPanel({
  adminMode = false,
}: {
  adminMode?: boolean;
}) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);
  const [loading, setLoading] = useState(true);

  const [reservationId, setReservationId] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [vehicleFilter, setVehicleFilter] = useState("");
  const [ratingFilter, setRatingFilter] = useState("all");

  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadReviews = useCallback(async () => {
    const data = await api<Review[]>("reviews");
    setReviews(data);
  }, []);

  useEffect(() => {
    let stopped = false;

    async function initialize() {
      try {
        const response = await fetch("/api/session", {
          cache: "no-store",
        });

        const data = await response.json();

        if (response.ok && data?.user && !stopped) {
          const currentUser = data.user as User;
          setUser(currentUser);

          if (!adminMode) {
            try {
              const list = await api<Reservation[]>("reservations");

              const id =
                currentUser.id || currentUser._id || currentUser.sub;

              if (!stopped) {
                setReservations(
                  list.filter(
                    item =>
                      item.status === "confirmed" &&
                      (
                        currentUser.role === "customer" ||
                        (!!id && item.userId === id)
                      )
                  )
                );
              }
            } catch {
              if (!stopped) setReservations([]);
            }
          }
        }
      } catch {
        if (!stopped) setUser(null);
      } finally {
        if (!stopped) setChecking(false);
      }

      try {
        await loadReviews();
      } catch (err) {
        if (!stopped) {
          setError(
            err instanceof Error ? err.message : "Unable to load reviews"
          );
        }
      } finally {
        if (!stopped) setLoading(false);
      }
    }

    initialize();

    return () => {
      stopped = true;
    };
  }, [adminMode, loadReviews]);

  async function submitReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setBusy(true);
    setError("");
    setMessage("");

    try {
      await api("reviews", "POST", {
        reservationId,
        rating,
        comment: comment.trim(),
      });

      setReservations(previous =>
        previous.filter(item => item._id !== reservationId)
      );

      setReservationId("");
      setComment("");
      setRating(5);

      setMessage("THANK YOU. YOUR REVIEW HAS BEEN PUBLISHED.");

      await loadReviews();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Review submission failed");
    } finally {
      setBusy(false);
    }
  }

  async function removeReview(reviewId: string) {
    if (!window.confirm("Permanently delete this review?")) return;

    setBusy(true);
    setError("");
    setMessage("");

    try {
      await api(`reviews/${reviewId}`, "DELETE");
      setMessage("REVIEW DELETED");
      await loadReviews();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Deletion failed");
    } finally {
      setBusy(false);
    }
  }

  const vehicles = Array.from(
    new Map(
      reviews.map(review => [review.vehicleId, review.vehicleName])
    ).entries()
  );

  const vehicleReviews = reviews.filter(
    review => !vehicleFilter || review.vehicleId === vehicleFilter
  );

  const average = vehicleReviews.length
    ? vehicleReviews.reduce((sum, review) => sum + review.rating, 0) /
      vehicleReviews.length
    : 0;

  const filtered = vehicleReviews.filter(
    review => ratingFilter === "all" ||
      review.rating === Number(ratingFilter)
  );

  if (adminMode && (checking || user?.role !== "admin")) {
    return (
      <main className="eng-page">
        <h1>
          {checking ? "VERIFYING ACCESS..." : "ADMIN ACCESS REQUIRED"}
        </h1>
        {!checking && (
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
            href={adminMode ? "/admin" : "/"}
            className="eng-back"
          >
            &larr; {adminMode ? "ADMIN DASHBOARD" : "MOTIVO"}
          </Link>

          <h1>
            {adminMode ? "CUSTOMER REVIEWS." : "THE EXPERIENCE."}
          </h1>

          <p>
            {adminMode
              ? "MANAGE CUSTOMER FEEDBACK."
              : "REAL EXPERIENCES. REAL DRIVERS."}
          </p>
        </div>
      </header>

      {message && <div className="eng-success">{message}</div>}
      {error && <div className="eng-error">{error}</div>}

      <section className="eng-rating-summary">
        <div>
          <strong>
            {vehicleReviews.length ? average.toFixed(1) : "-"}
            <small> / 5</small>
          </strong>

          <Stars rating={Math.round(average)} />

          <p>{vehicleReviews.length} CUSTOMER REVIEWS</p>
        </div>

        <div className="eng-rating-bars">
          {[5, 4, 3, 2, 1].map(value => {
            const count = vehicleReviews.filter(
              review => review.rating === value
            ).length;

            const percentage = vehicleReviews.length
              ? count / vehicleReviews.length * 100
              : 0;

            return (
              <div className="eng-rating-line" key={value}>
                <span>{value} STARS</span>

                <div className="eng-bar-track">
                  <div style={{ width: `${percentage}%` }} />
                </div>

                <span>{count}</span>
              </div>
            );
          })}
        </div>
      </section>

      {!adminMode && (
        <section className="eng-panel">
          <h2>SHARE YOUR EXPERIENCE.</h2>

          {checking ? (
            <p>CHECKING ACCOUNT...</p>
          ) : user ? (
            <form onSubmit={submitReview}>
              <label>
                SELECT YOUR RENTAL

                <select
                  required
                  value={reservationId}
                  onChange={e => setReservationId(e.target.value)}
                >
                  <option value="">SELECT RESERVATION</option>

                  {reservations.map(reservation => (
                    <option key={reservation._id} value={reservation._id}>
                      {reservation.vehicleName} - {reservation._id.slice(-6)}
                    </option>
                  ))}
                </select>
              </label>

              <label>YOUR RATING</label>

              <div className="eng-rating-picker">
                {[1, 2, 3, 4, 5].map(value => (
                  <button
                    type="button"
                    key={value}
                    aria-label={`Rate ${value} out of 5`}
                    aria-pressed={rating === value}
                    onClick={() => setRating(value)}
                  >
                    <Star
                      size={30}
                      fill={value <= rating ? "currentColor" : "none"}
                    />
                  </button>
                ))}

                <span>{rating}/5</span>
              </div>

              <label>
                YOUR REVIEW

                <textarea
                  required
                  minLength={3}
                  maxLength={1000}
                  rows={4}
                  value={comment}
                  onChange={e => setComment(e.target.value)}
                  placeholder="TELL US ABOUT YOUR EXPERIENCE..."
                />
              </label>

              <button
                className="eng-button"
                disabled={busy || !reservations.length}
              >
                {busy ? "SUBMITTING..." : "PUBLISH REVIEW"}
              </button>

              {!reservations.length && (
                <p className="eng-muted">
                  NO ELIGIBLE CONFIRMED RESERVATIONS FOUND.
                </p>
              )}
            </form>
          ) : (
            <Link href="/login" className="eng-button">
              SIGN IN TO LEAVE A REVIEW
            </Link>
          )}
        </section>
      )}

      <div className="eng-review-filters">
        <label>
          VEHICLE

          <select
            value={vehicleFilter}
            onChange={e => setVehicleFilter(e.target.value)}
          >
            <option value="">ALL VEHICLES</option>

            {vehicles.map(([id, name]) => (
              <option key={id} value={id}>{name}</option>
            ))}
          </select>
        </label>

        <label>
          RATING

          <select
            value={ratingFilter}
            onChange={e => setRatingFilter(e.target.value)}
          >
            <option value="all">ALL RATINGS</option>

            {[5, 4, 3, 2, 1].map(value => (
              <option key={value} value={value}>
                {value} STARS
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="eng-review-grid">
        {filtered.map(review => (
          <article key={review._id} className="eng-review-card">

            <div className="eng-review-top">
              <Stars rating={review.rating} />
              <span>{review.rating}.0</span>
            </div>

            <h3>{review.vehicleName}</h3>

            <p>{review.comment}</p>

            <footer>
              <span>
                {new Date(review.createdAt).toLocaleDateString("en-GB")}
              </span>

              {adminMode && (
                <button
                  className="eng-outline"
                  disabled={busy}
                  onClick={() => removeReview(review._id)}
                >
                  <Trash2 size={13} /> DELETE
                </button>
              )}
            </footer>
          </article>
        ))}
      </div>

      {!filtered.length && (
        <div className="eng-empty">
          <h2>{loading ? "LOADING REVIEWS..." : "NO REVIEWS FOUND."}</h2>
        </div>
      )}
    </main>
  );
}
