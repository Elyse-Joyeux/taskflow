"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Moon, Sun } from "lucide-react";
import Logo from "@/components/Logo";
import { useTheme } from "@/components/ThemeProvider";

export default function AuthLayout({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <div className="auth">
      <main className="auth-main" id="content">
        <div className="auth-top">
          <Logo />
          <button
            type="button"
            className="icon-btn icon-btn-sm"
            onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
            aria-label={`Switch to ${resolvedTheme === "dark" ? "light" : "dark"} mode`}
          >
            {resolvedTheme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
          </button>
        </div>

        <div className="auth-card">
          <h1>{title}</h1>
          <p className="auth-sub">{subtitle}</p>
          {children}
          {footer && <div className="auth-alt">{footer}</div>}
        </div>

        <p className="auth-legal">
          © {new Date().getFullYear()} Braidwork · <Link href="/terms">Terms</Link> · <Link href="/privacy">Privacy</Link> · <Link href="/concerns">Report a concern</Link>
        </p>
      </main>

      <aside className="auth-aside" aria-hidden="true">
        <div className="auth-aside-inner">
          <h2>Know who has room before the standup.</h2>
          <p>Sam has eleven open tasks, Dana has four. The dashboard keeps track so you don&apos;t have to ask.</p>

          <div className="auth-preview">
            <div className="auth-preview-head">
              <b>Team Workload</b>
              <span>This week</span>
            </div>
            {[
              { i: "AM", n: "Alex Morgan", r: "Frontend developer", s: "On track", c: "success", t: "teal" },
              { i: "SR", n: "Sam Rivera", r: "Backend developer", s: "Under pressure", c: "warning", t: "amber" },
              { i: "DB", n: "Dana Brooks", r: "Designer", s: "Available", c: "info", t: "violet" },
            ].map((p) => (
              <div className="auth-preview-row" key={p.n}>
                <span className={`avatar avatar-sm tone-${p.t}`}>{p.i}</span>
                <div><b>{p.n}</b><small>{p.r}</small></div>
                <span className={`pill pill-dot pill-${p.c}`}>{p.s}</span>
              </div>
            ))}
          </div>

        </div>
      </aside>
    </div>
  );
}
