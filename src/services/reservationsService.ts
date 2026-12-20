import { Reservation } from '../types/database';
import { supabase, isSupabaseConfigured } from './supabaseClient';
import { LocalStore } from './localStorageStore';

export const reservationsService = {
  async getReservations(): Promise<Reservation[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('reservations')
        .select('*')
        .order('reservation_time', { ascending: true });

      if (error) {
        console.error('Error fetching reservations from Supabase:', error);
        throw error;
      }
      return data as Reservation[];
    }

    return LocalStore.getReservations();
  },

  async createReservation(
    reservation: Omit<Reservation, 'reservation_code'> & { reservation_code?: string }
  ): Promise<Reservation> {
    const code = reservation.reservation_code || `RES-${Math.floor(100 + Math.random() * 900)}`;
    const newReservation: Reservation = {
      ...reservation,
      reservation_code: code,
      reservation_time: reservation.reservation_time || new Date().toISOString(),
    };

    if (isSupabaseConfigured && supabase) {
      // In Supabase, table reservations has reservation_code, customer_name, phone, reservation_time
      const payload = {
        reservation_code: newReservation.reservation_code,
        customer_name: newReservation.customer_name,
        phone: newReservation.phone,
        reservation_time: newReservation.reservation_time,
      };

      const { data, error } = await supabase
        .from('reservations')
        .insert(payload)
        .select()
        .single();

      if (error) {
        console.error('Error creating reservation in Supabase:', error);
        throw error;
      }
      return { ...newReservation, ...data };
    }

    const current = LocalStore.getReservations();
    const updated = [newReservation, ...current];
    LocalStore.saveReservations(updated);
    return newReservation;
  },

  async updateReservation(
    reservationCode: string,
    updates: Partial<Reservation>
  ): Promise<Reservation> {
    if (isSupabaseConfigured && supabase) {
      const payload: Record<string, unknown> = {};
      if (updates.customer_name !== undefined) payload.customer_name = updates.customer_name;
      if (updates.phone !== undefined) payload.phone = updates.phone;
      if (updates.reservation_time !== undefined) payload.reservation_time = updates.reservation_time;

      const { data, error } = await supabase
        .from('reservations')
        .update(payload)
        .eq('reservation_code', reservationCode)
        .select()
        .single();

      if (error) {
        console.error('Error updating reservation in Supabase:', error);
        throw error;
      }
      return data as Reservation;
    }

    const current = LocalStore.getReservations();
    const index = current.findIndex((r) => r.reservation_code === reservationCode);
    if (index === -1) {
      throw new Error(`Reservation ${reservationCode} not found`);
    }
    const updatedItem = { ...current[index], ...updates };
    current[index] = updatedItem;
    LocalStore.saveReservations([...current]);
    return updatedItem;
  },

  async deleteReservation(reservationCode: string): Promise<boolean> {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase
        .from('reservations')
        .delete()
        .eq('reservation_code', reservationCode);

      if (error) {
        console.error('Error deleting reservation from Supabase:', error);
        throw error;
      }
      return true;
    }

    const current = LocalStore.getReservations();
    const filtered = current.filter((r) => r.reservation_code !== reservationCode);
    LocalStore.saveReservations(filtered);
    return true;
  },
};
