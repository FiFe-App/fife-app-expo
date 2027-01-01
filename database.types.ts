export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      app_versions: {
        Row: {
          blocked_message: string | null
          latest_version: string
          min_version: string
          platform: string
          update_message: string | null
          update_url: string | null
          updated_at: string
        }
        Insert: {
          blocked_message?: string | null
          latest_version?: string
          min_version?: string
          platform: string
          update_message?: string | null
          update_url?: string | null
          updated_at?: string
        }
        Update: {
          blocked_message?: string | null
          latest_version?: string
          min_version?: string
          platform?: string
          update_message?: string | null
          update_url?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      blocked_users: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string
          id: number
        }
        Insert: {
          blocked_id: string
          blocker_id: string
          created_at?: string
          id?: never
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          created_at?: string
          id?: never
        }
        Relationships: [
          {
            foreignKeyName: "blocked_users_blocked_id_fkey"
            columns: ["blocked_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blocked_users_blocker_id_fkey"
            columns: ["blocker_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      buziness: {
        Row: {
          author: string
          created_at: string
          defaultContact: number | null
          description: string
          embedding: string | null
          embedding_text: string | null
          id: number
          images: string[] | null
          ingyen: boolean
          location: unknown
          public: boolean
          radius: number | null
          title: string
        }
        Insert: {
          author: string
          created_at?: string
          defaultContact?: number | null
          description: string
          embedding?: string | null
          embedding_text?: string | null
          id?: number
          images?: string[] | null
          ingyen?: boolean
          location?: unknown
          public?: boolean
          radius?: number | null
          title: string
        }
        Update: {
          author?: string
          created_at?: string
          defaultContact?: number | null
          description?: string
          embedding?: string | null
          embedding_text?: string | null
          id?: number
          images?: string[] | null
          ingyen?: boolean
          location?: unknown
          public?: boolean
          radius?: number | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "buziness_author_fkey1"
            columns: ["author"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "buziness_defaultContact_fkey"
            columns: ["defaultContact"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      buziness_tags: {
        Row: {
          buziness_id: number
          tag_id: number
        }
        Insert: {
          buziness_id: number
          tag_id: number
        }
        Update: {
          buziness_id?: number
          tag_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "buziness_tags_buziness_id_fkey"
            columns: ["buziness_id"]
            isOneToOne: false
            referencedRelation: "buziness"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "buziness_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "tags"
            referencedColumns: ["id"]
          },
        ]
      }
      buzinessRecommendations: {
        Row: {
          author: string
          buziness_id: number
          created_at: string
          id: number
        }
        Insert: {
          author: string
          buziness_id: number
          created_at?: string
          id?: number
        }
        Update: {
          author?: string
          buziness_id?: number
          created_at?: string
          id?: number
        }
        Relationships: [
          {
            foreignKeyName: "buzinessRecommendations_author_fkey"
            columns: ["author"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "buzinessRecommendations_buziness_id_fkey"
            columns: ["buziness_id"]
            isOneToOne: false
            referencedRelation: "buziness"
            referencedColumns: ["id"]
          },
        ]
      }
      comments: {
        Row: {
          author: string
          created_at: string
          id: number
          image: string | null
          key: string
          text: string
        }
        Insert: {
          author: string
          created_at?: string
          id?: number
          image?: string | null
          key: string
          text: string
        }
        Update: {
          author?: string
          created_at?: string
          id?: number
          image?: string | null
          key?: string
          text?: string
        }
        Relationships: [
          {
            foreignKeyName: "comments_author_fkey1"
            columns: ["author"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      contacts: {
        Row: {
          author: string
          created_at: string
          data: string
          id: number
          public: boolean | null
          title: string | null
          type: Database["public"]["Enums"]["contact_type"]
        }
        Insert: {
          author: string
          created_at?: string
          data: string
          id?: number
          public?: boolean | null
          title?: string | null
          type: Database["public"]["Enums"]["contact_type"]
        }
        Update: {
          author?: string
          created_at?: string
          data?: string
          id?: number
          public?: boolean | null
          title?: string | null
          type?: Database["public"]["Enums"]["contact_type"]
        }
        Relationships: []
      }
      emotion_keys: {
        Row: {
          author: string
          created_at: string
          key: string
        }
        Insert: {
          author: string
          created_at?: string
          key: string
        }
        Update: {
          author?: string
          created_at?: string
          key?: string
        }
        Relationships: []
      }
      emotion_logs: {
        Row: {
          author: string
          created_at: string
          encrypted_data: string | null
          id: string
          log_date: string
          nonce: string | null
          note: string | null
          rate: number | null
        }
        Insert: {
          author: string
          created_at?: string
          encrypted_data?: string | null
          id?: string
          log_date: string
          nonce?: string | null
          note?: string | null
          rate?: number | null
        }
        Update: {
          author?: string
          created_at?: string
          encrypted_data?: string | null
          id?: string
          log_date?: string
          nonce?: string | null
          note?: string | null
          rate?: number | null
        }
        Relationships: []
      }
      eventResponses: {
        Row: {
          created_at: string
          event_id: number
          id: number
          user_id: string
          value: number
        }
        Insert: {
          created_at?: string
          event_id: number
          id?: number
          user_id?: string
          value: number
        }
        Update: {
          created_at?: string
          event_id?: number
          id?: number
          user_id?: string
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "eventResponses_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "eventResponses_user_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          author: string
          created_at: string
          date: string
          description: string | null
          duration: string | null
          id: number
          location: unknown
          locationName: string
          title: string
        }
        Insert: {
          author: string
          created_at?: string
          date: string
          description?: string | null
          duration?: string | null
          id?: number
          location?: unknown
          locationName: string
          title: string
        }
        Update: {
          author?: string
          created_at?: string
          date?: string
          description?: string | null
          duration?: string | null
          id?: number
          location?: unknown
          locationName?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "events_author_fkey"
            columns: ["author"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      in_app_messages: {
        Row: {
          body: string
          created_at: string
          icon: string | null
          id: number
          open_icon: string | null
          primary_label: string | null
          primary_url: string | null
          secondary_label: string | null
          secondary_url: string | null
          title: string
        }
        Insert: {
          body: string
          created_at?: string
          icon?: string | null
          id?: number
          open_icon?: string | null
          primary_label?: string | null
          primary_url?: string | null
          secondary_label?: string | null
          secondary_url?: string | null
          title: string
        }
        Update: {
          body?: string
          created_at?: string
          icon?: string | null
          id?: number
          open_icon?: string | null
          primary_label?: string | null
          primary_url?: string | null
          secondary_label?: string | null
          secondary_url?: string | null
          title?: string
        }
        Relationships: []
      }
      group_chat_members: {
        Row: {
          group_id: string
          joined_at: string
          user_id: string
        }
        Insert: {
          group_id: string
          joined_at?: string
          user_id: string
        }
        Update: {
          group_id?: string
          joined_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_chat_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "group_chats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_chat_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      group_chat_message_hearts: {
        Row: {
          created_at: string
          group_id: string
          message_id: number
          user_id: string
        }
        Insert: {
          created_at?: string
          group_id: string
          message_id: number
          user_id: string
        }
        Update: {
          created_at?: string
          group_id?: string
          message_id?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_chat_message_hearts_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "group_chats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_chat_message_hearts_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "group_chat_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_chat_message_hearts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      group_chat_messages: {
        Row: {
          author: string
          created_at: string
          gif: string | null
          group_id: string
          id: number
          reply_to: number | null
          text: string
        }
        Insert: {
          author: string
          created_at?: string
          gif?: string | null
          group_id: string
          id?: never
          reply_to?: number | null
          text?: string
        }
        Update: {
          author?: string
          created_at?: string
          gif?: string | null
          group_id?: string
          id?: never
          reply_to?: number | null
          text?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_chat_messages_author_fkey"
            columns: ["author"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_chat_messages_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "group_chats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_chat_messages_reply_to_fkey"
            columns: ["reply_to"]
            isOneToOne: false
            referencedRelation: "group_chat_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      group_chats: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_public: boolean
          title: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_public?: boolean
          title: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_public?: boolean
          title?: string
        }
        Relationships: []
      }
      help_contacts: {
        Row: {
          author: string | null
          created_at: string
          data: string
          description: string | null
          id: number
          public: boolean
          title: string
          type: Database["public"]["Enums"]["contact_type"]
        }
        Insert: {
          author?: string | null
          created_at?: string
          data: string
          description?: string | null
          id?: number
          public?: boolean
          title: string
          type: Database["public"]["Enums"]["contact_type"]
        }
        Update: {
          author?: string | null
          created_at?: string
          data?: string
          description?: string | null
          id?: number
          public?: boolean
          title?: string
          type?: Database["public"]["Enums"]["contact_type"]
        }
        Relationships: []
      }
      interest_tags: {
        Row: {
          author: string
          tag_id: number
        }
        Insert: {
          author: string
          tag_id: number
        }
        Update: {
          author?: string
          tag_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "interest_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "tags"
            referencedColumns: ["id"]
          },
        ]
      }
      invitations: {
        Row: {
          author: string
          created_at: string
          guest: string
          id: number
        }
        Insert: {
          author: string
          created_at?: string
          guest: string
          id?: never
        }
        Update: {
          author?: string
          created_at?: string
          guest?: string
          id?: never
        }
        Relationships: [
          {
            foreignKeyName: "invitations_author_fkey"
            columns: ["author"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invitations_guest_fkey"
            columns: ["guest"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      landing_comments: {
        Row: {
          author: string
          client_hash: string | null
          created_at: string
          hidden: boolean
          id: string
          text: string
        }
        Insert: {
          author: string
          client_hash?: string | null
          created_at?: string
          hidden?: boolean
          id?: string
          text: string
        }
        Update: {
          author?: string
          client_hash?: string | null
          created_at?: string
          hidden?: boolean
          id?: string
          text?: string
        }
        Relationships: []
      }
      messages: {
        Row: {
          author: string
          created_at: string
          gif: string | null
          id: number
          image: string | null
          images: string[] | null
          reply_to: number | null
          text: string
          to: string | null
        }
        Insert: {
          author: string
          created_at?: string
          gif?: string | null
          id?: number
          image?: string | null
          images?: string[] | null
          reply_to?: number | null
          text: string
          to?: string | null
        }
        Update: {
          author?: string
          created_at?: string
          gif?: string | null
          id?: number
          image?: string | null
          images?: string[] | null
          reply_to?: number | null
          text?: string
          to?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "messages_reply_to_fkey"
            columns: ["reply_to"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
        ]
      }
      newsletter_unsubscribes: {
        Row: {
          created_at: string
          email: string
        }
        Insert: {
          created_at?: string
          email: string
        }
        Update: {
          created_at?: string
          email?: string
        }
        Relationships: []
      }
      newsletters: {
        Row: {
          audience: string
          body: string
          created_at: string
          cta_label: string | null
          cta_url: string | null
          error: string | null
          excluded: string[] | null
          failed_count: number
          failed_recipients: string[] | null
          id: number
          recipients: string[] | null
          sent_at: string | null
          sent_count: number
          sent_recipients: string[] | null
          status: string
          subject: string
          title: string | null
        }
        Insert: {
          audience?: string
          body: string
          created_at?: string
          cta_label?: string | null
          cta_url?: string | null
          error?: string | null
          excluded?: string[] | null
          failed_count?: number
          failed_recipients?: string[] | null
          id?: number
          recipients?: string[] | null
          sent_at?: string | null
          sent_count?: number
          sent_recipients?: string[] | null
          status?: string
          subject: string
          title?: string | null
        }
        Update: {
          audience?: string
          body?: string
          created_at?: string
          cta_label?: string | null
          cta_url?: string | null
          error?: string | null
          excluded?: string[] | null
          failed_count?: number
          failed_recipients?: string[] | null
          id?: number
          recipients?: string[] | null
          sent_at?: string | null
          sent_count?: number
          sent_recipients?: string[] | null
          status?: string
          subject?: string
          title?: string | null
        }
        Relationships: []
      }
      posts: {
        Row: {
          author: string
          categories: string
          created_at: string
          id: number
          location: unknown
          text: string
        }
        Insert: {
          author: string
          categories: string
          created_at?: string
          id?: number
          location?: unknown
          text: string
        }
        Update: {
          author?: string
          categories?: string
          created_at?: string
          id?: number
          location?: unknown
          text?: string
        }
        Relationships: [
          {
            foreignKeyName: "posts_author_fkey"
            columns: ["author"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profileRecommendations: {
        Row: {
          author: string
          created_at: string
          id: number
          profile_id: string
        }
        Insert: {
          author: string
          created_at?: string
          id?: number
          profile_id: string
        }
        Update: {
          author?: string
          created_at?: string
          id?: number
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profileRecommendations_author_fkey"
            columns: ["author"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profileRecommendations_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bad_boy: boolean
          created_at: string | null
          emotion_daily_prompt: boolean
          emotion_prompt_asked_at: string | null
          full_name: string
          id: string
          location: unknown
          location_radius_m: number | null
          newsletter: boolean
          newsletter_asked_at: string | null
          notify_email: boolean
          notify_push: boolean
          push_asked_at: string | null
          push_token: string | null
          updated_at: string | null
          username: string | null
          viewed_functions: string[] | null
          website: string | null
        }
        Insert: {
          avatar_url?: string | null
          bad_boy?: boolean
          created_at?: string | null
          emotion_daily_prompt?: boolean
          emotion_prompt_asked_at?: string | null
          full_name: string
          id: string
          location?: unknown
          location_radius_m?: number | null
          newsletter?: boolean
          newsletter_asked_at?: string | null
          notify_email?: boolean
          notify_push?: boolean
          push_asked_at?: string | null
          push_token?: string | null
          updated_at?: string | null
          username?: string | null
          viewed_functions?: string[] | null
          website?: string | null
        }
        Update: {
          avatar_url?: string | null
          bad_boy?: boolean
          created_at?: string | null
          emotion_daily_prompt?: boolean
          emotion_prompt_asked_at?: string | null
          full_name?: string
          id?: string
          location?: unknown
          location_radius_m?: number | null
          newsletter?: boolean
          newsletter_asked_at?: string | null
          notify_email?: boolean
          notify_push?: boolean
          push_asked_at?: string | null
          push_token?: string | null
          updated_at?: string | null
          username?: string | null
          viewed_functions?: string[] | null
          website?: string | null
        }
        Relationships: []
      }
      query_embedding_cache: {
        Row: {
          created_at: string
          embedding: string
          embedding_text: string
          hit_count: number
          last_used_at: string
          model_version: string
          query_hash: string
          query_text: string
        }
        Insert: {
          created_at?: string
          embedding: string
          embedding_text: string
          hit_count?: number
          last_used_at?: string
          model_version: string
          query_hash: string
          query_text: string
        }
        Update: {
          created_at?: string
          embedding?: string
          embedding_text?: string
          hit_count?: number
          last_used_at?: string
          model_version?: string
          query_hash?: string
          query_text?: string
        }
        Relationships: []
      }
      reports: {
        Row: {
          author: string
          created_at: string
          description: string
          id: number
          reason: string
          reported_profile_id: string | null
          target_excerpt: string | null
          target_id: string | null
          target_type: string
        }
        Insert: {
          author: string
          created_at?: string
          description: string
          id?: number
          reason: string
          reported_profile_id?: string | null
          target_excerpt?: string | null
          target_id?: string | null
          target_type?: string
        }
        Update: {
          author?: string
          created_at?: string
          description?: string
          id?: number
          reason?: string
          reported_profile_id?: string | null
          target_excerpt?: string | null
          target_id?: string | null
          target_type?: string
        }
        Relationships: []
      }
      requests: {
        Row: {
          author: string
          created_at: string
          description: string
          embedding: string | null
          embedding_text: string | null
          id: number
          images: string[]
          location: unknown
          solved_at: string | null
          status: string
          tags: string[]
          title: string
        }
        Insert: {
          author: string
          created_at?: string
          description?: string
          embedding?: string | null
          embedding_text?: string | null
          id?: number
          images?: string[]
          location?: unknown
          solved_at?: string | null
          status?: string
          tags?: string[]
          title: string
        }
        Update: {
          author?: string
          created_at?: string
          description?: string
          embedding?: string | null
          embedding_text?: string | null
          id?: number
          images?: string[]
          location?: unknown
          solved_at?: string | null
          status?: string
          tags?: string[]
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "requests_author_fkey"
            columns: ["author"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      tags: {
        Row: {
          created_at: string
          embedded_at: string | null
          embedding: string | null
          id: number
          name: string
          normalized: string
          usage_count: number
        }
        Insert: {
          created_at?: string
          embedded_at?: string | null
          embedding?: string | null
          id?: number
          name: string
          normalized: string
          usage_count?: number
        }
        Update: {
          created_at?: string
          embedded_at?: string | null
          embedding?: string | null
          id?: number
          name?: string
          normalized?: string
          usage_count?: number
        }
        Relationships: []
      }
      user_settings: {
        Row: {
          ai_asked_at: string | null
          ai_enhance: boolean
          author: string
          chat_last_read: Json
          created_at: string
          emotion_daily_prompt: boolean
          emotion_prompt_asked_at: string | null
          encrypted_data: string | null
          home_add_buziness_card_dismissed: boolean
          home_messaging_card_dismissed: boolean
          interests: string[]
          invite_card_dismissed: boolean
          is_it_safe_dismissed: boolean
          newsletter: boolean
          newsletter_asked_at: string | null
          nonce: string | null
          notify_email: boolean
          notify_push: boolean
          push_asked_at: string | null
          saved_buzinesses: Json
          theme_preference: string
          updated_at: string
        }
        Insert: {
          ai_asked_at?: string | null
          ai_enhance?: boolean
          author: string
          chat_last_read?: Json
          created_at?: string
          emotion_daily_prompt?: boolean
          emotion_prompt_asked_at?: string | null
          encrypted_data?: string | null
          home_add_buziness_card_dismissed?: boolean
          home_messaging_card_dismissed?: boolean
          interests?: string[]
          invite_card_dismissed?: boolean
          is_it_safe_dismissed?: boolean
          newsletter?: boolean
          newsletter_asked_at?: string | null
          nonce?: string | null
          notify_email?: boolean
          notify_push?: boolean
          push_asked_at?: string | null
          saved_buzinesses?: Json
          theme_preference?: string
          updated_at?: string
        }
        Update: {
          ai_asked_at?: string | null
          ai_enhance?: boolean
          author?: string
          chat_last_read?: Json
          created_at?: string
          emotion_daily_prompt?: boolean
          emotion_prompt_asked_at?: string | null
          encrypted_data?: string | null
          home_add_buziness_card_dismissed?: boolean
          home_messaging_card_dismissed?: boolean
          interests?: string[]
          invite_card_dismissed?: boolean
          is_it_safe_dismissed?: boolean
          newsletter?: boolean
          newsletter_asked_at?: string | null
          nonce?: string | null
          notify_email?: boolean
          notify_push?: boolean
          push_asked_at?: string | null
          saved_buzinesses?: Json
          theme_preference?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_list_buzinesses: {
        Args: {
          p_limit?: number
          p_offset?: number
          p_public?: boolean
          p_reported?: boolean
          p_search?: string
        }
        Returns: {
          author_bad_boy: boolean
          author_email: string
          author_id: string
          author_name: string
          comment_report_count: number
          created_at: string
          description: string
          id: number
          ingyen: boolean
          public: boolean
          report_count: number
          title: string
          total_count: number
        }[]
      }
      admin_list_help_contacts: {
        Args: {
          p_limit?: number
          p_offset?: number
          p_search?: string
          p_status?: string
        }
        Returns: {
          author_email: string
          author_id: string
          author_name: string
          created_at: string
          data: string
          description: string
          id: number
          public: boolean
          title: string
          total_count: number
          type: string
        }[]
      }
      admin_list_reports: {
        Args: {
          p_content_id?: number
          p_content_type?: string
          p_limit?: number
          p_offset?: number
          p_reason?: string
          p_reported_id?: string
          p_target_type?: string
        }
        Returns: {
          author_email: string
          author_id: string
          author_name: string
          content_id: number
          content_title: string
          content_type: string
          created_at: string
          description: string
          id: number
          reason: string
          reported_bad_boy: boolean
          reported_email: string
          reported_id: string
          reported_name: string
          target_excerpt: string
          target_id: string
          target_type: string
          total_count: number
        }[]
      }
      admin_list_requests: {
        Args: {
          p_limit?: number
          p_offset?: number
          p_reported?: boolean
          p_search?: string
          p_status?: string
        }
        Returns: {
          author_bad_boy: boolean
          author_email: string
          author_id: string
          author_name: string
          comment_report_count: number
          created_at: string
          description: string
          id: number
          report_count: number
          solved_at: string
          status: string
          tags: string[]
          title: string
          total_count: number
        }[]
      }
      admin_list_users: {
        Args: {
          p_bad_boy?: boolean
          p_limit?: number
          p_offset?: number
          p_reported?: boolean
          p_search?: string
        }
        Returns: {
          bad_boy: boolean
          buziness_count: number
          email: string
          email_confirmed: boolean
          full_name: string
          id: string
          last_sign_in_at: string
          registered_at: string
          report_count: number
          total_count: number
          username: string
        }[]
      }
      admin_weekly_stats: {
        Args: { p_from: string; p_to: string }
        Returns: Json
      }
      count_user_contacts: { Args: { user_id: string }; Returns: number }
      get_app_version_status: {
        Args: { p_platform: string; p_version: string }
        Returns: {
          latest_version: string
          message: string
          min_version: string
          status: string
          update_url: string
        }[]
      }
      get_my_notification_prefs: {
        Args: never
        Returns: {
          ai_asked_at: string
          ai_enhance: boolean
          emotion_daily_prompt: boolean
          emotion_prompt_asked_at: string
          newsletter: boolean
          newsletter_asked_at: string
          notify_email: boolean
          notify_push: boolean
          push_asked_at: string
        }[]
      }
      get_my_profile_location: {
        Args: never
        Returns: {
          location_radius_m: number
          location_wkt: string
        }[]
      }
      get_newsletter_recipients: {
        Args: { p_audience?: string; p_emails?: string[]; p_exclude?: string[] }
        Returns: {
          email: string
          full_name: string
        }[]
      }
      get_notification_prefs_for: {
        Args: { user_id: string }
        Returns: {
          email: string
          full_name: string
          newsletter: boolean
          notify_email: boolean
          notify_push: boolean
          push_token: string
        }[]
      }
      get_popular_search_queries: {
        Args: { p_limit?: number; p_prefix?: string }
        Returns: {
          hit_count: number
          query_text: string
        }[]
      }
      get_public_buziness: { Args: { p_id: number }; Returns: Json }
      get_public_profile_card: {
        Args: { p_id: string }
        Returns: {
          avatar_url: string
          full_name: string
          id: string
          username: string
        }[]
      }
      hybrid_buziness_search: {
        Args: {
          distance_sort?: number
          filter_bad_boy?: boolean
          filter_ingyen?: boolean
          fts_weight?: number
          lat: number
          long: number
          match_threshold?: number
          max_distance?: number
          query_embedding: string
          query_text: string
          recommendation_sort?: number
          score_sort?: number
          semantic_weight?: number
          skip?: number
          take?: number
        }
        Returns: {
          author: string
          created_at: string
          defaultcontact: number
          description: string
          distance: number
          id: number
          images: string[]
          ingyen: boolean
          lat: number
          location: unknown
          long: number
          recommendations: number
          score: number
          title: string
        }[]
      }
      in_my_world: { Args: { other: string }; Returns: boolean }
      interest_buziness_feed: {
        Args: {
          p_bad_boy?: boolean
          p_ingyen?: boolean
          p_interests: string[]
          p_lat?: number
          p_long?: number
          p_match_threshold?: number
          p_max_distance?: number
          p_semantic?: boolean
          p_skip?: number
          p_take?: number
        }
        Returns: {
          author: string
          created_at: string
          defaultcontact: number
          description: string
          distance: number
          id: number
          images: string[]
          ingyen: boolean
          is_match: boolean
          lat: number
          location: unknown
          long: number
          radius: number
          recommendations: number
          title: string
        }[]
      }
      is_bad_boy: { Args: never; Returns: boolean }
      is_blocked_by: { Args: { other_user: string }; Returns: boolean }
      is_group_chat_member: {
        Args: { p_group_id: string; p_user_id: string }
        Returns: boolean
      }
      is_public_group_chat: { Args: { p_group_id: string }; Returns: boolean }
      nearby_buziness: {
        Args: {
          lat: number
          long: number
          maxdistance: number
          search: string
          skip: number
          take: number
        }
        Returns: {
          author: string
          created_at: string
          description: string
          distance: number
          id: number
          lat: number
          location: unknown
          long: number
          recommendations: number
          title: string
        }[]
      }
      nearby_posts: {
        Args: { lat: number; long: number; search: string; skip: number }
        Returns: {
          author: string
          categories: string
          created_at: string
          distance: number
          id: number
          lat: number
          location: unknown
          long: number
          text: string
        }[]
      }
      nearest_profiles: {
        Args: {
          p_distance: number
          p_lat: number
          p_long: number
          skip?: number
          take?: number
        }
        Returns: {
          avatar_url: string
          buzinesses: Json
          created_at: string
          distance: number
          full_name: string
          id: string
          lat: number
          long: number
          recommendations: number
          username: string
          website: string
        }[]
      }
      newest_buziness: {
        Args: {
          distance: number
          full_text_weight?: number
          lat: number
          long: number
          match_threshold?: number
          rrf_k?: number
          semantic_weight?: number
          skip?: number
          take?: number
        }
        Returns: {
          author: string
          created_at: string
          description: string
          distance: number
          id: number
          images: string[]
          lat: number
          location: unknown
          long: number
          recommendations: number
          title: string
        }[]
      }
      newest_users: {
        Args: {
          distance: number
          full_text_weight?: number
          lat: number
          long: number
          match_threshold?: number
          rrf_k?: number
          semantic_weight?: number
          skip?: number
          take?: number
        }
        Returns: {
          author: string
          created_at: string
          description: string
          distance: number
          id: number
          images: string[]
          lat: number
          location: unknown
          long: number
          recommendations: number
          title: string
        }[]
      }
      newsletter_unsubscribe: { Args: { p_email: string }; Returns: boolean }
      normalize_tag: { Args: { p_tag: string }; Returns: string }
      parse_app_version: { Args: { v: string }; Returns: number[] }
      post_landing_comment: {
        Args: { p_author: string; p_text: string }
        Returns: {
          author: string
          created_at: string
          id: string
          text: string
        }[]
      }
      requests_feed: {
        Args: {
          p_interests?: string[]
          p_lat?: number
          p_long?: number
          p_match_threshold?: number
          p_max_distance?: number
          p_query?: string
          p_query_embedding?: string
          p_scope?: string
          p_skip?: number
          p_take?: number
        }
        Returns: {
          author: string
          author_avatar: string | null
          author_name: string | null
          comment_count: number
          created_at: string
          description: string
          distance: number | null
          id: number
          images: string[]
          is_interest_match: boolean
          is_match: boolean
          lat: number | null
          long: number | null
          solved_at: string | null
          status: string
          tags: string[]
          title: string
        }[]
      }
      search_tags: {
        Args: { p_limit?: number; p_prefix: string }
        Returns: {
          name: string
          usage_count: number
        }[]
      }
      sync_buziness_tags: {
        Args: { p_buziness_id: number; p_tags: string[] }
        Returns: undefined
      }
      sync_interest_tags: {
        Args: { p_author: string; p_tags: string[] }
        Returns: undefined
      }
      tags_pending_embedding: {
        Args: { p_limit?: number }
        Returns: {
          id: number
          name: string
        }[]
      }
      update_my_profile_location: {
        Args: { lat: number; long: number; radius_m: number }
        Returns: undefined
      }
      update_my_push_token: { Args: { token: string }; Returns: undefined }
      user_has_buziness: { Args: { user_id: string }; Returns: boolean }
    }
    Enums: {
      contact_type:
        | "TEL"
        | "EMAIL"
        | "WEB"
        | "OTHER"
        | "INSTAGRAM"
        | "FACEBOOK"
        | "PLACE"
        | "MESSAGE"
        | "I-HELP-YOU"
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      contact_type: [
        "TEL",
        "EMAIL",
        "WEB",
        "OTHER",
        "INSTAGRAM",
        "FACEBOOK",
        "PLACE",
        "MESSAGE",
        "I-HELP-YOU",
      ],
    },
  },
} as const

