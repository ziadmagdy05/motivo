"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import BookingForm from "@/components/BookingForm";

import {
  ArrowLeft,
  CarFront,
  CalendarDays,
  Settings2,
  Layers3,
  ShieldCheck,
} from "lucide-react";

import {
  type Vehicle,
  vehicleImage,
} from "@/components/FleetPreview";

export default function VehicleDetailsPage() {
  const { id } = useParams<{ id: string }>();

  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadVehicle() {
      setLoading(true);
      setError("");

      try {
        const response = await fetch("/api/backend/vehicles", {
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error("COULD NOT LOAD VEHICLE.");
        }

        const vehicles: Vehicle[] = await response.json();

        const selected = vehicles.find((item) => item._id === id);

        if (!selected) {
          throw new Error("VEHICLE NOT FOUND.");
        }

        if (active) setVehicle(selected);
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "SOMETHING WENT WRONG."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadVehicle();

    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <main className="section">
        <p>LOADING VEHICLE...</p>
      </main>
    );
  }

  if (error || !vehicle) {
    return (
      <main className="section">
        <p className="error">{error || "VEHICLE NOT FOUND."}</p>

        <Link href="/fleet" className="btn btn-dark">
          BACK TO COLLECTION
        </Link>
      </main>
    );
  }

  const image = vehicleImage(vehicle);

  const available = vehicle.status === "available";

  return (
    <main className="vehicle-detail-page">
      <div className="detail-navigation">
        <Link href="/fleet">
          <ArrowLeft size={17} /> BACK TO COLLECTION
        </Link>
      </div>

      <section className="detail-grid">
        <div className="detail-visual">
          {image ? (
            <Image
              src={image}
              alt={`${vehicle.brand} ${vehicle.model}`}
              fill
              priority
              sizes="(max-width: 900px) 100vw, 60vw"
              className="detail-image"
            />
          ) : (
            <CarFront size={100} strokeWidth={1} />
          )}

          <div className="detail-photo-label">
            MOTIVO / THE COLLECTION
          </div>
        </div>

        <div className="detail-info">
          <div className="eyebrow">{vehicle.category}</div>

          <h1>
            {vehicle.brand}
            <br />
            {vehicle.model}
          </h1>

          <div
            className={`detail-availability ${
              available ? "is-available" : "is-unavailable"
            }`}
          >
            <span />
            {vehicle.status}
          </div>

          <div className="detail-price">
            {vehicle.dailyRate.toLocaleString()} EGP
            <small> / DAY</small>
          </div>

          <div className="detail-specs">
            <div className="detail-spec">
              <CalendarDays size={24} strokeWidth={1.2} />
              <div>
                <span>MODEL YEAR</span>
                <strong>{vehicle.year}</strong>
              </div>
            </div>

            <div className="detail-spec">
              <Settings2 size={24} strokeWidth={1.2} />
              <div>
                <span>TRANSMISSION</span>
                <strong>{vehicle.transmission}</strong>
              </div>
            </div>

            <div className="detail-spec">
              <Layers3 size={24} strokeWidth={1.2} />
              <div>
                <span>CATEGORY</span>
                <strong>{vehicle.category}</strong>
              </div>
            </div>

            <div className="detail-spec">
              <ShieldCheck size={24} strokeWidth={1.2} />
              <div>
                <span>VEHICLE STATUS</span>
                <strong>{vehicle.status}</strong>
              </div>
            </div>
          </div>

          <BookingForm
            key={vehicle._id}
            vehicleId={vehicle._id}
            dailyRate={vehicle.dailyRate}
            available={available}
            onReserved={() => {
              setVehicle((current) =>
                current ? { ...current, status: "reserved" } : current
              );
            }}
          />

          <Link href="/fleet" className="btn btn-dark">
            EXPLORE OTHER VEHICLES
          </Link>
        </div>
      </section>
    </main>
  );
}

