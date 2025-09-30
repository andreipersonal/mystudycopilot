-- Recommended approach to fix search path issue
CREATE OR REPLACE FUNCTION public.is_trial_available(
    -- Add your function parameters here
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Set a strict, empty search path to prevent schema resolution surprises
    SET search_path = '';
    
    -- Example implementation (replace with your actual logic)
    RETURN EXISTS (
        SELECT 1 
        FROM public.your_table 
        WHERE some_condition
    );
END;
$$;

-- Recommended approach to fix search path issue
CREATE OR REPLACE FUNCTION public.is_trial_available(
    -- Add your function parameters here
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
BEGIN
    -- Set a strict, empty search path to prevent schema resolution surprises
    SET search_path = '';
    
    -- Example implementation (replace with your actual logic)
    RETURN EXISTS (
        SELECT 1 
        FROM public.users 
        WHERE some_condition
    );
END;
$$;