import { MenuItem } from '../types/database';
import { supabase, isSupabaseConfigured } from './supabaseClient';
import { LocalStore } from './localStorageStore';

const fromCatalog = (row: any): MenuItem => ({ itemid: String(row.item_id), item: row.item_name, fiyat: row.sale_price == null ? null : Number(row.sale_price), category: row.category ?? undefined });

export const menuService = {
  async getMenuItems(): Promise<MenuItem[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('stock_catalog')
        .select('item_id,item_name,sale_price,category').eq('on_menu',true).is('archived_at',null)
        .order('item_name', { ascending: true });

      if (error) {
        console.error('Error fetching menu from Supabase:', error);
        throw error;
      }
      return (data || []).map(fromCatalog);
    }

    return LocalStore.getMenu();
  },

  async getMenuItemByName(itemName: string): Promise<MenuItem | null> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('stock_catalog')
        .select('item_id,item_name,sale_price,category').eq('on_menu',true).is('archived_at',null)
        .eq('item_name', itemName)
        .single();

      if (error) {
        console.error('Error fetching menu item by name:', error);
        return null;
      }
      return fromCatalog(data);
    }

    const menu = LocalStore.getMenu();
    return menu.find((m) => m.item.toLowerCase() === itemName.toLowerCase()) || null;
  },
};
