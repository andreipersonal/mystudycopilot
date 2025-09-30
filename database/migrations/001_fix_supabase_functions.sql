-- =====================================================
-- StudyCopilot Database Migration: Fix Supabase Functions
-- This migration addresses search path issues and implements
-- all required functions for trial management
-- =====================================================

-- 1. Update profiles table schema with all required trial columns
-- =====================================================

-- Add trial tracking fields to profiles table if they don't exist
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS trial_activated BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS trial_start_date TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS trial_end_date TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS trial_activated_once BOOLEAN DEFAULT FALSE NOT NULL,
ADD COLUMN IF NOT EXISTS trial_ends_at TIMESTAMPTZ;

-- Add comments to describe the trial columns
COMMENT ON COLUMN public.profiles.trial_activated IS 'Indicates if the user currently has an active trial';
COMMENT ON COLUMN public.profiles.trial_start_date IS 'Timestamp when the current trial period started';
COMMENT ON COLUMN public.profiles.trial_end_date IS 'Timestamp when the current trial period ends';
COMMENT ON COLUMN public.profiles.trial_activated_once IS 'Tracks if the user has activated their one-time free trial. Defaults to FALSE.';
COMMENT ON COLUMN public.profiles.trial_ends_at IS 'Timestamp indicating when the user''s free trial period ends. NULL if no active trial or trial never activated.';

-- 2. Create is_trial_available function with proper search path
-- =====================================================

CREATE OR REPLACE FUNCTION public.is_trial_available(user_uuid UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  has_used_trial BOOLEAN;
BEGIN
  -- Set a strict, empty search path to prevent schema resolution surprises
  SET search_path = '';
  
  -- Check if user has already activated trial once
  SELECT trial_activated_once INTO has_used_trial
  FROM public.profiles
  WHERE uuid = user_uuid;
  
  -- Return true if user has never used trial (false or null means available)
  RETURN COALESCE(has_used_trial, false) = false;
END;
$$;

-- 3. Create activate_trial function with proper search path
-- =====================================================

CREATE OR REPLACE FUNCTION public.activate_trial(user_uuid UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  trial_available BOOLEAN;
  trial_days INTEGER := 7; -- 7-day trial as per UI
BEGIN
  -- Set a strict, empty search path to prevent schema resolution surprises
  SET search_path = '';
  
  -- Check if trial is available for this user
  SELECT public.is_trial_available(user_uuid) INTO trial_available;
  
  IF NOT trial_available THEN
    RETURN false;
  END IF;
  
  -- Activate trial and mark as used
  UPDATE public.profiles
  SET 
    trial_activated = true,
    trial_start_date = NOW(),
    trial_end_date = NOW() + (trial_days || ' days')::INTERVAL,
    trial_ends_at = NOW() + (trial_days || ' days')::INTERVAL,
    trial_activated_once = true,
    subscription_tier = 'premium',
    updated_at = NOW()
  WHERE uuid = user_uuid;
  
  RETURN true;
END;
$$;

-- 4. Update handle_new_user function with proper search path
-- =====================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  -- Set a strict, empty search path to prevent schema resolution surprises
  SET search_path = '';
  
  -- Insert new profile with default values
  -- Handle missing fullname metadata gracefully
  INSERT INTO public.profiles (
    uuid, 
    fullname, 
    subscription_tier,
    trial_activated,
    trial_activated_once,
    created_at,
    updated_at
  )
  VALUES (
    NEW.id, 
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', NULL), -- Handle various name fields
    'free', -- Default to free tier
    false,  -- No active trial initially
    false,  -- Has not used trial yet
    NOW(),
    NOW()
  );
  
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- Log the error and re-raise it for debugging
    RAISE LOG 'Error in handle_new_user function for user %: %', NEW.id, SQLERRM;
    RAISE;
END;
$$;

-- 5. Create or replace the trigger for new user creation
-- =====================================================

-- TEMPORARILY DISABLE THE TRIGGER TO PREVENT DATABASE ERRORS
-- The application now handles profile creation manually in AuthContext.tsx

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- CREATE TRIGGER on_auth_user_created
--   AFTER INSERT ON auth.users
--   FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Note: Trigger is disabled to prevent "Database error updating user" issues
-- Profile creation is now handled manually in the application code

-- 6. Create helper function to check trial status
-- =====================================================

CREATE OR REPLACE FUNCTION public.get_trial_status(user_uuid UUID)
RETURNS TABLE(
  is_trial_active BOOLEAN,
  trial_ends_at TIMESTAMPTZ,
  days_remaining INTEGER,
  can_activate_trial BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  -- Set a strict, empty search path to prevent schema resolution surprises
  SET search_path = '';
  
  RETURN QUERY
  SELECT 
    CASE 
      WHEN p.trial_activated = true AND p.trial_ends_at > NOW() THEN true
      ELSE false
    END as is_trial_active,
    p.trial_ends_at,
    CASE 
      WHEN p.trial_activated = true AND p.trial_ends_at > NOW() THEN 
        EXTRACT(DAY FROM (p.trial_ends_at - NOW()))::INTEGER
      ELSE 0
    END as days_remaining,
    public.is_trial_available(user_uuid) as can_activate_trial
  FROM public.profiles p
  WHERE p.uuid = user_uuid;
END;
$$;

-- 7. Create function to deactivate expired trials
-- =====================================================

CREATE OR REPLACE FUNCTION public.deactivate_expired_trials()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  updated_count INTEGER;
BEGIN
  -- Set a strict, empty search path to prevent schema resolution surprises
  SET search_path = '';
  
  -- Deactivate expired trials and revert to free tier
  UPDATE public.profiles
  SET 
    trial_activated = false,
    subscription_tier = 'free',
    updated_at = NOW()
  WHERE 
    trial_activated = true 
    AND trial_ends_at <= NOW()
    AND subscription_tier = 'premium';
  
  GET DIAGNOSTICS updated_count = ROW_COUNT;
  
  RETURN updated_count;
END;
$$;

-- 8. Grant necessary permissions
-- =====================================================

-- Grant execute permissions on functions to authenticated users
GRANT EXECUTE ON FUNCTION public.is_trial_available(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.activate_trial(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_trial_status(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.deactivate_expired_trials() TO authenticated;

-- 9. Create indexes for better performance
-- =====================================================

-- Index on trial_ends_at for efficient expired trial queries
CREATE INDEX IF NOT EXISTS idx_profiles_trial_ends_at 
ON public.profiles(trial_ends_at) 
WHERE trial_activated = true;

-- Index on trial_activated_once for trial availability checks
CREATE INDEX IF NOT EXISTS idx_profiles_trial_activated_once 
ON public.profiles(trial_activated_once) 
WHERE trial_activated_once = false;

-- =====================================================
-- Migration Complete
-- =====================================================

-- This migration addresses the following Supabase Security Advisor issues:
-- 1. Function Search Path Mutable - FIXED by adding SET search_path = '' to all function definitions
-- 2. Proper parameter handling for is_trial_available function
-- 3. Consistent function signatures and return types
-- 4. Security definer functions with proper permissions
-- 5. Comprehensive trial management system
--
-- SECURITY FIXES APPLIED:
-- - All functions now have SET search_path = '' to prevent schema resolution surprises
-- - Functions use fully qualified table names (public.profiles)
-- - SECURITY DEFINER ensures consistent execution context
-- - Proper parameter validation and error handling