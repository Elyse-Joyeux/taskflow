"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRightLeft, ChevronLeft, ChevronRight, CirclePlus, Flag, type LucideIcon, Megaphone, MessageCircle, Pencil, Trash2, UserPlus } from "lucide-react";
import AppShell from "@/components/AppShell";
import { api, getToken } from "@/lib/api";

type ActivityEvent = {
  id: string;
  action: string;
  details: Record<string, unknown>;
  created_at: string;
  actor_name: string;
  task_id: string | null;
  task_title: string | null;
  project_id: string;
};

function actionLabel(action: string) {
  const map: Record<string, string> = {
    "task.created":          "created a task",
    "task.updated":          "updated a task",
    "task.status_changed":   "moved a task",
    "task.deleted":          "deleted a task",
    "task.commented":        "commented on",
    "task.attachment_added": "added an attachment to",
    "member.added":          "added a member",
    "member.removed":        "removed a member",
    "member.joined":         "joined the project",
    "member.role_changed":   "changed a member's role",
    "project.updated":       "updated the project",
    "project.archived":      "archived the project",
    "project.restored":      "restored the project",
    "milestone.created":     "created a milestone",
    "community.posted":      "posted in community",
  };
  return map[action] ?? action.replace(/\./g, " ").replace(/_/g, " ");
}

const ACTION_ICON: Record<string, LucideIcon> = {
  "task.created": CirclePlus,
  "task.updated": Pencil,
  "task.status_changed": ArrowRightLeft,
  "task.deleted": Trash2,
  "task.commented": MessageCircle,
  "member.added": UserPlus,
  "milestone.created": Flag,
  "community.posted": Megaphone,
};

export default function ProjectActivityPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [events, setEvents] = useState<ActivityEvent[]>([]);
  const [projectName, setProjectName] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const LIMIT = 40;

  useEffect(() => {
    if (!getToken()) { router.replace("/login"); return; }
    api<{ project: { name: string } }>(`/api/projects/${id}`)
      .then((d) => setProjectName(d.project.name))
      .catch(() => {});
  }, [id, router]);

  useEffect(() => {
    setLoading(true); setError("");
    api<{ activity: ActivityEvent[]; total: number; page: number }>(`/api/projects/${id}/activity?page=${page}&limit=${LIMIT}`)
      .then((d) => { setEvents(d.activity); setTotal(d.total); })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id, page]);

  const pages = Math.ceil(total / LIMIT);

  return (
    <AppShell>
      <div className="wrap" id="main">
        <div className="page-head">
          <div>
            <span className="page-crumb"><Link href={`/projects/${id}`}>{projectName}</Link> / Activity</span>
            <h1>Activity feed</h1>
            <p>Changes, comments and membership updates in this project.</p>
          </div>
          <Link className="button button-quiet" href={`/projects/${id}`}><ArrowLeft size={15} aria-hidden="true" /> Back to board</Link>
        </div>

        {error && <p className="auth-error" role="alert">{error}</p>}
        {loading && <p className="mut" style={{ textAlign: "center", padding: "20px" }}>Loading…</p>}

        <section className="settings-card">
          <div className="community-activity-list">
            {events.length === 0 && !loading && (
              <div className="empty-state" style={{ padding: "32px 0" }}>
                <h3>No activity yet</h3>
                <p>Changes to tasks and members will show up here.</p>
              </div>
            )}
            {events.map((ev) => {
              const Icon = ACTION_ICON[ev.action] ?? Pencil;
              return (
              <article className="community-activity activity-feed-item" key={ev.id}>
                <span className="activity-icon-circle"><Icon size={15} aria-hidden="true" /></span>
                <div className="activity-feed-content">
                  <p>
                    <b>{ev.actor_name || "Someone"}</b> {actionLabel(ev.action)}
                    {ev.task_title && (
                      <>
                        {" "}<Link href={`/projects/${id}?task=${ev.task_id}`} className="activity-task-link">{ev.task_title}</Link>
                      </>
                    )}
                  </p>
                  {ev.details && Object.keys(ev.details).length > 0 && Boolean(ev.details.title) && (
                    <small className="mut">"{String(ev.details.title)}"</small>
                  )}
                  <time className="activity-time">{new Date(ev.created_at).toLocaleString()}</time>
                </div>
              </article>
              );
            })}
          </div>

          {pages > 1 && (
            <div className="pagination-row">
              <button className="button button-quiet" disabled={page <= 1} onClick={() => setPage(p => p - 1)}><ChevronLeft size={15} aria-hidden="true" /> Previous</button>
              <span>Page {page} of {pages}</span>
              <button className="button button-quiet" disabled={page >= pages} onClick={() => setPage(p => p + 1)}>Next <ChevronRight size={15} aria-hidden="true" /></button>
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
