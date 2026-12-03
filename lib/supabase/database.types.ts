export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      name_comment_reports: {
        Row: {
          comment_id: string
          created_at: string
          details: string | null
          id: string
          reason: string
          reporter_id: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          comment_id: string
          created_at?: string
          details?: string | null
          id?: string
          reason: string
          reporter_id: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
        }
        Update: {
          comment_id?: string
          created_at?: string
          details?: string | null
          id?: string
          reason?: string
          reporter_id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "name_comment_reports_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "name_comments"
            referencedColumns: ["id"]
          },
        ]
      }
      name_comments: {
        Row: {
          body: string
          created_at: string
          id: string
          moderated_at: string | null
          moderated_by: string | null
          name_id: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          moderated_at?: string | null
          moderated_by?: string | null
          name_id: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          moderated_at?: string | null
          moderated_by?: string | null
          name_id?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "name_comments_name_id_fkey"
            columns: ["name_id"]
            isOneToOne: false
            referencedRelation: "names"
            referencedColumns: ["id"]
          },
        ]
      }
      name_profile_associations: {
        Row: {
          category: string
          context_note: string
          id: string
          position: number
          profile_id: string
          value: string
        }
        ComputedFields: never
        Insert: {
          category: string
          context_note: string
          id?: string
          position: number
          profile_id: string
          value: string
        }
        Update: {
          category?: string
          context_note?: string
          id?: string
          position?: number
          profile_id?: string
          value?: string
        }
        Relationships: [
          {
            foreignKeyName: "name_profile_associations_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "name_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      name_profiles: {
        Row: {
          created_at: string
          history_text: string | null
          id: string
          introduction: string
          name_id: string
          origin_text: string | null
          published_at: string | null
          schema_version: string
          status: string
          usage_text: string | null
          version: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          history_text?: string | null
          id?: string
          introduction: string
          name_id: string
          origin_text?: string | null
          published_at?: string | null
          schema_version: string
          status?: string
          usage_text?: string | null
          version: number
        }
        Update: {
          created_at?: string
          history_text?: string | null
          id?: string
          introduction?: string
          name_id?: string
          origin_text?: string | null
          published_at?: string | null
          schema_version?: string
          status?: string
          usage_text?: string | null
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "name_profiles_name_id_fkey"
            columns: ["name_id"]
            isOneToOne: false
            referencedRelation: "names"
            referencedColumns: ["id"]
          },
        ]
      }
      name_ratings: {
        Row: {
          created_at: string
          id: string
          name_id: string
          rating: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name_id: string
          rating: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name_id?: string
          rating?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "name_ratings_name_id_fkey"
            columns: ["name_id"]
            isOneToOne: false
            referencedRelation: "names"
            referencedColumns: ["id"]
          },
        ]
      }
      names: {
        Row: {
          created_at: string
          display_name: string
          gender: string
          id: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name: string
          gender: string
          id?: string
          slug: string
        }
        Update: {
          created_at?: string
          display_name?: string
          gender?: string
          id?: string
          slug?: string
        }
        Relationships: []
      }
      namesia_settings: {
        Row: {
          id: number
          production_origin: string
          public_signup_enabled: boolean
        }
        ComputedFields: never
        Insert: {
          id?: number
          production_origin?: string
          public_signup_enabled?: boolean
        }
        Update: {
          id?: number
          production_origin?: string
          public_signup_enabled?: boolean
        }
        Relationships: []
      }
      user_favorites: {
        Row: {
          created_at: string
          name_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          name_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          name_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_favorites_name_id_fkey"
            columns: ["name_id"]
            isOneToOne: false
            referencedRelation: "names"
            referencedColumns: ["id"]
          },
        ]
      }
      user_name_history: {
        Row: {
          created_at: string
          last_viewed_at: string
          name_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          last_viewed_at?: string
          name_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          last_viewed_at?: string
          name_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_name_history_name_id_fkey"
            columns: ["name_id"]
            isOneToOne: false
            referencedRelation: "names"
            referencedColumns: ["id"]
          },
        ]
      }
      user_preferences: {
        Row: {
          created_at: string
          history_enabled: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          history_enabled?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          history_enabled?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_profiles: {
        Row: {
          created_at: string
          handle: string
          is_public: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          handle: string
          is_public?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          handle?: string
          is_public?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_admin_institutional_settings: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_my_name_comment: {
        Args: { p_name_id: string }
        Returns: {
          body: string
          created_at: string
          id: string
          status: string
          updated_at: string
        }[]
      }
      get_my_name_comment_reports: {
        Args: Record<PropertyKey, never>
        Returns: {
          comment_id: string
          created_at: string
          details: string
          id: string
          reason: string
          reviewed_at: string
          status: string
        }[]
      }
      get_my_name_comments: {
        Args: Record<PropertyKey, never>
        Returns: {
          body: string
          created_at: string
          id: string
          name_id: string
          status: string
          updated_at: string
        }[]
      }
      get_my_name_ratings: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          name_id: string
          rating: number
          updated_at: string
        }[]
      }
      get_name_rating_summary: {
        Args: { p_name_id: string }
        Returns: {
          average_rating: number
          rating_count: number
        }[]
      }
      get_namesia_admin_account_contributions: {
        Args: { p_limit?: number; p_offset?: number; p_user_id: string }
        Returns: Json
      }
      get_namesia_admin_accounts: {
        Args: { p_limit?: number; p_offset?: number; p_search?: string }
        Returns: Json
      }
      get_namesia_admin_activity_trend: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_namesia_admin_analytics: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_namesia_admin_catalogue_export: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_namesia_admin_catalogue_health: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_namesia_admin_search_metrics: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_public_institutional_content: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_public_name_comments: {
        Args: { p_name_id: string }
        Returns: {
          author_handle: string
          body: string
          created_at: string
          id: string
        }[]
      }
      get_public_profile: {
        Args: { p_handle: string }
        Returns: {
          created_at: string
          handle: string
        }[]
      }
      get_public_profile_comments: {
        Args: { p_handle: string }
        Returns: {
          body: string
          comment_id: string
          created_at: string
          name_display_name: string
          name_slug: string
        }[]
      }
      import_name_profile: {
        Args: {
          p_content: Json
          p_display_name: string
          p_gender: string
          p_generated_at?: string
          p_generation_content_sha256?: string
          p_generation_editorial_warning_count?: number
          p_generation_input_tokens?: number
          p_generation_max_completion_tokens?: number
          p_generation_model?: string
          p_generation_output_tokens?: number
          p_generation_prompt_sha256?: string
          p_generation_prompt_version?: string
          p_generation_provider?: string
          p_generation_request_id?: string
          p_generation_schema_version?: string
          p_generation_temperature?: number
          p_generation_workflow_run_id?: number
          p_schema_version: string
          p_slug: string
        }
        Returns: {
          profile_id: string
          version: number
        }[]
      }
      import_name_profiles_batch: {
        Args: { p_fiches: Json }
        Returns: {
          display_name: string
          profile_id: string
          slug: string
          version: number
        }[]
      }
      increment_namesia_search_metric: {
        Args: { p_event_type: string }
        Returns: undefined
      }
      is_namesia_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      publish_admin_institutional_settings: {
        Args: { p_confirmed: boolean }
        Returns: Json
      }
      publish_name_profile: {
        Args: { p_profile_id: string }
        Returns: undefined
      }
      record_name_visit: { Args: { p_name_id: string }; Returns: boolean }
      reject_name_comment_report: {
        Args: { p_report_id: string }
        Returns: boolean
      }
      restore_namesia_admin_catalogue: {
        Args: { p_backup: Json }
        Returns: Json
      }
      save_admin_institutional_settings: {
        Args: { p_content: Json }
        Returns: Json
      }
      save_my_public_profile: {
        Args: { p_handle: string; p_is_public: boolean }
        Returns: undefined
      }
      set_name_history_enabled: {
        Args: { p_enabled: boolean }
        Returns: boolean
      }
      unpublish_admin_institutional_settings: {
        Args: { p_confirmed: boolean }
        Returns: Json
      }
      update_namesia_signup_enabled: {
        Args: { p_enabled: boolean }
        Returns: boolean
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
