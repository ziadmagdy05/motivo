"use client";

import { useCallback, useEffect, useState } from "react";
import useVehicleUpdates from "@/components/useVehicleUpdates";
import Image from "next/image";
import Link from "next/link";
import { CarFront, Search } from "lucide-react";

export type Vehicle = {
  _id: string;
  brand: string;
  model: string;
  year: number;
  dailyRate: number;
  category: string;
  status: string;
  transmission: string;
};

export function vehicleImage(vehicle: Vehicle) {
  const name = `${vehicle.brand} ${vehicle.model}`.toLowerCase();

  if (name.includes("bmw") && name.includes("m4"))
    return "/images/bmw-m4.jpg";

  if (name.includes("mercedes") && name.includes("c200"))
    return "/images/mercedes-c200.jpg";

  if (name.includes("cupra") && name.includes("formentor"))
    return "/images/cupra-formentor.jpg";

  if (name.includes("toyota") && name.includes("corolla"))
    return "/images/toyota-corolla.jpg";

  return null;
}

export default function FleetPreview({
  catalog = false,
}: {
  catalog?: boolean;
}) {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState("default");

  const loadVehicles = useCallback(() => {
    fetch("/api/backend/vehicles", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("FLEET UNAVAILABLE");
        return response.json();
      })
      .then((data) => {
        setVehicles(data);
        setError("");
      })
      .catch(() => setError("COULD NOT LOAD VEHICLES."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadVehicles();
  }, [loadVehicles]);

  const connection = useVehicleUpdates(loadVehicles);

  const categories = [...new Set(vehicles.map((v) => v.category))];

  let filtered = vehicles.filter((vehicle) => {
    const name = `${vehicle.brand} ${vehicle.model}`.toLowerCase();

    return (
      name.includes(search.toLowerCase().trim()) &&
      (category === "all" || vehicle.category === category) &&
      (status === "all" || vehicle.status === status)
    );
  });

  if (sort === "price-low") {
    filtered = [...filtered].sort((a, b) => a.dailyRate - b.dailyRate);
  }

  if (sort === "price-high") {
    filtered = [...filtered].sort((a, b) => b.dailyRate - a.dailyRate);
  }

  if (sort === "newest") {
    filtered = [...filtered].sort((a, b) => b.year - a.year);
  }

  const displayed = catalog ? filtered : vehicles.slice(0, 4);

  function resetFilters() {
    setSearch("");
    setCategory("all");
    setStatus("all");
    setSort("default");
  }

  if (loading)
    return <p className="muted">LOADING THE COLLECTION...</p>;

  if (error)
    return <p className="error">{error}</p>;

  return (
    <>
      {catalog && (
        <>
          <div className="catalog-filters">
            <div className="catalog-search">
              <Search size={19} strokeWidth={1.5} />
              <input
                aria-label="Search vehicles"
                placeholder="SEARCH VEHICLES"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              aria-label="Vehicle category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="all">ALL CATEGORIES</option>
              {categories.map((item) => (
                <option key={item} value={item}>
                  {item.toUpperCase()}
                </option>
              ))}
            </select>

            <select
              aria-label="Availability"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="all">ALL AVAILABILITY</option>
              <option value="available">AVAILABLE</option>
              <option value="reserved">RESERVED</option>
              <option value="maintenance">MAINTENANCE</option>
            </select>

            <select
              aria-label="Sort vehicles"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
            >
              <option value="default">RECOMMENDED</option>
              <option value="price-low">PRICE: LOW TO HIGH</option>
              <option value="price-high">PRICE: HIGH TO LOW</option>
              <option value="newest">NEWEST FIRST</option>
            </select>
          </div>

          <div className="catalog-results">
            <span>{displayed.length} VEHICLES FOUND / {connection === "CONNECTED" ? "LIVE" : connection}</span>
            <button onClick={resetFilters}>CLEAR FILTERS</button>
          </div>
        </>
      )}

      {!displayed.length && (
        <div className="catalog-empty">
          <CarFront size={45} strokeWidth={1} />
          <h3>NO VEHICLES FOUND.</h3>
          <p>TRY ADJUSTING YOUR SEARCH OR FILTERS.</p>

          {catalog && (
            <button className="btn btn-dark" onClick={resetFilters}>
              RESET FILTERS
            </button>
          )}
        </div>
      )}

      <div className="fleet-grid">
        {displayed.map((vehicle) => {
          const image = vehicleImage(vehicle);

          return (
            <Link href={`/fleet/${vehicle._id}`}
              className="vehicle-card luxury-card"
              key={vehicle._id}
              onPointerMove={(event) => {
                if (event.pointerType !== "mouse") return;

                const rect = event.currentTarget.getBoundingClientRect();
                const x = (event.clientX - rect.left) / rect.width - 0.5;
                const y = (event.clientY - rect.top) / rect.height - 0.5;

                event.currentTarget.style.setProperty("--rx", `${y * -7}deg`);
                event.currentTarget.style.setProperty("--ry", `${x * 7}deg`);
              }}
              onPointerLeave={(event) => {
                event.currentTarget.style.setProperty("--rx", "0deg");
                event.currentTarget.style.setProperty("--ry", "0deg");
              }}
            >
              <div className="vehicle-photo">
                {image ? (
                  <Image
                    src={image}
                    alt={`${vehicle.brand} ${vehicle.model}`}
                    fill
                    sizes="(max-width: 650px) 100vw, (max-width: 1000px) 50vw, 25vw"
                    className="car-image"
                  />
                ) : (
                  <CarFront size={70} strokeWidth={1} />
                )}

                <span className={`status ${vehicle.status}`}>
                  {vehicle.status}
                </span>
              </div>

              <div className="vehicle-details">
                <p className="vehicle-category">
                  {vehicle.category}
                </p>

                <h3>{vehicle.brand} {vehicle.model}</h3>

                <p>{vehicle.year} / {vehicle.transmission}</p>

                <div className="vehicle-rate">
                  {vehicle.dailyRate.toLocaleString()} EGP
                  <small> / DAY</small>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </>
  );
}


