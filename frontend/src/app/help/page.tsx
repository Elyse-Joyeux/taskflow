"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, CalendarDays, Flag, FolderKanban, Keyboard, LifeBuoy, MessagesSquare, ShieldCheck, Users, Zap, type LucideIcon } from "lucide-react";
import AppShell from "@/components/AppShell";

const GUIDES: { icon: LucideIcon; title: string; text: string; href: string; cta: string }[] = [
  { icon: FolderKanban, title: "Create your first project", text: "Set up a project, add tasks to the board and drag them through your workflow.", href: "/projects", cta: "Open projects" },
  { icon: Users, title: "Invite your team", text: "Add teammates by email or invite link, and choose who can manage the workspace.", href: "/team?invite=1", cta: "Invite members" },
  { icon: Zap, title: "Automate routine work", text: "Assign, notify or move tasks automatically when something changes.", href: "/automations", cta: "Set up automations" },
  { icon: CalendarDays, title: "Plan around deadlines", text: "Use the calendar and milestones to see what’s due and what’s slipping.", href: "/calendar", cta: "Open calendar" },
  { icon: ShieldCheck, title: "Secure your account", text: "Use a strong password and sign out everywhere if you lose a device.", href: "/settings#security", cta: "Security settings" },
  { icon: MessagesSquare, title: "Share team updates", text: "Post announcements and discuss work with the whole workspace.", href: "/community", cta: "Go to community" },
];

const FAQS = [
  { q: "Why can’t I move a task straight to Done?", a: "Tasks go Backlog, To do, In progress, In review, Done. Blocked is available from In progress and In review. The board only offers moves your workflow allows, so reviews don’t get skipped." },
  { q: "What do the workload statuses mean?", a: "Overloaded means 15+ open tasks or 4+ overdue. Under pressure means 10+ open or 2+ overdue. On track means open work with nothing overdue. Balanced means a little overdue work. Available means nothing open." },
  { q: "Who can see my projects?", a: "Only members of a project can see its tasks. Workspace members see that a project exists only after they’re added to it." },
  { q: "How do I switch workspaces?", a: "Use the workspace switcher at the top of the sidebar. Everything you see, from the dashboard to search, follows the selected workspace." },
  { q: "I was signed out unexpectedly. Why?", a: "Sessions end after 12 hours, or 30 days if you chose “Keep me signed in”. Changing or resetting your password, or using “Sign out everywhere”, also ends every session." },
  { q: "How do I export my data?", a: "Open Reports or the dashboard’s Task Priority menu and choose Export CSV to download every task in the workspace." },
];

export default function HelpPage() {
  const [mod, setMod] = useState("Ctrl");
  useEffect(() => {
    if (/Mac|iPhone|iPad/.test(navigator.userAgent)) setMod("⌘");
  }, []);

  const shortcuts = [
    { keys: [mod, "K"], label: "Open search and commands" },
    { keys: ["/"], label: "Open search (outside text fields)" },
    { keys: ["↑", "↓"], label: "Move through search results" },
    { keys: ["Enter"], label: "Open the selected result" },
    { keys: ["Esc"], label: "Close dialogs and menus" },
  ];

  return (
    <AppShell>
      <div className="page">
        <div className="page-head">
          <div>
            <h1>Help & Support</h1>
            <p>Guides, shortcuts and answers to common questions.</p>
          </div>
        </div>

        <section className="help-guides">
          {GUIDES.map((g) => {
            const Icon = g.icon;
            return (
              <Link key={g.title} href={g.href} className="panel help-guide">
                <h2><Icon size={18} aria-hidden="true" /> {g.title}</h2>
                <p>{g.text}</p>
                <span className="help-cta">{g.cta} <ArrowUpRight size={14} aria-hidden="true" /></span>
              </Link>
            );
          })}
        </section>

        <div className="report-grid">
          <section className="panel">
            <div className="panel-head">
              <div className="panel-icon-title">
                <span className="panel-icon"><LifeBuoy size={18} aria-hidden="true" /></span>
                <h2 className="panel-title">Frequently asked questions</h2>
              </div>
            </div>
            <div className="lp-faq-list">
              {FAQS.map((item) => (
                <details key={item.q} className="lp-faq-item">
                  <summary>{item.q}</summary>
                  <p>{item.a}</p>
                </details>
              ))}
            </div>
          </section>

          <div className="settings-side">
            <section className="panel">
              <div className="panel-head">
                <div className="panel-icon-title">
                  <span className="panel-icon"><Keyboard size={18} aria-hidden="true" /></span>
                  <h2 className="panel-title">Keyboard shortcuts</h2>
                </div>
              </div>
              <ul className="shortcut-list">
                {shortcuts.map((s) => (
                  <li key={s.label}>
                    <span>{s.label}</span>
                    <span className="keys">{s.keys.map((k) => <kbd key={k}>{k}</kbd>)}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="panel help-contact">
              <h2 className="panel-title">Still need help?</h2>
              <p className="muted-copy">Ask your workspace in Community. Owners and admins can also manage members and roles from Team Members. For abuse, security problems or privacy requests, report a concern to the Braidwork team.</p>
              <div className="help-actions">
                <Link href="/community" className="button button-primary button-sm"><MessagesSquare size={15} aria-hidden="true" /> Ask the community</Link>
                <Link href="/team" className="button button-secondary button-sm"><Users size={15} aria-hidden="true" /> Find an admin</Link>
                <Link href="/concerns" className="button button-secondary button-sm"><Flag size={15} aria-hidden="true" /> Report a concern</Link>
              </div>
              <p className="help-policies"><Link href="/terms">Terms of Service</Link> · <Link href="/privacy">Privacy Policy</Link></p>
            </section>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
