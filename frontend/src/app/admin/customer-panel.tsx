"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import "./operations.css";

type Customer = {
  _id: string;
  userId: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  active: boolean;
};

type License = {
  _id: string;
  customerId: string;
  customerName: string;
  reference: string;
  expiryDate: string;
  status: string;
  revision: number;
};

type Reservation = {
  _id: string;
  vehicleName: string;
  startDate: string;
  endDate: string;
  totalPrice: number;
  status: string;
};

type WaitResponse = {
  changed: boolean;
  license: License;
};

const emptyCustomer = {
  userId: "",
  name: "",
  email: "",
  phone: "",
  city: "",
};

const emptyLicense = {
  customerId: "",
  reference: "",
  expiryDate: "",
};

async function api<T>(
  path: string,
  method = "GET",
  body?: object,
  signal?: AbortSignal
): Promise<T> {
  const response = await fetch(`/api/backend/${path}`, {
    method,
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
    signal,
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      Array.isArray(data?.message)
        ? data.message.join(", ")
        : data?.message || `Request failed (${response.status})`
    );
  }

  return data as T;
}

export default function CustomerPanel({
  mode,
}: {
  mode: "customers" | "licenses";
}) {
  const isCustomers = mode === "customers";

  const [access, setAccess] = useState("checking");
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [licenses, setLicenses] = useState<License[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);

  const [customerForm, setCustomerForm] = useState(emptyCustomer);
  const [licenseForm, setLicenseForm] = useState(emptyLicense);

  const [editing, setEditing] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState("");
  const [historyName, setHistoryName] = useState("");
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [watchId, setWatchId] = useState("");
  const [liveStatus, setLiveStatus] = useState("NOT MONITORING");

  useEffect(() => {
    let cancelled = false;

    async function checkAccess() {
      try {
        const res = await fetch("/api/session", {
          cache: "no-store",
        });

        const data = await res.json();

        if (!cancelled) {
          setAccess(
            res.ok &&
            (data?.user?.role || data?.role) === "admin"
              ? "allowed"
              : "denied"
          );
        }
      } catch {
        if (!cancelled) setAccess("denied");
      }
    }

    checkAccess();

    return () => {
      cancelled = true;
    };
  }, []);

  async function loadData() {
    const customerList = await api<Customer[]>("customers");
    setCustomers(customerList);

    if (!isCustomers) {
      const licenseList = await api<License[]>("licenses");
      setLicenses(licenseList);
    }
  }

  useEffect(() => {
    if (access !== "allowed") return;

    loadData().catch(err => setError(err.message));
  }, [access, isCustomers]);

  // HTTP LONG POLLING
  useEffect(() => {
    if (!watchId || access !== "allowed" || isCustomers) return;

    const controller = new AbortController();
    let stopped = false;

    async function monitor() {
      try {
        setLiveStatus("CONNECTING...");

        const current = await api<License>(
          `licenses/${watchId}`,
          "GET",
          undefined,
          controller.signal
        );

        let revision = current.revision;

        if (stopped) return;

        setLicenses(previous =>
          previous.map(item =>
            item._id === current._id ? current : item
          )
        );

        setLiveStatus("CONNECTED - WAITING FOR UPDATE");

        while (!stopped) {
          const result = await api<WaitResponse>(
            `licenses/${watchId}/wait?since=${revision}`,
            "GET",
            undefined,
            controller.signal
          );

          if (stopped) return;

          if (!result.license || typeof result.changed !== "boolean") {
            throw new Error("Invalid long polling response");
          }

          revision = result.license.revision;

          setLicenses(previous =>
            previous.map(item =>
              item._id === result.license._id
                ? result.license
                : item
            )
          );

          if (result.changed) {
            setLiveStatus(
              `LIVE UPDATE: ${result.license.status.toUpperCase()} - REVISION ${revision}`
            );
          }
        }
      } catch (err) {
        if (!stopped) {
          setLiveStatus("MONITORING FAILED");
          setError(
            err instanceof Error
              ? err.message
              : "Long polling connection failed"
          );
        }
      }
    }

    monitor();

    return () => {
      stopped = true;
      controller.abort();
    };
  }, [watchId, access, isCustomers]);

  async function execute(
    operation: () => Promise<unknown>,
    success: string
  ) {
    setBusy(true);
    setError("");
    setMessage("");

    try {
      await operation();
      setMessage(success);
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Operation failed"
      );
    } finally {
      setBusy(false);
    }
  }

  function saveCustomer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    execute(async () => {
      const { userId, ...details } = customerForm;

      await api(
        editing ? `customers/${editing}` : "customers",
        editing ? "PATCH" : "POST",
        editing ? details : customerForm
      );

      setCustomerForm(emptyCustomer);
      setEditing("");
    }, editing ? "CUSTOMER UPDATED" : "CUSTOMER CREATED");
  }

  function editCustomer(customer: Customer) {
    setEditing(customer._id);

    setCustomerForm({
      userId: customer.userId,
      name: customer.name,
      email: customer.email,
      phone: customer.phone,
      city: customer.city,
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function toggleCustomer(customer: Customer) {
    if (
      customer.active &&
      !window.confirm(`Deactivate ${customer.name}?`)
    ) return;

    execute(
      () =>
        customer.active
          ? api(`customers/${customer._id}`, "DELETE")
          : api(`customers/${customer._id}`, "PATCH", {
              active: true,
            }),
      customer.active
        ? "CUSTOMER PROFILE DEACTIVATED"
        : "CUSTOMER PROFILE REACTIVATED"
    );
  }

  async function viewReservations(customer: Customer) {
    setBusy(true);
    setError("");
    setSelectedCustomer(customer._id);
    setHistoryName(customer.name);
    setReservations([]);

    try {
      const data = await api<Reservation[]>(
        `customers/${customer._id}/reservations`
      );

      setReservations(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load history"
      );
    } finally {
      setBusy(false);
    }
  }

  function createLicense(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    execute(async () => {
      await api("licenses", "POST", licenseForm);
      setLicenseForm(emptyLicense);
    }, "LICENSE REGISTERED");
  }

  function reviewLicense(license: License, status: string) {
    if (!window.confirm(`${status.toUpperCase()} this license?`)) {
      return;
    }

    execute(
      () => api(`licenses/${license._id}/review`, "PATCH", { status }),
      `LICENSE ${status.toUpperCase()}`
    );
  }

  if (access !== "allowed") {
    return (
      <main className="ops-page">
        <h1>
          {access === "checking"
            ? "VERIFYING ACCESS..."
            : "ADMIN ACCESS REQUIRED"}
        </h1>

        {access === "denied" && (
          <Link className="ops-button" href="/login">
            SIGN IN
          </Link>
        )}
      </main>
    );
  }

  const filteredCustomers = customers.filter(customer =>
    `${customer.name} ${customer.email} ${customer.city}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const filteredLicenses = licenses.filter(license =>
    `${license.customerName} ${license.reference} ${license.status}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <main className="ops-page">
      <header className="ops-heading">
        <div>
          <Link href="/admin" className="ops-back">
            &larr; ADMIN DASHBOARD
          </Link>

          <h1>
            {isCustomers ? "OUR CUSTOMERS." : "DRIVING LICENSES."}
          </h1>

          <p>
            {isCustomers
              ? "CUSTOMER RELATIONSHIP MANAGEMENT."
              : "DRIVER VERIFICATION AND ELIGIBILITY."}
          </p>
        </div>
      </header>

      <nav className="ops-nav">
        <Link
          href="/admin/customers"
          className={isCustomers ? "selected" : ""}
        >
          CUSTOMERS
        </Link>

        <Link
          href="/admin/licenses"
          className={!isCustomers ? "selected" : ""}
        >
          LICENSES
        </Link>

        <Link href="/admin/vehicles">FLEET</Link>
      </nav>

      <div className="ops-stats">
        {(isCustomers
          ? [
              ["TOTAL CUSTOMERS", customers.length],
              ["ACTIVE", customers.filter(c => c.active).length],
              ["INACTIVE", customers.filter(c => !c.active).length],
            ]
          : [
              ["TOTAL LICENSES", licenses.length],
              ["PENDING", licenses.filter(l => l.status === "pending").length],
              ["APPROVED", licenses.filter(l => l.status === "approved").length],
            ]
        ).map(([label, value]) => (
          <article key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
          </article>
        ))}
      </div>

      {message && <div className="ops-message">{message}</div>}
      {error && <div className="ops-error">{error}</div>}

      <section className="ops-panel">
        <h2>
          {isCustomers
            ? editing ? "EDIT CUSTOMER" : "REGISTER CUSTOMER"
            : "REGISTER DRIVING LICENSE"}
        </h2>

        {isCustomers ? (
          <form onSubmit={saveCustomer}>
            <div className="ops-form-grid">
              {(["userId", "name", "email", "phone", "city"] as const)
                .map(field => (
                  <label key={field}>
                    {field === "userId" ? "AUTH USER ID" : field}

                    <input
                      required
                      type={field === "email" ? "email" : "text"}
                      pattern={field === "userId" ? "[a-fA-F0-9]{24}" : undefined}
                      readOnly={field === "userId" && !!editing}
                      value={customerForm[field]}
                      style={
                        field === "email" || field === "userId"
                          ? { textTransform: "none" }
                          : undefined
                      }
                      onChange={e =>
                        setCustomerForm({
                          ...customerForm,
                          [field]: e.target.value,
                        })
                      }
                    />
                  </label>
                ))}
            </div>

            <div className="ops-actions">
              <button className="ops-button" disabled={busy}>
                {busy
                  ? "PROCESSING..."
                  : editing ? "SAVE CHANGES" : "CREATE CUSTOMER"}
              </button>

              {editing && (
                <button
                  type="button"
                  className="ops-outline"
                  onClick={() => {
                    setEditing("");
                    setCustomerForm(emptyCustomer);
                  }}
                >
                  CANCEL
                </button>
              )}
            </div>
          </form>
        ) : (
          <form onSubmit={createLicense}>
            <div className="ops-form-grid">
              <label>
                CUSTOMER
                <select
                  required
                  value={licenseForm.customerId}
                  onChange={e =>
                    setLicenseForm({
                      ...licenseForm,
                      customerId: e.target.value,
                    })
                  }
                >
                  <option value="">SELECT CUSTOMER</option>

                  {customers
                    .filter(c =>
                      c.active &&
                      !licenses.some(l => l.customerId === c._id)
                    )
                    .map(customer => (
                      <option key={customer._id} value={customer._id}>
                        {customer.name}
                      </option>
                    ))}
                </select>
              </label>

              <label>
                LICENSE REFERENCE
                <input
                  required
                  minLength={3}
                  maxLength={50}
                  value={licenseForm.reference}
                  onChange={e =>
                    setLicenseForm({
                      ...licenseForm,
                      reference: e.target.value,
                    })
                  }
                />
              </label>

              <label>
                EXPIRY DATE
                <input
                  required
                  type="date"
                  value={licenseForm.expiryDate}
                  onChange={e =>
                    setLicenseForm({
                      ...licenseForm,
                      expiryDate: e.target.value,
                    })
                  }
                />
              </label>
            </div>

            <button className="ops-button" disabled={busy}>
              {busy ? "PROCESSING..." : "REGISTER LICENSE"}
            </button>
          </form>
        )}
      </section>

      <section className="ops-panel">
        <h2>
          {isCustomers ? "CUSTOMER DIRECTORY" : "LICENSE DIRECTORY"}
        </h2>

        <div className="ops-form-grid">
          <label>
            SEARCH
            <input
              placeholder={isCustomers ? "FIND CUSTOMER..." : "FIND LICENSE..."}
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </label>
        </div>

        {!isCustomers && (
          <div className="ops-message">
            HTTP LONG POLLING: {liveStatus}

            {watchId && (
              <button
                className="ops-outline"
                style={{ marginLeft: 15 }}
                onClick={() => {
                  setWatchId("");
                  setLiveStatus("NOT MONITORING");
                }}
              >
                STOP MONITORING
              </button>
            )}
          </div>
        )}

        <div className="ops-table-wrap">
          <table className="ops-table">
            <thead>
              {isCustomers ? (
                <tr>
                  <th>NAME</th>
                  <th>EMAIL</th>
                  <th>PHONE</th>
                  <th>CITY</th>
                  <th>STATUS</th>
                  <th>ACTIONS</th>
                </tr>
              ) : (
                <tr>
                  <th>CUSTOMER</th>
                  <th>REFERENCE</th>
                  <th>EXPIRY</th>
                  <th>STATUS</th>
                  <th>REVISION</th>
                  <th>ACTIONS</th>
                </tr>
              )}
            </thead>

            <tbody>
              {isCustomers
                ? filteredCustomers.map(customer => (
                    <tr key={customer._id}>
                      <td>{customer.name}</td>
                      <td style={{ textTransform: "none" }}>
                        {customer.email}
                      </td>
                      <td>{customer.phone}</td>
                      <td>{customer.city}</td>

                      <td>
                        <span className={`ops-status ${
                          customer.active ? "positive" : ""
                        }`}>
                          {customer.active ? "ACTIVE" : "INACTIVE"}
                        </span>
                      </td>

                      <td>
                        <div className="ops-actions">
                          <button
                            className="ops-outline"
                            disabled={busy}
                            onClick={() => editCustomer(customer)}
                          >
                            EDIT
                          </button>

                          <button
                            className="ops-outline"
                            disabled={busy}
                            onClick={() => viewReservations(customer)}
                          >
                            HISTORY
                          </button>

                          <button
                            className="ops-outline"
                            disabled={busy}
                            onClick={() => toggleCustomer(customer)}
                          >
                            {customer.active ? "DEACTIVATE" : "REACTIVATE"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                : filteredLicenses.map(license => (
                    <tr key={license._id}>
                      <td>{license.customerName}</td>
                      <td>{license.reference}</td>
                      <td>
                        {new Date(license.expiryDate)
                          .toLocaleDateString("en-GB")}
                      </td>

                      <td>
                        <span className={`ops-status ${
                          license.status === "approved" ? "positive" : ""
                        }`}>
                          {license.status}
                        </span>
                      </td>

                      <td>{license.revision}</td>

                      <td>
                        <div className="ops-actions">
                          <button
                            className="ops-outline"
                            disabled={busy || license.status === "approved"}
                            onClick={() => reviewLicense(license, "approved")}
                          >
                            APPROVE
                          </button>

                          <button
                            className="ops-outline"
                            disabled={busy || license.status === "rejected"}
                            onClick={() => reviewLicense(license, "rejected")}
                          >
                            REJECT
                          </button>

                          <button
                            className="ops-button"
                            disabled={watchId === license._id}
                            onClick={() => {
                              setError("");
                              setWatchId(license._id);
                            }}
                          >
                            {watchId === license._id
                              ? "MONITORING"
                              : "MONITOR LIVE"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
            </tbody>
          </table>

          {(isCustomers
            ? !filteredCustomers.length
            : !filteredLicenses.length
          ) && (
            <p className="ops-muted" style={{ marginTop: 20 }}>
              NO MATCHING RECORDS.
            </p>
          )}
        </div>
      </section>

      {isCustomers && selectedCustomer && (
        <section className="ops-panel">
          <h2>{historyName} - RESERVATION HISTORY</h2>

          <div className="ops-table-wrap">
            <table className="ops-table">
              <thead>
                <tr>
                  <th>VEHICLE</th>
                  <th>START DATE</th>
                  <th>END DATE</th>
                  <th>TOTAL PRICE</th>
                  <th>STATUS</th>
                </tr>
              </thead>

              <tbody>
                {reservations.map(reservation => (
                  <tr key={reservation._id}>
                    <td>{reservation.vehicleName}</td>
                    <td>{reservation.startDate.slice(0, 10)}</td>
                    <td>{reservation.endDate.slice(0, 10)}</td>
                    <td>{reservation.totalPrice.toLocaleString()} EGP</td>
                    <td>{reservation.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {!reservations.length && (
              <p className="ops-muted" style={{ marginTop: 20 }}>
                {busy ? "LOADING..." : "NO RESERVATIONS FOUND."}
              </p>
            )}
          </div>

          <button
            className="ops-outline"
            style={{ marginTop: 20 }}
            onClick={() => setSelectedCustomer("")}
          >
            CLOSE HISTORY
          </button>
        </section>
      )}
    </main>
  );
}
