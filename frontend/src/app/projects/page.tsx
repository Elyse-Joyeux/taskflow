"use client";

import Link from "next/link";
import { useEffect, useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { FolderKanban, Plus } from "lucide-react";
import AppShell from "@/components/AppShell";
import { api, getToken, getWorkspaceId } from "@/lib/api";

type Project = {
  id: string;
  name: string;
  description: string | null;
  due_date: string | null;
  task_count: number;
  done_count: number;
  overdue_count: number;
};

const shortDate = (value: string) =>
  new Date(value.slice(0, 10) + "T00:00:00").toLocaleDateString(undefined, { month: "short", day: "numeric" });

export default function Projects() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [list, setList] = useState<Project[]>([]);
  const [projectName, setProjectName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  const loadProjects = useCallback(() => {
    setLoading(true);
    api<Project[]>("/api/projects")
      .then((items) => {
        setList(items);
        setError("");
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!getToken()) {
      router.replace("/login");
      return;
    }
    loadProjects();
    window.addEventListener("workspace-changed", loadProjects);
    return () => window.removeEventListener("workspace-changed", loadProjects);
  }, [router, loadProjects]);

  async function create() {
    const trimmed = projectName.trim();
    if (!trimmed) {
      inputRef.current?.focus();
      return;
    }
    setError("");
    setCreating(true);
    try {
      const project = await api<Project>("/api/projects", {
        method: "POST",
        body: JSON.stringify({ name: trimmed, workspace_id: getWorkspaceId() }),
      });
      toast.success(`Created ${project.name}`);
      router.push("/projects/" + project.id);
    } catch (e) {
      const msg = (e as Error).message;
      setError(msg);
      toast.error(msg);
    } finally {
      setCreating(false);
    }
  }

  return (
    <AppShell>
      <div className="page" id="main">
        <div className="page-head">
          <div>
            <h1>Projects</h1>
            <p>
              {loading ? "Loading projects…" : `${list.length} ${list.length === 1 ? "project" : "projects"} in this workspace.`}
            </p>
          </div>
          <form
            className="project-create"
            onSubmit={(e) => {
              e.preventDefault();
              void create();
            }}
          >
            <input
              ref={inputRef}
              className="input"
              aria-label="Project name"
              placeholder="New project name"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              maxLength={80}
            />
            <button className="button button-primary" type="submit" disabled={creating}>
              <Plus size={16} aria-hidden="true" /> {creating ? "Creating…" : "New project"}
            </button>
          </form>
        </div>

        {error && <div className="auth-error" role="alert">{error}</div>}

        {loading && (
          <div className="project-grid">
            {[1, 2, 3].map((n) => <div key={n} className="skeleton project-skeleton" />)}
          </div>
        )}

        {!loading && list.length === 0 && (
          <section className="panel empty-panel">
            <FolderKanban size={28} aria-hidden="true" />
            <h2>No projects yet</h2>
            <p>Create one to start adding tasks and inviting people.</p>
            <button className="button button-primary button-sm" onClick={() => inputRef.current?.focus()}>
              <Plus size={15} aria-hidden="true" /> New project
            </button>
          </section>
        )}

        {!loading && list.length > 0 && (
          <div className="project-grid">
            {list.map((project) => {
              const pct = project.task_count ? Math.round((project.done_count / project.task_count) * 100) : 0;
              return (
                <Link key={project.id} href={`/projects/${project.id}`} className="panel project-card">
                  <h2>{project.name}</h2>
                  <p>{project.description?.trim() || "No description yet."}</p>
                  <div className="progress" aria-label={`${pct}% done`}><i style={{ width: `${pct}%` }} /></div>
                  <div className="project-card-meta">
                    <span>{project.done_count} of {project.task_count} done</span>
                    {project.overdue_count > 0 && <span className="pill pill-warning">{project.overdue_count} overdue</span>}
                    {project.due_date && <span className="project-due">Due {shortDate(project.due_date)}</span>}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
