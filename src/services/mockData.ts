import { MenuItem, Order, OrderMenu, Reservation, Staff } from '../types/database';

export const INITIAL_STAFF: Staff[] = [
  { staff_name: 'Elena Rostova', role: 'Waiter' },
  { staff_name: 'Marcus Chen', role: 'Waiter' },
  { staff_name: 'Sophia Patel', role: 'Waiter' },
  { staff_name: 'Chef Alessandro', role: 'Kitchen Staff' },
  { staff_name: 'Mateo Morales', role: 'Kitchen Staff' },
  { staff_name: 'Olivia Vance', role: 'Manager' },
];

export const INITIAL_MENU: MenuItem[] = [
  // Starters
  {
    itemid: 'm-01',
    item: 'Truffle Arancini',
    fiyat: 14,
    category: 'Starters',
    description: 'Crispy risotto spheres, wild mushrooms, truffle aioli & shaved parmesan',
  },
  {
    itemid: 'm-02',
    item: 'Burrata Caprese',
    fiyat: 16,
    category: 'Starters',
    description: 'Fresh Puglia burrata, heirloom tomatoes, basil oil, aged balsamic glaze',
  },
  {
    itemid: 'm-03',
    item: 'Crispy Calamari',
    fiyat: 15,
    category: 'Starters',
    description: 'Flash-fried calamari rings, charred lemon, spicy herb marinara',
  },
  {
    itemid: 'm-04',
    item: 'Garlic Herb Bruschetta',
    fiyat: 11,
    category: 'Starters',
    description: 'Grilled sourdough, roasted garlic, Roma tomatoes, fresh oregano',
  },

  // Mains & Grills
  {
    itemid: 'm-05',
    item: 'Prime Ribeye Steak',
    fiyat: 38,
    category: 'Mains',
    description: '12oz dry-aged beef, roasted garlic herb butter, rosemary jus',
  },
  {
    itemid: 'm-06',
    item: 'Pan-Seared Sea Bass',
    fiyat: 32,
    category: 'Mains',
    description: 'Mediterranean sea bass, saffron fennel broth, baby potatoes',
  },
  {
    itemid: 'm-07',
    item: 'Roast Duck Breast',
    fiyat: 29,
    category: 'Mains',
    description: 'Spiced honey glaze, parsnip purée, sour cherry gastrique',
  },

  // Pizza & Pasta
  {
    itemid: 'm-08',
    item: 'Margherita DOC',
    fiyat: 18,
    category: 'Pizza & Pasta',
    description: 'San Marzano tomatoes, fior di latte mozzarella, fresh basil, EVOO',
  },
  {
    itemid: 'm-09',
    item: 'Truffle Wild Mushroom Pizza',
    fiyat: 22,
    category: 'Pizza & Pasta',
    description: 'Roasted cremini, fontina cheese, white truffle emulsion, thyme',
  },
  {
    itemid: 'm-10',
    item: 'Handcrafted Tagliatelle Bolognese',
    fiyat: 24,
    category: 'Pizza & Pasta',
    description: 'Slow-simmered veal & beef ragù, 24-month Parmigiano Reggiano',
  },
  {
    itemid: 'm-11',
    item: 'Lobster & Crab Ravioli',
    fiyat: 28,
    category: 'Pizza & Pasta',
    description: 'Maine lobster stuffed pasta, tarragon cream sauce, cherry tomatoes',
  },

  // Sides
  {
    itemid: 'm-12',
    item: 'Parmesan Truffle Fries',
    fiyat: 9,
    category: 'Sides',
    description: 'Hand-cut russet potatoes, white truffle oil, grated parmesan, herbs',
  },
  {
    itemid: 'm-13',
    item: 'Charred Broccolini',
    fiyat: 8,
    category: 'Sides',
    description: 'Calabrian chili flakes, lemon zest, garlic confit oil',
  },

  // Desserts
  {
    itemid: 'm-14',
    item: 'Classic Italian Tiramisu',
    fiyat: 10,
    category: 'Desserts',
    description: 'Espresso-soaked savoiardi, mascarpone cream, dark cocoa dust',
  },
  {
    itemid: 'm-15',
    item: 'Warm Valrhona Lava Cake',
    fiyat: 12,
    category: 'Desserts',
    description: 'Molten dark chocolate center, Madagascar vanilla bean gelato',
  },

  // Beverages
  {
    itemid: 'm-16',
    item: 'San Pellegrino Sparkling (750ml)',
    fiyat: 6,
    category: 'Beverages',
    description: 'Natural mineral sparkling water',
  },
  {
    itemid: 'm-17',
    item: 'Artisanal Rosemary Lemonade',
    fiyat: 7,
    category: 'Beverages',
    description: 'Fresh-squeezed Meyer lemons, garden rosemary syrup, crushed ice',
  },
  {
    itemid: 'm-18',
    item: 'Chianti Classico Riserva (Glass)',
    fiyat: 14,
    category: 'Beverages',
    description: 'Full-bodied Tuscan red wine with wild berry and spice notes',
  },
];

export const INITIAL_RESERVATIONS: Reservation[] = [
  {
    reservation_code: 'RES-801',
    customer_name: 'Arthur Pendelton',
    phone: '+1 (555) 234-8901',
    reservation_time: new Date(Date.now() - 30 * 60000).toISOString(),
    table_number: 'm4',
    party_size: 2,
    notes: 'Window booth preferred, celebrating anniversary',
  },
  {
    reservation_code: 'RES-802',
    customer_name: 'Beatrice Sterling',
    phone: '+1 (555) 876-5432',
    reservation_time: new Date(Date.now() + 45 * 60000).toISOString(),
    table_number: 'm8',
    party_size: 4,
    notes: 'High chair needed for 1 infant',
  },
  {
    reservation_code: 'RES-803',
    customer_name: 'Liam Vance',
    phone: '+1 (555) 432-1098',
    reservation_time: new Date(Date.now() + 120 * 60000).toISOString(),
    table_number: 'm10',
    party_size: 6,
    notes: 'Business dinner, wine pairing recommended',
  },
  {
    reservation_code: 'RES-804',
    customer_name: 'Camila Diaz',
    phone: '+1 (555) 901-2345',
    reservation_time: new Date(Date.now() + 180 * 60000).toISOString(),
    table_number: 'm2',
    party_size: 2,
    notes: 'Gluten sensitivity noted',
  },
];

export const INITIAL_ORDERS: Order[] = [
  {
    order_code: 'ORD-101',
    table_number: 'm4',
    order_time: new Date(Date.now() - 18 * 60000).toISOString(),
    note: 'Serve truffle arancini first with extra aioli.',
    staff_name: 'Elena Rostova',
    reservation_code: 'RES-801',
  },
  {
    order_code: 'ORD-102',
    table_number: 'm2',
    order_time: new Date(Date.now() - 25 * 60000).toISOString(),
    note: 'Customer allergic to shellfish.',
    staff_name: 'Marcus Chen',
    reservation_code: null,
  },
  {
    order_code: 'ORD-103',
    table_number: 'TW',
    order_time: new Date(Date.now() - 7 * 60000).toISOString(),
    note: 'Pack hot and cold items in separate insulated bags.',
    staff_name: 'Sophia Patel',
    reservation_code: null,
  },
  {
    order_code: 'ORD-104',
    table_number: 'm9',
    order_time: new Date(Date.now() - 42 * 60000).toISOString(),
    note: 'VIP table - extra dessert garnish.',
    staff_name: 'Elena Rostova',
    reservation_code: null,
  },
  {
    order_code: 'ORD-105',
    table_number: 'm12',
    order_time: new Date(Date.now() - 12 * 60000).toISOString(),
    note: 'Fast service requested.',
    staff_name: 'Marcus Chen',
    reservation_code: null,
  },
];

export const INITIAL_ORDER_MENU: OrderMenu[] = [
  // ORD-105 (Table 12)
  {
    order_menu_id: 'OM100001',
    is_custom: false,
    unit_price: null,
    order_code: 'ORD-105',
    menu_item: 'Handcrafted Tagliatelle Bolognese',
    quantity: 1,
    order_time: new Date(Date.now() - 12 * 60000).toISOString(),
    status: 'served',
  },
  // ORD-101 (Table 4)
  {
    order_menu_id: 'OM100002',
    is_custom: false,
    unit_price: null,
    order_code: 'ORD-101',
    menu_item: 'Truffle Arancini',
    quantity: 1,
    order_time: new Date(Date.now() - 18 * 60000).toISOString(),
    status: 'ready',
  },
  {
    order_menu_id: 'OM100003',
    is_custom: false,
    unit_price: null,
    order_code: 'ORD-101',
    menu_item: 'Prime Ribeye Steak',
    quantity: 2,
    order_time: new Date(Date.now() - 18 * 60000).toISOString(),
    status: 'pending',
  },
  {
    order_menu_id: 'OM100004',
    is_custom: false,
    unit_price: null,
    order_code: 'ORD-101',
    menu_item: 'Chianti Classico Riserva (Glass)',
    quantity: 2,
    order_time: new Date(Date.now() - 18 * 60000).toISOString(),
    status: 'served',
  },

  // ORD-102 (Table 2)
  {
    order_menu_id: 'OM100005',
    is_custom: false,
    unit_price: null,
    order_code: 'ORD-102',
    menu_item: 'Burrata Caprese',
    quantity: 1,
    order_time: new Date(Date.now() - 25 * 60000).toISOString(),
    status: 'served',
  },
  {
    order_menu_id: 'OM100006',
    is_custom: false,
    unit_price: null,
    order_code: 'ORD-102',
    menu_item: 'Handcrafted Tagliatelle Bolognese',
    quantity: 2,
    order_time: new Date(Date.now() - 25 * 60000).toISOString(),
    status: 'ready',
  },
  {
    order_menu_id: 'OM100007',
    is_custom: false,
    unit_price: null,
    order_code: 'ORD-102',
    menu_item: 'Artisanal Rosemary Lemonade',
    quantity: 2,
    order_time: new Date(Date.now() - 25 * 60000).toISOString(),
    status: 'served',
  },

  // ORD-103 (Takeaway)
  {
    order_menu_id: 'OM100008',
    is_custom: false,
    unit_price: null,
    order_code: 'ORD-103',
    menu_item: 'Margherita DOC',
    quantity: 2,
    order_time: new Date(Date.now() - 7 * 60000).toISOString(),
    status: 'pending',
  },
  {
    order_menu_id: 'OM100009',
    is_custom: false,
    unit_price: null,
    order_code: 'ORD-103',
    menu_item: 'Parmesan Truffle Fries',
    quantity: 1,
    order_time: new Date(Date.now() - 7 * 60000).toISOString(),
    status: 'pending',
  },
  {
    order_menu_id: 'OM100010',
    is_custom: false,
    unit_price: null,
    order_code: 'ORD-103',
    menu_item: 'Classic Italian Tiramisu',
    quantity: 2,
    order_time: new Date(Date.now() - 7 * 60000).toISOString(),
    status: 'pending',
  },

  // ORD-104 (Table 9 - Paid and completed)
  {
    order_menu_id: 'OM100011',
    is_custom: false,
    unit_price: null,
    order_code: 'ORD-104',
    menu_item: 'Crispy Calamari',
    quantity: 1,
    order_time: new Date(Date.now() - 42 * 60000).toISOString(),
    status: 'paid',
  },
  {
    order_menu_id: 'OM100012',
    is_custom: false,
    unit_price: null,
    order_code: 'ORD-104',
    menu_item: 'Pan-Seared Sea Bass',
    quantity: 2,
    order_time: new Date(Date.now() - 42 * 60000).toISOString(),
    status: 'paid',
  },
  {
    order_menu_id: 'OM100013',
    is_custom: false,
    unit_price: null,
    order_code: 'ORD-104',
    menu_item: 'Warm Valrhona Lava Cake',
    quantity: 2,
    order_time: new Date(Date.now() - 42 * 60000).toISOString(),
    status: 'paid',
  },
];
