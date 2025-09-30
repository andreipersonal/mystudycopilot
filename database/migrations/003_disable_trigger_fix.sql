-- =====================================================
-- StudyCopilot Database Migration: Disable Trigger Fix
-- This migration disables the automatic trigger to prevent conflicts
-- with manual profile creation in the application
-- =====================================================

-- Drop the trigger if it exists to prevent database update conflicts
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- The handle_new_user function is kept for potential future use
-- but the trigger is disabled to allow manual profile creation
-- in the AuthContext with better error handling

-- =====================================================
-- Migration Complete
-- =====================================================

-- This migration resolves the "Database error updating user" issue by:
-- 1. Removing the automatic trigger that was causing conflicts
-- 2. Allowing the application to handle profile creation manually
-- 3. Providing better error handling and fallback mechanisms

-- Note: Profile creation is now handled in src/contexts/AuthContext.tsx
-- with comprehensive error handling and retry logic