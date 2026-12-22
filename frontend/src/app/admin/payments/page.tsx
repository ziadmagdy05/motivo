"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CreditCard, Receipt } from "lucide-react";

type Reservation = {
  _id: string;
  vehicleName: string;
  rentalDays: number;
  totalPrice: number;
  status: string;
};

type Payment = {
  _id: string;
  reservationId: string;
  amount: number;
  status: string;
  method: string;
};

type Invoice = {
  _id: string;
  paymentId: string;
  invoiceNumber: string;
  status: string;
};

async function request<T>(
  path: string,
  options?: RequestInit
): Promise<T> {
  const response = await fetch(`/api/backend/${path}`, {
    cache: "no-store",
    ...options,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      Array.isArray(data.message)
        ? data.message.join(", ")
        : data.message || "REQUEST FAILED"
    );
  }

  return data as T;
}

export default function PaymentsPage() {
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const processing = useRef(false);

  async function loadData() {
    const [r, p, i] = await Promise.all([
      request<Reservation[]>("reservations"),
      request<Payment[]>("payments"),
      request<Invoice[]>("invoices"),
    ]);

    setReservations(r);
    setPayments(p);
    setInvoices(i);

    setSelectedId((current) =>
      current || r.find((item) => item.status === "confirmed")?._id || ""
    );
  }

  useEffect(() => {
    async function initialize() {
      try {
        const response = await fetch("/api/session");
        const session = await response.json();

        if (session.user?.role !== "admin") {
          setAuthorized(false);
          return;
        }

        setAuthorized(true);
        await loadData();
      } catch (err) {
        setError(err instanceof Error ? err.message : "LOADING FAILED");
        setAuthorized((current) => current ?? false);
      }
    }

    initialize();
  }, []);

  const selected = reservations.find(
    (item) => item._id === selectedId
  );

  const payment = payments.find(
    (item) => item.reservationId === selectedId
  );

  const invoice = invoices.find(
    (item) => item.paymentId === payment?._id
  );

  async function processPayment() {
    if (processing.current || !selected) return;

    processing.current = true;
    setLoading(true);
    setError("");

    try {
      if (!payment) {
        await request("payments", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            reservationId: selectedId,
          }),
        });
      } else if (
        payment.status === "pending" ||
        (payment.status === "paid" && !invoice)
      ) {
        await request(`payments/${payment._id}/confirm`, {
          method: "PATCH",
        });
      }

      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "PAYMENT FAILED");
      await loadData().catch(() => {});
    } finally {
      processing.current = false;
      setLoading(false);
    }
  }

  if (authorized === null) {
    return <main className="section">CHECKING ACCESS...</main>;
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

  return (
    <main>
      <section className="catalog-heading">
        <div className="eyebrow">MOTIVO ADMINISTRATION</div>
        <h1>PAYMENTS.</h1>
        <p>PAYMENT PROCESSING AND INVOICES</p>
      </section>

      <section className="section">
        <div className="payment-grid">
          <div className="payment-panel">
            <CreditCard size={30} strokeWidth={1.2} />

            <h2>PROCESS PAYMENT</h2>

            <label htmlFor="reservation">RESERVATION</label>

            <select
              id="reservation"
              value={selectedId}
              disabled={loading}
              onChange={(event) => {
                setSelectedId(event.target.value);
                setError("");
              }}
            >
              <option value="">SELECT RESERVATION</option>

              {reservations
                .filter((item) => item.status === "confirmed")
                .map((item) => (
                  <option key={item._id} value={item._id}>
                    {item.vehicleName} - {item.totalPrice} EGP
                  </option>
                ))}
            </select>

            {selected && (
              <>
                <div className="booking-summary-row">
                  <span>VEHICLE</span>
                  <strong>{selected.vehicleName}</strong>
                </div>

                <div className="booking-summary-row">
                  <span>RENTAL DAYS</span>
                  <strong>{selected.rentalDays}</strong>
                </div>

                <div className="booking-summary-row">
                  <span>PAYMENT STATUS</span>
                  <strong>{payment?.status || "NOT CREATED"}</strong>
                </div>

                <div className="booking-total">
                  <span>TOTAL AMOUNT</span>
                  <strong>{selected.totalPrice.toLocaleString()} EGP</strong>
                </div>

                <button
                  className="btn btn-primary"
                  onClick={processPayment}
                  disabled={loading || Boolean(payment?.status === "paid" && invoice)}
                >
                  {loading
                    ? "PROCESSING..."
                    : !payment
                      ? "CREATE PAYMENT"
                      : payment.status === "paid" && invoice
                        ? "PAYMENT CONFIRMED"
                        : payment.status === "paid"
                          ? "RECOVER INVOICE"
                          : "CONFIRM PAYMENT"}
                </button>

                <p className="payment-disclaimer">
                  SIMULATED PAYMENT ONLY. NO REAL MONEY IS CHARGED.
                </p>
              </>
            )}

            {error && <p className="error">{error}</p>}
          </div>

          <div className="payment-panel">
            <Receipt size={30} strokeWidth={1.2} />

            <h2>INVOICE</h2>

            {invoice ? (
              <>
                <div className="invoice-brand">MOTIVO.</div>

                <p className="invoice-number">
                  {invoice.invoiceNumber}
                </p>

                <div className="booking-summary-row">
                  <span>STATUS</span>
                  <strong>{invoice.status}</strong>
                </div>

                <div className="booking-total">
                  <span>AMOUNT PAID</span>
                  <strong>{payment?.amount.toLocaleString()} EGP</strong>
                </div>
              </>
            ) : (
              <p className="muted">
                THE INVOICE WILL APPEAR AFTER PAYMENT CONFIRMATION.
              </p>
            )}
          </div>
        </div>

        <div className="payment-history">
          <h2>PAYMENT HISTORY</h2>

          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>REFERENCE</th>
                  <th>AMOUNT</th>
                  <th>METHOD</th>
                  <th>STATUS</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((item) => (
                  <tr key={item._id}>
                    <td>{item._id.slice(-10)}</td>
                    <td>{item.amount.toLocaleString()} EGP</td>
                    <td>{item.method}</td>
                    <td>{item.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </main>
  );
}
