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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      cases: {
        Row: {
          ai_summary: Json | null
          created_at: string
          id: string
          language: string
          original_text: string
          status: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          ai_summary?: Json | null
          created_at?: string
          id?: string
          language?: string
          original_text: string
          status?: string
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          ai_summary?: Json | null
          created_at?: string
          id?: string
          language?: string
          original_text?: string
          status?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ipc_sections: {
        Row: {
          act_code: string
          act_name: string
          amendment_date: string | null
          created_at: string | null
          description: string
          document_type: string
          effective_from: string | null
          effective_to: string | null
          embedding: string | null
          embedding_model: string | null
          example: string | null
          id: string
          jurisdiction: string
          keywords: string[] | null
          legal_domain: string | null
          legal_status: string
          punishment: string
          related_provision: string | null
          section_number: string
          source: string | null
          title: string
        }
        Insert: {
          act_code?: string
          act_name?: string
          amendment_date?: string | null
          created_at?: string | null
          description: string
          document_type?: string
          effective_from?: string | null
          effective_to?: string | null
          embedding?: string | null
          embedding_model?: string | null
          example?: string | null
          id?: string
          jurisdiction?: string
          keywords?: string[] | null
          legal_domain?: string | null
          legal_status?: string
          punishment: string
          related_provision?: string | null
          section_number: string
          source?: string | null
          title: string
        }
        Update: {
          act_code?: string
          act_name?: string
          amendment_date?: string | null
          created_at?: string | null
          description?: string
          document_type?: string
          effective_from?: string | null
          effective_to?: string | null
          embedding?: string | null
          embedding_model?: string | null
          example?: string | null
          id?: string
          jurisdiction?: string
          keywords?: string[] | null
          legal_domain?: string | null
          legal_status?: string
          punishment?: string
          related_provision?: string | null
          section_number?: string
          source?: string | null
          title?: string
        }
        Relationships: []
      }
      lawyer_contacts: {
        Row: {
          accepted_at: string | null
          case_id: string | null
          created_at: string | null
          id: string
          lawyer_id: string
          message: string | null
          rejected_at: string | null
          rejected_by: string | null
          status: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          accepted_at?: string | null
          case_id?: string | null
          created_at?: string | null
          id?: string
          lawyer_id: string
          message?: string | null
          rejected_at?: string | null
          rejected_by?: string | null
          status?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          accepted_at?: string | null
          case_id?: string | null
          created_at?: string | null
          id?: string
          lawyer_id?: string
          message?: string | null
          rejected_at?: string | null
          rejected_by?: string | null
          status?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lawyer_contacts_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lawyer_contacts_lawyer_id_fkey"
            columns: ["lawyer_id"]
            isOneToOne: false
            referencedRelation: "lawyers"
            referencedColumns: ["id"]
          },
        ]
      }
      lawyer_ratings: {
        Row: {
          created_at: string
          id: string
          lawyer_id: string
          rating: number
          review: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          lawyer_id: string
          rating: number
          review?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          lawyer_id?: string
          rating?: number
          review?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lawyer_ratings_lawyer_id_fkey"
            columns: ["lawyer_id"]
            isOneToOne: false
            referencedRelation: "lawyers"
            referencedColumns: ["id"]
          },
        ]
      }
      lawyers: {
        Row: {
          bar_registration: string
          bio: string | null
          city: string | null
          courts: string[] | null
          created_at: string | null
          experience_years: number | null
          id: string
          important_cases: string | null
          is_approved: boolean | null
          law_firm: string | null
          mobile: string | null
          practice_areas: string[] | null
          profile_image: string | null
          rating: number | null
          state: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          bar_registration: string
          bio?: string | null
          city?: string | null
          courts?: string[] | null
          created_at?: string | null
          experience_years?: number | null
          id?: string
          important_cases?: string | null
          is_approved?: boolean | null
          law_firm?: string | null
          mobile?: string | null
          practice_areas?: string[] | null
          profile_image?: string | null
          rating?: number | null
          state?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          bar_registration?: string
          bio?: string | null
          city?: string | null
          courts?: string[] | null
          created_at?: string | null
          experience_years?: number | null
          id?: string
          important_cases?: string | null
          is_approved?: boolean | null
          law_firm?: string | null
          mobile?: string | null
          practice_areas?: string[] | null
          profile_image?: string | null
          rating?: number | null
          state?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      legal_precedents: {
        Row: {
          act_code: string | null
          case_name: string
          citation: string | null
          court: string | null
          created_at: string
          document_type: string
          embedding: string | null
          embedding_model: string | null
          facts_summary: string
          id: string
          judgment_date: string | null
          jurisdiction: string
          legal_domain: string | null
          outcome: string | null
          outcome_label: string | null
          sections: string[] | null
          source: string | null
          year: number | null
        }
        Insert: {
          act_code?: string | null
          case_name: string
          citation?: string | null
          court?: string | null
          created_at?: string
          document_type?: string
          embedding?: string | null
          embedding_model?: string | null
          facts_summary: string
          id?: string
          judgment_date?: string | null
          jurisdiction?: string
          legal_domain?: string | null
          outcome?: string | null
          outcome_label?: string | null
          sections?: string[] | null
          source?: string | null
          year?: number | null
        }
        Update: {
          act_code?: string | null
          case_name?: string
          citation?: string | null
          court?: string | null
          created_at?: string
          document_type?: string
          embedding?: string | null
          embedding_model?: string | null
          facts_summary?: string
          id?: string
          judgment_date?: string | null
          jurisdiction?: string
          legal_domain?: string | null
          outcome?: string | null
          outcome_label?: string | null
          sections?: string[] | null
          source?: string | null
          year?: number | null
        }
        Relationships: []
      }
      messages: {
        Row: {
          contact_id: string
          content: string
          created_at: string
          id: string
          read_at: string | null
          sender_id: string
          sender_role: string | null
        }
        Insert: {
          contact_id: string
          content: string
          created_at?: string
          id?: string
          read_at?: string | null
          sender_id: string
          sender_role?: string | null
        }
        Update: {
          contact_id?: string
          content?: string
          created_at?: string
          id?: string
          read_at?: string | null
          sender_id?: string
          sender_role?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "messages_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "lawyer_contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          full_name: string | null
          id: string
          preferred_language: string
          role: Database["public"]["Enums"]["app_role"]
          updated_at: string
          user_id: string
          username: string
        }
        Insert: {
          created_at?: string
          full_name?: string | null
          id?: string
          preferred_language?: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
          user_id: string
          username: string
        }
        Update: {
          created_at?: string
          full_name?: string | null
          id?: string
          preferred_language?: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
          user_id?: string
          username?: string
        }
        Relationships: []
      }
      research_logs: {
        Row: {
          bm25_results: Json | null
          case_date: string | null
          case_id: string | null
          claims: Json | null
          combined_results: Json | null
          conflicting_factors: Json | null
          created_at: string
          faiss_results: Json | null
          id: string
          jurisdiction: string | null
          language: string | null
          latency_ms: number | null
          legal_framework: string | null
          module_errors: Json | null
          outcome_estimate: Json | null
          query: string | null
          reranked_results: Json | null
          similar_cases: Json | null
          supporting_factors: Json | null
          user_id: string | null
        }
        Insert: {
          bm25_results?: Json | null
          case_date?: string | null
          case_id?: string | null
          claims?: Json | null
          combined_results?: Json | null
          conflicting_factors?: Json | null
          created_at?: string
          faiss_results?: Json | null
          id?: string
          jurisdiction?: string | null
          language?: string | null
          latency_ms?: number | null
          legal_framework?: string | null
          module_errors?: Json | null
          outcome_estimate?: Json | null
          query?: string | null
          reranked_results?: Json | null
          similar_cases?: Json | null
          supporting_factors?: Json | null
          user_id?: string | null
        }
        Update: {
          bm25_results?: Json | null
          case_date?: string | null
          case_id?: string | null
          claims?: Json | null
          combined_results?: Json | null
          conflicting_factors?: Json | null
          created_at?: string
          faiss_results?: Json | null
          id?: string
          jurisdiction?: string | null
          language?: string | null
          latency_ms?: number | null
          legal_framework?: string | null
          module_errors?: Json | null
          outcome_estimate?: Json | null
          query?: string | null
          reranked_results?: Json | null
          similar_cases?: Json | null
          supporting_factors?: Json | null
          user_id?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      claim_lawyer_role: { Args: never; Returns: undefined }
      get_lawyer_mobile: { Args: { _lawyer_id: string }; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      keyword_search_provisions: {
        Args: {
          match_count?: number
          p_act_codes?: string[]
          p_case_date?: string
          q: string
        }
        Returns: {
          act_code: string
          act_name: string
          description: string
          document_type: string
          effective_from: string
          effective_to: string
          example: string
          id: string
          jurisdiction: string
          legal_domain: string
          legal_status: string
          punishment: string
          rank: number
          related_provision: string
          section_number: string
          source: string
          title: string
        }[]
      }
      match_legal_precedents: {
        Args: {
          match_count?: number
          p_sections?: string[]
          query_embedding: string
        }
        Returns: {
          act_code: string
          case_name: string
          citation: string
          court: string
          facts_summary: string
          id: string
          judgment_date: string
          legal_domain: string
          outcome: string
          outcome_label: string
          sections: string[]
          similarity: number
          source: string
          year: number
        }[]
      }
      match_legal_provisions: {
        Args: {
          match_count?: number
          p_act_codes?: string[]
          p_case_date?: string
          query_embedding: string
        }
        Returns: {
          act_code: string
          act_name: string
          description: string
          document_type: string
          effective_from: string
          effective_to: string
          example: string
          id: string
          jurisdiction: string
          legal_domain: string
          legal_status: string
          punishment: string
          related_provision: string
          section_number: string
          similarity: number
          source: string
          title: string
        }[]
      }
      username_available: { Args: { _username: string }; Returns: boolean }
    }
    Enums: {
      app_role: "user" | "lawyer" | "admin"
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
    Enums: {
      app_role: ["user", "lawyer", "admin"],
    },
  },
} as const
