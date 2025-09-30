# Database Migration Guide: Fixing AuthApiError

## Problem Summary

The `AuthApiError: Database error updating user` occurs due to:

1. **Multiple conflicting trigger definitions** across different migration files
2. **Missing error handling** in the `handle_new_user` function
3. **Schema inconsistencies** between different migration files
4. **Metadata extraction failures** when `full_name` is not provided during registration

## Root Cause Analysis

### Conflicting Migration Files
- `User Profiles Management.sql` - Original basic trigger
- `001_fix_supabase_functions.sql` - Enhanced trigger (currently disabled)
- Multiple trial management files adding columns inconsistently

### Trigger Function Issues
- No error handling for missing metadata
- No duplicate insert protection
- Inconsistent search path handling
- Foreign key constraint violations

## Solution: Comprehensive Migration

The `002_comprehensive_database_fix.sql` file provides a complete solution that:

### 1. Consolidates Schema Definitions
- Ensures all required columns exist
- Handles both new and existing installations
- Provides consistent data types and constraints

### 2. Fixes Trigger Conflicts
- Drops all existing conflicting triggers
- Creates a single, robust trigger function
- Includes comprehensive error handling

### 3. Adds Safety Mechanisms
- Duplicate insert protection
- Multiple metadata extraction fallbacks
- Detailed logging for debugging
- Graceful error recovery

## Implementation Steps

### Step 1: Backup Your Database
```sql
-- Create a backup before running the migration
pg_dump your_database > backup_before_migration.sql
```

### Step 2: Run the Migration
1. Open Supabase SQL Editor
2. Copy the entire contents of `002_comprehensive_database_fix.sql`
3. Execute the migration

### Step 3: Verify the Migration
```sql
-- Check that the profiles table has all required columns
SELECT column_name, data_type, is_nullable, column_default 
FROM information_schema.columns 
WHERE table_schema = 'public' AND table_name = 'profiles'
ORDER BY ordinal_position;

-- Verify the trigger exists
SELECT trigger_name, event_manipulation, action_statement 
FROM information_schema.triggers 
WHERE trigger_schema = 'public' AND event_object_table = 'users';

-- Test the handle_new_user function
SELECT proname, prosrc FROM pg_proc WHERE proname = 'handle_new_user';
```

### Step 4: Test Registration Flow
1. Try registering a new user through your application
2. Check the logs for any errors
3. Verify the profile was created in the `profiles` table

## Migration Features

### Robust Error Handling
- Catches and logs all database errors
- Prevents auth process from failing due to profile creation issues
- Provides detailed error messages for debugging

### Flexible Metadata Extraction
```sql
-- Tries multiple metadata fields in order:
user_fullname := COALESCE(
  NEW.raw_user_meta_data->>'full_name',
  NEW.raw_user_meta_data->>'fullname', 
  NEW.raw_user_meta_data->>'name',
  NEW.raw_user_meta_data->>'display_name',
  NULL
);
```

### Duplicate Protection
- Checks if profile already exists before inserting
- Handles unique constraint violations gracefully
- Logs duplicate attempts without failing

### Manual Profile Creation
- Provides `create_user_profile()` function for manual profile creation
- Used by the application as a fallback mechanism
- Ensures profiles are created even if triggers fail

## Troubleshooting

### If Migration Fails
1. Check PostgreSQL logs for specific error messages
2. Verify you have sufficient permissions
3. Ensure no active connections are blocking schema changes

### If Registration Still Fails
1. Check if the trigger is enabled:
   ```sql
   SELECT * FROM information_schema.triggers 
   WHERE trigger_name = 'on_auth_user_created';
   ```

2. Temporarily disable the trigger:
   ```sql
   DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
   ```

3. Use manual profile creation in your application code

### Common Issues
- **Permission denied**: Ensure you're running as a superuser or database owner
- **Column already exists**: The migration handles this with `IF NOT EXISTS` clauses
- **Foreign key violations**: Check that the `auth.users` table exists and is accessible

## Rollback Plan

If you need to rollback the migration:

```sql
-- 1. Drop the new trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- 2. Drop the new function
DROP FUNCTION IF EXISTS public.handle_new_user();

-- 3. Restore from backup
-- psql your_database < backup_before_migration.sql
```

## Post-Migration Verification

### 1. Test User Registration
- Register a new user through your application
- Verify no `AuthApiError` occurs
- Check that a profile is created in the `profiles` table

### 2. Check Existing Users
```sql
-- Verify existing users have profiles
SELECT u.id, u.email, p.uuid, p.fullname, p.subscription_tier
FROM auth.users u
LEFT JOIN public.profiles p ON u.id = p.uuid
WHERE p.uuid IS NULL;
```

### 3. Test Trial Functions
```sql
-- Test trial availability check
SELECT public.is_trial_available('user-uuid-here');

-- Test trial activation
SELECT public.activate_trial('user-uuid-here');

-- Test trial status
SELECT * FROM public.get_trial_status('user-uuid-here');
```

## Support

If you continue to experience issues after running this migration:

1. Check the PostgreSQL logs for detailed error messages
2. Verify all required permissions are granted
3. Test the individual functions manually
4. Consider using the manual profile creation approach as a permanent solution

The migration is designed to be idempotent - you can run it multiple times safely.