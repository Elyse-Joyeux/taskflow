"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Download, Printer } from "lucide-react";
import { toast } from "sonner";
import AppShell from "@/components/AppShell";
import Avatar from "@/components/Avatar";
import { api, downloadFile, getWorkspaceId } from "@/lib/api";
import type { Workspace } from "@/lib/types";
import { useWorkspaceRefresh } from "@/lib/useWorkspaceRefresh";

type Analytics = {
  completion_trend: { day: string; count: number }[];
  workload: { id: string; display_name: string; open_tasks: number }[];
  project_progress: { id: string; name: string; total_tasks: number; done_tasks: number; overdue_tasks: number }[];
  adherence: { completed_with_due: number; overdue: number; total_done: number };
  days: number;
};

const PERIODS = [7, 30, 90] as const;

function dayKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function ReportsPage() {
  const [days, setDays] = useState<(typeof PERIODS)[number]>(30);
  const [data, setData] = useState<Analytics | null>(null);
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const workspaces = await api<Workspace[]>("/api/workspaces");
      const ws = workspaces.find((w) => w.id === getWorkspaceId()) ?? workspaces[0];
      if (!ws) throw new Error("Create or join a workspace to see reports.");
      setWorkspace(ws);
      setData(await api<Analytics>(`/api/workspaces/${ws.id}/analytics?days=${days}`));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => {
    void load();
  }, [load]);
  useWorkspaceRefresh(useCallback(() => void load(), [load]));

  // One bar per day in the period, including days with no completions.
  const series = useMemo(() => {
    if (!data) return [];
    const byDay = new Map(data.completion_trend.map((row) => [String(row.day).slice(0, 10), row.count]));
    const today = new Date();
    return Array.from({ length: days }, (_, i) => {
      const d = new Date(today);
      d.setDate(today.getDate() - (days - 1 - i));
      return { date: d, count: byDay.get(dayKey(d)) ?? 0 };
    });
  }, [data, days]);

  const completed = series.reduce((sum, d) => sum + d.count, 0);
  const max = Math.max(1, ...series.map((d) => d.count));
  const maxLoad = Math.max(1, ...(data?.workload.map((w) => w.open_tasks) ?? [1]));

  const exportCsv = () => {
    if (!workspace) return;
    downloadFile(`/api/workspaces/${workspace.id}/export/tasks.csv`, `braidwork-tasks-${new Date().toISOString().slice(0, 10)}.csv`)
      .then(() => toast.success("Export started"))
      .catch((e: Error) => toast.error(e.message));
  };

  return (
    <AppShell>
      <div className="page">
        <div className="page-head">
          <div>
            <h1>Reports</h1>
            <p>Delivery summary for {workspace?.name ?? "your workspace"} over the last {days} days.</p>
          </div>
          <div className="page-actions no-print">
            <div className="seg" role="radiogroup" aria-label="Report period">
              {PERIODS.map((p) => (
                <button key={p} role="radio" aria-checked={days === p} className={days === p ? "active" : ""} onClick={() => setDays(p)}>
                  {p}d
                </button>
              ))}
            </div>
            <button className="button button-secondary button-sm" onClick={() => window.print()}><Printer size={15} aria-hidden="true" /> Print</button>
            <button className="button button-primary button-sm" onClick={exportCsv}><Download size={15} aria-hidden="true" /> Export CSV</button>
          </div>
        </div>

        {error && <p className="auth-error" role="alert">{error}</p>}
        {loading && !data && <div className="panel"><div className="skeleton" style={{ height: 360 }} /></div>}

        {data && (
          <>
            <section className="panel dash-stats" aria-label="Summary">
              <div className="stat-tile tint-mint"><strong>{completed}</strong><span>Tasks completed</span></div>
              <div className="stat-tile tint-slate"><strong>{(completed / days).toFixed(1)}</strong><span>Completed per day</span></div>
              <div className="stat-tile tint-rose"><strong>{data.adherence.overdue}</strong><span>Open & overdue</span></div>
              <div className="stat-tile tint-lavender"><strong>{data.project_progress.length}</strong><span>Active projects</span></div>
            </section>

            <section className="panel" style={{ marginTop: 16 }}>
              <div className="panel-head">
                <div>
                  <h2 className="panel-title">Completed tasks per day</h2>
                  <p className="panel-sub">Tasks moved to Done each day.</p>
                </div>
              </div>
              {completed === 0 ? (
                <p className="empty-hint">No tasks were completed in this period yet.</p>
              ) : (
                <div className="bar-chart" role="img" aria-label={`${completed} tasks completed over ${days} days`}>
                  {series.map((d) => (
                    <div key={dayKey(d.date)} className="bar-col" title={`${d.date.toLocaleDateString()} · ${d.count} completed`}>
                      <span className="bar" style={{ height: `${(d.count / max) * 100}%` }} />
                    </div>
                  ))}
                </div>
              )}
              {completed > 0 && (
                <div className="bar-axis">
                  <span>{series[0]?.date.toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span>
                  <span>Today</span>
                </div>
              )}
            </section>

            <div className="report-grid">
              <section className="panel">
                <div className="panel-head">
                  <h2 className="panel-title">Project health</h2>
                  <Link href="/projects" className="panel-link no-print">All projects</Link>
                </div>
                <div className="table-scroll">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th scope="col">Project</th>
                        <th scope="col">Progress</th>
                        <th scope="col">Overdue</th>
                        <th scope="col">Health</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.project_progress.map((p) => {
                        const pct = p.total_tasks ? Math.round((p.done_tasks / p.total_tasks) * 100) : 0;
                        const health = pct === 100 ? ["Complete", "pill-success"] : p.overdue_tasks > 0 ? ["At risk", "pill-danger"] : ["On track", "pill-info"];
                        return (
                          <tr key={p.id}>
                            <td><Link href={`/projects/${p.id}`} className="table-link">{p.name}</Link></td>
                            <td>
                              <div className="progress-cell">
                                <span className="progress"><i style={{ width: `${pct}%` }} /></span>
                                <small>{p.done_tasks}/{p.total_tasks}</small>
                              </div>
                            </td>
                            <td>{p.overdue_tasks}</td>
                            <td><span className={`pill pill-dot ${health[1]}`}>{health[0]}</span></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  {data.project_progress.length === 0 && <p className="empty-hint">No projects with tasks yet.</p>}
                </div>
              </section>

              <section className="panel">
                <div className="panel-head">
                  <h2 className="panel-title">Open work by person</h2>
                  <Link href="/team" className="panel-link no-print">Team</Link>
                </div>
                <ul className="load-list">
                  {data.workload.map((w) => (
                    <li key={w.id}>
                      <Avatar name={w.display_name} seed={w.id} size="sm" />
                      <span className="load-name">{w.display_name}</span>
                      <span className="load-bar"><i style={{ width: `${(w.open_tasks / maxLoad) * 100}%` }} /></span>
                      <b>{w.open_tasks}</b>
                    </li>
                  ))}
                </ul>
                {data.workload.length === 0 && <p className="empty-hint">No open tasks are assigned yet.</p>}
              </section>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
