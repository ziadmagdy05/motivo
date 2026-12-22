"use client";

import { useEffect, useState } from "react";
import { Activity, Radio, RefreshCw } from "lucide-react";

type Snapshot = {
  _id: string;
  totalVehicles: number;
  availableVehicles: number;
  reservedVehicles: number;
  maintenanceVehicles: number;
  totalReservations: number;
  confirmedReservations: number;
  cancelledReservations: number;
  paidPayments: number;
  totalRevenue: number;
  totalReviews: number;
  averageRating: number;
  generatedAt: string;
};

export default function LiveAnalytics({
  onUpdate,
}: {
  onUpdate: () => void;
}) {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [connection, setConnection] = useState("CONNECTING");
  const [heartbeat, setHeartbeat] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [reconnect, setReconnect] = useState(0);

  function acceptSnapshot(value: Snapshot) {
    setSnapshot((current) => {
      if (
        current &&
        new Date(current.generatedAt).getTime() >
          new Date(value.generatedAt).getTime()
      ) {
        return current;
      }

      return value;
    });
  }

  useEffect(() => {
    let active = true;

    async function loadLatest() {
      try {
        const response = await fetch("/api/backend/analytics/latest", {
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error("COULD NOT LOAD ANALYTICS.");
        }

        const data = await response.json();

        if (active && data) {
          acceptSnapshot(data);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "ANALYTICS UNAVAILABLE."
          );
        }
      }
    }

    loadLatest();

    setConnection("CONNECTING");

    const stream = new EventSource(
      "/api/backend/analytics/stream"
    );

    stream.addEventListener("connected", () => {
      setConnection("CONNECTED");
      setHeartbeat(new Date().toLocaleTimeString());
      loadLatest();
    });

    stream.addEventListener("heartbeat", (event) => {
      const data = JSON.parse(event.data);

      setConnection("CONNECTED");

      setHeartbeat(
        new Date(data.timestamp).toLocaleTimeString()
      );
    });

    stream.addEventListener("analyticsUpdated", (event) => {
      try {
        const data: Snapshot = JSON.parse(event.data);

        acceptSnapshot(data);
        setConnection("CONNECTED");
        setError("");

        onUpdate();
      } catch {
        setError("INVALID ANALYTICS EVENT.");
      }
    });

    stream.onerror = () => {
      setConnection(
        stream.readyState === EventSource.CLOSED
          ? "DISCONNECTED"
          : "RECONNECTING"
      );
    };

    return () => {
      active = false;
      stream.close();
    };
  }, [onUpdate, reconnect]);

  async function refreshAnalytics() {
    if (refreshing) return;

    setRefreshing(true);
    setError("");

    try {
      const response = await fetch(
        "/api/backend/analytics/refresh",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            label: "Admin dashboard refresh",
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          Array.isArray(data.message)
            ? data.message.join(", ")
            : data.message || "ANALYTICS REFRESH FAILED."
        );
      }

      acceptSnapshot(data);

      if (connection !== "CONNECTED") {
        onUpdate();
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "REFRESH FAILED."
      );
    } finally {
      setRefreshing(false);
    }
  }

  const metrics = snapshot
    ? [
        {
          label: "SIMULATED REVENUE",
          value: `${snapshot.totalRevenue.toLocaleString()} EGP`,
        },
        {
          label: "PAID PAYMENTS",
          value: snapshot.paidPayments,
        },
        {
          label: "TOTAL RESERVATIONS",
          value: snapshot.totalReservations,
        },
        {
          label: "TOTAL REVIEWS",
          value: snapshot.totalReviews,
        },
        {
          label: "AVERAGE RATING",
          value: snapshot.totalReviews
            ? `${snapshot.averageRating.toFixed(1)} / 5`
            : "N/A",
        },
        {
          label: "AVAILABLE VEHICLES",
          value: snapshot.availableVehicles,
        },
      ]
    : [];

  return (
    <section className="live-analytics">
      <div className="analytics-header">
        <div>
          <div className="eyebrow">SERVER-SENT EVENTS</div>

          <h2>LIVE ANALYTICS.</h2>

          <div className="analytics-connection">
            <Radio size={16} />

            <span
              className={`analytics-indicator ${
                connection === "CONNECTED" ? "online" : ""
              }`}
            />

            {connection}
          </div>
        </div>

        <div className="analytics-actions">
          {connection === "DISCONNECTED" && (
            <button
              className="btn btn-outline"
              onClick={() => setReconnect((value) => value + 1)}
            >
              RECONNECT
            </button>
          )}

          <button
            className="btn btn-primary"
            onClick={refreshAnalytics}
            disabled={refreshing}
          >
            <RefreshCw
              size={16}
              className={refreshing ? "analytics-spin" : ""}
            />

            {refreshing ? "GENERATING..." : "REFRESH ANALYTICS"}
          </button>
        </div>
      </div>

      {error && <p className="error">{error}</p>}

      {snapshot ? (
        <div className="analytics-metrics">
          {metrics.map((metric) => (
            <article className="analytics-metric" key={metric.label}>
              <span>{metric.label}</span>
              <strong>{metric.value}</strong>
            </article>
          ))}
        </div>
      ) : (
        <p className="analytics-empty">
          NO ANALYTICS SNAPSHOT FOUND. SELECT REFRESH ANALYTICS.
        </p>
      )}

      <div className="analytics-footer">
        <div>
          <Activity size={16} />
          LAST HEARTBEAT: {heartbeat || "WAITING"}
        </div>

        <div>
          SNAPSHOT: {
            snapshot
              ? new Date(snapshot.generatedAt).toLocaleTimeString()
              : "NOT GENERATED"
          }
        </div>
      </div>
    </section>
  );
}
