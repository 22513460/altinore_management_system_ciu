import { MenuItem, Order, OrderMenu, Reservation, Staff } from '../types/database';
import {
  INITIAL_MENU,
  INITIAL_ORDERS,
  INITIAL_ORDER_MENU,
  INITIAL_RESERVATIONS,
  INITIAL_STAFF,
} from './mockData';

const STORAGE_KEYS = {
  MENU: 'rm_menu_v1',
  ORDERS: 'rm_orders_v1',
  ORDER_MENU: 'rm_order_menu_v1',
  RESERVATIONS: 'rm_reservations_v1',
  STAFF: 'rm_staff_v1',
  ORDER_SEQ: 'rm_order_seq_v1',
  ITEM_SEQ: 'rm_order_item_seq_v1',
};

function getItem<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function setItem<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error('Failed to save to localStorage', err);
  }
}

import { getTableCode } from '../utils/tableMapping';

export const LocalStore = {
  getMenu(): MenuItem[] {
    return getItem<MenuItem[]>(STORAGE_KEYS.MENU, INITIAL_MENU);
  },
  saveMenu(menu: MenuItem[]) {
    setItem(STORAGE_KEYS.MENU, menu);
  },

  getStaff(): Staff[] {
    return getItem<Staff[]>(STORAGE_KEYS.STAFF, INITIAL_STAFF);
  },
  saveStaff(staff: Staff[]) {
    setItem(STORAGE_KEYS.STAFF, staff);
  },

  getReservations(): Reservation[] {
    const raw = getItem<Reservation[]>(STORAGE_KEYS.RESERVATIONS, INITIAL_RESERVATIONS);
    return raw.map((r) => ({
      ...r,
      table_number: r.table_number ? getTableCode(r.table_number) || r.table_number : undefined,
    }));
  },
  saveReservations(reservations: Reservation[]) {
    setItem(STORAGE_KEYS.RESERVATIONS, reservations);
  },

  getOrders(): Order[] {
    const raw = getItem<Order[]>(STORAGE_KEYS.ORDERS, INITIAL_ORDERS);
    return raw.map((o) => ({
      ...o,
      table_number: getTableCode(o.table_number) || o.table_number,
    }));
  },
  saveOrders(orders: Order[]) {
    setItem(STORAGE_KEYS.ORDERS, orders);
  },

  getOrderMenu(): OrderMenu[] {
    return getItem<OrderMenu[]>(STORAGE_KEYS.ORDER_MENU, INITIAL_ORDER_MENU).map((item, index) => ({ ...item, order_menu_id: item.order_menu_id || `OM${100001 + index}`, is_custom: item.is_custom ?? false, unit_price: item.unit_price ?? null }));
  },
  saveOrderMenu(items: OrderMenu[]) {
    setItem(STORAGE_KEYS.ORDER_MENU, items);
  },

  getNextOrderMenuId(): string {
    const existing = this.getOrderMenu().map(i => Number(i.order_menu_id?.replace(/^OM/, '')) || 100000);
    const current = Math.max(getItem<number>(STORAGE_KEYS.ITEM_SEQ, 100000), ...existing);
    setItem(STORAGE_KEYS.ITEM_SEQ, current + 1);
    return `OM${current + 1}`;
  },

  getNextOrderCode(): string {
    const currentSeq = getItem<number>(STORAGE_KEYS.ORDER_SEQ, 105);
    const nextSeq = currentSeq + 1;
    setItem(STORAGE_KEYS.ORDER_SEQ, nextSeq);
    return `ORD-${nextSeq}`;
  },

  resetToDefault() {
    setItem(STORAGE_KEYS.MENU, INITIAL_MENU);
    setItem(STORAGE_KEYS.ORDERS, INITIAL_ORDERS);
    setItem(STORAGE_KEYS.ORDER_MENU, INITIAL_ORDER_MENU);
    setItem(STORAGE_KEYS.RESERVATIONS, INITIAL_RESERVATIONS);
    setItem(STORAGE_KEYS.STAFF, INITIAL_STAFF);
    setItem(STORAGE_KEYS.ORDER_SEQ, 105);
    setItem(STORAGE_KEYS.ITEM_SEQ, 100000);
  },
};
