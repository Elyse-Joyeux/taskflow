-- When the person confirmed they meet the minimum age in the Terms of Service.
-- Only the fact that they passed is kept; the date of birth itself is not stored.
ALTER TABLE users ADD COLUMN IF NOT EXISTS age_confirmed_at TIMESTAMPTZ;
