import { useTranslation } from './LanguageContext';
import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import {
  MenuItem,
  OrderWithItems,
  Reservation,
  Staff,
  StaffRole,
  OrderItemStatus,
} from '../types/database';
import { ordersService, CreateOrderInput } from '../services/ordersService';
import { menuService } from '../services/menuService';
import { reservationsService } from '../services/reservationsService';
import { useAuth } from './AuthContext';
import { orderItemsService } from '../services/orderItemsService';
import { isSupabaseConfigured } from '../services/supabaseClient';
import { LocalStore } from '../services/localStorageStore';

export type ActiveTab = 'orders' | 'new-order' | 'kitchen' | 'reservations' | 'statistics' | 'stock' | 'users';

export interface ToastNotification {
  id: string;
  message: string;
  type: 'success' | 'info' | 'error';
}

interface RestaurantContextType {
  // Navigation & Role
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  currentRole: StaffRole;
  setCurrentRole: (role: StaffRole) => void;
  currentStaff: Staff;
  setCurrentStaff: (staff: Staff) => void;

  // Data
  orders: OrderWithItems[];
  menu: MenuItem[];
  reservations: Reservation[];
  staff: Staff[];
  isLoading: boolean;
  error: string | null;
  isSupabaseMode: boolean;

  // Toast notifications
  toast: ToastNotification | null;
  showToast: (message: string, type?: 'success' | 'info' | 'error') => void;
  dismissToast: () => void;

  // Reservation linking helper
  selectedReservationForOrder: Reservation | null;
  startOrderForReservation: (reservation: Reservation) => void;
  clearReservationForOrder: () => void;

  // Actions
  refreshData: () => Promise<void>;
  createOrder: (input: CreateOrderInput) => Promise<OrderWithItems>;
  updateItemStatus: (orderCode: string, orderMenuId: string, newStatus: OrderItemStatus) => Promise<void>;
  deleteOrder: (orderCode: string) => Promise<void>;
  cancelOrder: (orderCode: string) => Promise<void>;
  createReservation: (res: Omit<Reservation, 'reservation_code'> & { reservation_code?: string }) => Promise<Reservation>;
  updateReservation: (code: string, res: Partial<Reservation>) => Promise<Reservation>;
  deleteReservation: (code: string) => Promise<void>;
  resetToSampleData: () => void;
}

const RestaurantContext = createContext<RestaurantContextType | undefined>(undefined);

export const RestaurantProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { t } = useTranslation();
  const { profile, role } = useAuth();
  const [activeTab, setActiveTab] = useState<ActiveTab>('orders');
  const currentRole: StaffRole = role === 'kitchen' ? 'Kitchen Staff' : role === 'waiter' ? 'Waiter' : 'Manager';
  const staffList: Staff[] = profile ? [{ staff_name: profile.full_name, role: currentRole }] : [];
  const currentStaff: Staff = { staff_name: profile?.full_name ?? '', role: currentRole };
  const setCurrentStaff = (_staff: Staff) => { /* Legacy setter; authentication controls identity. */ };

  const [orders, setOrders] = useState<OrderWithItems[]>([]);
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastNotification | null>(null);
  const [selectedReservationForOrder, setSelectedReservationForOrder] = useState<Reservation | null>(null);

  const showToast = useCallback((message: string, type: 'success' | 'info' | 'error' = 'success') => {
    setToast({ id: Date.now().toString(), message, type });
  }, []);

  const dismissToast = useCallback(() => {
    setToast(null);
  }, []);

  // Auto-dismiss toast
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => {
      setToast(null);
    }, 3800);
    return () => clearTimeout(timer);
  }, [toast]);

  // Load initial data
  const refreshData = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const [menuData, reservationsData, ordersData] = await Promise.all([
        menuService.getMenuItems(),
        reservationsService.getReservations(),
        ordersService.getOrders(),
      ]);

      setMenu(menuData);
      setReservations(reservationsData);
      setOrders(ordersData);

    } catch (err: unknown) {
      console.error('Failed to load restaurant data:', err);
      const msg = err instanceof Error ? err.message : 'Failed to load restaurant data';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setIsLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  // Roles are assigned by the authenticated RBAC system, not selectable in the client.
  const setCurrentRole = useCallback((_role: StaffRole) => {
    showToast('Role changes must be made by an authorized administrator.', 'info');
  }, [showToast]);

  // Create Order
  const createOrder = useCallback(
    async (input: CreateOrderInput): Promise<OrderWithItems> => {
      try {
        const newOrder = await ordersService.createOrder(input);
        setOrders((prev) => [newOrder, ...prev]);
        showToast(`${t('Order')} ${newOrder.order_code} ${t('created successfully!')}`, 'success');
        return newOrder;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Failed to create order';
        showToast(msg, 'error');
        throw err;
      }
    },
    [showToast, t]
  );

  // Update item status in order_menu
  const updateItemStatus = useCallback(
    async (orderCode: string, orderMenuId: string, newStatus: OrderItemStatus) => {
      // Optimistic update
      setOrders((prevOrders) =>
        prevOrders.map((ord) => {
          if (ord.order_code !== orderCode) return ord;
          const updatedItems = ord.items.map((item) =>
            item.order_menu_id === orderMenuId ? { ...item, status: newStatus } : item
          );
          const pending = updatedItems.filter((i) => i.status === 'pending').reduce((a, b) => a + b.quantity, 0);
          const ready = updatedItems.filter((i) => i.status === 'ready').reduce((a, b) => a + b.quantity, 0);
          const served = updatedItems.filter((i) => i.status === 'served').reduce((a, b) => a + b.quantity, 0);
          const paid = updatedItems.filter((i) => i.status === 'paid').reduce((a, b) => a + b.quantity, 0);
          const cancelled = updatedItems.filter((i) => i.status === 'cancelled').reduce((a, b) => a + b.quantity, 0);
          const total = updatedItems.reduce((a, b) => a + b.quantity, 0);

          return {
            ...ord,
            items: updatedItems,
            statusSummary: {
              pending,
              ready,
              served,
              paid,
              cancelled,
              isFullyPaid: total > 0 && paid + cancelled === total && paid > 0,
              isFullyServed: total > 0 && served + paid + cancelled === total,
            },
          };
        })
      );

      try {
        await orderItemsService.updateItemStatus(orderCode, orderMenuId, newStatus);
        showToast(`${t('Order')} ${orderCode}: ${t('updated to')} ${t(newStatus)}`, 'info');
      } catch (err: unknown) {
        console.error('Failed to update status in service:', err);
        // Re-sync on failure
        refreshData();
        showToast(t('Failed to update item status'), 'error');
      }
    },
    [refreshData, showToast, t]
  );

  // Cancel an entire unpaid order without deleting its historical records.
  const cancelOrder = useCallback(async (orderCode: string) => {
    const order = orders.find(o => o.order_code === orderCode);
    if (!order) throw new Error('Order not found');
    if (order.items.some(item => item.status === 'paid')) {
      showToast(t('Ödeme alınmış sipariş tamamen iptal edilemez. Kalan ürünleri ayrı iptal edin.'), 'error');
      throw new Error('Cannot cancel an order with paid items');
    }
    try {
      for (const item of order.items.filter(i => i.status !== 'cancelled')) {
        await orderItemsService.updateItemStatus(orderCode, item.order_menu_id, 'cancelled');
      }
      await refreshData();
      showToast(`${t('Order')} ${orderCode} ${t('cancelled')}`, 'success');
    } catch (err) {
      await refreshData();
      showToast(t('Sipariş iptal edilemedi'), 'error');
      throw err;
    }
  }, [orders, refreshData, showToast, t]);

  // Delete Order
  const deleteOrder = useCallback(
    async (orderCode: string) => {
      try {
        await ordersService.deleteOrder(orderCode);
        setOrders((prev) => prev.filter((o) => o.order_code !== orderCode));
        showToast(`${t('Order')} ${orderCode} ${t('removed')}`, 'info');
      } catch (err: unknown) {
        showToast(t('Failed to delete order'), 'error');
        throw err;
      }
    },
    [showToast, t]
  );

  // Create Reservation
  const createReservation = useCallback(
    async (res: Omit<Reservation, 'reservation_code'> & { reservation_code?: string }) => {
      try {
        const created = await reservationsService.createReservation(res);
        setReservations((prev) => [created, ...prev]);
        showToast(`${t('Reservation')} ${created.reservation_code} ${t('confirmed for')} ${created.customer_name}`, 'success');
        return created;
      } catch (err: unknown) {
        showToast(t('Failed to create reservation'), 'error');
        throw err;
      }
    },
    [showToast, t]
  );

  // Update Reservation
  const updateReservation = useCallback(
    async (code: string, updates: Partial<Reservation>) => {
      try {
        const updated = await reservationsService.updateReservation(code, updates);
        setReservations((prev) => prev.map((r) => (r.reservation_code === code ? updated : r)));
        showToast(`${t('Reservation')} ${code} ${t('updated')}`, 'success');
        return updated;
      } catch (err: unknown) {
        showToast(t('Failed to update reservation'), 'error');
        throw err;
      }
    },
    [showToast, t]
  );

  // Delete Reservation
  const deleteReservation = useCallback(
    async (code: string) => {
      try {
        await reservationsService.deleteReservation(code);
        setReservations((prev) => prev.filter((r) => r.reservation_code !== code));
        showToast(`${t('Reservation')} ${code} ${t('deleted')}`, 'info');
      } catch (err: unknown) {
        showToast(t('Failed to delete reservation'), 'error');
        throw err;
      }
    },
    [showToast, t]
  );

  const startOrderForReservation = useCallback(
    (reservation: Reservation) => {
      setSelectedReservationForOrder(reservation);
      setActiveTab('new-order');
      showToast(`${t('Starting order for')} ${reservation.customer_name}`, 'info');
    },
    [showToast, t]
  );

  const clearReservationForOrder = useCallback(() => {
    setSelectedReservationForOrder(null);
  }, []);

  const resetToSampleData = useCallback(() => {
    LocalStore.resetToDefault();
    refreshData();
    showToast(t('Reset data to initial restaurant sample'), 'info');
  }, [refreshData, showToast, t]);

  const value = useMemo(
    () => ({
      activeTab,
      setActiveTab,
      currentRole,
      setCurrentRole,
      currentStaff,
      setCurrentStaff,
      orders,
      menu,
      reservations,
      staff: staffList,
      isLoading,
      error,
      isSupabaseMode: isSupabaseConfigured,
      toast,
      showToast,
      dismissToast,
      selectedReservationForOrder,
      startOrderForReservation,
      clearReservationForOrder,
      refreshData,
      createOrder,
      updateItemStatus,
      deleteOrder,
      cancelOrder,
      createReservation,
      updateReservation,
      deleteReservation,
      resetToSampleData,
    }),
    [
      activeTab,
      currentRole,
      setCurrentRole,
      currentStaff,
      orders,
      menu,
      reservations,
      staffList,
      isLoading,
      error,
      toast,
      showToast,
      dismissToast,
      selectedReservationForOrder,
      startOrderForReservation,
      clearReservationForOrder,
      refreshData,
      createOrder,
      updateItemStatus,
      deleteOrder,
      cancelOrder,
      createReservation,
      updateReservation,
      deleteReservation,
      resetToSampleData,
    ]
  );

  return <RestaurantContext.Provider value={value}>{children}</RestaurantContext.Provider>;
};

export function useRestaurant() {
  const context = useContext(RestaurantContext);
  if (!context) {
    throw new Error('useRestaurant must be used within a RestaurantProvider');
  }
  return context;
}
