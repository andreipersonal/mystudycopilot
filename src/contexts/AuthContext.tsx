'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { createClient } from '../lib/supabase/client'; // Use relative path
import type { AuthChangeEvent, Session, User, AuthError } from '@supabase/supabase-js';
import { SubscriptionTier } from '../types/auth'; // Use relative path
import type { Database } from '../types/supabase';

// Define error interface for consistent error handling
interface AppError {
  message: string;
  code?: string;
  details?: string;
}

// Define the structure for the user object in the context
interface AppUser {
  id: string;
  email?: string;
  email_confirmed_at?: string | null; // For verification check
  fullname?: string | null; // Re-added from profile
  subscription_tier?: SubscriptionTier | null; // Re-added from profile
  trial_ends_at?: string | null; // From profile
  created_at?: string | null; // From profile (or auth.users)
  updated_at?: string | null; // From profile (or auth.users)
}

interface AuthContextType {
  user: AppUser | null;
  isLoading: boolean;
  isAuthenticated: boolean; // User is logged in (session exists)
  isVerified: boolean; // User is logged in AND email is verified
  loginWithPassword: (data: { email: string; password: string }) => Promise<{ success: boolean; error?: string }>;
  loginWithProvider: (provider: 'google' /* | 'facebook' */) => Promise<{ success: boolean; error?: string }>;
  register: (data: { email: string; password: string }) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<{ success: boolean; error?: string }>;
  resendVerificationEmail: () => Promise<{ success: boolean; error?: string }>;
  updateSubscription: (subscriptionType: SubscriptionTier) => Promise<{ success: boolean; error?: string }>;
  refreshAuthStatus: () => Promise<void>; // Add the new function signature
  changePassword: (currentPassword: string, newPassword: string) => Promise<{ success: boolean; error?: string }>;
  enable2FA: () => Promise<{ success: boolean; error?: string; qrCode?: string }>;
  // Trial management functions
  isTrialAvailable: () => Promise<{ success: boolean; available?: boolean; error?: string }>;
  activateTrial: () => Promise<{ success: boolean; error?: string }>;
  getTrialStatus: () => Promise<{ success: boolean; data?: { isActive: boolean; expiresAt?: string; daysRemaining?: number; trial_active: boolean; trial_end_date?: string; remaining_days?: number; subscription_tier?: string }; error?: string }>;
  deactivateExpiredTrials: () => Promise<{ success: boolean; error?: string }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const supabase = createClient();
  const [user, setUser] = useState<AppUser | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  // console.log("AuthProvider: Initializing...");

  // Helper function to handle errors consistently
  const handleError = (error: unknown): string => {
    if (error instanceof Error) {
      return error.message;
    }
    if (typeof error === 'object' && error !== null && 'message' in error) {
      return String((error as { message: unknown }).message);
    }
    return String(error);
  };

  // Re-enabled fetchUserProfile with more fields
  const fetchUserProfile = useCallback(async (authUser: User): Promise<AppUser | null> => {
    console.log("AuthProvider: Fetching profile for user:", authUser.id);
    try {
      // Ensure column names match your DB: 'uuid', 'fullname', 'subscription_tier'
      const { data: profile, error } = await supabase
        .from('profiles')
        .select('uuid, fullname, subscription_tier, trial_ends_at, created_at, updated_at') // Added fields
        .eq('uuid', authUser.id) // Use correct PK column name
        .single();

      if (error && error.code !== 'PGRST116') { // Ignore 'not found' error
        console.error('AuthProvider: Error fetching user profile:', error.message);
      }

      console.log("AuthProvider: Profile data fetched:", profile);
      
      // Type assertion to help TypeScript understand the profile structure
      const typedProfile = profile as Database['public']['Tables']['profiles']['Row'] | null;
      
      // Construct AppUser from auth data and profile data (if found)
      return {
        id: authUser.id,
        email: authUser.email,
        email_confirmed_at: authUser.email_confirmed_at || null,
        fullname: typedProfile?.fullname || null, // Use profile name if exists
        subscription_tier: (typedProfile?.subscription_tier as SubscriptionTier) || null, // Don't default
        trial_ends_at: typedProfile?.trial_ends_at || null,
        created_at: typedProfile?.created_at || authUser.created_at || null,
        updated_at: typedProfile?.updated_at || authUser.updated_at || null,
      };

    } catch (err) {
      console.error('AuthProvider: Unexpected error fetching profile:', err);
      // Fallback to basic auth user info
       return {
            id: authUser.id,
            email: authUser.email,
            email_confirmed_at: authUser.email_confirmed_at || null,
            // Set profile fields null on error
            fullname: null,
            subscription_tier: null,
            trial_ends_at: null,
            created_at: authUser.created_at || null,
            updated_at: authUser.updated_at || null,
        };
    }
    // isLoading is handled by the listener effect
  }, [supabase]);

  // Function to manually refresh auth status
  const refreshAuthStatus = useCallback(async () => {
    console.log("AuthProvider: Manually refreshing auth status...");
    setIsLoading(true);
    try {
      const { data: { user: authUser }, error } = await supabase.auth.getUser();
      if (error) {
        console.error("AuthProvider: Error getting user during refresh:", error);
        setUser(null);
      } else if (authUser) {
        console.log("AuthProvider: User found during refresh, fetching profile...");
        const appUser = await fetchUserProfile(authUser);
        setUser(appUser);
        console.log("AuthProvider: Manual refresh complete, user state updated:", appUser);
      } else {
        console.log("AuthProvider: No user found during refresh.");
        setUser(null);
      }
    } catch (err) {
      console.error("AuthProvider: Unexpected error during manual refresh:", err);
      setUser(null);
    } finally {
      setIsLoading(false);
      console.log("AuthProvider: Manual refresh finished, isLoading set to false.");
    }
  }, [supabase, fetchUserProfile]);

  // Listen to Supabase auth state changes and perform initial check
  useEffect(() => {
    let isMounted = true;
    console.log("AuthProvider: Initializing auth state check and listener setup.");
    setIsLoading(true); // Start loading

    let isInitialCheckComplete = false;
    let authStateChangeTimeout: NodeJS.Timeout | null = null;

    // Define the listener function separately
    const handleAuthStateChange = async (event: AuthChangeEvent, session: Session | null) => {
      if (!isMounted) return;
      
      // Skip handling if initial check hasn't completed to prevent race conditions
      if (!isInitialCheckComplete && event === 'INITIAL_SESSION') {
        return;
      }

      // Prevent multiple simultaneous auth state changes
      if (isLoading && event !== 'SIGNED_OUT') {
        return;
      }
      
      let finalUser: AppUser | null = null;

      try {
        if (session?.user) {
          // Fetch profile on relevant events that indicate a user is present or updated
          if (['SIGNED_IN', 'USER_UPDATED', 'TOKEN_REFRESHED'].includes(event)) {
            setIsLoading(true); // Set loading for profile fetch
            finalUser = await fetchUserProfile(session.user);
          } else if (event === 'SIGNED_OUT') {
             finalUser = null;
          } else {
             // For other events, re-use existing user state if ID matches
             if (user && user.id === session.user.id) {
                 finalUser = user;
             } else {
                 setIsLoading(true);
                 finalUser = await fetchUserProfile(session.user);
             }
          }
        } else {
          // Handle cases where session becomes null (e.g., explicit SIGNED_OUT)
          finalUser = null;
        }
        if (isMounted) {
          setUser(finalUser);
        }
      } catch (error) {
        console.error("AuthProvider: Error inside onAuthStateChange handler:", error);
        if (isMounted) {
          setUser(null); // Reset user on error
        }
      } finally {
        // Only set loading to false if we set it to true in this function
        if (isMounted && (['SIGNED_IN', 'USER_UPDATED', 'TOKEN_REFRESHED'].includes(event) || 
            (session?.user && (!user || user.id !== session.user.id)))) {
          setIsLoading(false);
        }
      }
    };

    // Subscribe to auth changes with debouncing
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!isMounted) return;
      
      // Clear any pending auth state change handling
      if (authStateChangeTimeout) {
        clearTimeout(authStateChangeTimeout);
      }
      
      // Debounce auth state changes to prevent rapid successive calls
      authStateChangeTimeout = setTimeout(() => {
        if (isMounted) {
          handleAuthStateChange(event, session);
        }
      }, 100);
    });

    // Perform initial check immediately to set the initial state
    const performInitialCheck = async () => {
      console.log("AuthProvider: Performing initial session check...");
      try {
        if (!isMounted) return;
        
        // Use getSession() which checks local storage first, faster than getUser()
        const { data: { session }, error } = await supabase.auth.getSession();
        
        if (!isMounted) return;
        
        if (error) {
          console.error("AuthProvider: Error getting initial session:", error);
          setUser(null);
        } else if (session?.user) {
          console.log("AuthProvider: Initial session found, fetching profile...");
          const appUser = await fetchUserProfile(session.user);
          if (isMounted) {
            setUser(appUser);
            console.log("AuthProvider: Initial check complete, user state updated:", appUser);
          }
        } else {
          console.log("AuthProvider: No initial session found.");
          setUser(null);
        }
      } catch (err) {
        if (isMounted) {
          console.error("AuthProvider: Unexpected error during initial check:", err);
          setUser(null);
        }
      } finally {
        // Crucially, set loading false *after* the initial check completes
        if (isMounted) {
          setIsLoading(false);
          isInitialCheckComplete = true;
          console.log("AuthProvider: Initial check finished, isLoading set to false.");
        }
      }
    };

    performInitialCheck(); // Run the initial check

    // Cleanup listener on unmount
    return () => {
      isMounted = false;
      console.log("AuthProvider: Cleaning up auth state listener.");
      if (authStateChangeTimeout) {
        clearTimeout(authStateChangeTimeout);
      }
      subscription?.unsubscribe();
    };
  // Only include supabase in dependencies - fetchUserProfile is stable via useCallback
  }, [supabase]);

  // --- Auth Functions ---
  const loginWithPassword = async (data: { email: string; password: string }) => {
    try {
      console.log("AuthProvider: Attempting password login for:", data.email);
      const { data: authData, error } = await supabase.auth.signInWithPassword({
        email: data.email,
        password: data.password,
      });
      if (error) throw error;
      
      // Wait for the user state to be updated after successful login
      if (authData.user) {
        console.log("AuthProvider: Password login successful, updating user state...");
        const appUser = await fetchUserProfile(authData.user);
        setUser(appUser);
        console.log("AuthProvider: User state updated after login:", appUser);
      }
      
      return { success: true };
    } catch (error: unknown) {
      console.error('AuthProvider: Supabase Login error:', error);
      return { success: false, error: handleError(error) || 'Login failed' };
    }
  };

  const loginWithProvider = async (provider: 'google') => {
    try {
      console.log(`AuthProvider: Attempting ${provider} login.`);
      const { error } = await supabase.auth.signInWithOAuth({ provider: provider });
      if (error) throw error;
      console.log(`AuthProvider: ${provider} login initiated (redirect should occur).`);
      return { success: true };
    } catch (error: unknown) {
      console.error(`AuthProvider: Supabase ${provider} Login error:`, error);
      return { success: false, error: handleError(error) || `Sign in with ${provider} failed` };
    }
  };

  const register = async (data: { email: string; password: string; fullname?: string }) => {
    try {
      console.log("AuthProvider: Attempting registration for:", data.email);
      
      // Step 1: Register user with Supabase Auth only (no metadata, no triggers)
      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email: data.email,
        password: data.password,
        // Explicitly avoid any metadata to prevent trigger execution
      });
      
      if (signUpError) {
        console.error("AuthProvider: Auth signup failed:", signUpError);
        throw signUpError;
      }
      
      if (!signUpData.user) {
        throw new Error("Registration completed but no user data returned.");
      }
      
      console.log("AuthProvider: Auth registration successful, user ID:", signUpData.user.id);
      
      // Step 2: Wait a moment for auth to fully complete
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Step 3: Check if profile already exists (in case trigger worked)
      try {
        const { data: existingProfile, error: checkError } = await supabase
          .from('profiles')
          .select('uuid')
          .eq('uuid', signUpData.user.id)
          .single();
        
        if (existingProfile) {
          console.log("AuthProvider: Profile already exists (created by trigger)");
          return { success: true };
        }
        
        if (checkError && checkError.code !== 'PGRST116') { // PGRST116 = no rows found
          console.warn("AuthProvider: Error checking existing profile:", checkError);
        }
      } catch (checkProfileError) {
        console.warn("AuthProvider: Could not check existing profile:", checkProfileError);
      }
      
      // Step 4: Create profile manually with retry logic
      console.log("AuthProvider: Creating profile manually...");
      let profileCreated = false;
      let retryCount = 0;
      const maxRetries = 3;
      
      while (!profileCreated && retryCount < maxRetries) {
        try {
          const profileData = {
            uuid: signUpData.user.id,
            fullname: data.fullname || null,
            subscription_tier: 'free' as const,
            trial_activated: false,
            trial_activated_once: false,
            trial_start_date: null,
            trial_end_date: null,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          };
          
          console.log(`AuthProvider: Inserting profile data (attempt ${retryCount + 1}):`, profileData);
          
          const { error: profileError } = await supabase
            .from('profiles')
            .insert(profileData);
          
          if (profileError) {
            console.error(`AuthProvider: Profile creation failed (attempt ${retryCount + 1}):`, profileError);
            
            // If it's a unique constraint violation, the profile might already exist
            if (profileError.code === '23505') {
              console.log("AuthProvider: Profile already exists, checking...");
              const { data: existingProfile } = await supabase
                .from('profiles')
                .select('uuid')
                .eq('uuid', signUpData.user.id)
                .single();
              
              if (existingProfile) {
                console.log("AuthProvider: Profile exists, registration complete");
                profileCreated = true;
                break;
              }
            }
            
            retryCount++;
            if (retryCount < maxRetries) {
              console.log(`AuthProvider: Retrying profile creation in 1 second...`);
              await new Promise(resolve => setTimeout(resolve, 1000));
            }
          } else {
            console.log("AuthProvider: Profile created successfully");
            profileCreated = true;
          }
        } catch (profileCreationError) {
          console.error(`AuthProvider: Profile creation exception (attempt ${retryCount + 1}):`, profileCreationError);
          retryCount++;
          if (retryCount < maxRetries) {
            await new Promise(resolve => setTimeout(resolve, 1000));
          }
        }
      }
      
      if (!profileCreated) {
        console.warn("AuthProvider: User registered but profile creation failed after all retries. Profile can be created later.");
      }
      
      console.log("AuthProvider: Registration process completed");
      return { success: true };
      
    } catch (error: unknown) {
      console.error('AuthProvider: Registration failed:', error);
      
      // Provide more specific error messages
      if (error && typeof error === 'object' && 'message' in error) {
        const errorMessage = (error as any).message;
        if (errorMessage.includes('Database error updating user')) {
          return { 
            success: false, 
            error: 'Registration failed due to a database issue. Please try again or contact support.' 
          };
        }
      }
      
      return { success: false, error: handleError(error) || 'Registration failed' };
    }
  };

  const logout = async () => {
    try {
      console.log("AuthProvider: Attempting logout.");
      
      // Clear any cached user data immediately
      setUser(null);
      setIsLoading(false);
      
      // Clear local storage items that might contain session data
      if (typeof window !== 'undefined') {
        localStorage.removeItem('supabase.auth.token');
        const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
        if (supabaseUrl) {
          localStorage.removeItem('sb-' + supabaseUrl.split('//')[1] + '-auth-token');
        }
        
        // Preserve splash screen visited status before clearing sessionStorage
        const splashVisited = sessionStorage.getItem('splash-visited');
        sessionStorage.clear();
        if (splashVisited) {
          sessionStorage.setItem('splash-visited', 'true');
        }
      }
      
      // Clear all session data and authentication tokens
      const { error } = await supabase.auth.signOut({ scope: 'global' });
      if (error) throw error;
      
      console.log("AuthProvider: Logout successful (listener will update state).");
      
      // Add a small delay to ensure state is fully cleared before redirect
      if (typeof window !== 'undefined') {
        setTimeout(() => {
          // Redirect to login page after successful logout
          window.location.href = '/auth';
        }, 100);
      }
    } catch (error: unknown) {
      console.error('AuthProvider: Supabase Logout error:', error);
      throw error; // Re-throw to allow calling components to handle the error
    }
  };

  const requestPasswordReset = async (email: string) => {
    setIsLoading(true);
    try {
      console.log("AuthProvider: Requesting password reset for:", email);
      const { error } = await supabase.auth.resetPasswordForEmail(email);
      if (error) throw error;
      console.log("AuthProvider: Password reset email requested successfully.");
      return { success: true };
    } catch (error: unknown) {
      console.error('AuthProvider: Supabase Password Reset Request error:', error);
      return { success: false, error: handleError(error) || 'Password reset request failed' };
    } finally {
      setIsLoading(false);
    }
  };

  // Function to resend verification email
  const resendVerificationEmail = async () => {
      if (!user?.email) return { success: false, error: 'No user email found to resend verification.' };
      setIsLoading(true);
      try {
          console.log("AuthProvider: Resending verification email for:", user.email);
          const { error } = await supabase.auth.resend({
              type: 'signup',
              email: user.email,
          });
          if (error) throw error;
          console.log("AuthProvider: Verification email resent successfully.");
          return { success: true };
      } catch (error: unknown) {
          console.error("AuthProvider: Resend verification email error:", error);
          return { success: false, error: handleError(error) || "Failed to resend verification email." };
      } finally {
          setIsLoading(false);
      }
  };

  // updateSubscription needs profile data
  const updateSubscription = async (subscriptionType: SubscriptionTier) => {
     if (!user?.id) return { success: false, error: 'User not authenticated' };
     if (user.subscription_tier === undefined) {
         console.warn("AuthProvider: Cannot update subscription, profile data potentially missing.");
         return { success: false, error: 'User profile data not fully loaded.' };
     }
     setIsLoading(true);
     try {
        console.log(`AuthProvider: Updating subscription for ${user.id} to ${subscriptionType}`);
        const { error } = await supabase
            .from('profiles')
            .update({ subscription_tier: subscriptionType } as Database['public']['Tables']['profiles']['Update'])
            .eq('uuid', user.id);

        if (error) throw error;
        console.log("AuthProvider: Subscription updated successfully in DB.");
        setUser(prev => prev ? { ...prev, subscription_tier: subscriptionType } : null);
        return { success: true };
     } catch (error: unknown) {
        console.error('AuthProvider: Supabase Subscription update error:', error);
        return { success: false, error: handleError(error) || 'Subscription update failed' };
     } finally {
        setIsLoading(false);
     }
  };

  const changePassword = async (currentPassword: string, newPassword: string) => {
    if (!user?.email) return { success: false, error: 'User not authenticated' };
    setIsLoading(true);
    try {
      console.log("AuthProvider: Attempting password change for:", user.email);
      
      // First verify current password by attempting to sign in
      const { error: verifyError } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: currentPassword,
      });
      
      if (verifyError) {
        throw new Error('Current password is incorrect');
      }

      // Update password
      const { error } = await supabase.auth.updateUser({
        password: newPassword
      });
      
      if (error) throw error;
      console.log("AuthProvider: Password changed successfully.");
      return { success: true };
    } catch (error: unknown) {
      console.error('AuthProvider: Password change error:', error);
      return { success: false, error: handleError(error) || 'Password change failed' };
    } finally {
      setIsLoading(false);
    }
  };

  const enable2FA = async () => {
    if (!user?.id) return { success: false, error: 'User not authenticated' };
    setIsLoading(true);
    try {
      console.log("AuthProvider: Attempting to enable 2FA for user:", user.id);
      
      // Enroll in MFA
      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: 'totp',
        friendlyName: 'StudyCopilot 2FA'
      });
      
      if (error) {
        // Handle specific MFA disabled error
        if (error.message.includes('MFA enroll is disabled')) {
          throw new Error('Two-factor authentication is currently disabled. Please contact support to enable this feature.');
        }
        throw error;
      }
      
      console.log("AuthProvider: 2FA enrollment successful.");
      return { 
        success: true, 
        qrCode: data.totp.qr_code // Return QR code for user to scan
      };
    } catch (error: unknown) {
      console.error('AuthProvider: 2FA enable error:', error);
      return { success: false, error: handleError(error) || '2FA enable failed' };
    } finally {
      setIsLoading(false);
    }
  };

  // Trial management functions
   const isTrialAvailable = async () => {
     if (!user?.id) return { success: false, error: 'User not authenticated' };
     try {
       console.log("AuthProvider: Checking trial availability for user:", user.id);
       const { data, error } = await supabase.rpc('is_trial_available', {
         user_uuid: user.id
       });
       
       if (error) throw error;
       
       console.log("AuthProvider: Trial availability check successful:", data);
       return { success: true, available: data };
     } catch (error: unknown) {
       console.error('AuthProvider: Trial availability check error:', error);
       return { success: false, error: handleError(error) || 'Trial availability check failed' };
     }
   };
 
   const activateTrial = async () => {
     if (!user?.id) return { success: false, error: 'User not authenticated' };
     setIsLoading(true);
     try {
       console.log("AuthProvider: Activating trial for user:", user.id);
       const { data, error } = await supabase.rpc('activate_trial', {
         user_uuid: user.id
       });
       
       if (error) throw error;
       
       console.log("AuthProvider: Trial activation successful:", data);
       // Refresh user data to get updated trial status
       await refreshAuthStatus();
       return { success: true };
     } catch (error: unknown) {
       console.error('AuthProvider: Trial activation error:', error);
       return { success: false, error: handleError(error) || 'Trial activation failed' };
     } finally {
       setIsLoading(false);
     }
   };
 
   const getTrialStatus = async () => {
     if (!user?.id) return { success: false, error: 'User not authenticated' };
     try {
       console.log("AuthProvider: Getting trial status for user:", user.id);
       const { data, error } = await supabase.rpc('get_trial_status', {
         user_uuid: user.id
       });
       
       if (error) throw error;
       
       console.log("AuthProvider: Trial status retrieved:", data);
       return { success: true, data };
     } catch (error: unknown) {
       console.error('AuthProvider: Trial status error:', error);
       return { success: false, error: handleError(error) || 'Trial status check failed' };
     }
   };

  const deactivateExpiredTrials = async () => {
    if (!user?.id) return { success: false, error: 'User not authenticated' };
    try {
      console.log("AuthProvider: Deactivating expired trials");
      const { data, error } = await supabase.rpc('deactivate_expired_trials');
      
      if (error) throw error;
      
      console.log("AuthProvider: Expired trials deactivated:", data);
      return { success: true };
    } catch (error: unknown) {
      console.error('AuthProvider: Deactivate expired trials error:', error);
      return { success: false, error: handleError(error) || 'Deactivate expired trials failed' };
    }
  };


  const value = {
    user,
    isLoading,
    isAuthenticated: !!user,
    isVerified: !!user?.email_confirmed_at, // Re-added verification check
    loginWithPassword,
    loginWithProvider,
    register,
    logout,
    requestPasswordReset,
    resendVerificationEmail,
    updateSubscription,
    refreshAuthStatus, // Expose the new function
    changePassword,
    enable2FA,
    // Trial management functions
    isTrialAvailable,
    activateTrial,
    getTrialStatus,
    deactivateExpiredTrials,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}