import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateOrderTotal,
  countItemsByStatus,
  calculateDashboardStats,
  filterOrders,
  extractKitchenItems,
  getNextKitchenStatus,
} from './orderCalculations';
import { MenuItem, OrderMenu, OrderWithItems } from '../types/database';

test('calculateOrderTotal computes sum accurately based on menu prices', () => {
  const menuMap = new Map<string, MenuItem>([
    ['Margherita Pizza', { itemid: '1', item: 'Margherita Pizza', fiyat: 15 }],
    ['Caesar Salad', { itemid: '2', item: 'Caesar Salad', fiyat: 10 }],
    ['Espresso', { itemid: '3', item: 'Espresso', fiyat: 4 }],
  ]);

  const items: OrderMenu[] = [
    { order_code: 'O1', menu_item: 'Margherita Pizza', quantity: 2, order_time: '', status: 'pending' },
    { order_code: 'O1', menu_item: 'Caesar Salad', quantity: 1, order_time: '', status: 'ready' },
  ];

  const total = calculateOrderTotal(items, menuMap);
  // (2 * 15) + (1 * 10) = 40
  assert.equal(total, 40);
});

test('countItemsByStatus correctly counts statuses with quantities', () => {
  const items: OrderMenu[] = [
    { order_code: 'O1', menu_item: 'Burger', quantity: 2, order_time: '', status: 'pending' },
    { order_code: 'O1', menu_item: 'Fries', quantity: 1, order_time: '', status: 'ready' },
    { order_code: 'O1', menu_item: 'Coke', quantity: 3, order_time: '', status: 'served' },
    { order_code: 'O1', menu_item: 'Pie', quantity: 1, order_time: '', status: 'paid' },
  ];

  const counts = countItemsByStatus(items);
  assert.equal(counts.pending, 2);
  assert.equal(counts.ready, 1);
  assert.equal(counts.served, 3);
  assert.equal(counts.paid, 1);
  assert.equal(counts.total, 7);
});

test('calculateDashboardStats aggregates totals across orders', () => {
  const orders: OrderWithItems[] = [
    {
      order_code: 'ORD-1',
      table_number: 'Table 1',
      order_time: new Date().toISOString(),
      note: null,
      staff_name: 'John',
      reservation_code: null,
      totalAmount: 30,
      itemCount: 2,
      statusSummary: { pending: 2, ready: 0, served: 0, paid: 0, isFullyPaid: false, isFullyServed: false },
      items: [
        { order_code: 'ORD-1', menu_item: 'Pasta', quantity: 2, order_time: '', status: 'pending' },
      ],
    },
    {
      order_code: 'ORD-2',
      table_number: 'Table 2',
      order_time: new Date().toISOString(),
      note: null,
      staff_name: 'Sarah',
      reservation_code: null,
      totalAmount: 20,
      itemCount: 2,
      statusSummary: { pending: 0, ready: 1, served: 1, paid: 0, isFullyPaid: false, isFullyServed: false },
      items: [
        { order_code: 'ORD-2', menu_item: 'Soup', quantity: 1, order_time: '', status: 'ready' },
        { order_code: 'ORD-2', menu_item: 'Bread', quantity: 1, order_time: '', status: 'served' },
      ],
    },
  ];

  const stats = calculateDashboardStats(orders);
  assert.equal(stats.pendingCount, 2);
  assert.equal(stats.readyCount, 1);
  assert.equal(stats.servedCount, 1);
  assert.equal(stats.paidCount, 0);
  assert.equal(stats.totalOrders, 2);
  assert.equal(stats.activeOrders, 2);
});

test('filterOrders filters accurately by search term and table code or label', () => {
  const orders: OrderWithItems[] = [
    {
      order_code: 'ORD-101',
      table_number: 'm4',
      order_time: '',
      note: 'Extra cheese',
      staff_name: 'Elena',
      reservation_code: null,
      totalAmount: 40,
      itemCount: 2,
      statusSummary: { pending: 1, ready: 1, served: 0, paid: 0, isFullyPaid: false, isFullyServed: false },
      items: [
        { order_code: 'ORD-101', menu_item: 'Pizza', quantity: 1, order_time: '', status: 'pending' },
      ],
    },
    {
      order_code: 'ORD-102',
      table_number: 'TW',
      order_time: '',
      note: null,
      staff_name: 'David',
      reservation_code: null,
      totalAmount: 25,
      itemCount: 1,
      statusSummary: { pending: 0, ready: 0, served: 0, paid: 1, isFullyPaid: true, isFullyServed: true },
      items: [
        { order_code: 'ORD-102', menu_item: 'Burger', quantity: 1, order_time: '', status: 'paid' },
      ],
    },
    {
      order_code: 'ORD-105',
      table_number: 'm12',
      order_time: '',
      note: null,
      staff_name: 'Marcus',
      reservation_code: null,
      totalAmount: 24,
      itemCount: 1,
      statusSummary: { pending: 0, ready: 0, served: 1, paid: 0, isFullyPaid: false, isFullyServed: true },
      items: [
        { order_code: 'ORD-105', menu_item: 'Pasta', quantity: 1, order_time: '', status: 'served' },
      ],
    },
  ];

  // Search by code
  const searchResult = filterOrders(orders, { searchTerm: '101' });
  assert.equal(searchResult.length, 1);
  assert.equal(searchResult[0].order_code, 'ORD-101');

  // Filter by Takeaway code 'TW'
  const takeawayResult = filterOrders(orders, { tableFilter: 'TW' });
  assert.equal(takeawayResult.length, 1);
  assert.equal(takeawayResult[0].order_code, 'ORD-102');

  // Filter by Takeaway label 'takeaway'
  const takeawayLabelResult = filterOrders(orders, { tableFilter: 'takeaway' });
  assert.equal(takeawayLabelResult.length, 1);
  assert.equal(takeawayLabelResult[0].order_code, 'ORD-102');

  // Filter by Table 4 code 'm4'
  const table4CodeResult = filterOrders(orders, { tableFilter: 'm4' });
  assert.equal(table4CodeResult.length, 1);
  assert.equal(table4CodeResult[0].order_code, 'ORD-101');

  // Filter by Table 4 label 'Table 4'
  const table4LabelResult = filterOrders(orders, { tableFilter: 'Table 4' });
  assert.equal(table4LabelResult.length, 1);
  assert.equal(table4LabelResult[0].order_code, 'ORD-101');

  // Filter by Table 12 code 'm12'
  const table12Result = filterOrders(orders, { tableFilter: 'm12' });
  assert.equal(table12Result.length, 1);
  assert.equal(table12Result[0].order_code, 'ORD-105');
});

test('getNextKitchenStatus transitions pending -> ready -> served', () => {
  assert.equal(getNextKitchenStatus('pending'), 'ready');
  assert.equal(getNextKitchenStatus('ready'), 'served');
  assert.equal(getNextKitchenStatus('served'), null);
  assert.equal(getNextKitchenStatus('paid'), null);
});
