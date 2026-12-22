import Link from "next/link";
import type { ReactNode } from "react";
import type { Area } from "./data";

export function ResourceShell({ title, description, area, children }: {
  title: string; description: string; area?: Area; children: ReactNode;
}) {
  return <main className="resources-main">
    <header className="resources-hero">
      <Link className="resources-back" href="/resources">MOTIVO / RESOURCES</Link>
      <h1>{title}</h1><p>{description}</p>
    </header>
    {area && <nav className="resources-tabs" aria-label="Resource pages">
      <Link href={`/resources/${area.key}/guide`}>GUIDE</Link>
      <Link href={`/resources/${area.key}/live`}>LIVE REPORT</Link>
      <Link href={`/resources/${area.key}/snapshot`}>REFERENCE</Link>
      <Link href={area.existing}>OPEN WORKSPACE ↗</Link>
      <Link href={area.second}>RELATED WORKSPACE ↗</Link>
    </nav>}
    <section className="resources-content">{children}</section>
  </main>;
}

export function Guide({ area }: { area: Area }) {
  return <ResourceShell title={`${area.title} guide`} description="Practical information for a smoother rental experience and daily operations." area={area}>
    <div className="resources-grid">{area.guide.map(item => <article className="resources-card" key={item.title}>
      <h2>{item.title}</h2><p>{item.text}</p>
    </article>)}</div>
  </ResourceShell>;
}
