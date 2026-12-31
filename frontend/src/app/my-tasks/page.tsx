"use client";

import { useEffect, useState, type MouseEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AppShell from "@/components/AppShell";
import { Check, ChevronRight, ListChecks } from "lucide-react";
import { toast } from "sonner";
import { api, getToken } from "@/lib/api";
import { WORKFLOW, type Priority, type Status, type Task } from "@/lib/types";

type AssignedTask = Task & { project_name: string };

const statusText: Record<Status, string> = {
  backlog: "Backlog",
  todo: "To do",
  in_progress: "In progress",
  in_review: "In review",
  blocked: "Blocked",
  done: "Done",
};

export default function MyTasksPage() {
  const router = useRouter();
  const [tasks, setTasks] = useState<AssignedTask[]>([]);
  const [filter, setFilter] = useState<"all" | Status>("all");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!getToken()) {
      router.replace("/login");
      return;
    }
    api<AssignedTask[]>("/api/my-tasks")
      .then(setTasks)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [router]);

  async function completeTask(task: AssignedTask, event: MouseEvent) {
    event.stopPropagation();
    const allowed = task.allowed_statuses ?? WORKFLOW[task.status] ?? [];
    const next: Status = task.status === "done" ? "in_review" : "done";
    if (task.status !== "done" && !allowed.includes("done")) {
      toast.error("This task can’t move to Done from its current status.");
      return;
    }
    if (task.status === "done" && !allowed.includes("in_review")) {
      toast.error("Done tasks can only move back to In review.");
      return;
    }
    const previous = task.status;
    setTasks((items) => items.map((item) => (item.id === task.id ? { ...item, status: next } : item)));
    try {
      const updated = await api<AssignedTask>(`/api/tasks/${task.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: next }),
      });
      setTasks((items) => items.map((item) => (item.id === task.id ? { ...item, ...updated } : item)));
      toast.success(next === "done" ? "Marked complete" : "Reopened task");
    } catch (reason) {
      setTasks((items) => items.map((item) => (item.id === task.id ? { ...item, status: previous } : item)));
      toast.error((reason as Error).message);
    }
  }

  const visible = tasks.filter((t) => filter === "all" || t.status === filter);

  return (
    <AppShell>
      <div className="wrap mytasks-wrap">
        <div className="page-head">
          <div>
            <h1>My tasks</h1>
            <p>Tasks assigned to you in this workspace.</p>
          </div>
        </div>

        <div className="task-filter-bar">
          {(
            [
              "all",
              "backlog",
              "todo",
              "in_progress",
              "in_review",
              "blocked",
              "done",
            ] as const
          ).map((value) => (
            <button
              key={value}
              className={filter === value ? "active" : ""}
              onClick={() => setFilter(value)}
            >
              {value === "all" ? "All tasks" : statusText[value]}
              <span>
                {value === "all"
                  ? tasks.length
                  : tasks.filter((t) => t.status === value).length}
              </span>
            </button>
          ))}
        </div>

        {error && <p className="auth-error">{error}</p>}
        {loading && <p className="mut" role="status">Loading your tasks…</p>}

        <div className="assigned-task-list">
          {visible.map((task) => (
            <article
              className="assigned-task"
              key={task.id}
              onClick={() => router.push(`/projects/${task.project_id}?task=${task.id}`)}
            >
              <button
                type="button"
                className={`status-check status-${task.status}`}
                aria-label={task.status === "done" ? `Reopen ${task.title}` : `Complete ${task.title}`}
                onClick={(event) => void completeTask(task, event)}
              >
                {task.status === "done" && <Check size={14} strokeWidth={3} aria-hidden="true" />}
              </button>
              <div className="assigned-task-main">
                <span className="assigned-project">{task.project_name}</span>
                <b>{task.title}</b>
                {task.description && <p>{task.description}</p>}
              </div>
              <span
                className={`priority-badge priority-${(task.priority ?? "medium") as Priority}`}
              >
                {task.priority ?? "medium"}
              </span>
              <span className="task-status-label">{statusText[task.status]}</span>
              <span className="due-badge">
                {task.due_date
                  ? `Due ${new Date(`${task.due_date.slice(0, 10)}T00:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric" })}`
                  : "No due date"}
              </span>
              <ChevronRight className="assigned-arrow" size={16} aria-hidden="true" />
            </article>
          ))}
        </div>

        {visible.length === 0 && !error && !loading && (
          <section className="panel empty-panel">
            <ListChecks size={28} aria-hidden="true" />
            <h2>{filter === "all" ? "Nothing assigned to you" : "No tasks with this status"}</h2>
            <p>Tasks assigned to you in any project show up here.</p>
            <Link className="button button-secondary button-sm" href="/projects">Go to projects</Link>
          </section>
        )}
      </div>
    </AppShell>
  );
}
