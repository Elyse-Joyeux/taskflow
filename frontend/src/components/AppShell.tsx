"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bell, Building2, CalendarDays, Check, ChartColumn, ChevronDown, ChevronRight, CircleHelp, FileChartColumn,
  FolderKanban, LayoutGrid, ListChecks, LogOut, Menu, MessageSquare, MessagesSquare, Monitor, Moon,
  Search, Settings, Sun, UserPlus, UserRound, Users, X, Zap, type LucideIcon,
} from "lucide-react";
import { announceWorkspaceName, api, clearSession, getEmail, getName, getToken, getWorkspaceId, setWorkspaceId, workspaceNamingUrl } from "@/lib/api";
import { closeSocket, getSocket } from "@/lib/socket";
import TermsGate from "@/components/TermsGate";
import type { Notif, Workspace } from "@/lib/types";
import { firstName, timeAgo } from "@/lib/ui";
import { useTheme, type Theme } from "@/components/ThemeProvider";
import CommandPalette from "@/components/CommandPalette";
import Logo from "@/components/Logo";
import Avatar from "@/components/Avatar";

type NavItem = { href: string; label: string; icon: LucideIcon; match?: (path: string) => boolean };

const MENU: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutGrid },
  { href: "/my-tasks", label: "Tasks", icon: ListChecks },
  { href: "/projects", label: "Projects", icon: FolderKanban, match: (p) => p === "/projects" || p.startsWith("/projects/") },
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/analytics", label: "Analytics", icon: ChartColumn },
  { href: "/reports", label: "Reports", icon: FileChartColumn },
  { href: "/team", label: "Team Members", icon: Users },
  { href: "/community", label: "Community", icon: MessagesSquare },
];

const GENERAL: NavItem[] = [
  { href: "/automations", label: "Automations", icon: Zap },
  { href: "/settings", label: "Settings", icon: Settings, match: (p) => p === "/settings" || p === "/notification-preferences" },
  { href: "/help", label: "Help & Support", icon: CircleHelp },
];

// Pages that aren't in the sidebar, or that need a more specific name than their sidebar entry.
const PAGE_TITLES: Record<string, string> = {
  "/profile": "Profile",
  "/search": "Search",
  "/workspaces": "Workspaces",
  "/notification-preferences": "Notification preferences",
};

function notificationKind(message: string) {
  const text = message.toLowerCase();
  if (text.includes("comment")) return "comment";
  if (text.includes("assign")) return "assignment";
  if (text.includes("added you")) return "invite";
  return "update";
}

const NOTIF_ICON: Record<string, LucideIcon> = {
  comment: MessageSquare,
  assignment: UserRound,
  invite: UserPlus,
  update: Check,
};

function useDismiss(ref: React.RefObject<HTMLElement | null>, open: boolean, close: () => void) {
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [ref, open, close]);
}

const popover = {
  initial: { opacity: 0, y: -6, scale: 0.98 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: -6, scale: 0.98 },
  transition: { duration: 0.14 },
};

export default function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { theme, setTheme } = useTheme();

  const [notifications, setNotifications] = useState<Notif[]>([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [wsOpen, setWsOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [workspaceId, setCurrentWorkspace] = useState("");
  const [modKey, setModKey] = useState("Ctrl");
  const [consent, setConsent] = useState<{ needsTerms: boolean; needsAge: boolean } | null>(null);

  const notifRef = useRef<HTMLDivElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);
  const wsRef = useRef<HTMLDivElement>(null);
  useDismiss(notifRef, notifOpen, useCallback(() => setNotifOpen(false), []));
  useDismiss(accountRef, accountOpen, useCallback(() => setAccountOpen(false), []));
  useDismiss(wsRef, wsOpen, useCallback(() => setWsOpen(false), []));

  useEffect(() => {
    // No token means a stale cookie: clear it so the proxy doesn't bounce /login back here.
    if (!getToken()) {
      clearSession();
      router.replace(`/login?next=${encodeURIComponent(window.location.pathname)}`);
      return;
    }
    const loadProfile = () => {
      setName(getName() ?? "");
      setEmail(getEmail() ?? "");
    };
    loadProfile();
    if (/Mac|iPhone|iPad/.test(navigator.userAgent)) setModKey("⌘");

    // Validate the session and fill in details older sessions didn't store.
    api<{ display_name: string; email: string; needs_terms?: boolean; needs_age?: boolean; needs_workspace_name?: boolean }>("/api/me")
      .then((profile) => {
        localStorage.setItem("name", profile.display_name);
        localStorage.setItem("email", profile.email);
        loadProfile();
        // A workspace still without a chosen name: finish that step first,
        // then come back to this page.
        if (profile.needs_workspace_name) {
          router.replace(workspaceNamingUrl(window.location.pathname + window.location.search));
          return;
        }
        if (profile.needs_terms || profile.needs_age)
          setConsent({ needsTerms: Boolean(profile.needs_terms), needsAge: Boolean(profile.needs_age) });
      })
      .catch(() => {});

    api<Workspace[]>("/api/workspaces")
      .then((items) => {
        setWorkspaces(items);
        const saved = getWorkspaceId();
        const next = items.find((item) => item.id === saved)?.id ?? items[0]?.id ?? "";
        if (next) {
          if (next !== saved) setWorkspaceId(next);
          setCurrentWorkspace(next);
        }
      })
      .catch(() => {});

    api<Notif[]>("/api/notifications").then(setNotifications).catch(() => {});

    const socket = getSocket();
    const onNotif = (n: Notif) => setNotifications((items) => [n, ...items]);
    socket.on("notification", onNotif);

    const onWorkspaceChanged = (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      if (id) setCurrentWorkspace(id);
    };
    const onWorkspaceRenamed = (e: Event) => {
      const renamed = (e as CustomEvent<{ id: string; name: string }>).detail;
      setWorkspaces((items) => items.map((item) => (item.id === renamed.id ? { ...item, name: renamed.name } : item)));
    };
    // A workspace was renamed, possibly by someone else: tell the open page too.
    const onRemoteRename = (renamed: { id: string; name: string }) => announceWorkspaceName(renamed.id, renamed.name);
    socket.on("workspace:renamed", onRemoteRename);
    window.addEventListener("workspace-changed", onWorkspaceChanged);
    window.addEventListener("workspace-renamed", onWorkspaceRenamed);
    window.addEventListener("profile-changed", loadProfile);
    return () => {
      socket.off("notification", onNotif);
      socket.off("workspace:renamed", onRemoteRename);
      window.removeEventListener("workspace-changed", onWorkspaceChanged);
      window.removeEventListener("workspace-renamed", onWorkspaceRenamed);
      window.removeEventListener("profile-changed", loadProfile);
    };
  }, [router]);

  // Ctrl/Cmd+K anywhere, or "/" outside text fields, opens the command palette.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((open) => !open);
      } else if (e.key === "/" && !paletteOpen) {
        const el = document.activeElement as HTMLElement | null;
        const tag = (el?.tagName || "").toLowerCase();
        if (!["input", "textarea", "select"].includes(tag) && !el?.isContentEditable) {
          e.preventDefault();
          setPaletteOpen(true);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [paletteOpen]);

  useEffect(() => {
    setDrawerOpen(false);
    setWsOpen(false);
  }, [pathname]);

  const unread = notifications.filter((n) => !n.read).length;
  const currentWorkspace = workspaces.find((w) => w.id === workspaceId);

  async function markAllRead() {
    if (!unread) return;
    try {
      await api("/api/notifications/read", { method: "POST" });
      setNotifications((items) => items.map((n) => ({ ...n, read: true })));
    } catch { /* keep state */ }
  }

  async function openNotification(n: Notif) {
    setNotifOpen(false);
    if (!n.read) {
      setNotifications((items) => items.map((i) => (i.id === n.id ? { ...i, read: true } : i)));
      api(`/api/notifications/${n.id}/read`, { method: "PATCH" }).catch(() =>
        setNotifications((items) => items.map((i) => (i.id === n.id ? { ...i, read: false } : i))),
      );
    }
    if (n.project_id) router.push(`/projects/${n.project_id}${n.task_id ? `?task=${encodeURIComponent(n.task_id)}` : ""}`);
  }

  function switchWorkspace(id: string) {
    setWsOpen(false);
    if (id === workspaceId) return;
    setWorkspaceId(id);
    setCurrentWorkspace(id);
  }

  function logout() {
    clearSession();
    closeSocket();
    router.push("/login");
  }

  const isActive = (item: NavItem) => (item.match ? item.match(pathname) : pathname === item.href);
  const section = PAGE_TITLES[pathname] ?? [...MENU, ...GENERAL].find(isActive)?.label ?? "Braidwork";
  const inProject = pathname.startsWith("/projects/");

  const renderLink = (item: NavItem) => {
    const Icon = item.icon;
    const active = isActive(item);
    return (
      <Link key={item.href} href={item.href} className={`side-link${active ? " active" : ""}`} aria-current={active ? "page" : undefined}>
        <Icon size={19} strokeWidth={1.8} aria-hidden="true" />
        <span>{item.label}</span>
      </Link>
    );
  };

  const themeOptions: { value: Theme; label: string; icon: LucideIcon }[] = [
    { value: "light", label: "Light", icon: Sun },
    { value: "dark", label: "Dark", icon: Moon },
    { value: "system", label: "Auto", icon: Monitor },
  ];

  return (
    <>
      <div className="app" inert={consent ? true : undefined}>
        <AnimatePresence>
          {drawerOpen && (
            <motion.div
              className="side-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawerOpen(false)}
            />
          )}
        </AnimatePresence>

        <aside className={`side${drawerOpen ? " open" : ""}`} aria-label="Sidebar">
          <div className="side-card side-brand">
            <Logo href="/dashboard" />
            <button className="icon-btn icon-btn-sm side-close" onClick={() => setDrawerOpen(false)} aria-label="Close menu">
              <X size={16} />
            </button>
          </div>

          <div className="side-card side-menu">
            {workspaces.length > 0 && (
              <div className="ws-switch" ref={wsRef}>
                <button className="ws-trigger" onClick={() => setWsOpen((o) => !o)} aria-expanded={wsOpen} aria-haspopup="menu">
                  <Avatar name={currentWorkspace?.name ?? "Workspace"} seed={currentWorkspace?.id} size="sm" />
                  <span className="ws-meta">
                    <b>{currentWorkspace?.name ?? "Workspace"}</b>
                    <small>{currentWorkspace?.member_count ?? 1} member{currentWorkspace?.member_count === 1 ? "" : "s"}</small>
                  </span>
                  <ChevronDown size={16} aria-hidden="true" />
                </button>
                <AnimatePresence>
                  {wsOpen && (
                    <motion.div className="menu" role="menu" {...popover}>
                      {workspaces.map((ws) => (
                        <button key={ws.id} role="menuitemradio" aria-checked={ws.id === workspaceId} onClick={() => switchWorkspace(ws.id)}>
                          <Avatar name={ws.name} seed={ws.id} size="sm" />
                          <span>{ws.name}</span>
                          {ws.id === workspaceId && <Check size={16} className="ws-option-check" aria-hidden="true" />}
                        </button>
                      ))}
                      <hr />
                      <Link href="/workspaces" role="menuitem" onClick={() => setWsOpen(false)}>
                        <Building2 size={16} aria-hidden="true" /> Manage workspaces
                      </Link>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}

            <p className="side-label">Menu</p>
            <nav className="side-nav" aria-label="Main">{MENU.map(renderLink)}</nav>

            <p className="side-label" style={{ marginTop: 18 }}>General</p>
            <nav className="side-nav" aria-label="General">
              {GENERAL.map(renderLink)}
              <button className="side-link" onClick={logout}>
                <LogOut size={19} strokeWidth={1.8} aria-hidden="true" />
                <span>Logout</span>
              </button>
            </nav>

            <div className="side-promo">
              <h3>Invite your team</h3>
              <p>Bring teammates into {currentWorkspace?.name ?? "your workspace"} to assign work and track progress together.</p>
              <Link className="button button-primary button-sm button-block" href="/team?invite=1">
                <UserPlus size={15} aria-hidden="true" /> Invite members
              </Link>
            </div>
          </div>
        </aside>

        <div className="app-main">
          <header className="topbar">
            <button className="icon-btn topbar-menu" onClick={() => setDrawerOpen(true)} aria-label="Open menu">
              <Menu size={18} />
            </button>

            <div className="topbar-title">
              {pathname === "/dashboard" ? (
                <>
                  <h1>Welcome back, {firstName(name)}</h1>
                  <p>Here’s what’s happening with your team today</p>
                </>
              ) : (
                <nav className="topbar-crumbs" aria-label="Breadcrumb">
                  <Link href="/dashboard" className="topbar-crumb-ws">{currentWorkspace?.name ?? "Workspace"}</Link>
                  <ChevronRight size={15} aria-hidden="true" className="topbar-crumb-ws" />
                  {inProject ? (
                    <Link href="/projects">{section}</Link>
                  ) : (
                    <span aria-current="page">{section}</span>
                  )}
                </nav>
              )}
            </div>

            <button className="topbar-search" onClick={() => setPaletteOpen(true)} aria-label={`Search (${modKey}+K)`}>
              <Search size={17} aria-hidden="true" />
              <span>Search here…</span>
              <kbd>{modKey} K</kbd>
            </button>

            <div className="menu-wrap" ref={notifRef}>
              <button
                className="icon-btn"
                onClick={() => { setNotifOpen((o) => !o); setAccountOpen(false); }}
                aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
                aria-expanded={notifOpen}
                aria-haspopup="dialog"
              >
                <Bell size={18} strokeWidth={1.8} />
                {unread > 0 && <span className="notif-badge">{unread > 99 ? "99+" : unread}</span>}
              </button>
              <AnimatePresence>
                {notifOpen && (
                  <motion.div className="menu notif-panel" role="dialog" aria-label="Notifications" {...popover}>
                    <div className="notif-head">
                      <div>
                        <b>Notifications</b>
                        {unread > 0 && <small>{unread} new</small>}
                      </div>
                      <button onClick={markAllRead} disabled={!unread}>Mark all read</button>
                    </div>
                    <div className="notif-list">
                      {notifications.length === 0 && (
                        <div className="notif-empty">
                          <Bell size={20} aria-hidden="true" />
                          <b>You’re all caught up</b>
                          <span>Assignments, comments and invites will show up here.</span>
                        </div>
                      )}
                      {notifications.map((n) => {
                        const kind = notificationKind(n.message);
                        const Icon = NOTIF_ICON[kind];
                        return (
                          <button key={n.id} className={`notif-item${n.read ? "" : " unread"}`} onClick={() => openNotification(n)}>
                            <span className={`notif-icon ${kind}`}><Icon size={15} aria-hidden="true" /></span>
                            <span className="notif-copy">
                              <span>{n.message}</span>
                              <small>{timeAgo(n.created_at)}</small>
                            </span>
                            {!n.read && <span className="notif-unread-dot" aria-label="Unread" />}
                          </button>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="menu-wrap" ref={accountRef}>
              <button
                className="user-chip"
                onClick={() => { setAccountOpen((o) => !o); setNotifOpen(false); }}
                aria-expanded={accountOpen}
                aria-haspopup="menu"
                aria-label="Account menu"
              >
                <Avatar name={name || "User"} seed={name} />
                <span className="user-chip-meta">
                  <b>{name || "Your account"}</b>
                  <small>{email || currentWorkspace?.name || ""}</small>
                </span>
                <ChevronDown size={16} aria-hidden="true" />
              </button>
              <AnimatePresence>
                {accountOpen && (
                  <motion.div className="menu" role="menu" style={{ minWidth: 250 }} {...popover}>
                    <div className="account-head">
                      <Avatar name={name || "User"} seed={name} />
                      <div>
                        <b>{name || "Your account"}</b>
                        <small>{email}</small>
                      </div>
                    </div>
                    <hr />
                    <Link href="/profile" role="menuitem" onClick={() => setAccountOpen(false)}><UserRound size={16} /> My profile</Link>
                    <Link href="/settings" role="menuitem" onClick={() => setAccountOpen(false)}><Settings size={16} /> Account & security</Link>
                    <Link href="/notification-preferences" role="menuitem" onClick={() => setAccountOpen(false)}><Bell size={16} /> Notifications</Link>
                    <Link href="/workspaces" role="menuitem" onClick={() => setAccountOpen(false)}><Building2 size={16} /> Workspaces</Link>
                    <hr />
                    <div className="theme-seg" role="radiogroup" aria-label="Theme">
                      {themeOptions.map(({ value, label, icon: Icon }) => (
                        <button key={value} role="radio" aria-checked={theme === value} className={theme === value ? "active" : ""} onClick={() => setTheme(value)}>
                          <Icon size={13} aria-hidden="true" /> {label}
                        </button>
                      ))}
                    </div>
                    <hr />
                    <button role="menuitem" className="menu-danger" onClick={logout}><LogOut size={16} /> Sign out</button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </header>

          <main className="app-body" id="content">
            <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }}>
              {children}
            </motion.div>
          </main>
        </div>

        <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
      </div>
      {/* Outside .app so the rest of the page can be inert while it is open. */}
      {consent && <TermsGate {...consent} onDone={() => setConsent(null)} onSignOut={logout} />}
    </>
  );
}
