import Link from "next/link";
import type { ReactNode } from "react";
import SiteHeader from "./SiteHeader";
import SiteFooter from "./SiteFooter";
import LegalToc, { type TocItem } from "./LegalToc";

const TABS = [
  { key: "terms", href: "/terms", label: "Terms of Service" },
  { key: "privacy", href: "/privacy", label: "Privacy Policy" },
  { key: "concerns", href: "/concerns", label: "Report a concern" },
] as const;

export type LegalKey = (typeof TABS)[number]["key"];

export function LegalShell({ current, children }: { current: LegalKey; children: ReactNode }) {
  return (
    <div className="lp legal">
      <SiteHeader />
      <main id="content">
        <div className="lp-container">
          <nav className="legal-tabs" aria-label="Policies">
            {TABS.map((tab) => (
              <Link key={tab.key} href={tab.href} className={tab.key === current ? "active" : undefined} aria-current={tab.key === current ? "page" : undefined}>
                {tab.label}
              </Link>
            ))}
          </nav>
        </div>
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}

export default function LegalPage({
  current,
  title,
  updated,
  lede,
  toc,
  children,
}: {
  current: LegalKey;
  title: string;
  updated: string;
  lede: ReactNode;
  toc: TocItem[];
  children: ReactNode;
}) {
  return (
    <LegalShell current={current}>
      <header className="lp-container legal-head">
        <h1>{title}</h1>
        <p className="legal-updated">Last updated {updated}</p>
        <p className="legal-lede">{lede}</p>
      </header>
      <div className="lp-container legal-body">
        <aside className="legal-aside">
          <LegalToc items={toc} />
        </aside>
        <article className="legal-article">{children}</article>
      </div>
    </LegalShell>
  );
}
