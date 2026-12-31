import Link from "next/link";
import Logo from "@/components/Logo";

const COLUMNS = [
  {
    title: "Product",
    links: [
      { href: "/#features", label: "Features" },
      { href: "/#workload", label: "Team workload" },
      { href: "/#faq", label: "FAQ" },
    ],
  },
  {
    title: "Account",
    links: [
      { href: "/signup", label: "Create an account" },
      { href: "/login", label: "Log in" },
      { href: "/forgot-password", label: "Reset password" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/terms", label: "Terms of Service" },
      { href: "/privacy", label: "Privacy Policy" },
      { href: "/concerns", label: "Report a concern" },
    ],
  },
];

export default function SiteFooter() {
  return (
    <footer className="lp-footer">
      <div className="lp-container lp-footer-grid">
        <div className="lp-footer-brand">
          <Logo />
          <p>Task boards, team workload and a shared calendar for small teams.</p>
        </div>
        {COLUMNS.map((column) => (
          <nav key={column.title} aria-label={column.title} className="lp-footer-col">
            <h2>{column.title}</h2>
            {column.links.map((link) => (
              <Link key={link.href} href={link.href}>{link.label}</Link>
            ))}
          </nav>
        ))}
      </div>
      <div className="lp-container lp-footer-bottom">
        <span>© {new Date().getFullYear()} Braidwork</span>
        <span>
          <Link href="/terms">Terms</Link> · <Link href="/privacy">Privacy</Link> · <Link href="/concerns?category=security">Security</Link>
        </span>
      </div>
    </footer>
  );
}
