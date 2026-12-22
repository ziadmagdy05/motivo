"use client";

import Link from "next/link";
import Image from "next/image";
import {
  ArrowUpRight,
  ShieldCheck,
  CalendarCheck,
  Headphones,
} from "lucide-react";
import FleetPreview from "@/components/FleetPreview";

const brands = [
  { name: "BMW", logo: "bmw.svg" },
  { name: "MERCEDES-BENZ", logo: "mercedes.svg" },
  { name: "CUPRA", logo: "cupra.svg" },
  { name: "TOYOTA", logo: "toyota.svg" },
];

export default function Home() {
  return (
    <main>
      <section
        className="hero luxury-hero"
        onPointerMove={(event) => {
          if (event.pointerType !== "mouse") return;

          const rect = event.currentTarget.getBoundingClientRect();
          const x = (event.clientX - rect.left) / rect.width - 0.5;
          const y = (event.clientY - rect.top) / rect.height - 0.5;

          event.currentTarget.style.setProperty("--mx", `${x * 18}px`);
          event.currentTarget.style.setProperty("--my", `${y * 18}px`);
        }}
        onPointerLeave={(event) => {
          event.currentTarget.style.setProperty("--mx", "0px");
          event.currentTarget.style.setProperty("--my", "0px");
        }}
      >
        <div className="hero-content">
          <div className="eyebrow">THE ART OF DRIVING</div>

          <h1>
            BEYOND<br />
            <span>ORDINARY.</span>
          </h1>

          <p>
            EXCEPTIONAL VEHICLES. UNCOMPROMISING EXPERIENCES.
            YOUR JOURNEY, REDEFINED.
          </p>

          <Link href="/fleet" className="btn btn-primary">
            DISCOVER THE FLEET <ArrowUpRight size={19} />
          </Link>
        </div>

        <a href="#brands" className="hero-scroll">
          SCROLL TO EXPLORE
          <span />
        </a>
      </section>

      <section className="brands-section" id="brands">
        <h2>THE BRANDS IN OUR FLEET</h2>

        <div className="brand-grid">
          {brands.map((brand) => (
            <div className="brand-item" key={brand.name}>
              <Image
                src={`/brands/${brand.logo}`}
                alt={brand.name}
                width={65}
                height={65}
                unoptimized
              />
              <span>{brand.name}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="section collection-section" id="fleet">
        <div className="section-header">
          <div>
            <div className="eyebrow">THE COLLECTION</div>
            <h2>CHOOSE YOUR DRIVE.</h2>
          </div>

          <Link href="/fleet" className="btn btn-dark">
            VIEW ALL VEHICLES <ArrowUpRight size={17} />
          </Link>
        </div>

        <FleetPreview />
      </section>

      <section className="section experience" id="experience">
        <div className="eyebrow">THE MOTIVO STANDARD</div>
        <h2>MORE THAN A RENTAL.</h2>

        <div className="feature-grid">
          <article>
            <ShieldCheck size={32} strokeWidth={1} />
            <h3>EXCEPTIONAL VEHICLES</h3>
            <p>CAREFULLY MAINTAINED. READY FOR EVERY JOURNEY.</p>
          </article>

          <article>
            <CalendarCheck size={32} strokeWidth={1} />
            <h3>EFFORTLESS RESERVATIONS</h3>
            <p>YOUR NEXT DRIVE IS ONLY A FEW STEPS AWAY.</p>
          </article>

          <article>
            <Headphones size={32} strokeWidth={1} />
            <h3>PERSONAL SERVICE</h3>
            <p>DEDICATED SUPPORT THROUGHOUT YOUR EXPERIENCE.</p>
          </article>
        </div>
      </section>
    </main>
  );
}
