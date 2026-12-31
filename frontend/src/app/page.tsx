"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight, Bell, CalendarDays, ChartColumn, FolderKanban, LayoutGrid, ListChecks,
  Menu, MessagesSquare, Moon, Search, ShieldCheck, Sun, Users, Workflow, X,
} from "lucide-react";
import { getToken } from "@/lib/api";
import { useTheme } from "@/components/ThemeProvider";
import Logo, { LogoMark } from "@/components/Logo";

const FEATURES = [
  { icon: FolderKanban, title: "Boards and lists", text: "Six columns from Backlog to Done. Drag cards around, or switch to a sortable list." },
  { icon: Users, title: "Team workload", text: "Open and overdue counts for each person, so you can see who is swamped." },
  { icon: MessagesSquare, title: "Live updates", text: "Comments and card moves show up for everyone on the project without a refresh." },
  { icon: Workflow, title: "Automations", text: "Assign, notify or move tasks when something changes. Recurring tasks too." },
  { icon: CalendarDays, title: "Calendar and milestones", text: "Due dates on a shared calendar, and milestones that track their own progress." },
  { icon: ShieldCheck, title: "Roles", text: "Owner, admin, member and viewer, set per workspace and per project." },
];

const FAQS = [
  { q: "Can I invite my whole team?", a: "Yes. Send invites by email, or share a link that works once and expires after 7 days. Everyone gets a role when they join." },
  { q: "How are accounts protected?", a: "Passwords are hashed with bcrypt and sign-ins are rate limited. After five wrong passwords an account locks for 15 minutes. Changing your password signs you out on every device." },
  { q: "Does it work on a phone?", a: "Yes. Every page works on small screens, in light or dark mode." },
  { q: "Can I get my data out?", a: "Any time. Tasks export to CSV from the dashboard and from Reports." },
];

export default function Home() {
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const showDemo = process.env.NEXT_PUBLIC_ENABLE_DEMO === "true";

  useEffect(() => {
    if (getToken()) router.replace("/dashboard");
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [router]);

  return (
    <div className="lp">
      <header className={`lp-nav${scrolled ? " scrolled" : ""}`}>
        <div className="lp-container lp-nav-inner">
          <Logo />
          <nav className={`lp-links${menuOpen ? " open" : ""}`} aria-label="Primary">
            <a href="#features" onClick={() => setMenuOpen(false)}>Features</a>
            <a href="#workload" onClick={() => setMenuOpen(false)}>Workload</a>
            <a href="#faq" onClick={() => setMenuOpen(false)}>FAQ</a>
            <Link href="/login" className="lp-links-login" onClick={() => setMenuOpen(false)}>Log in</Link>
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
            <Link href="/login" className="lp-login">Log in</Link>
            <Link href="/signup" className="button button-primary button-sm">Sign up</Link>
            <button type="button" className="icon-btn icon-btn-sm lp-burger" onClick={() => setMenuOpen((o) => !o)} aria-expanded={menuOpen} aria-label="Menu">
              {menuOpen ? <X size={16} /> : <Menu size={16} />}
            </button>
          </div>
        </div>
      </header>

      <main id="content">
        <section className="lp-hero">
          <div className="lp-container lp-hero-copy">
            <h1>A task board your team will <span className="lp-accent">actually keep up to date</span></h1>
            <p className="lp-lede">
              Projects, boards and a shared calendar, plus a dashboard that shows who has too much on their
              plate. Made for small teams that would rather ship than chase status updates.
            </p>
            <div className="lp-cta">
              <Link href="/signup" className="button button-primary button-lg">
                Create a workspace <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <Link href={showDemo ? "/login?demo=1" : "/login"} className="button button-secondary button-lg">
                {showDemo ? "Try the demo" : "Log in"}
              </Link>
            </div>
          </div>
          <div className="lp-container lp-preview-wrap">
            <ProductPreview />
          </div>
        </section>

        <section className="lp-section" id="features">
          <div className="lp-container">
            <div className="lp-heading">
              <h2>What you get</h2>
              <p>The basics every team needs, without a week of setup.</p>
            </div>
            <div className="lp-feature-grid">
              {FEATURES.map(({ icon: Icon, title, text }) => (
                <article key={title} className="lp-feature">
                  <h3><Icon size={18} aria-hidden="true" /> {title}</h3>
                  <p>{text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="lp-section lp-section-tint" id="workload">
          <div className="lp-container lp-split">
            <div className="lp-split-copy">
              <span className="lp-kicker">Workload</span>
              <h2>Spot overloaded teammates early</h2>
              <p>
                Everyone&apos;s open and overdue tasks in one table, with a status that changes as work piles up.
                Rebalance before a deadline slips, not after.
              </p>
              <ul className="lp-list">
                <li>Available, on track, under pressure or overloaded, per person</li>
                <li>Projects with overdue work flagged as at risk</li>
                <li>A heatmap of when the team was active this week</li>
              </ul>
            </div>
            <WorkloadMock />
          </div>
          <div className="lp-container lp-split lp-split-reverse">
            <div className="lp-split-copy">
              <span className="lp-kicker">Workflow</span>
              <h2>Tasks move the way your team works</h2>
              <p>
                Backlog, To do, In progress, In review, Blocked, Done. You decide which moves are allowed and
                the board sticks to it.
              </p>
              <ul className="lp-list">
                <li>Drag and drop, with undo</li>
                <li>Subtasks, checklists, files and dependencies</li>
                <li>Board, list and calendar views of the same tasks</li>
              </ul>
            </div>
            <BoardMock />
          </div>
        </section>

        <section className="lp-section" id="faq">
          <div className="lp-container lp-faq">
            <div className="lp-heading">
              <h2>Questions</h2>
            </div>
            <div className="lp-faq-list">
              {FAQS.map((item) => (
                <details key={item.q} className="lp-faq-item">
                  <summary>{item.q}</summary>
                  <p>{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="lp-final">
          <div className="lp-container lp-final-inner">
            <div>
              <h2>Ready to try it?</h2>
              <p>Setting up a workspace takes about a minute. You can invite people later.</p>
            </div>
            <div className="lp-cta">
              <Link href="/signup" className="button button-primary button-lg">Create a workspace</Link>
              <Link href="/login" className="button button-secondary button-lg">Log in</Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="lp-footer">
        <div className="lp-container lp-footer-inner">
          <Logo />
          <nav aria-label="Footer">
            <a href="#features">Features</a>
            <a href="#faq">FAQ</a>
            <Link href="/login">Log in</Link>
            <Link href="/signup">Sign up</Link>
            <Link href="/forgot-password">Reset password</Link>
          </nav>
          <span className="lp-footer-copy">© {new Date().getFullYear()} TaskFlow</span>
        </div>
      </footer>
    </div>
  );
}

// Same people and projects as the local demo workspace (backend/src/seed-demo.ts).
function ProductPreview() {
  const heat = [
    [1, 0, 3, 4, 1, 2, 3], [0, 3, 2, 4, 3, 4, 2], [0, 4, 4, 3, 4, 2, 1],
    [1, 2, 4, 4, 3, 1, 0], [0, 1, 2, 2, 0, 0, 0],
  ];
  return (
    <div className="lp-preview" aria-label="Preview of the TaskFlow dashboard" role="img">
      <div className="pv-side">
        <div className="pv-logo"><LogoMark size={18} /> TaskFlow</div>
        {[
          { icon: LayoutGrid, label: "Dashboard", active: true },
          { icon: ListChecks, label: "Tasks" },
          { icon: FolderKanban, label: "Projects" },
          { icon: CalendarDays, label: "Calendar" },
          { icon: ChartColumn, label: "Analytics" },
          { icon: Users, label: "Team Members" },
        ].map(({ icon: Icon, label, active }) => (
          <span key={label} className={`pv-link${active ? " active" : ""}`}><Icon size={13} /> {label}</span>
        ))}
      </div>
      <div className="pv-main">
        <div className="pv-top">
          <div><b>Welcome back, Jordan</b><span>Here’s what’s happening with your team today</span></div>
          <span className="pv-search"><Search size={11} /> Search</span>
          <span className="pv-bell"><Bell size={12} /></span>
          <span className="pv-user"><i>JL</i></span>
        </div>
        <div className="pv-grid">
          <div className="pv-card pv-stats">
            {[["4", "", "Active Projects", "slate"], ["38%", "", "Completion Rate", "lavender"], ["3.1", "Days", "Average Time", "mint"], ["1", "Project", "At Risk", "rose"]].map(([v, u, l, t]) => (
              <div key={l} className={`pv-stat tint-${t}`}><b>{v}{u && <small> {u}</small>}</b><span>{l}</span></div>
            ))}
          </div>
          <div className="pv-card pv-donut">
            <b>Task Priority</b>
            <svg viewBox="0 0 120 120" aria-hidden="true">
              <circle cx="60" cy="60" r="40" className="pv-ring" />
              <circle cx="60" cy="60" r="40" className="pv-ring slice-high" strokeDasharray="96 155" />
              <circle cx="60" cy="60" r="40" className="pv-ring slice-medium" strokeDasharray="88 163" strokeDashoffset="-100" />
              <circle cx="60" cy="60" r="40" className="pv-ring slice-low" strokeDasharray="56 195" strokeDashoffset="-192" />
            </svg>
          </div>
          <div className="pv-card pv-status">
            <b>Task Status Distribution</b>
            <div>
              <span className="pv-seg seg-progress" style={{ flexGrow: 52 }}><i>In Progress</i><b>52%</b></span>
              <span className="pv-seg seg-completed" style={{ flexGrow: 38 }}><i>Completed</i><b>38%</b></span>
              <span className="pv-seg seg-overdue" style={{ flexGrow: 14 }}><i>Overdue</i><b>10%</b></span>
            </div>
          </div>
          <div className="pv-card pv-heat">
            <b>Team Activity</b>
            <div className="pv-heat-grid">
              {heat.flat().map((l, i) => <i key={i} className={`heat-cell l${l}`} />)}
            </div>
          </div>
          <div className="pv-card pv-table">
            <b>Team Workload</b>
            {[["AM", "Alex Morgan", "9", "On track", "success", "teal"], ["SR", "Sam Rivera", "11", "Under pressure", "warning", "amber"], ["DB", "Dana Brooks", "4", "Available", "info", "violet"]].map(([i, n, w, s, c, tone]) => (
              <div key={n} className="pv-row"><span className={`avatar avatar-sm tone-${tone}`}>{i}</span><span>{n}</span><span>{w}</span><span className={`pill pill-dot pill-${c}`}>{s}</span></div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function WorkloadMock() {
  const rows = [
    { i: "JL", name: "Jordan Lee", role: "Product lead", work: 6, state: "On track", c: "success", tone: "blue" },
    { i: "AM", name: "Alex Morgan", role: "Frontend developer", work: 9, state: "On track", c: "success", tone: "teal" },
    { i: "SR", name: "Sam Rivera", role: "Backend developer", work: 11, state: "Under pressure", c: "warning", tone: "amber" },
    { i: "DB", name: "Dana Brooks", role: "Designer", work: 4, state: "Available", c: "info", tone: "violet" },
  ];
  return (
    <div className="mock-card" aria-hidden="true">
      <div className="mock-card-head"><b>Team Workload</b></div>
      {rows.map((r) => (
        <div key={r.name} className="mock-row">
          <span className={`avatar avatar-md tone-${r.tone}`}>{r.i}</span>
          <div className="mock-person"><b>{r.name}</b><small>{r.role}</small></div>
          <span className="mock-num">{r.work}</span>
          <span className={`pill pill-dot pill-${r.c}`}>{r.state}</span>
        </div>
      ))}
    </div>
  );
}

function BoardMock() {
  const cols = [
    { title: "To do", cards: [["Write release notes", "Low", "JL"], ["Fix date picker on Safari", "High", "AM"]] },
    { title: "In progress", cards: [["New onboarding emails", "Medium", "DB"], ["Rate limit the public API", "High", "SR"]] },
    { title: "Done", cards: [["Dark mode", "Medium", "AM"]] },
  ];
  return (
    <div className="mock-board" aria-hidden="true">
      {cols.map((col) => (
        <div key={col.title} className="mock-col">
          <div className="mock-col-head">{col.title}<span>{col.cards.length}</span></div>
          {col.cards.map(([title, priority, who]) => (
            <div key={title} className="mock-task">
              <b>{title}</b>
              <div><span className={`mock-prio prio-${priority.toLowerCase()}`}>{priority}</span><span className="avatar avatar-sm tone-slate">{who}</span></div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
