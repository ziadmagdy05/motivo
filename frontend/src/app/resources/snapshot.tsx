import type { Area } from "./data";
import { readPublic, money, text } from "./server-data";
import { ResourceShell } from "./ui";

export async function Snapshot({ area }: { area: Area }) {
  const result = await readPublic(area.reference);
  const rows = result.ok ? result.rows : [];
  const ratings = rows.map(row => row.rating).filter((value): value is number => typeof value === "number" && value >= 1 && value <= 5);
  return <ResourceShell area={area} title={area.referenceTitle} description={area.referenceDescription}>
    <div className="resources-note">GENERATED: {new Date().toISOString()} · REFRESH INTERVAL: 60 SECONDS</div>
    {!result.ok ? <p className="resources-card">{result.reason}</p> : rows.length === 0 ? <p className="resources-card">NO PUBLIC RECORDS FOUND.</p> :
      area.reference === "reviews" ? <div className="resources-grid">
        <article className="resources-card"><h2>Public reviews</h2><strong className="resources-value">{rows.length}</strong></article>
        <article className="resources-card"><h2>Average rating</h2><strong className="resources-value">{ratings.length ? (ratings.reduce((a,b) => a+b,0)/ratings.length).toFixed(1) : "—"} / 5</strong></article>
        {[5,4,3,2,1].map(r => <article className="resources-card" key={r}><h2>{r} STAR</h2><strong className="resources-value">{ratings.filter(x => x===r).length}</strong></article>)}
      </div> : <div className="resources-grid">{rows.filter(row => area.reference !== "branches" || row.active !== false).map((row,i) => <article className="resources-card" key={text(row._id,String(i))}>
        {area.reference === "branches" ? <><h2>{text(row.name)}</h2><p>{text(row.city)} · {text(row.address)}</p><p>{text(row.phone)}</p></> : <><h2>{text(row.brand)} {text(row.model)}</h2><p>{text(row.category)} · {text(row.transmission)}</p><strong className="resources-value">{money(row.dailyRate)}</strong><p>PER DAY · {text(row.status)}</p></>}
      </article>)}</div>}
  </ResourceShell>;
}
