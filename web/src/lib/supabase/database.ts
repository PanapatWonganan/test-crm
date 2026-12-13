export type CustomerStatus = "new" | "following_up" | "active" | "inactive";
export type OrderStatus = "draft" | "confirmed" | "fulfilled" | "cancelled";
type CrmRole = "admin" | "staff";

type ProductDetails = {
  sku: string;
  name: string;
  pack_size: string | null;
  unit_price: number;
  is_active: boolean;
};

export type OrderItemInput = { product_id: string; quantity: number; unit_price: number | null };

// The application uses only these relations from the CRM migrations.
export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          display_name: string;
          role: CrmRole;
          is_active: boolean;
          created_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      customers: {
        Row: {
          id: string;
          customer_code: string | null;
          name: string;
          status: CustomerStatus;
          owner_id: string;
          created_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      products: {
        Row: ProductDetails & { id: string; created_at: string };
        Insert: ProductDetails;
        Update: Partial<ProductDetails>;
        Relationships: [];
      };
      orders: {
        Row: {
          id: string;
          customer_id: string;
          source: string;
          order_number: string;
          status: OrderStatus;
          ordered_at: string;
          created_at: string;
          created_by: string | null;
        };
        Insert: never;
        Update: never;
        Relationships: [{
          foreignKeyName: "orders_customer_id_fkey";
          columns: ["customer_id"];
          isOneToOne: false;
          referencedRelation: "customers";
          referencedColumns: ["id"];
        }];
      };
      order_items: {
        Row: {
          id: string;
          order_id: string;
          product_id: string;
          product_sku: string;
          product_name: string;
          pack_size: string | null;
          quantity: number;
          unit_price: number;
          line_total: number;
          created_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [{
          foreignKeyName: "order_items_order_id_fkey";
          columns: ["order_id"];
          isOneToOne: false;
          referencedRelation: "orders";
          referencedColumns: ["id"];
        }, {
          foreignKeyName: "order_items_product_id_fkey";
          columns: ["product_id"];
          isOneToOne: false;
          referencedRelation: "products";
          referencedColumns: ["id"];
        }];
      };
    };
    Views: {
      customer_order_summary: {
        Row: {
          customer_id: string;
          customer_code: string | null;
          name: string;
          status: CustomerStatus;
          owner_id: string;
          created_at: string;
          order_count: number;
        };
        Relationships: [];
      };
    };
    Functions: {
      create_crm_order: {
        Args: {
          p_customer_id: string;
          p_order_number: string;
          p_status: OrderStatus;
          p_ordered_at: string | null;
          p_items: OrderItemInput[];
        };
        Returns: string;
      };
      add_crm_order_items: {
        Args: { p_order_id: string; p_items: OrderItemInput[] };
        Returns: undefined;
      };
    };
    Enums: {
      crm_customer_status: CustomerStatus;
      crm_order_status: OrderStatus;
      crm_role: CrmRole;
    };
    CompositeTypes: Record<never, never>;
  };
};
