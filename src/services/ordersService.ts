import { fromOrderRow } from './orderItemsService';
import { Order, OrderMenu, OrderWithItems, OrderItemStatus } from '../types/database';
import { supabase, isSupabaseConfigured } from './supabaseClient';
import { LocalStore } from './localStorageStore';
import { orderItemsService } from './orderItemsService';
import { menuService } from './menuService';
import { calculateOrderTotal, countItemsByStatus } from '../utils/orderCalculations';
import { isValidTableCode, getTableLabel, TABLE_OPTIONS } from '../utils/tableMapping';

export interface CreateOrderInput {
  table_number: string;
  staff_name: string;
  note?: string | null;
  reservation_code?: string | null;
  items: {
    menu_item: string;
    quantity: number;
    is_custom?: boolean;
    is_complimentary?: boolean;
    unit_price?: number;
  }[];
}

export const ordersService = {
  async getOrders(): Promise<OrderWithItems[]> {
    let orders: Order[] = [];
    let orderMenuItems: OrderMenu[] = [];

    if (isSupabaseConfigured && supabase) {
      const { data: ordersData, error: ordersErr } = await supabase
        .from('orders')
        .select('*')
        .order('order_time', { ascending: false });

      if (ordersErr) {
        console.error('Error fetching orders from Supabase:', ordersErr);
        throw ordersErr;
      }
      orders = ordersData as Order[];

      const { data: menuData, error: menuErr } = await supabase
        .from('order_items')
        .select('*');

      if (menuErr) {
        console.error('Error fetching order_menu from Supabase:', menuErr);
        throw menuErr;
      }
      orderMenuItems = (menuData || []).map(fromOrderRow);
    } else {
      orders = LocalStore.getOrders();
      orderMenuItems = LocalStore.getOrderMenu();
    }

    const menuCatalog = await menuService.getMenuItems();
    const menuMap = new Map(menuCatalog.map((m) => [m.item, m]));

    // Group items by order_code
    const itemsByOrder = new Map<string, OrderMenu[]>();
    for (const item of orderMenuItems) {
      const list = itemsByOrder.get(item.order_code) || [];
      list.push(item);
      itemsByOrder.set(item.order_code, list);
    }

    // Enrich orders
    return orders.map((order) => {
      const rawItems = itemsByOrder.get(order.order_code) || [];
      const enrichedItems = rawItems.map((ri) => ({
        ...ri,
        fiyat: ri.unit_price ?? menuMap.get(ri.menu_item)?.fiyat ?? null,
      }));

      const counts = countItemsByStatus(enrichedItems);
      const totalAmount = calculateOrderTotal(rawItems, menuMap);

      return {
        ...order,
        table_label: getTableLabel(order.table_number),
        items: enrichedItems,
        totalAmount,
        itemCount: counts.total,
        statusSummary: {
          pending: counts.pending,
          ready: counts.ready,
          served: counts.served,
          paid: counts.paid,
          cancelled: counts.cancelled,
          isFullyPaid: counts.total > 0 && counts.paid + counts.cancelled === counts.total && counts.paid > 0,
          isFullyServed: counts.total > 0 && (counts.served + counts.paid === counts.total),
        },
      };
    });
  },

  /**
   * Creates an order and its items.
   * If using Supabase:
   *   1. Inserts into orders table WITHOUT providing order_code (DB generates it automatically).
   *   2. Retrieves the returned generated order_code.
   *   3. Inserts items into order_menu table with the returned order_code and status: 'pending'.
   */
  async createOrder(input: CreateOrderInput): Promise<OrderWithItems> {
    if (!input.items || input.items.length === 0) {
      throw new Error('An order must contain at least one menu item.');
    }

    // Validate table code: reject invalid codes instead of silently modifying them (Requirement 6)
    if (!isValidTableCode(input.table_number)) {
      throw new Error(
        `Invalid table code: "${input.table_number}". Valid codes are: ${TABLE_OPTIONS.map((t) => t.value).join(', ')}`
      );
    }

    for (const item of input.items) {
      if (!item.menu_item.trim() || !Number.isInteger(item.quantity) || item.quantity < 1 || (item.is_custom && (!Number.isFinite(item.unit_price) || (item.unit_price ?? -1) < 0))) throw new Error('Invalid order item, quantity or custom price');
    }
    const priceCatalog = await menuService.getMenuItems();
    const priceMap = new Map(priceCatalog.map(item => [item.item, item.fiyat]));
    const orderTime = new Date().toISOString();

    if (isSupabaseConfigured && supabase) {
      const catalogByName = new Map(priceCatalog.map(m => [m.item, m]));
      const itemsPayload = input.items.map(it => {
        const product = catalogByName.get(it.menu_item);
        if (!it.is_custom && (!product || product.fiyat == null)) throw new Error('Sale price must be configured: ' + it.menu_item);
        return { item_id: it.is_custom ? null : Number(product!.itemid), menu_item: it.menu_item, quantity: it.quantity, is_custom: it.is_custom ?? false, is_complimentary: it.is_complimentary ?? false, unit_price: it.is_custom ? it.unit_price : product!.fiyat };
      });
      const {data: result, error: orderErr} = await supabase.rpc('create_order_with_items', {p_table_number:input.table_number,p_staff_name:input.staff_name,p_note:input.note||null,p_reservation_code:input.reservation_code||null,p_items:itemsPayload});
      if (orderErr) throw orderErr;
      const orderData = result.order;
      const insertedItems: OrderMenu[] = (result.items || []).map(fromOrderRow);

      const menuCatalog = await menuService.getMenuItems();
      const menuMap = new Map(menuCatalog.map((m) => [m.item, m]));

      const enrichedItems = (insertedItems as OrderMenu[]).map((ri) => ({
        ...ri,
        fiyat: ri.unit_price ?? menuMap.get(ri.menu_item)?.fiyat ?? null,
      }));

      const counts = countItemsByStatus(enrichedItems);
      const totalAmount = calculateOrderTotal(insertedItems as OrderMenu[], menuMap);

      return {
        ...(orderData as Order),
        items: enrichedItems,
        totalAmount,
        itemCount: counts.total,
        statusSummary: {
          pending: counts.pending,
          ready: counts.ready,
          served: counts.served,
          paid: counts.paid,
          cancelled: counts.cancelled,
          isFullyPaid: counts.total > 0 && counts.paid + counts.cancelled === counts.total && counts.paid > 0,
          isFullyServed: counts.total > 0 && (counts.served + counts.paid === counts.total),
        },
      };
    }

    // Mock Mode: Generate order_code locally
    const orderCode = LocalStore.getNextOrderCode();
    const newOrder: Order = {
      order_code: orderCode,
      table_number: input.table_number,
      order_time: orderTime,
      note: input.note || null,
      staff_name: input.staff_name,
      reservation_code: input.reservation_code || null,
    };

    const newItems: OrderMenu[] = input.items.map((it) => ({
      order_menu_id: LocalStore.getNextOrderMenuId(),
      is_custom: it.is_custom ?? false,
      unit_price: it.is_custom ? it.unit_price! : (it.unit_price ?? priceMap.get(it.menu_item) ?? 0),
      order_code: orderCode,
      menu_item: it.menu_item,
      quantity: it.quantity,
      order_time: orderTime,
      status: 'pending',
    }));

    // Save to local storage
    const currentOrders = LocalStore.getOrders();
    LocalStore.saveOrders([newOrder, ...currentOrders]);

    const currentMenu = LocalStore.getOrderMenu();
    LocalStore.saveOrderMenu([...newItems, ...currentMenu]);

    const menuCatalog = await menuService.getMenuItems();
    const menuMap = new Map(menuCatalog.map((m) => [m.item, m]));

    const enrichedItems = newItems.map((ri) => ({
      ...ri,
      fiyat: ri.unit_price ?? menuMap.get(ri.menu_item)?.fiyat ?? null,
    }));

    const counts = countItemsByStatus(enrichedItems);
    const totalAmount = calculateOrderTotal(newItems, menuMap);

    return {
      ...newOrder,
      items: enrichedItems,
      totalAmount,
      itemCount: counts.total,
      statusSummary: {
        pending: counts.pending,
        ready: counts.ready,
        served: counts.served,
        paid: counts.paid,
        cancelled: counts.cancelled,
        isFullyPaid: false,
        isFullyServed: false,
      },
    };
  },

  async updateOrder(
    orderCode: string,
    updates: Partial<Pick<Order, 'table_number' | 'staff_name' | 'note' | 'reservation_code'>>
  ): Promise<void> {
    if (updates.table_number !== undefined && !isValidTableCode(updates.table_number)) {
      throw new Error(
        `Invalid table code: "${updates.table_number}". Valid codes are: ${TABLE_OPTIONS.map((t) => t.value).join(', ')}`
      );
    }

    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase
        .from('orders')
        .update(updates)
        .eq('order_code', orderCode);

      if (error) {
        console.error('Error updating order in Supabase:', error);
        throw error;
      }
      return;
    }

    const orders = LocalStore.getOrders();
    const idx = orders.findIndex((o) => o.order_code === orderCode);
    if (idx !== -1) {
      orders[idx] = { ...orders[idx], ...updates };
      LocalStore.saveOrders(orders);
    }
  },

  async deleteOrder(orderCode: string): Promise<boolean> {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('orders').delete().eq('order_code', orderCode);
      if (error) {
        console.error('Error deleting order from Supabase:', error);
        throw error;
      }
      return true;
    }

    const orders = LocalStore.getOrders().filter((o) => o.order_code !== orderCode);
    LocalStore.saveOrders(orders);

    const orderMenu = LocalStore.getOrderMenu().filter((om) => om.order_code !== orderCode);
    LocalStore.saveOrderMenu(orderMenu);
    return true;
  },
};
