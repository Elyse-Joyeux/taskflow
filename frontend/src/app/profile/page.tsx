"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AppShell from "@/components/AppShell";
import Avatar from "@/components/Avatar";
import { api, getToken } from "@/lib/api";

type Profile = {
  id: string;
  display_name: string;
  email: string;
  job_title?: string;
  created_at: string;
  last_login_at?: string | null;
};

const longDate = (value: string) =>
  new Date(value).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });

export default function ProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!getToken()) {
      router.replace("/login");
      return;
    }
    api<Profile>("/api/me")
      .then(setProfile)
      .catch((e) => setError(e.message));
  }, [router]);

  return (
    <AppShell>
      <div className="page">
        <div className="page-head">
          <div>
            <h1>Profile</h1>
            <p>How you appear to people in your workspaces.</p>
          </div>
          <Link className="button button-secondary" href="/settings">Edit in settings</Link>
        </div>

        {error && <p className="auth-error">{error}</p>}

        {profile && (
          <section className="panel profile-panel">
            <div className="profile-strip">
              <Avatar name={profile.display_name} seed={profile.id} size="lg" />
              <div>
                <b>{profile.display_name}</b>
                <small>{profile.job_title || "No job title set"}</small>
              </div>
            </div>
            <dl className="fact-list">
              <div><dt>Email</dt><dd>{profile.email}</dd></div>
              <div><dt>Member since</dt><dd>{longDate(profile.created_at)}</dd></div>
              <div><dt>Last sign-in</dt><dd>{profile.last_login_at ? longDate(profile.last_login_at) : "Not recorded"}</dd></div>
            </dl>
          </section>
        )}
      </div>
    </AppShell>
  );
}
