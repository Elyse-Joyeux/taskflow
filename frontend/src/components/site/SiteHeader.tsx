"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Menu, Moon, Sun, X } from "lucide-react";
import { getToken } from "@/lib/api";
import { useTheme } from "@/components/ThemeProvider";
import Logo from "@/components/Logo";

// On the landing page the links scroll within the page; elsewhere they lead back to it.
export default function SiteHeader({ onHome = false }: { onHome?: boolean }) {
  const { resolvedTheme, setTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const base = onHome ? "" : "/";

  useEffect(() => {
    setSignedIn(Boolean(getToken()));
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const close = () => setMenuOpen(false);

  return (
    <header className={`lp-nav${scrolled ? " scrolled" : ""}`}>
      <div className="lp-container lp-nav-inner">
        <Logo />
        <nav className={`lp-links${menuOpen ? " open" : ""}`} aria-label="Primary">
          <a href={`${base}#features`} onClick={close}>Features</a>
          <a href={`${base}#workload`} onClick={close}>Workload</a>
          <a href={`${base}#faq`} onClick={close}>FAQ</a>
          {!signedIn && <Link href="/login" className="lp-links-login" onClick={close}>Log in</Link>}
        </nav>
        <div className="lp-nav-actions">
          <button
            type="button"
            className="icon-btn icon-btn-sm lp-theme"
            onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
            aria-label={`Switch to ${resolvedTheme === "dark" ? "light" : "dark"} mode`}
          >
            {resolvedTheme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
          </button>
          {signedIn ? (
            <Link href="/dashboard" className="button button-primary button-sm">
              Open Braidwork <ArrowRight size={15} aria-hidden="true" />
            </Link>
          ) : (
            <>
              <Link href="/login" className="lp-login">Log in</Link>
              <Link href="/signup" className="button button-primary button-sm">Sign up</Link>
            </>
          )}
          <button type="button" className="icon-btn icon-btn-sm lp-burger" onClick={() => setMenuOpen((o) => !o)} aria-expanded={menuOpen} aria-label="Menu">
            {menuOpen ? <X size={16} /> : <Menu size={16} />}
          </button>
        </div>
      </div>
    </header>
  );
}
