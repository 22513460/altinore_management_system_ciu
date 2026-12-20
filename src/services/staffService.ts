import { Staff } from '../types/database';
import { supabase, isSupabaseConfigured } from './supabaseClient';
import { LocalStore } from './localStorageStore';

export const staffService = {
  async getStaff(): Promise<Staff[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('staff')
        .select('*')
        .order('staff_name', { ascending: true });

      if (error) {
        console.error('Error fetching staff from Supabase:', error);
        throw error;
      }
      return data as Staff[];
    }

    return LocalStore.getStaff();
  },
};
