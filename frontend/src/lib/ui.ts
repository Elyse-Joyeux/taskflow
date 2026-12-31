export function initials(name: string | null | undefined) {
  const parts = String(name ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).replace(/^./, (c) => c.toUpperCase());
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

const AVATAR_TONES = ["blue", "teal", "violet", "amber", "rose", "slate"] as const;
export type AvatarTone = (typeof AVATAR_TONES)[number];

export function avatarTone(seed: string | null | undefined): AvatarTone {
  let hash = 0;
  for (const char of String(seed ?? "")) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return AVATAR_TONES[Math.abs(hash) % AVATAR_TONES.length];
}

export function firstName(name: string | null | undefined) {
  return String(name ?? "").trim().split(/\s+/)[0] || "there";
}

export function timeAgo(value: string) {
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000));
  if (seconds < 60) return "Just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
  return new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export type WorkloadState = "overloaded" | "pressure" | "balanced" | "on_track" | "available";

export function workloadState(open: number, overdue: number): WorkloadState {
  if (overdue >= 4 || open >= 15) return "overloaded";
  if (overdue >= 2 || open >= 10) return "pressure";
  if (open === 0) return "available";
  if (overdue === 0) return "on_track";
  return "balanced";
}

export const WORKLOAD_LABEL: Record<WorkloadState, string> = {
  overloaded: "Overloaded",
  pressure: "Under pressure",
  balanced: "Balanced",
  on_track: "On track",
  available: "Available",
};

export const ROLE_LABEL: Record<string, string> = {
  owner: "Owner",
  admin: "Admin",
  member: "Member",
  viewer: "Viewer",
};
