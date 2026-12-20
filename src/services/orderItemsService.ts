import { OrderItemStatus, OrderMenu } from '../types/database';
import { supabase, isSupabaseConfigured } from './supabaseClient';
import { LocalStore } from './localStorageStore';

export const fromOrderRow = (row: any): OrderMenu => ({ ...row, order_menu_id: row.order_item_id });

export const orderItemsService = {
  async getOrderItems(orderCode?: string): Promise<OrderMenu[]> {
    if (isSupabaseConfigured && supabase) {
      let query = supabase.from('order_items').select('*');
      if (orderCode) {
        query = query.eq('order_code', orderCode);
      }
      const { data, error } = await query;
      if (error) {
        console.error('Error fetching order items from Supabase:', error);
        throw error;
      }
      return (data || []).map(fromOrderRow);
    }

    const all = LocalStore.getOrderMenu();
    if (orderCode) {
      return all.filter((item) => item.order_code === orderCode);
    }
    return all;
  },

  async updateItemStatus(
    orderCode: string,
    orderMenuId: string,
    status: OrderItemStatus
  ): Promise<OrderMenu> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('order_items')
        .update({ status })
        .eq('order_code', orderCode)
        .eq('order_item_id', orderMenuId)
        .select()
        .single();

      if (error) {
        console.error('Error updating order item status in Supabase:', error);
        throw error;
      }
      return fromOrderRow(data);
    }

    const all = LocalStore.getOrderMenu();
    const itemIndex = all.findIndex(
      (i) => i.order_code === orderCode && i.order_menu_id === orderMenuId
    );

    if (itemIndex === -1) {
      throw new Error(`Order item (${orderCode}, ${orderMenuId}) not found`);
    }

    const updatedItem: OrderMenu = {
      ...all[itemIndex],
      status,
    };
    all[itemIndex] = updatedItem;
    LocalStore.saveOrderMenu([...all]);
    return updatedItem;
  },

  async insertOrderItems(items: OrderMenu[]): Promise<OrderMenu[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('order_items')
        .insert(items.map(({order_menu_id,...rest}) => ({...rest, ...(order_menu_id ? {order_item_id:order_menu_id} : {})})))
        .select();

      if (error) {
        console.error('Error inserting order_menu items in Supabase:', error);
        throw error;
      }
      return (data || []).map(fromOrderRow);
    }

    const current = LocalStore.getOrderMenu();
    const combined = [...current, ...items];
    LocalStore.saveOrderMenu(combined);
    return items;
  },
};
