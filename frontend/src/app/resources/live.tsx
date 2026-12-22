import { cookies } from "next/headers";
import Link from "next/link";
import type { Area } from "./data";
import { readLive, text } from "./server-data";
import { ResourceShell } from "./ui";

export async function LiveReport({ area }: { area: Area }) {
  const token = (await cookies()).get("motivo_token")?.value;
  const results = await Promise.all(area.endpoints.map(endpoint => readLive(endpoint, token)));
  return <ResourceShell area={area} title={`${area.title} live report`} description="Current service totals, fetched on the server for this request. Access follows your signed-in account's permissions.">
    <div className="resources-note">SERVER REQUEST: {new Date().toISOString()} { !token && <Link href="/login">SIGN IN ↗</Link>}</div>
    <div className="resources-grid">{results.map((result, i) => {
      const endpoint = area.endpoints[i];
      if (!result.ok) return <article className="resources-card" key={endpoint}><h2>{endpoint.replaceAll("-", " ")}</h2><p>{result.reason}</p></article>;
      const statuses = new Map<string, number>();
      for (const row of result.rows) {
        const status = typeof row.status === "string" ? row.status : typeof row.active === "boolean" ? (row.active ? "active" : "inactive") : typeof row.read === "boolean" ? (row.read ? "read" : "unread") : null;
        if (status) statuses.set(status, (statuses.get(status) ?? 0) + 1);
      }
      return <article className="resources-card" key={endpoint}>
        <h2>{endpoint.replaceAll("-", " ")}</h2><strong className="resources-value">{result.rows.length}</strong><p>Records visible to this request</p>
        {Array.from(statuses).map(([status, count]) => <div className="resources-stat" key={status}><span>{text(status)}</span><strong>{count}</strong></div>)}
      </article>;
    })}</div>
  </ResourceShell>;
}
