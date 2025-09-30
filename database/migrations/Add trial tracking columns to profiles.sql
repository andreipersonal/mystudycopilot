-- Add the 'trial_activated_once' column if it doesn't already exist
-- This column will track if a user has ever activated a free trial.
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS trial_activated_once BOOLEAN DEFAULT FALSE NOT NULL;

-- Add a comment to describe the 'trial_activated_once' column
COMMENT ON COLUMN public.profiles.trial_activated_once IS 'Tracks if the user has activated their one-time free trial. Defaults to FALSE.';

-- Ensure the 'trial_ends_at' column exists if it doesn't already
-- This column stores the expiration date and time of an active trial.
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS trial_ends_at TIMESTAMPTZ;

-- Add a comment to describe the 'trial_ends_at' column
COMMENT ON COLUMN public.profiles.trial_ends_at IS 'Timestamp indicating when the user''s free trial period ends. NULL if no active trial or trial never activated.';

-- Optional: If you want to ensure existing users who might have had a trial before this system
-- (and for whom you have a trial_ends_at date that has passed) are marked as having used a trial,
-- you could run an update statement. This is highly dependent on your existing data.
-- Example (USE WITH CAUTION AND TEST FIRST):
-- UPDATE public.profiles
-- SET trial_activated_once = TRUE
-- WHERE trial_ends_at IS NOT NULL AND trial_ends_at < NOW();