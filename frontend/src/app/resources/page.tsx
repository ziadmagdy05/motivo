import Link from "next/link";
import { areas } from "./data";
import { ResourceShell } from "./ui";
export const dynamic = "force-static";
export default function ResourcesPage() {
  return <ResourceShell title="Rental resources" description="Plan your rental, explore service information and access current operational reports.">
    <div className="resources-grid">{Object.values(areas).map(area => <article className="resources-card" key={area.key}>
      <h2>{area.title}</h2>
      <div className="resources-actions"><Link href={`/resources/${area.key}/guide`}>READ GUIDE ↗</Link><Link href={`/resources/${area.key}/live`}>LIVE REPORT ↗</Link><Link href={`/resources/${area.key}/snapshot`}>REFERENCE ↗</Link><Link href={area.existing}>WORKSPACE ↗</Link></div>
    </article>)}</div>
  </ResourceShell>;
}
