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
      achievements: {
        Row: {
          description: string
          key: string
          sprite_key: string
          title: string
        }
        Insert: {
          description: string
          key: string
          sprite_key?: string
          title: string
        }
        Update: {
          description?: string
          key?: string
          sprite_key?: string
          title?: string
        }
        Relationships: []
      }
      activity_events: {
        Row: {
          created_at: string
          id: string
          kind: string
          payload: Json
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          kind: string
          payload?: Json
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          payload?: Json
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "activity_events_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "player_stats"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "activity_events_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      contributions: {
        Row: {
          amount_pence: number
          created_at: string
          goal_id: string
          id: string
          note: string | null
          occurred_on: string
          user_id: string
        }
        Insert: {
          amount_pence: number
          created_at?: string
          goal_id: string
          id?: string
          note?: string | null
          occurred_on?: string
          user_id: string
        }
        Update: {
          amount_pence?: number
          created_at?: string
          goal_id?: string
          id?: string
          note?: string | null
          occurred_on?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "contributions_goal_id_fkey"
            columns: ["goal_id"]
            isOneToOne: false
            referencedRelation: "goal_balances"
            referencedColumns: ["goal_id"]
          },
          {
            foreignKeyName: "contributions_goal_id_fkey"
            columns: ["goal_id"]
            isOneToOne: false
            referencedRelation: "goals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contributions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "player_stats"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "contributions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      expenses: {
        Row: {
          amount_pence: number
          category: string | null
          created_at: string
          frequency: Database["public"]["Enums"]["expense_frequency"]
          id: string
          is_active: boolean
          label: string
          updated_at: string
          user_id: string
        }
        Insert: {
          amount_pence: number
          category?: string | null
          created_at?: string
          frequency?: Database["public"]["Enums"]["expense_frequency"]
          id?: string
          is_active?: boolean
          label: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount_pence?: number
          category?: string | null
          created_at?: string
          frequency?: Database["public"]["Enums"]["expense_frequency"]
          id?: string
          is_active?: boolean
          label?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "expenses_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "player_stats"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "expenses_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      follows: {
        Row: {
          created_at: string
          followee_id: string
          follower_id: string
          status: Database["public"]["Enums"]["follow_status"]
        }
        Insert: {
          created_at?: string
          followee_id: string
          follower_id: string
          status?: Database["public"]["Enums"]["follow_status"]
        }
        Update: {
          created_at?: string
          followee_id?: string
          follower_id?: string
          status?: Database["public"]["Enums"]["follow_status"]
        }
        Relationships: [
          {
            foreignKeyName: "follows_followee_id_fkey"
            columns: ["followee_id"]
            isOneToOne: false
            referencedRelation: "player_stats"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "follows_followee_id_fkey"
            columns: ["followee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "follows_follower_id_fkey"
            columns: ["follower_id"]
            isOneToOne: false
            referencedRelation: "player_stats"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "follows_follower_id_fkey"
            columns: ["follower_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      goals: {
        Row: {
          completed_at: string | null
          created_at: string
          description: string | null
          id: string
          kind: Database["public"]["Enums"]["goal_kind"]
          name: string
          node_id: string | null
          priority: number
          status: Database["public"]["Enums"]["goal_status"]
          target_cost_pence: number
          target_month: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          description?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["goal_kind"]
          name: string
          node_id?: string | null
          priority?: number
          status?: Database["public"]["Enums"]["goal_status"]
          target_cost_pence: number
          target_month?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          description?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["goal_kind"]
          name?: string
          node_id?: string | null
          priority?: number
          status?: Database["public"]["Enums"]["goal_status"]
          target_cost_pence?: number
          target_month?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "goals_node_id_fkey"
            columns: ["node_id"]
            isOneToOne: false
            referencedRelation: "nodes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "goals_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "player_stats"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "goals_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      income_sources: {
        Row: {
          created_at: string
          gross_annual_pence: number
          has_postgraduate_loan: boolean
          id: string
          is_active: boolean
          label: string
          pension_bps: number
          pension_scheme: Database["public"]["Enums"]["pension_scheme"]
          student_loan_plan: Database["public"]["Enums"]["student_loan_plan"]
          tax_year: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          gross_annual_pence: number
          has_postgraduate_loan?: boolean
          id?: string
          is_active?: boolean
          label?: string
          pension_bps?: number
          pension_scheme?: Database["public"]["Enums"]["pension_scheme"]
          student_loan_plan?: Database["public"]["Enums"]["student_loan_plan"]
          tax_year?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          gross_annual_pence?: number
          has_postgraduate_loan?: boolean
          id?: string
          is_active?: boolean
          label?: string
          pension_bps?: number
          pension_scheme?: Database["public"]["Enums"]["pension_scheme"]
          student_loan_plan?: Database["public"]["Enums"]["student_loan_plan"]
          tax_year?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "income_sources_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "player_stats"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "income_sources_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      node_edges: {
        Row: {
          from_node: string
          to_node: string
          tree_id: string
        }
        Insert: {
          from_node: string
          to_node: string
          tree_id: string
        }
        Update: {
          from_node?: string
          to_node?: string
          tree_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "node_edges_from_node_fkey"
            columns: ["from_node"]
            isOneToOne: false
            referencedRelation: "nodes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "node_edges_to_node_fkey"
            columns: ["to_node"]
            isOneToOne: false
            referencedRelation: "nodes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "node_edges_tree_id_fkey"
            columns: ["tree_id"]
            isOneToOne: false
            referencedRelation: "trees"
            referencedColumns: ["id"]
          },
        ]
      }
      node_progress: {
        Row: {
          completed_at: string | null
          node_id: string
          notes: string | null
          started_at: string | null
          status: Database["public"]["Enums"]["node_status"]
          updated_at: string
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          node_id: string
          notes?: string | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["node_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          node_id?: string
          notes?: string | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["node_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "node_progress_node_id_fkey"
            columns: ["node_id"]
            isOneToOne: false
            referencedRelation: "nodes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "node_progress_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "player_stats"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "node_progress_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      nodes: {
        Row: {
          cost_pence: number | null
          created_at: string
          description: string | null
          id: string
          pos_x: number | null
          pos_y: number | null
          sprite_key: string
          tier: number
          title: string
          tree_id: string
          updated_at: string
          xp_value: number
        }
        Insert: {
          cost_pence?: number | null
          created_at?: string
          description?: string | null
          id?: string
          pos_x?: number | null
          pos_y?: number | null
          sprite_key?: string
          tier?: number
          title: string
          tree_id: string
          updated_at?: string
          xp_value?: number
        }
        Update: {
          cost_pence?: number | null
          created_at?: string
          description?: string | null
          id?: string
          pos_x?: number | null
          pos_y?: number | null
          sprite_key?: string
          tier?: number
          title?: string
          tree_id?: string
          updated_at?: string
          xp_value?: number
        }
        Relationships: [
          {
            foreignKeyName: "nodes_tree_id_fkey"
            columns: ["tree_id"]
            isOneToOne: false
            referencedRelation: "trees"
            referencedColumns: ["id"]
          },
        ]
      }
      player_state: {
        Row: {
          current_streak: number
          gold_pence: number
          last_contribution_month: string | null
          level: number
          longest_streak: number
          updated_at: string
          user_id: string
          xp: number
        }
        Insert: {
          current_streak?: number
          gold_pence?: number
          last_contribution_month?: string | null
          level?: number
          longest_streak?: number
          updated_at?: string
          user_id: string
          xp?: number
        }
        Update: {
          current_streak?: number
          gold_pence?: number
          last_contribution_month?: string | null
          level?: number
          longest_streak?: number
          updated_at?: string
          user_id?: string
          xp?: number
        }
        Relationships: [
          {
            foreignKeyName: "player_state_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "player_stats"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "player_state_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_sprite: string
          created_at: string
          display_name: string
          id: string
          region: Database["public"]["Enums"]["region"]
          updated_at: string
        }
        Insert: {
          avatar_sprite?: string
          created_at?: string
          display_name?: string
          id: string
          region?: Database["public"]["Enums"]["region"]
          updated_at?: string
        }
        Update: {
          avatar_sprite?: string
          created_at?: string
          display_name?: string
          id?: string
          region?: Database["public"]["Enums"]["region"]
          updated_at?: string
        }
        Relationships: []
      }
      trees: {
        Row: {
          created_at: string
          description: string | null
          forked_from: string | null
          id: string
          kind: Database["public"]["Enums"]["tree_kind"]
          owner_id: string
          theme_color: string
          title: string
          updated_at: string
          visibility: Database["public"]["Enums"]["tree_visibility"]
        }
        Insert: {
          created_at?: string
          description?: string | null
          forked_from?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["tree_kind"]
          owner_id: string
          theme_color?: string
          title: string
          updated_at?: string
          visibility?: Database["public"]["Enums"]["tree_visibility"]
        }
        Update: {
          created_at?: string
          description?: string | null
          forked_from?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["tree_kind"]
          owner_id?: string
          theme_color?: string
          title?: string
          updated_at?: string
          visibility?: Database["public"]["Enums"]["tree_visibility"]
        }
        Relationships: [
          {
            foreignKeyName: "trees_forked_from_fkey"
            columns: ["forked_from"]
            isOneToOne: false
            referencedRelation: "trees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trees_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "player_stats"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "trees_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_achievements: {
        Row: {
          achievement_key: string
          unlocked_at: string
          user_id: string
        }
        Insert: {
          achievement_key: string
          unlocked_at?: string
          user_id: string
        }
        Update: {
          achievement_key?: string
          unlocked_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_achievements_achievement_key_fkey"
            columns: ["achievement_key"]
            isOneToOne: false
            referencedRelation: "achievements"
            referencedColumns: ["key"]
          },
          {
            foreignKeyName: "user_achievements_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "player_stats"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "user_achievements_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      goal_balances: {
        Row: {
          goal_id: string | null
          remaining_pence: number | null
          saved_pence: number | null
          target_cost_pence: number | null
          user_id: string | null
        }
        Relationships: [
          {
            foreignKeyName: "goals_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "player_stats"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "goals_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      player_stats: {
        Row: {
          earned_xp: number | null
          goals_completed: number | null
          goals_completed_early: number | null
          nodes_completed: number | null
          total_saved_pence: number | null
          trees_completed: number | null
          user_id: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      can_read_tree: { Args: { target: string }; Returns: boolean }
      dearmor: { Args: { "": string }; Returns: string }
      followed_player_stats: {
        Args: never
        Returns: {
          avatar_sprite: string
          display_name: string
          earned_xp: number
          nodes_completed: number
          trees_completed: number
          user_id: string
        }[]
      }
      gen_random_uuid: { Args: never; Returns: string }
      gen_salt: { Args: { "": string }; Returns: string }
      pgp_armor_headers: {
        Args: { "": string }
        Returns: Record<string, unknown>[]
      }
    }
    Enums: {
      expense_frequency: "monthly" | "weekly" | "annual"
      follow_status: "pending" | "accepted"
      goal_kind: "purchase" | "experience" | "milestone"
      goal_status: "active" | "complete" | "abandoned"
      node_status: "locked" | "available" | "in_progress" | "complete"
      pension_scheme: "salary_sacrifice" | "net_pay" | "relief_at_source"
      region: "rest_of_uk" | "scotland"
      student_loan_plan: "none" | "plan_1" | "plan_2" | "plan_4" | "plan_5"
      tree_kind: "skill" | "bucket"
      tree_visibility: "private" | "friends" | "public"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      expense_frequency: ["monthly", "weekly", "annual"],
      follow_status: ["pending", "accepted"],
      goal_kind: ["purchase", "experience", "milestone"],
      goal_status: ["active", "complete", "abandoned"],
      node_status: ["locked", "available", "in_progress", "complete"],
      pension_scheme: ["salary_sacrifice", "net_pay", "relief_at_source"],
      region: ["rest_of_uk", "scotland"],
      student_loan_plan: ["none", "plan_1", "plan_2", "plan_4", "plan_5"],
      tree_kind: ["skill", "bucket"],
      tree_visibility: ["private", "friends", "public"],
    },
  },
} as const

