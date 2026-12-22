"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import "./operations.css";

type Branch = {
  _id: string;
  name: string;
  city: string;
  address: string;
  phone: string;
  active: boolean;
};

type Vehicle = {
  _id: string;
  brand: string;
  model: string;
  status: string;
};

type Maintenance = {
  _id: string;
  vehicleId: string;
  vehicleName: string;
  branchName: string;
  issue: string;
  status: string;
  createdAt: string;
};

const emptyBranch = {
  name: "",
  city: "",
  address: "",
  phone: "",
  active: true,
};

const emptyMaintenance = {
  vehicleId: "",
  branchId: "",
  issue: "",
};

async function api<T>(
  path: string,
  method = "GET",
  body?: object
): Promise<T> {
  const response = await fetch(`/api/backend/${path}`, {
    method,
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const message = data?.message;
    throw new Error(
      Array.isArray(message)
        ? message.join(", ")
        : message || `Request failed (${response.status})`
    );
  }

  return data as T;
}

export default function OperationsPanel({
  mode,
}: {
  mode: "branches" | "maintenance";
}) {
  const isBranches = mode === "branches";

  const [access, setAccess] = useState("checking");
  const [branches, setBranches] = useState<Branch[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [records, setRecords] = useState<Maintenance[]>([]);

  const [branchForm, setBranchForm] = useState(emptyBranch);
  const [maintenanceForm, setMaintenanceForm] =
    useState(emptyMaintenance);

  const [editing, setEditing] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [pollError, setPollError] = useState("");
  const [lastSync, setLastSync] = useState("");
  const [refresh, setRefresh] = useState(0);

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

  // HTTP SHORT POLLING
  useEffect(() => {
    if (access !== "allowed") return;

    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;

    async function poll() {
      try {
        const branchList = await api<Branch[]>("branches");

        if (stopped) return;
        setBranches(branchList);

        if (!isBranches) {
          const [vehicleList, maintenanceList] =
            await Promise.all([
              api<Vehicle[]>("vehicles"),
              api<Maintenance[]>("maintenance"),
            ]);

          if (stopped) return;

          setVehicles(vehicleList);
          setRecords(maintenanceList);
        }

        setLastSync(new Date().toLocaleTimeString());
        setPollError("");
      } catch (err) {
        if (!stopped) {
          setPollError(
            err instanceof Error
              ? err.message
              : "Connection failed"
          );
        }
      } finally {
        if (!stopped) {
          timer = setTimeout(poll, 5000);
        }
      }
    }

    poll();

    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [access, isBranches, refresh]);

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
      setRefresh((value) => value + 1);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Operation failed"
      );
    } finally {
      setBusy(false);
    }
  }

  function saveBranch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    execute(async () => {
      await api(
        editing ? `branches/${editing}` : "branches",
        editing ? "PATCH" : "POST",
        branchForm
      );

      setBranchForm(emptyBranch);
      setEditing("");
    }, editing ? "BRANCH UPDATED" : "BRANCH CREATED");
  }

  function editBranch(branch: Branch) {
    setEditing(branch._id);
    setBranchForm({
      name: branch.name,
      city: branch.city,
      address: branch.address,
      phone: branch.phone,
      active: branch.active,
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function toggleBranch(branch: Branch) {
    if (
      branch.active &&
      !window.confirm(`Deactivate ${branch.name}?`)
    ) return;

    execute(
      () =>
        branch.active
          ? api(`branches/${branch._id}`, "DELETE")
          : api(`branches/${branch._id}`, "PATCH", {
              active: true,
            }),
      branch.active
        ? "BRANCH DEACTIVATED"
        : "BRANCH REACTIVATED"
    );
  }

  function createMaintenance(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    execute(async () => {
      await api("maintenance", "POST", maintenanceForm);
      setMaintenanceForm(emptyMaintenance);
    }, "MAINTENANCE RECORD CREATED");
  }

  function completeMaintenance(record: Maintenance) {
    if (!window.confirm("Complete this maintenance record?")) {
      return;
    }

    execute(
      () => api(`maintenance/${record._id}/complete`, "PATCH"),
      "MAINTENANCE COMPLETED"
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

  return (
    <main className="ops-page">
      <header className="ops-heading">
        <div>
          <Link href="/admin" className="ops-back">
            &larr; ADMIN DASHBOARD
          </Link>

          <h1>{isBranches ? "OUR BRANCHES." : "MAINTENANCE."}</h1>

          <p>
            {isBranches
              ? "MANAGE YOUR RENTAL LOCATIONS."
              : "KEEP YOUR FLEET ROAD READY."}
          </p>
        </div>

        <div className="ops-sync">
          <span className={pollError ? "ops-dot offline" : "ops-dot"} />
          {pollError
            ? "CONNECTION ERROR"
            : lastSync
              ? `SYNCED ${lastSync}`
              : "CONNECTING"}
        </div>
      </header>

      <nav className="ops-nav">
        <Link
          href="/admin/branches"
          className={isBranches ? "selected" : ""}
        >
          BRANCHES
        </Link>
        <Link
          href="/admin/maintenance"
          className={!isBranches ? "selected" : ""}
        >
          MAINTENANCE
        </Link>
        <Link href="/admin/vehicles">FLEET</Link>
      </nav>

      <div className="ops-stats">
        {(isBranches
          ? [
              ["TOTAL BRANCHES", branches.length],
              ["ACTIVE", branches.filter(b => b.active).length],
              ["INACTIVE", branches.filter(b => !b.active).length],
            ]
          : [
              ["TOTAL RECORDS", records.length],
              ["OPEN", records.filter(r => r.status === "open").length],
              ["COMPLETED", records.filter(r => r.status === "completed").length],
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
      {pollError && <div className="ops-error">{pollError}</div>}

      <section className="ops-panel">
        <h2>
          {isBranches
            ? editing ? "EDIT BRANCH" : "ADD BRANCH"
            : "NEW MAINTENANCE RECORD"}
        </h2>

        {isBranches ? (
          <form onSubmit={saveBranch}>
            <div className="ops-form-grid">
              {(["name", "city", "address", "phone"] as const)
                .map((field) => (
                  <label key={field}>
                    {field}
                    <input
                      required
                      value={branchForm[field]}
                      onChange={(e) =>
                        setBranchForm({
                          ...branchForm,
                          [field]: e.target.value,
                        })
                      }
                      placeholder={`ENTER ${field.toUpperCase()}`}
                    />
                  </label>
                ))}
            </div>

            <div className="ops-actions">
              <button className="ops-button" disabled={busy}>
                {busy
                  ? "PROCESSING..."
                  : editing ? "SAVE CHANGES" : "CREATE BRANCH"}
              </button>

              {editing && (
                <button
                  type="button"
                  className="ops-outline"
                  onClick={() => {
                    setEditing("");
                    setBranchForm(emptyBranch);
                  }}
                >
                  CANCEL
                </button>
              )}
            </div>
          </form>
        ) : (
          <form onSubmit={createMaintenance}>
            <div className="ops-form-grid">
              <label>
                VEHICLE
                <select
                  required
                  value={maintenanceForm.vehicleId}
                  onChange={(e) =>
                    setMaintenanceForm({
                      ...maintenanceForm,
                      vehicleId: e.target.value,
                    })
                  }
                >
                  <option value="">SELECT AVAILABLE VEHICLE</option>
                  {vehicles
                    .filter(v => v.status === "available")
                    .map(v => (
                      <option key={v._id} value={v._id}>
                        {v.brand} {v.model}
                      </option>
                    ))}
                </select>
              </label>

              <label>
                BRANCH
                <select
                  required
                  value={maintenanceForm.branchId}
                  onChange={(e) =>
                    setMaintenanceForm({
                      ...maintenanceForm,
                      branchId: e.target.value,
                    })
                  }
                >
                  <option value="">SELECT ACTIVE BRANCH</option>
                  {branches.filter(b => b.active).map(b => (
                    <option key={b._id} value={b._id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="ops-full">
                MAINTENANCE ISSUE
                <textarea
                  required
                  minLength={3}
                  maxLength={500}
                  rows={4}
                  value={maintenanceForm.issue}
                  onChange={(e) =>
                    setMaintenanceForm({
                      ...maintenanceForm,
                      issue: e.target.value,
                    })
                  }
                  placeholder="DESCRIBE THE ISSUE..."
                />
              </label>
            </div>

            <button className="ops-button" disabled={busy}>
              {busy ? "PROCESSING..." : "CREATE RECORD"}
            </button>
          </form>
        )}
      </section>

      <section className="ops-panel">
        <h2>{isBranches ? "BRANCH DIRECTORY" : "SERVICE HISTORY"}</h2>

        {isBranches ? (
          <div className="ops-branch-grid">
            {branches.map(branch => (
              <article className="ops-branch-card" key={branch._id}>
                <span className={`ops-status ${branch.active ? "positive" : ""}`}>
                  {branch.active ? "ACTIVE" : "INACTIVE"}
                </span>

                <h3>{branch.name}</h3>
                <p>{branch.city}</p>
                <p>{branch.address}</p>
                <p>{branch.phone}</p>

                <div className="ops-actions">
                  <button
                    className="ops-outline"
                    disabled={busy}
                    onClick={() => editBranch(branch)}
                  >
                    EDIT
                  </button>

                  <button
                    className="ops-outline"
                    disabled={busy}
                    onClick={() => toggleBranch(branch)}
                  >
                    {branch.active ? "DEACTIVATE" : "REACTIVATE"}
                  </button>
                </div>
              </article>
            ))}

            {!branches.length && (
              <p className="ops-muted">NO BRANCHES FOUND.</p>
            )}
          </div>
        ) : (
          <div className="ops-table-wrap">
            <table className="ops-table">
              <thead>
                <tr>
                  <th>VEHICLE</th>
                  <th>BRANCH</th>
                  <th>ISSUE</th>
                  <th>DATE</th>
                  <th>STATUS</th>
                  <th>ACTION</th>
                </tr>
              </thead>

              <tbody>
                {records.map(record => (
                  <tr key={record._id}>
                    <td>{record.vehicleName}</td>
                    <td>{record.branchName}</td>
                    <td>{record.issue}</td>
                    <td>
                      {new Date(record.createdAt)
                        .toLocaleDateString("en-GB")}
                    </td>
                    <td>
                      <span className={`ops-status ${
                        record.status === "completed" ? "positive" : ""
                      }`}>
                        {record.status}
                      </span>
                    </td>
                    <td>
                      {record.status === "open" ? (
                        <button
                          className="ops-outline"
                          disabled={busy}
                          onClick={() => completeMaintenance(record)}
                        >
                          COMPLETE
                        </button>
                      ) : "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {!records.length && (
              <p className="ops-muted">NO MAINTENANCE RECORDS.</p>
            )}
          </div>
        )}
      </section>
    </main>
  );
}
