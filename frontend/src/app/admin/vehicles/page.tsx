"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { CarFront, Plus, Pencil, Trash2, Radio } from "lucide-react";
import useVehicleUpdates from "@/components/useVehicleUpdates";

type VehicleForm = {
  brand: string;
  model: string;
  year: number;
  category: string;
  dailyRate: number;
  transmission: string;
  seats: number;
  imageUrl: string;
};

type Vehicle = VehicleForm & {
  _id: string;
  status: string;
};

const initialForm: VehicleForm = {
  brand: "",
  model: "",
  year: 2025,
  category: "sedan",
  dailyRate: 1000,
  transmission: "automatic",
  seats: 5,
  imageUrl: "",
};

async function request<T>(path: string, options?: RequestInit) {
  const response = await fetch(`/api/backend/${path}`, {
    cache: "no-store",
    ...options,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      Array.isArray(data.message)
        ? data.message.join(", ")
        : data.message || "REQUEST FAILED."
    );
  }

  return data as T;
}

export default function AdminVehiclesPage() {
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [form, setForm] = useState<VehicleForm>(initialForm);
  const [editing, setEditing] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadVehicles = useCallback(async () => {
    try {
      const data = await request<Vehicle[]>("vehicles");
      setVehicles(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "FLEET UNAVAILABLE."
      );
    }
  }, []);

  useEffect(() => {
    fetch("/api/session", { cache: "no-store" })
      .then((response) => response.json())
      .then((session) => {
        const admin = session.user?.role === "admin";

        setAuthorized(admin);

        if (admin) loadVehicles();
      })
      .catch(() => setAuthorized(false));
  }, [loadVehicles]);

  const connection = useVehicleUpdates(
    loadVehicles,
    authorized === true
  );

  function changeField<K extends keyof VehicleForm>(
    field: K,
    value: VehicleForm[K]
  ) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  function startCreate() {
    setEditing("");
    setForm(initialForm);
    setShowForm(true);
    setError("");
    setMessage("");
  }

  function startEdit(vehicle: Vehicle) {
    setEditing(vehicle._id);

    setForm({
      brand: vehicle.brand,
      model: vehicle.model,
      year: vehicle.year,
      category: vehicle.category,
      dailyRate: vehicle.dailyRate,
      transmission: vehicle.transmission,
      seats: vehicle.seats,
      imageUrl: vehicle.imageUrl || "",
    });

    setShowForm(true);
    setError("");
    setMessage("");
  }

  async function saveVehicle(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (busy) return;

    setBusy(true);
    setError("");
    setMessage("");

    const { imageUrl, ...fields } = form;

    const body = imageUrl.trim()
      ? { ...fields, imageUrl: imageUrl.trim() }
      : fields;

    try {
      await request(
        editing ? `vehicles/${editing}` : "vehicles",
        {
          method: editing ? "PATCH" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(body),
        }
      );

      setMessage(
        editing ? "VEHICLE UPDATED." : "VEHICLE CREATED."
      );

      setShowForm(false);
      setEditing("");
      await loadVehicles();
    } catch (err) {
      setError(err instanceof Error ? err.message : "SAVE FAILED.");
    } finally {
      setBusy(false);
    }
  }

  async function updateStatus(id: string, status: string) {
    setBusy(true);
    setError("");
    setMessage("");

    try {
      await request(`vehicles/${id}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status }),
      });

      setMessage("VEHICLE STATUS UPDATED.");
      await loadVehicles();
    } catch (err) {
      setError(err instanceof Error ? err.message : "UPDATE FAILED.");
    } finally {
      setBusy(false);
    }
  }

  async function removeVehicle(vehicle: Vehicle) {
    if (
      !window.confirm(
        `DELETE ${vehicle.brand} ${vehicle.model}? USE ONLY FOR VEHICLES WITHOUT RENTAL HISTORY. THIS CANNOT BE UNDONE.`
      )
    ) return;

    setBusy(true);
    setError("");
    setMessage("");

    try {
      await request(`vehicles/${vehicle._id}`, {
        method: "DELETE",
      });

      setMessage("VEHICLE REMOVED.");
      await loadVehicles();
    } catch (err) {
      setError(err instanceof Error ? err.message : "DELETE FAILED.");
    } finally {
      setBusy(false);
    }
  }

  const filtered = vehicles.filter((vehicle) =>
    `${vehicle.brand} ${vehicle.model}`.toLowerCase()
      .includes(search.trim().toLowerCase())
  );

  if (authorized === null) {
    return <main className="section">CHECKING ADMIN ACCESS...</main>;
  }

  if (!authorized) {
    return (
      <main className="section">
        <h2>ADMIN ACCESS REQUIRED.</h2>
        <Link href="/login" className="btn btn-dark">SIGN IN</Link>
      </main>
    );
  }

  return (
    <main>
      <section className="catalog-heading">
        <div className="eyebrow">MOTIVO ADMINISTRATION</div>
        <h1>FLEET MANAGEMENT.</h1>
        <p>MANAGE VEHICLES AND FLEET AVAILABILITY.</p>
      </section>

      <section className="section">
        <div className="admin-vehicle-toolbar">
          <Link href="/admin" className="btn btn-dark">
            BACK TO OVERVIEW
          </Link>

          <div className="fleet-connection">
            <Radio size={16} />
            <span
              className={`analytics-indicator ${
                connection === "CONNECTED" ? "online" : ""
              }`}
            />
            WEBSOCKET: {connection}
          </div>

          <button className="btn btn-primary" onClick={startCreate}>
            <Plus size={18} /> ADD VEHICLE
          </button>
        </div>

        {error && <p className="error">{error}</p>}

        {message && <p className="payment-message">{message}</p>}

        {showForm && (
          <form className="admin-panel vehicle-admin-form" onSubmit={saveVehicle}>
            <h2>{editing ? "EDIT VEHICLE" : "ADD NEW VEHICLE"}</h2>

            <div className="vehicle-form-grid">
              <label>
                BRAND
                <input
                  required
                  value={form.brand}
                  onChange={(e) => changeField("brand", e.target.value)}
                />
              </label>

              <label>
                MODEL
                <input
                  required
                  value={form.model}
                  onChange={(e) => changeField("model", e.target.value)}
                />
              </label>

              <label>
                YEAR
                <input
                  type="number"
                  min={1990}
                  max={2100}
                  required
                  value={form.year}
                  onChange={(e) => changeField("year", Number(e.target.value))}
                />
              </label>

              <label>
                CATEGORY
                <select
                  value={form.category}
                  onChange={(e) => changeField("category", e.target.value)}
                >
                  {["economy", "sedan", "suv", "luxury", "sports"].map(
                    (item) => (
                      <option key={item} value={item}>
                        {item.toUpperCase()}
                      </option>
                    )
                  )}
                </select>
              </label>

              <label>
                DAILY RATE (EGP)
                <input
                  type="number"
                  min={1}
                  step="0.01"
                  required
                  value={form.dailyRate}
                  onChange={(e) => changeField("dailyRate", Number(e.target.value))}
                />
              </label>

              <label>
                TRANSMISSION
                <select
                  value={form.transmission}
                  onChange={(e) => changeField("transmission", e.target.value)}
                >
                  <option value="automatic">AUTOMATIC</option>
                  <option value="manual">MANUAL</option>
                </select>
              </label>

              <label>
                SEATS
                <input
                  type="number"
                  min={2}
                  max={15}
                  required
                  value={form.seats}
                  onChange={(e) => changeField("seats", Number(e.target.value))}
                />
              </label>

              <label>
                IMAGE URL (OPTIONAL)
                <input
                  type="url"
                  value={form.imageUrl}
                  onChange={(e) => changeField("imageUrl", e.target.value)}
                />
              </label>
            </div>

            <div className="vehicle-form-actions">
              <button type="submit" className="btn btn-primary" disabled={busy}>
                {busy ? "SAVING..." : "SAVE VEHICLE"}
              </button>

              <button
                type="button"
                className="btn btn-dark"
                onClick={() => setShowForm(false)}
              >
                CANCEL
              </button>
            </div>
          </form>
        )}

        <div className="vehicle-admin-search">
          <input
            aria-label="Search vehicles"
            placeholder="SEARCH VEHICLES"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="admin-vehicle-grid">
          {filtered.map((vehicle) => (
            <article className="admin-panel admin-vehicle-card" key={vehicle._id}>
              <CarFront size={30} strokeWidth={1.2} />

              <span className={`status ${vehicle.status}`}>
                {vehicle.status}
              </span>

              <h3>{vehicle.brand} {vehicle.model}</h3>

              <p>{vehicle.year} / {vehicle.category}</p>
              <p>{vehicle.transmission} / {vehicle.seats} SEATS</p>

              <strong className="admin-vehicle-price">
                {vehicle.dailyRate.toLocaleString()} EGP / DAY
              </strong>

              {vehicle.status === "reserved" ? (
                <p className="muted">
                  VEHICLE LOCKED BY AN ACTIVE RESERVATION.
                </p>
              ) : (
                <select
                  aria-label={`Status of ${vehicle.model}`}
                  value={vehicle.status}
                  disabled={busy}
                  onChange={(e) =>
                    updateStatus(vehicle._id, e.target.value)
                  }
                >
                  <option value="available">AVAILABLE</option>
                  <option value="maintenance">MAINTENANCE</option>
                </select>
              )}

              <div className="vehicle-form-actions">
                <button
                  className="btn btn-dark"
                  disabled={busy || vehicle.status === "reserved"}
                  onClick={() => startEdit(vehicle)}
                >
                  <Pencil size={15} /> EDIT
                </button>

                <button
                  className="btn vehicle-delete"
                  disabled={busy || vehicle.status === "reserved"}
                  onClick={() => removeVehicle(vehicle)}
                >
                  <Trash2 size={15} /> DELETE
                </button>
              </div>
            </article>
          ))}
        </div>

        {!filtered.length && (
          <p className="muted">NO VEHICLES FOUND.</p>
        )}
      </section>
    </main>
  );
}
