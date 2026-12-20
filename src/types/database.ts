/**
 * Exact Supabase Database Schema Types for Restaurant Manager
 * Matches tables: menu, orders, order_menu, reservations, staff
 */

export type OrderItemStatus = 'pending' | 'ready' | 'served' | 'paid' | 'cancelled';

export type StaffRole = 'Waiter' | 'Kitchen Staff' | 'Manager';

// Table: menu
// item (varchar, NOT NULL)
// fiyat (integer, nullable)
// itemid (varchar, PRIMARY KEY, generated automatically)
export interface MenuItem {
  itemid: string;
  item: string;
  fiyat: number | null;
  category?: string; // UI convenience helper
  description?: string;
}

// Table: orders
// order_code (varchar, PRIMARY KEY, generated automatically using PostgreSQL sequence)
// table_number (varchar, NOT NULL)
// order_time (timestamp, default CURRENT_TIMESTAMP)
// note (text, nullable)
// staff_name (varchar, NOT NULL)
// reservation_code (varchar, nullable)
export interface Order {
  order_code: string;
  table_number: string;
  order_time: string; // ISO timestamp
  note: string | null;
  staff_name: string;
  reservation_code: string | null;
}

// Table: order_menu
// Composite Primary Key: (order_code, menu_item)
// order_code (varchar, part of composite PRIMARY KEY)
// menu_item (varchar, part of composite PRIMARY KEY)
// quantity (integer, default 1)
// order_time (timestamp, default CURRENT_TIMESTAMP)
// status (varchar, default 'pending')
export interface OrderMenu {
  order_menu_id: string;
  order_code: string;
  menu_item: string;
  quantity: number;
  is_custom: boolean;
  is_complimentary?: boolean;
  unit_price: number | null;
  order_time: string;
  status: OrderItemStatus;
}

// Table: reservations
// reservation_code (varchar, PRIMARY KEY)
// customer_name (varchar)
// phone (varchar)
// reservation_time (timestamp)
export interface Reservation {
  reservation_code: string;
  customer_name: string;
  phone: string;
  reservation_time: string; // ISO timestamp
  table_number?: string;
  party_size?: number;
  notes?: string;
}

// Table: staff
// staff_name (varchar)
// role (varchar)
export interface Staff {
  staff_name: string;
  role: StaffRole;
}

// Enriched Order for UI presentation with its menu items
export interface OrderWithItems extends Order {
  table_label?: string;
  items: (OrderMenu & { fiyat?: number | null })[];
  totalAmount: number;
  itemCount: number;
  statusSummary: {
    pending: number;
    ready: number;
    served: number;
    paid: number;
    cancelled: number;
    isFullyPaid: boolean;
    isFullyServed: boolean;
  };
}
