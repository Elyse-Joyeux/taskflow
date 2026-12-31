-- Auth hardening and richer member profiles

-- Bumped on password change/reset and "sign out everywhere"; tokens carry it and
-- are rejected once it no longer matches.
ALTER TABLE users ADD COLUMN IF NOT EXISTS token_version INT NOT NULL DEFAULT 0;

-- Per-account brute-force protection (in addition to per-IP rate limiting).
ALTER TABLE users ADD COLUMN IF NOT EXISTS failed_login_count INT NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN IF NOT EXISTS locked_until TIMESTAMPTZ;
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMPTZ;

-- Shown in team workload and member lists (e.g. "Product Manager").
ALTER TABLE users ADD COLUMN IF NOT EXISTS job_title TEXT NOT NULL DEFAULT '';

CREATE INDEX IF NOT EXISTS idx_activity_events_project_created ON activity_events(project_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_tasks_assignee_status ON tasks(assignee_id, status);
