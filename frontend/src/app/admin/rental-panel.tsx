"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import "./operations.css";

type Contract = {
  _id: string;
  contractNumber: string;
  reservationId: string;
  vehicleName: string;
  startDate: string;
  endDate: string;
  totalPrice: number;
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
  reservationId: string;
  status: string;
};

type Inspection = {
  _id: string;
  contractId: string;
  vehicleName: string;
  type: string;
  condition: string;
  mileage: number;
  notes: string;
  status: string;
  createdAt: string;
};

const emptyInspection = {
  contractId: "",
  type: "pickup",
  condition: "excellent",
  mileage: "",
  notes: "",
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

export default function RentalPanel({
  mode,
}: {
  mode: "contracts" | "inspections";
}) {
  const isContracts = mode === "contracts";

  const [access, setAccess] = useState("checking");
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [inspections, setInspections] = useState<Inspection[]>([]);

  const [reservationId, setReservationId] = useState("");
  const [inspectionForm, setInspectionForm] = useState(emptyInspection);
  const [selectedContract, setSelectedContract] = useState("");
  const [search, setSearch] = useState("");

  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [liveStatus, setLiveStatus] = useState("CONNECTING");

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

  const loadData = useCallback(async () => {
    const [contractList, inspectionList] = await Promise.all([
      api<Contract[]>("rental-contracts"),
      api<Inspection[]>("inspections"),
    ]);

    setContracts(contractList);
    setInspections(inspectionList);

    if (isContracts) {
      const [reservationList, paymentList] = await Promise.all([
        api<Reservation[]>("reservations"),
        api<Payment[]>("payments"),
      ]);

      setReservations(reservationList);
      setPayments(paymentList);
    }
  }, [isContracts]);

  useEffect(() => {
    if (access !== "allowed") return;

    loadData().catch(err => setError(err.message));
  }, [access, loadData]);

  // SERVER-SENT EVENTS
  useEffect(() => {
    if (access !== "allowed") return;

    const source = new EventSource(
      "/api/backend/rental-contracts/stream"
    );

    source.addEventListener("connected", () => {
      setLiveStatus("LIVE CONNECTION");
      loadData().catch(err => setError(err.message));
    });

    source.addEventListener("contractUpdated", () => {
      setLiveStatus("CONTRACT UPDATED");
      loadData().catch(err => setError(err.message));
    });

    source.addEventListener("heartbeat", () => {
      setLiveStatus("LIVE CONNECTION");
    });

    source.onerror = () => {
      setLiveStatus("RECONNECTING");
    };

    return () => source.close();
  }, [access, loadData]);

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

  function createContract(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    execute(async () => {
      await api("rental-contracts", "POST", { reservationId });
      setReservationId("");
    }, "RENTAL CONTRACT ISSUED");
  }

  function updateStatus(contract: Contract, status: string) {
    if (!window.confirm(`${status.toUpperCase()} this contract?`)) {
      return;
    }

    execute(
      () =>
        api(`rental-contracts/${contract._id}/status`, "PATCH", {
          status,
        }),
      `CONTRACT ${status.toUpperCase()}`
    );
  }

  function createInspection(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    execute(async () => {
      await api("inspections", "POST", {
        ...inspectionForm,
        mileage: Number(inspectionForm.mileage),
      });

      setInspectionForm(emptyInspection);
    }, "INSPECTION RECORDED");
  }

  function getMileage(contractId: string) {
    const pickup = inspections.find(
      item => item.contractId === contractId && item.type === "pickup"
    );

    const returned = inspections.find(
      item => item.contractId === contractId && item.type === "return"
    );

    return pickup && returned
      ? returned.mileage - pickup.mileage
      : null;
  }

  function hasInspection(contractId: string, type: string) {
    return inspections.some(
      item => item.contractId === contractId && item.type === type
    );
  }

  const eligibleReservations = reservations.filter(
    reservation =>
      reservation.status === "confirmed" &&
      payments.some(
        payment =>
          payment.reservationId === reservation._id &&
          payment.status === "paid"
      ) &&
      !contracts.some(
        contract => contract.reservationId === reservation._id
      )
  );

  const filteredContracts = contracts.filter(contract =>
    `${contract.vehicleName} ${contract.contractNumber} ${contract.status}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const filteredInspections = inspections.filter(
    inspection =>
      (!selectedContract || inspection.contractId === selectedContract) &&
      `${inspection.vehicleName} ${inspection.type} ${inspection.condition}`
        .toLowerCase()
        .includes(search.toLowerCase())
  );

  if (access !== "allowed") {
    return (
      <main className="ops-page">
        <h1>
          {access === "checking"
            ? "VERIFYING ACCESS..."
            : "ADMIN ACCESS REQUIRED"}
        </h1>

        {access === "denied" && (
          <Link href="/login" className="ops-button">
            SIGN IN
          </Link>
        )}
      </main>
    );
  }

  return (
    <main className="ops-page">
      <header className="ops-heading">
        <div>
          <Link href="/admin" className="ops-back">
            &larr; ADMIN DASHBOARD
          </Link>

          <h1>
            {isContracts ? "RENTAL CONTRACTS." : "VEHICLE INSPECTIONS."}
          </h1>

          <p>
            {isContracts
              ? "MANAGE THE RENTAL LIFECYCLE."
              : "VEHICLE CONDITION AND RENTAL ACCOUNTABILITY."}
          </p>
        </div>

        <div className="ops-sync">
          <span className={
            liveStatus === "RECONNECTING" ||
            liveStatus === "CONNECTING"
              ? "ops-dot offline"
              : "ops-dot"
          } />
          {liveStatus}

          <button
            className="ops-outline"
            onClick={() =>
              loadData().catch(err => setError(err.message))
            }
          >
            REFRESH
          </button>
        </div>
      </header>

      <nav className="ops-nav">
        <Link
          href="/admin/rental-contracts"
          className={isContracts ? "selected" : ""}
        >
          CONTRACTS
        </Link>

        <Link
          href="/admin/inspections"
          className={!isContracts ? "selected" : ""}
        >
          INSPECTIONS
        </Link>

        <Link href="/admin/vehicles">FLEET</Link>
      </nav>

      <div className="ops-stats">
        {(isContracts
          ? [
              ["TOTAL CONTRACTS", contracts.length],
              ["ACTIVE", contracts.filter(c => c.status === "active").length],
              ["COMPLETED", contracts.filter(c => c.status === "completed").length],
            ]
          : [
              ["TOTAL INSPECTIONS", inspections.length],
              ["PICKUP", inspections.filter(i => i.type === "pickup").length],
              ["RETURN", inspections.filter(i => i.type === "return").length],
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
          {isContracts ? "ISSUE RENTAL CONTRACT" : "RECORD INSPECTION"}
        </h2>

        {isContracts ? (
          <form onSubmit={createContract}>
            <div className="ops-form-grid">
              <label>
                PAID RESERVATION

                <select
                  required
                  value={reservationId}
                  onChange={e => setReservationId(e.target.value)}
                >
                  <option value="">SELECT ELIGIBLE RESERVATION</option>

                  {eligibleReservations.map(reservation => (
                    <option key={reservation._id} value={reservation._id}>
                      {reservation.vehicleName} -
                      {reservation.totalPrice.toLocaleString()} EGP
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {!eligibleReservations.length && (
              <p className="ops-muted" style={{ marginBottom: 20 }}>
                NO PAID RESERVATIONS WITHOUT AN EXISTING CONTRACT.
              </p>
            )}

            <button
              className="ops-button"
              disabled={busy || !eligibleReservations.length}
            >
              {busy ? "PROCESSING..." : "ISSUE CONTRACT"}
            </button>
          </form>
        ) : (
          <form onSubmit={createInspection}>
            <div className="ops-form-grid">
              <label>
                ACTIVE RENTAL CONTRACT

                <select
                  required
                  value={inspectionForm.contractId}
                  onChange={e => {
                    const id = e.target.value;

                    setInspectionForm({
                      ...inspectionForm,
                      contractId: id,
                      type: hasInspection(id, "pickup") ? "return" : "pickup",
                    });
                  }}
                >
                  <option value="">SELECT CONTRACT</option>

                  {contracts
                    .filter(c =>
                      c.status === "active" &&
                      !hasInspection(c._id, "return")
                    )
                    .map(contract => (
                      <option key={contract._id} value={contract._id}>
                        {contract.vehicleName} - {contract.contractNumber}
                      </option>
                    ))}
                </select>
              </label>

              <label>
                INSPECTION TYPE

                <select
                  value={inspectionForm.type}
                  onChange={e =>
                    setInspectionForm({
                      ...inspectionForm,
                      type: e.target.value,
                    })
                  }
                >
                  {!hasInspection(inspectionForm.contractId, "pickup") && (
                    <option value="pickup">PICKUP</option>
                  )}

                  {hasInspection(inspectionForm.contractId, "pickup") &&
                    !hasInspection(inspectionForm.contractId, "return") && (
                      <option value="return">RETURN</option>
                    )}
                </select>
              </label>

              <label>
                VEHICLE CONDITION

                <select
                  value={inspectionForm.condition}
                  onChange={e =>
                    setInspectionForm({
                      ...inspectionForm,
                      condition: e.target.value,
                    })
                  }
                >
                  <option value="excellent">EXCELLENT</option>
                  <option value="good">GOOD</option>
                  <option value="damaged">DAMAGED</option>
                </select>
              </label>

              <label>
                MILEAGE (KM)

                <input
                  required
                  type="number"
                  min={0}
                  step={1}
                  value={inspectionForm.mileage}
                  onChange={e =>
                    setInspectionForm({
                      ...inspectionForm,
                      mileage: e.target.value,
                    })
                  }
                />
              </label>

              <label className="ops-full">
                INSPECTION NOTES

                <textarea
                  rows={4}
                  maxLength={1000}
                  placeholder="RECORD VEHICLE CONDITION..."
                  value={inspectionForm.notes}
                  onChange={e =>
                    setInspectionForm({
                      ...inspectionForm,
                      notes: e.target.value,
                    })
                  }
                />
              </label>
            </div>

            <button className="ops-button" disabled={busy}>
              {busy ? "PROCESSING..." : "SAVE INSPECTION"}
            </button>
          </form>
        )}
      </section>

      <section className="ops-panel">
        <h2>
          {isContracts ? "CONTRACT DIRECTORY" : "INSPECTION HISTORY"}
        </h2>

        <div className="ops-form-grid">
          <label>
            SEARCH
            <input
              placeholder="SEARCH RECORDS..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </label>

          {!isContracts && (
            <label>
              FILTER BY CONTRACT

              <select
                value={selectedContract}
                onChange={e => setSelectedContract(e.target.value)}
              >
                <option value="">ALL CONTRACTS</option>

                {contracts.map(contract => (
                  <option key={contract._id} value={contract._id}>
                    {contract.vehicleName} - {contract.contractNumber}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        {!isContracts &&
          selectedContract &&
          getMileage(selectedContract) !== null && (
            <div className="ops-message">
              TOTAL DISTANCE TRAVELLED: {
                getMileage(selectedContract)?.toLocaleString()
              } KM
            </div>
          )}

        <div className="ops-table-wrap">
          <table className="ops-table">
            <thead>
              {isContracts ? (
                <tr>
                  <th>CONTRACT</th>
                  <th>VEHICLE</th>
                  <th>RENTAL PERIOD</th>
                  <th>TOTAL</th>
                  <th>DISTANCE</th>
                  <th>STATUS</th>
                  <th>ACTION</th>
                </tr>
              ) : (
                <tr>
                  <th>VEHICLE</th>
                  <th>TYPE</th>
                  <th>CONDITION</th>
                  <th>MILEAGE</th>
                  <th>NOTES</th>
                  <th>STATUS</th>
                </tr>
              )}
            </thead>

            <tbody>
              {isContracts
                ? filteredContracts.map(contract => (
                    <tr key={contract._id}>
                      <td>{contract.contractNumber}</td>
                      <td>{contract.vehicleName}</td>

                      <td>
                        {contract.startDate.slice(0, 10)}
                        {" - "}
                        {contract.endDate.slice(0, 10)}
                      </td>

                      <td>{contract.totalPrice.toLocaleString()} EGP</td>

                      <td>
                        {getMileage(contract._id) === null
                          ? "-"
                          : `${getMileage(contract._id)} KM`}
                      </td>

                      <td>
                        <span className={`ops-status ${
                          contract.status === "completed" ||
                          contract.status === "active"
                            ? "positive"
                            : ""
                        }`}>
                          {contract.status}
                        </span>
                      </td>

                      <td>
                        {contract.status === "issued" && (
                          <button
                            className="ops-button"
                            disabled={busy}
                            onClick={() => updateStatus(contract, "active")}
                          >
                            ACTIVATE
                          </button>
                        )}

                        {contract.status === "active" && (
                          <button
                            className="ops-outline"
                            disabled={
                              busy ||
                              !hasInspection(contract._id, "pickup") ||
                              !hasInspection(contract._id, "return")
                            }
                            onClick={() => updateStatus(contract, "completed")}
                          >
                            COMPLETE
                          </button>
                        )}

                        {contract.status === "completed" && (
                          <span>FINISHED</span>
                        )}
                      </td>
                    </tr>
                  ))
                : filteredInspections.map(inspection => (
                    <tr key={inspection._id}>
                      <td>{inspection.vehicleName}</td>
                      <td>{inspection.type}</td>
                      <td>{inspection.condition}</td>
                      <td>{inspection.mileage.toLocaleString()} KM</td>
                      <td>{inspection.notes || "-"}</td>
                      <td>
                        <span className="ops-status positive">
                          {inspection.status}
                        </span>
                      </td>
                    </tr>
                  ))}
            </tbody>
          </table>

          {(isContracts
            ? !filteredContracts.length
            : !filteredInspections.length
          ) && (
            <p className="ops-muted" style={{ marginTop: 20 }}>
              NO MATCHING RECORDS.
            </p>
          )}
        </div>
      </section>
    </main>
  );
}

