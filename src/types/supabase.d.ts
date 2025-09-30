// Placeholder for Supabase database types
// Generate actual types using:
// npx supabase gen types typescript --project-id YOUR_PROJECT_ID > src/types/supabase.d.ts
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          uuid: string;
          fullname: string | null;
          subscription_tier: string | null;
          trial_activated: boolean | null;
          trial_start_date: string | null;
          trial_end_date: string | null;
          trial_activated_once: boolean;
          trial_ends_at: string | null;
          created_at: string | null;
          updated_at: string | null;
        };
        Insert: {
          uuid: string;
          fullname?: string | null;
          subscription_tier?: string | null;
          trial_activated?: boolean | null;
          trial_start_date?: string | null;
          trial_end_date?: string | null;
          trial_activated_once?: boolean;
          trial_ends_at?: string | null;
          created_at?: string | null;
          updated_at?: string | null;
        };
        Update: {
          uuid?: string;
          fullname?: string | null;
          subscription_tier?: string | null;
          trial_activated?: boolean | null;
          trial_start_date?: string | null;
          trial_end_date?: string | null;
          trial_activated_once?: boolean;
          trial_ends_at?: string | null;
          created_at?: string | null;
          updated_at?: string | null;
        };
        Relationships: []
      };
    };
    Views: {
      [_ in never]: never
    };
    Functions: {
      is_trial_available: {
        Args: {
          user_uuid: string
        }
        Returns: boolean
      }
      activate_trial: {
        Args: {
          user_uuid: string
        }
        Returns: boolean
      }
      get_trial_status: {
        Args: {
          user_uuid: string
        }
        Returns: {
          isActive: boolean
          expiresAt?: string
          daysRemaining?: number
          trial_active: boolean
          trial_end_date?: string
          remaining_days?: number
          subscription_tier?: string
        }
      }
      deactivate_expired_trials: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
    };
    Enums: {
      [_ in never]: never
    };
    CompositeTypes: {
      [_ in never]: never
    };
  };
};

// You might want to define specific types based on your schema here too
// export type UserProfile = Database['public']['Tables']['profiles']['Row'];