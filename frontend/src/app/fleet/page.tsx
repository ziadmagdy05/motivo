import FleetPreview from "@/components/FleetPreview";

export default function FleetPage() {
  return (
    <main className="catalog-page">
      <section className="catalog-heading">
        <div className="eyebrow">THE MOTIVO COLLECTION</div>
        <h1>FIND YOUR<br />NEXT DRIVE.</h1>
        <p>EXPLORE OUR COLLECTION OF EXCEPTIONAL VEHICLES.</p>
      </section>

      <section className="section catalog-content">
        <FleetPreview catalog />
      </section>
    </main>
  );
}
