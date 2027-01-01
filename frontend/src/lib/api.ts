import { PUBLIC_PATHS as PUBLIC_ROUTES } from "./routes";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export type SessionUser = { id: string; name: string; email?: string; job_title?: string };
export type AuthResult = {
  token: string;
  expires_in?: number;
  user: SessionUser;
  workspace?: { id: string; name: string } | null;
  // True until the person has named their workspace (see /onboarding/workspace).
  needs_workspace_name?: boolean;
};

export const WORKSPACE_NAMING_PATH = "/onboarding/workspace";

// The naming step, coming back to `next` afterwards.
export function workspaceNamingUrl(next?: string | null) {
  const safe = safeNextPath(next, "");
  return safe ? `${WORKSPACE_NAMING_PATH}?next=${encodeURIComponent(safe)}` : WORKSPACE_NAMING_PATH;
}

// Lets the sidebar, switcher and pages show a new workspace name at once.
export function announceWorkspaceName(id: string, name: string) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("workspace-renamed", { detail: { id, name } }));
}

export function getToken() {
  return typeof window === "undefined" ? null : localStorage.getItem("t");
}

export function getName() {
  return typeof window === "undefined" ? null : localStorage.getItem("name");
}

export function getEmail() {
  return typeof window === "undefined" ? null : localStorage.getItem("email");
}

export function getWorkspaceId() {
  return typeof window === "undefined" ? null : localStorage.getItem("wid");
}

export function setWorkspaceId(id: string) {
  if (typeof window === "undefined") return;
  localStorage.setItem("wid", id);
  window.dispatchEvent(new CustomEvent("workspace-changed", { detail: id }));
}

// The cookie is only a hint for proxy.ts. The API still checks the token on every request.
export function saveSession(result: AuthResult) {
  localStorage.setItem("t", result.token);
  localStorage.setItem("name", result.user.name);
  localStorage.setItem("uid", result.user.id);
  if (result.user.email) localStorage.setItem("email", result.user.email);
  const maxAge = result.expires_in ?? 12 * 60 * 60;
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `bw_session=1; path=/; max-age=${maxAge}; SameSite=Lax${secure}`;
  if (result.workspace?.id) setWorkspaceId(result.workspace.id);
}

export function updateStoredProfile(profile: { display_name?: string; email?: string; token?: string }) {
  if (profile.display_name) localStorage.setItem("name", profile.display_name);
  if (profile.email) localStorage.setItem("email", profile.email);
  if (profile.token) localStorage.setItem("t", profile.token);
  window.dispatchEvent(new Event("profile-changed"));
}

export function clearSession() {
  if (typeof window === "undefined") return;
  for (const key of ["t", "name", "uid", "wid", "email"]) localStorage.removeItem(key);
  // Clear the session cookie used by the route proxy
  document.cookie = "bw_session=; path=/; max-age=0; SameSite=Lax";
}

// Only allow paths on this site, so ?next= can't send someone elsewhere.
// Browsers drop tabs and newlines and read "\" as "/", so "/\t/evil.com"
// would become "//evil.com". Resolving the path and comparing origins catches
// those tricks.
export function safeNextPath(value: string | null | undefined, fallback = "/dashboard") {
  if (!value || !value.startsWith("/") || /[\u0000-\u001f\u007f\\]/.test(value)) return fallback;
  const base = "https://braidwork.invalid";
  try {
    const url = new URL(value, base);
    if (url.origin !== base) return fallback;
    return url.pathname + url.search + url.hash;
  } catch {
    return fallback;
  }
}

function handleExpiredSession() {
  clearSession();
  const { pathname, search } = window.location;
  if (PUBLIC_ROUTES.includes(pathname)) return;
  const next = encodeURIComponent(pathname + search);
  window.location.assign(`/login?expired=1&next=${next}`);
}

export async function api<T = unknown>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set("Content-Type", "application/json");
  const token = getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const workspaceId = getWorkspaceId();
  if (workspaceId) headers.set("X-Workspace-Id", workspaceId);

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, { ...options, headers });
  } catch {
    throw new Error(
      `Can’t reach Braidwork’s API at ${API_URL}. Make sure the backend is running and try again.`,
    );
  }
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    // A rejected token means the session expired or was revoked elsewhere.
    if (response.status === 401 && token && typeof window !== "undefined") handleExpiredSession();
    const body = data && typeof data === "object" ? (data as Record<string, unknown>) : {};
    const message =
      "error" in body
        ? String(body.error)
        : `Request failed (${response.status}${response.statusText ? ` ${response.statusText}` : ""})`;
    throw new ApiError(message, response.status, typeof body.code === "string" ? body.code : undefined, body);
  }
  return data as T;
}

// Thrown by api() for any non-2xx response. `code` is set when the server
// names the reason (for example "under_age").
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
    readonly body: Record<string, unknown> = {},
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export async function downloadFile(path: string, filename: string) {
  const headers = new Headers();
  const token = getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(`${API_URL}${path}`, { headers });
  if (!response.ok) throw new Error(`Download failed (${response.status})`);
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
