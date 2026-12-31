"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, ChartColumn, Download, FolderKanban, Mail, RefreshCw, TrendingDown, TrendingUp, UserRound } from "lucide-react";
import { toast } from "sonner";
import AppShell from "@/components/AppShell";
import Avatar from "@/components/Avatar";
import PanelMenu from "@/components/PanelMenu";
import { api, downloadFile, getWorkspaceId, setWorkspaceId } from "@/lib/api";
import { ROLE_LABEL, WORKLOAD_LABEL, workloadState, type WorkloadState } from "@/lib/ui";
import { useWorkspaceRefresh } from "@/lib/useWorkspaceRefresh";

type WorkloadRow = {
  id: string;
  display_name: string;
  email: string;
  job_title: string;
  role: string;
  open_count: number;
  overdue_count: number;
  done_week: number;
};

type Dashboard = {
  stats: {
    project_count: number;
    task_count: number;
    done_count: number;
    open_count: number;
    overdue_count: number;
    completed_this_week: number;
    remaining_hours: number;
  };
  overview: { avg_cycle_days: number; active_count: number; at_risk_projects: number };
  by_priority: { priority: string; count: number }[];
  activity: {
    hourly: { hour: string; count: number }[];
    member_count: number;
    active_this_week: number;
    active_last_week: number;
  };
  workload: WorkloadRow[];
};

const WORKLOAD_PILL: Record<WorkloadState, string> = {
  overloaded: "pill-danger",
  pressure: "pill-warning",
  balanced: "pill-info",
  on_track: "pill-success",
  available: "pill-muted",
};

// Largest-remainder rounding, so the three numbers always add up to 100.
function percentages(values: number[]) {
  const total = values.reduce((a, b) => a + b, 0);
  if (!total) return values.map(() => 0);
  const raw = values.map((v) => (v / total) * 100);
  const floored = raw.map(Math.floor);
  let remainder = 100 - floored.reduce((a, b) => a + b, 0);
  raw
    .map((v, i) => ({ i, frac: v - Math.floor(v) }))
    .sort((a, b) => b.frac - a.frac)
    .forEach(({ i }) => {
      if (remainder > 0) {
        floored[i] += 1;
        remainder -= 1;
      }
    });
  return floored;
}

export default function DashboardPage() {
  const [data, setData] = useState<Dashboard | null>(null);
  const [workspaceId, setWid] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    setError("");
    try {
      let wid = getWorkspaceId();
      if (!wid) {
        const workspaces = await api<{ id: string }[]>("/api/workspaces");
        wid = workspaces[0]?.id ?? null;
        if (wid) setWorkspaceId(wid);
      }
      if (!wid) throw new Error("Create or join a workspace to see its dashboard.");
      setWid(wid);
      setData(await api<Dashboard>(`/api/workspaces/${wid}/dashboard`));
    } catch (reason) {
      setError((reason as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);
  useWorkspaceRefresh(useCallback(() => void load(), [load]));

  const refresh = () => load(true).then(() => toast.success("Dashboard updated"));
  const exportCsv = () =>
    downloadFile(`/api/workspaces/${workspaceId}/export/tasks.csv`, `braidwork-tasks-${new Date().toISOString().slice(0, 10)}.csv`)
      .then(() => toast.success("Export started"))
      .catch((e: Error) => toast.error(e.message));

  return (
    <AppShell>
      <div className="dash" id="main">
        {error && (
          <div className="panel dash-error" role="alert">
            <div>
              <b>We couldn’t load the dashboard</b>
              <p>{error}</p>
            </div>
            <button className="button button-primary button-sm" onClick={() => load()}>Try again</button>
          </div>
        )}

        {loading && !data && <DashboardSkeleton />}

        {data && (
          <>
            <div className="dash-top">
              <div className="dash-top-left">
                <StatTiles data={data} />
                <StatusDistribution data={data} onRefresh={refresh} />
              </div>
              <PriorityPanel data={data} onRefresh={refresh} onExport={exportCsv} />
            </div>
            <div className="dash-bottom">
              <TeamActivity data={data} onRefresh={refresh} />
              <TeamWorkload rows={data.workload} />
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}

function StatTiles({ data }: { data: Dashboard }) {
  const { stats, overview } = data;
  const completion = stats.task_count ? Math.round((stats.done_count / stats.task_count) * 100) : 0;
  const atRisk = overview.at_risk_projects;
  const days = Number(overview.avg_cycle_days).toFixed(1);
  const tiles = [
    { tone: "slate", value: stats.project_count, unit: "", label: "Active Projects", href: "/projects" },
    { tone: "lavender", value: completion, unit: "%", label: "Completion Rate", href: "/analytics" },
    { tone: "mint", value: overview.avg_cycle_days, unit: days === "1.0" ? "Day" : "Days", label: "Average Time", href: "/reports", decimals: 1 },
    { tone: "rose", value: atRisk, unit: atRisk === 1 ? "Project" : "Projects", label: "At Risk", href: "/projects" },
  ];
  return (
    <section className="panel dash-stats" aria-label="Key numbers">
      {tiles.map((tile) => (
        <Link key={tile.label} href={tile.href} className={`stat-tile tint-${tile.tone}`}>
          <strong>
            {tile.decimals ? Number(tile.value).toFixed(tile.decimals) : tile.value}
            {tile.unit === "%" ? "%" : tile.unit && <small> {tile.unit}</small>}
          </strong>
          <span>{tile.label}</span>
        </Link>
      ))}
    </section>
  );
}

function StatusDistribution({ data, onRefresh }: { data: Dashboard; onRefresh: () => void }) {
  const { stats } = data;
  const inProgress = Math.max(0, stats.open_count - stats.overdue_count);
  const [pInProgress, pCompleted, pOverdue] = percentages([inProgress, stats.done_count, stats.overdue_count]);
  const segments = [
    { key: "progress", label: "In Progress", pct: pInProgress, count: inProgress },
    { key: "completed", label: "Completed", pct: pCompleted, count: stats.done_count },
    { key: "overdue", label: "Overdue", pct: pOverdue, count: stats.overdue_count },
  ];
  return (
    <section className="panel">
      <div className="panel-head">
        <h2 className="panel-title">Task Status Distribution</h2>
        <PanelMenu
          items={[
            { label: "View my tasks", icon: UserRound, href: "/my-tasks" },
            { label: "Open analytics", icon: ChartColumn, href: "/analytics" },
            { label: "Refresh", icon: RefreshCw, onSelect: onRefresh },
          ]}
        />
      </div>
      {stats.task_count === 0 ? (
        <EmptyHint text="No tasks yet. Create a project and add tasks to see how work is distributed." />
      ) : (
        <div className="status-dist" role="list">
          {segments.map((s) => (
            <div key={s.key} className={`status-seg seg-${s.key}`} style={{ flexGrow: Math.max(s.pct, 14) }} role="listitem">
              <span className="status-seg-label">{s.label}</span>
              <strong>{s.pct}%</strong>
              <span className="status-seg-bar" title={`${s.count} task${s.count === 1 ? "" : "s"}`} />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function PriorityPanel({ data, onRefresh, onExport }: { data: Dashboard; onRefresh: () => void; onExport: () => void }) {
  const count = (p: string) => data.by_priority.find((row) => row.priority === p)?.count ?? 0;
  const slices = [
    { key: "high", label: "High Priority", value: count("urgent") + count("high") },
    { key: "medium", label: "Medium Priority", value: count("medium") },
    { key: "low", label: "Low Priority", value: count("low") },
  ];
  const total = slices.reduce((sum, s) => sum + s.value, 0);
  const radius = 70;
  const circumference = 2 * Math.PI * radius;
  const gap = total && slices.filter((s) => s.value).length > 1 ? 6 : 0;
  let offset = 0;

  return (
    <section className="panel dash-priority">
      <div className="panel-head">
        <div>
          <h2 className="panel-title">Task Priority</h2>
          <p className="panel-sub">Distribution by priority level</p>
        </div>
        <PanelMenu
          items={[
            { label: "View details", icon: ArrowUpRight, href: "/analytics" },
            { label: "Export CSV", icon: Download, onSelect: onExport },
            { label: "Refresh", icon: RefreshCw, onSelect: onRefresh },
          ]}
        />
      </div>
      <div className="donut-wrap">
        <svg viewBox="0 0 200 200" className="donut" role="img" aria-label={`Priority split: ${slices.map((s) => `${s.label} ${s.value}`).join(", ")}`}>
          <circle cx="100" cy="100" r={radius} className="donut-track" />
          {total > 0 &&
            slices.map((s) => {
              const length = (s.value / total) * circumference;
              const dash = Math.max(0, length - gap);
              const el = (
                <circle
                  key={s.key}
                  cx="100"
                  cy="100"
                  r={radius}
                  className={`donut-slice slice-${s.key}`}
                  strokeDasharray={`${dash} ${circumference - dash}`}
                  strokeDashoffset={-offset}
                />
              );
              offset += length;
              return s.value ? el : null;
            })}
        </svg>
        <div className="donut-center">
          <strong>{total}</strong>
          <span>tasks</span>
        </div>
      </div>
      <ul className="donut-legend">
        {slices.map((s) => (
          <li key={s.key}>
            <i className={`legend-dot slice-${s.key}`} aria-hidden="true" />
            {s.label}: <b>{s.value}</b>
          </li>
        ))}
      </ul>
    </section>
  );
}

const BUCKETS = [20, 16, 12, 8, 4, 0]; // 4-hour blocks, latest at the top like the design

function TeamActivity({ data, onRefresh }: { data: Dashboard; onRefresh: () => void }) {
  const { activity } = data;
  const { days, grid, max, total } = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const dayList = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(today);
      d.setDate(today.getDate() - 6 + i);
      return d;
    });
    const cells = BUCKETS.map(() => dayList.map(() => 0));
    let sum = 0;
    for (const row of activity.hourly) {
      const at = new Date(row.hour);
      const day = new Date(at);
      day.setHours(0, 0, 0, 0);
      const col = Math.round((day.getTime() - dayList[0].getTime()) / 86400000);
      if (col < 0 || col > 6) continue;
      const bucket = BUCKETS.findIndex((start) => at.getHours() >= start);
      cells[bucket][col] += row.count;
      sum += row.count;
    }
    return { days: dayList, grid: cells, max: Math.max(1, ...cells.flat()), total: sum };
  }, [activity.hourly]);

  const members = Math.max(1, activity.member_count);
  const activePct = Math.round((activity.active_this_week / members) * 100);
  const trend = Math.round(((activity.active_this_week - activity.active_last_week) / members) * 100);
  const level = (n: number) => (n === 0 ? 0 : Math.min(4, Math.ceil((n / max) * 4)));

  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <h2 className="panel-title">Team Activity</h2>
          <p className="panel-sub">When your team moves work forward, over the last 7 days.</p>
        </div>
        <PanelMenu
          items={[
            { label: "View reports", icon: ArrowUpRight, href: "/reports" },
            { label: "Refresh", icon: RefreshCw, onSelect: onRefresh },
          ]}
        />
      </div>
      <div className="activity-headline">
        <strong>{activePct}%</strong>
        <span className={`trend ${trend >= 0 ? "up" : "down"}`}>
          {trend >= 0 ? <TrendingUp size={13} aria-hidden="true" /> : <TrendingDown size={13} aria-hidden="true" />}
          {Math.abs(trend)}%
        </span>
        <span className="activity-caption">of the team active · vs last week</span>
        <span className="trend neutral">{total} update{total === 1 ? "" : "s"}</span>
      </div>
      <div className="heatmap" role="img" aria-label={`${total} task updates in the last 7 days`}>
        {BUCKETS.map((start, r) => (
          <div className="heatmap-row" key={start}>
            <span className="heatmap-y">{String(start).padStart(2, "0")}:00</span>
            {days.map((d, c) => (
              <span
                key={c}
                className={`heat-cell l${level(grid[r][c])}`}
                title={`${d.toLocaleDateString(undefined, { weekday: "short" })} ${String(start).padStart(2, "0")}:00–${String(start + 4).padStart(2, "0")}:00 · ${grid[r][c]} update${grid[r][c] === 1 ? "" : "s"}`}
              />
            ))}
          </div>
        ))}
        <div className="heatmap-row heatmap-x">
          <span className="heatmap-y" />
          {days.map((d, c) => (
            <span key={c}>{d.toLocaleDateString(undefined, { weekday: "short" })}</span>
          ))}
        </div>
      </div>
    </section>
  );
}

function TeamWorkload({ rows }: { rows: WorkloadRow[] }) {
  return (
    <section className="panel dash-workload">
      <div className="panel-head">
        <h2 className="panel-title">Team Workload</h2>
        <Link href="/team" className="panel-link">See All</Link>
      </div>
      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              <th scope="col">Name</th>
              <th scope="col">Active work</th>
              <th scope="col">Overdue</th>
              <th scope="col">Status</th>
              <th scope="col" className="col-action">Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, 6).map((row) => {
              const state = workloadState(row.open_count, row.overdue_count);
              return (
                <tr key={row.id}>
                  <td>
                    <div className="person">
                      <Avatar name={row.display_name} seed={row.id} />
                      <div>
                        <b>{row.display_name}</b>
                        <small>{row.job_title || ROLE_LABEL[row.role] || "Member"}</small>
                      </div>
                    </div>
                  </td>
                  <td>{row.open_count}</td>
                  <td>{row.overdue_count}</td>
                  <td>
                    <span className={`pill pill-dot ${WORKLOAD_PILL[state]}`}>{WORKLOAD_LABEL[state]}</span>
                  </td>
                  <td className="col-action">
                    <PanelMenu
                      size="sm"
                      label={`Actions for ${row.display_name}`}
                      items={[
                        { label: "View workload", icon: FolderKanban, href: `/team?member=${row.id}` },
                        { label: "Send email", icon: Mail, onSelect: () => window.location.assign(`mailto:${row.email}`) },
                      ]}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {rows.length === 0 && <EmptyHint text="Invite teammates to see how work is spread across the team." />}
      </div>
    </section>
  );
}

function EmptyHint({ text }: { text: string }) {
  return <p className="empty-hint">{text}</p>;
}

function DashboardSkeleton() {
  return (
    <div role="status" aria-live="polite" aria-label="Loading dashboard">
      <div className="dash-top">
        <div className="dash-top-left">
          <div className="panel dash-stats">
            {[0, 1, 2, 3].map((i) => <div key={i} className="skeleton" style={{ height: 118 }} />)}
          </div>
          <div className="panel"><div className="skeleton" style={{ height: 170 }} /></div>
        </div>
        <div className="panel"><div className="skeleton" style={{ height: 380 }} /></div>
      </div>
      <div className="dash-bottom">
        <div className="panel"><div className="skeleton" style={{ height: 380 }} /></div>
        <div className="panel"><div className="skeleton" style={{ height: 380 }} /></div>
      </div>
    </div>
  );
}
