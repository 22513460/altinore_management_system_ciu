import { OrderMenu, MenuItem, OrderWithItems, Order, OrderItemStatus } from '../types/database';
import { getTableCode } from './tableMapping';

/**
 * Calculates the total cost for an array of order items based on the menu catalog.
 */
export function calculateOrderTotal(
  items: OrderMenu[],
  menuMap: Map<string, MenuItem> | Record<string, MenuItem>
): number {
  return items.reduce((sum, item) => {
    const menuItem = menuMap instanceof Map ? menuMap.get(item.menu_item) : menuMap[item.menu_item];
    const unitPrice = item.unit_price ?? menuItem?.fiyat ?? 0;
    return sum + (item.is_complimentary || item.status === 'cancelled' ? 0 : unitPrice * (item.quantity || 1));
  }, 0);
}

/**
 * Counts item statuses across a set of order menu items.
 */
export function countItemsByStatus(items: OrderMenu[]): {
  pending: number;
  ready: number;
  served: number;
  paid: number;
  cancelled: number;
  total: number;
} {
  const counts = { pending: 0, ready: 0, served: 0, paid: 0, cancelled: 0, total: 0 };
  for (const item of items) {
    const qty = item.quantity || 1;
    counts.total += qty;
    if (item.status === 'pending') counts.pending += qty;
    else if (item.status === 'ready') counts.ready += qty;
    else if (item.status === 'served') counts.served += qty;
    else if (item.status === 'paid') counts.paid += qty;
    else if (item.status === 'cancelled' || item.status === 'canceled') counts.cancelled += qty;
  }
  return counts;
}

/**
 * Calculates overall statistics across all orders for the dashboard cards.
 */
export function calculateDashboardStats(orders: OrderWithItems[]): {
  pendingCount: number;
  readyCount: number;
  servedCount: number;
  paidCount: number;
  totalOrders: number;
  activeOrders: number;
} {
  let pendingCount = 0;
  let readyCount = 0;
  let servedCount = 0;
  let paidCount = 0;
  let activeOrders = 0;

  for (const order of orders) {
    if (getOrderArchiveStatus(order) !== 'active') continue;
    const counts = countItemsByStatus(order.items);
    pendingCount += counts.pending;
    readyCount += counts.ready;
    servedCount += counts.served;
    paidCount += counts.paid;

    // An order is active if not all items are paid
    if (counts.pending > 0 || counts.ready > 0 || counts.served > 0) {
      activeOrders++;
    }
  }

  return {
    pendingCount,
    readyCount,
    servedCount,
    paidCount,
    totalOrders: orders.length,
    activeOrders,
  };
}

/**
 * Filters orders by search term (order code or staff) and table location.
 */
export function filterOrders(
  orders: OrderWithItems[],
  options: {
    searchTerm?: string;
    tableFilter?: string; // 'all' | 'takeaway' | 'Table X'
    statusFilter?: string; // 'all' | 'active' | 'pending' | 'ready' | 'served' | 'paid'
  }
): OrderWithItems[] {
  const query = options.searchTerm?.trim().toLowerCase() || '';
  const table = options.tableFilter || 'all';
  const status = options.statusFilter || 'all';

  return orders.filter((order) => {
    // Search match
    if (query) {
      const matchCode = order.order_code.toLowerCase().includes(query);
      const matchStaff = order.staff_name.toLowerCase().includes(query);
      const matchItem = order.items.some((i) => i.menu_item.toLowerCase().includes(query));
      if (!matchCode && !matchStaff && !matchItem) return false;
    }

    // Table match
    if (table !== 'all') {
      const filterCode = getTableCode(table) || table;
      const orderCode = getTableCode(order.table_number) || order.table_number;
      if (filterCode === 'TW') {
        if (orderCode !== 'TW') return false;
      } else {
        if (orderCode.toLowerCase() !== filterCode.toLowerCase()) return false;
      }
    }

    // Status filter
    if (status !== 'all') {
      if (status === 'active') {
        return getOrderArchiveStatus(order) === 'active';
      }
      return order.items.some((i) => i.status === status);
    }

    return true;
  });
}

export interface KitchenItemRow {
  order_menu_id: string;
  is_custom: boolean;
  is_complimentary?: boolean;
  order_code: string;
  table_number: string;
  menu_item: string;
  quantity: number;
  order_time: string;
  status: OrderItemStatus;
  note: string | null;
  staff_name: string;
  elapsedMinutes: number;
  urgency: 'normal' | 'warning' | 'urgent';
}

/**
 * Groups and transforms orders into flat items for Kitchen Display System (KDS).
 */
export function extractKitchenItems(
  orders: OrderWithItems[],
  currentDate = new Date()
): {
  pendingItems: KitchenItemRow[];
  readyItems: KitchenItemRow[];
  servedItems: KitchenItemRow[];
} {
  const pendingItems: KitchenItemRow[] = [];
  const readyItems: KitchenItemRow[] = [];
  const servedItems: KitchenItemRow[] = [];

  for (const order of orders) {
    const orderDate = new Date(order.order_time);
    const elapsedMinutes = Math.max(0, Math.floor((currentDate.getTime() - orderDate.getTime()) / 60000));
    const urgency: 'normal' | 'warning' | 'urgent' =
      elapsedMinutes > 20 ? 'urgent' : elapsedMinutes > 10 ? 'warning' : 'normal';

    for (const item of order.items) {
      const row: KitchenItemRow = {
        order_menu_id: item.order_menu_id,
        is_custom: item.is_custom ?? false,
        is_complimentary: item.is_complimentary ?? false,
        order_code: order.order_code,
        table_number: order.table_number,
        menu_item: item.menu_item,
        quantity: item.quantity,
        order_time: item.order_time || order.order_time,
        status: item.status,
        note: order.note,
        staff_name: order.staff_name,
        elapsedMinutes,
        urgency,
      };

      if (item.status === 'pending') {
        pendingItems.push(row);
      } else if (item.status === 'ready') {
        readyItems.push(row);
      } else if (item.status === 'served') {
        servedItems.push(row);
      }
    }
  }

  // Sort items: oldest orders first
  const sortByTime = (a: KitchenItemRow, b: KitchenItemRow) =>
    new Date(a.order_time).getTime() - new Date(b.order_time).getTime();

  pendingItems.sort(sortByTime);
  readyItems.sort(sortByTime);
  servedItems.sort(sortByTime);

  return { pendingItems, readyItems, servedItems };
}

/**
 * Returns the next logical status transition for a kitchen item.
 */
export function getNextKitchenStatus(status: OrderItemStatus): OrderItemStatus | null {
  if (status === 'pending') return 'ready';
  if (status === 'ready') return 'served';
  return null;
}

/** Completed orders remain in the database, but are separated from active operations. */
export function getOrderArchiveStatus(order: OrderWithItems): 'active' | 'paid' | 'cancelled' {
  if (!order.items.length) return 'active';
  if (order.items.every(item => (item.status === 'cancelled' || item.status === 'canceled'))) return 'cancelled';
  if (order.items.every(item => item.status === 'paid' || item.status === 'cancelled' || item.status === 'canceled')) return 'paid';
  return 'active';
}

/** Revenue only includes paid items; cancelled items are excluded. */
export function getPaidRevenue(order: OrderWithItems): number {
  return order.items.reduce((sum, item) => sum + (item.status === 'paid' && !item.is_complimentary ? (item.fiyat ?? 0) * item.quantity : 0), 0);
}
