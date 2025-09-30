-- Add trial tracking fields to profiles table
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS trial_activated BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS trial_start_date TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS trial_end_date TIMESTAMP WITH TIME ZONE;

-- Create function to check if trial is available
CREATE OR REPLACE FUNCTION is_trial_available(user_uuid UUID) 
RETURNS BOOLEAN AS $$
DECLARE
  has_used_trial BOOLEAN;
BEGIN
  SELECT trial_activated INTO has_used_trial 
  FROM profiles 
  WHERE uuid = user_uuid;
  
  RETURN COALESCE(has_used_trial, false) = false;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create API to activate trial
CREATE OR REPLACE FUNCTION activate_trial(user_uuid UUID) 
RETURNS BOOLEAN AS $$
DECLARE
  trial_available BOOLEAN;
  trial_days INTEGER := 3; -- 3-day trial
BEGIN
  -- Check if trial is available
  SELECT is_trial_available(user_uuid) INTO trial_available;
  
  IF NOT trial_available THEN
    RETURN false;
  END IF;
  
  -- Activate trial
  UPDATE profiles 
  SET 
    trial_activated = true,
    trial_start_date = NOW(),
    trial_end_date = NOW() + (trial_days || ' days')::INTERVAL,
    subscription_tier = 'ultimate'
  WHERE uuid = user_uuid;
  
  RETURN true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;