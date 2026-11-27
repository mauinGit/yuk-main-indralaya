/**
 * Tipe database Supabase.
 * Ditulis manual mengikuti supabase/migrations. Setelah project Supabase aktif,
 * file ini bisa digenerate ulang dengan:
 *   npx supabase gen types typescript --project-id <id> --schema public > src/types/database.ts
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type UserRole = "member" | "admin";
export type EventType = "rutin" | "khusus";
export type EventStatus = "draft" | "published" | "selesai" | "dibatalkan";
export type PriceType = "gratis" | "nominal" | "donasi";
export type RegistrationStatus = "registered" | "cancelled";

type Timestamp = string;

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string;
          email: string;
          whatsapp: string | null;
          domicile: string | null;
          role: UserRole;
          consent_at: Timestamp | null;
          created_at: Timestamp;
          updated_at: Timestamp;
        };
        Insert: never;
        Update: {
          full_name?: string;
          whatsapp?: string | null;
          domicile?: string | null;
        };
        Relationships: [];
      };
      categories: {
        Row: {
          id: string;
          name: string;
          slug: string;
          description: string | null;
          image_url: string | null;
          schedule_note: string | null;
          color: string;
          is_active: boolean;
          sort_order: number;
          created_at: Timestamp;
          updated_at: Timestamp;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          description?: string | null;
          image_url?: string | null;
          schedule_note?: string | null;
          color?: string;
          is_active?: boolean;
          sort_order?: number;
        };
        Update: {
          name?: string;
          slug?: string;
          description?: string | null;
          image_url?: string | null;
          schedule_note?: string | null;
          color?: string;
          is_active?: boolean;
          sort_order?: number;
        };
        Relationships: [];
      };
      events: {
        Row: {
          id: string;
          slug: string;
          title: string;
          category_id: string;
          type: EventType;
          description: string;
          cover_url: string | null;
          starts_at: Timestamp;
          ends_at: Timestamp;
          location: string;
          maps_url: string | null;
          pic_name: string;
          quota: number;
          registered_count: number;
          registration_deadline: Timestamp;
          price_type: PriceType;
          price_amount: number | null;
          is_featured: boolean;
          status: EventStatus;
          tutor_confirmed: boolean;
          published_by: string | null;
          published_at: Timestamp | null;
          created_by: string | null;
          created_at: Timestamp;
          updated_at: Timestamp;
        };
        Insert: {
          id?: string;
          slug: string;
          title: string;
          category_id: string;
          type?: EventType;
          description?: string;
          cover_url?: string | null;
          starts_at: Timestamp;
          ends_at: Timestamp;
          location: string;
          maps_url?: string | null;
          pic_name: string;
          quota: number;
          registration_deadline: Timestamp;
          price_type?: PriceType;
          price_amount?: number | null;
          is_featured?: boolean;
        };
        Update: {
          slug?: string;
          title?: string;
          category_id?: string;
          type?: EventType;
          description?: string;
          cover_url?: string | null;
          starts_at?: Timestamp;
          ends_at?: Timestamp;
          location?: string;
          maps_url?: string | null;
          pic_name?: string;
          quota?: number;
          registration_deadline?: Timestamp;
          price_type?: PriceType;
          price_amount?: number | null;
          is_featured?: boolean;
          status?: EventStatus;
          tutor_confirmed?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "events_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "events_published_by_fkey";
            columns: ["published_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "events_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      registrations: {
        Row: {
          id: string;
          event_id: string;
          user_id: string;
          status: RegistrationStatus;
          attended: boolean | null;
          registered_at: Timestamp;
          cancelled_at: Timestamp | null;
          created_at: Timestamp;
        };
        Insert: never;
        Update: {
          status?: RegistrationStatus;
          attended?: boolean | null;
        };
        Relationships: [
          {
            foreignKeyName: "registrations_event_id_fkey";
            columns: ["event_id"];
            isOneToOne: false;
            referencedRelation: "events";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "registrations_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      announcements: {
        Row: {
          id: string;
          title: string;
          body: string;
          publish_at: Timestamp;
          created_by: string | null;
          created_at: Timestamp;
          updated_at: Timestamp;
        };
        Insert: {
          id?: string;
          title: string;
          body: string;
          publish_at?: Timestamp;
        };
        Update: {
          title?: string;
          body?: string;
          publish_at?: Timestamp;
        };
        Relationships: [
          {
            foreignKeyName: "announcements_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      give_consent: { Args: Record<PropertyKey, never>; Returns: undefined };
      normalize_whatsapp: { Args: { p_input: string }; Returns: string | null };
      cancellation_deadline: { Args: { p_starts_at: Timestamp }; Returns: Timestamp };
      register_for_event: {
        Args: { p_event_id: string };
        Returns: Database["public"]["Tables"]["registrations"]["Row"];
      };
      cancel_registration: {
        Args: { p_event_id: string };
        Returns: Database["public"]["Tables"]["registrations"]["Row"];
      };
      set_member_role: {
        Args: { p_user_id: string; p_role: UserRole };
        Returns: Database["public"]["Tables"]["profiles"]["Row"];
      };
      get_community_stats: {
        Args: Record<PropertyKey, never>;
        Returns: { member_count: number; events_held: number; active_categories: number }[];
      };
    };
    Enums: {
      user_role: UserRole;
      event_type: EventType;
      event_status: EventStatus;
      price_type: PriceType;
      registration_status: RegistrationStatus;
    };
    CompositeTypes: { [_ in never]: never };
  };
};

type PublicSchema = Database["public"];
export type Tables<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Row"];
export type TablesInsert<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Insert"];
export type TablesUpdate<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Update"];

export type Profile = Tables<"profiles">;
export type Category = Tables<"categories">;
export type EventRow = Tables<"events">;
export type Registration = Tables<"registrations">;
export type Announcement = Tables<"announcements">;
