-- When a person chose the workspace's name. NULL means the name was filled in
-- automatically when the account was made, so the app asks the owner to pick one.
ALTER TABLE workspaces ADD COLUMN IF NOT EXISTS name_chosen_at TIMESTAMPTZ;

-- Workspaces that already have a custom name count as named. The automatic
-- names all end in "'s workspace".
UPDATE workspaces
SET name_chosen_at = COALESCE(created_at, now())
WHERE name_chosen_at IS NULL AND name NOT LIKE '%''s workspace';
