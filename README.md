<div align="center">
  <img src="public/altinore-logo.png" alt="ALTİNÖRE Restaurant" width="240" />

  # ALTİNÖRE Restaurant Management System

  **From a restaurant order to a reliable, auditable database.**

  Cyprus International University · CMPE343 — Database Management Systems & Programming I  
  Term Project · 2026–2027

  <p>
    <img alt="React" src="https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react&logoColor=white" />
    <img alt="PostgreSQL" src="https://img.shields.io/badge/PostgreSQL-17-4169E1?style=flat-square&logo=postgresql&logoColor=white" />
    <img alt="Supabase" src="https://img.shields.io/badge/Supabase-Database%20%26%20Auth-3ECF8E?style=flat-square&logo=supabase&logoColor=white" />
    <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-React%20PWA-3178C6?style=flat-square&logo=typescript&logoColor=white" />
  </p>

  [Overview](#1-the-restaurant-problem) · [Order model](#2-the-order-model) · [Catalog](#3-one-catalog-two-purposes) · [Inventory](#4-inventory-with-a-history) · [Security](#5-who-is-allowed-to-act) · [SQL](#6-turning-data-into-decisions)
</div>

---

## 1. The restaurant problem

> What happens when a waiter takes an order, the kitchen prepares it, an item is cancelled, and the manager needs to know what was sold and how much stock remains?

A restaurant needs these actions to refer to the **same underlying data**, rather than maintaining independent order, kitchen, menu and inventory records. ALTİNÖRE models daily operations as a relational system in PostgreSQL, accessed through a React/TypeScript application and Supabase.

| **11** | **17** | **60** | **15** |
| :---: | :---: | :---: | :---: |
| Public tables | Foreign keys | PK, FK, UNIQUE & CHECK constraints | Report queries tested |

<sub>Schema verified on 20 December 2026. The 60 constraints comprise 11 primary keys, 17 foreign keys, 5 unique constraints and 27 check constraints; NOT NULL declarations, triggers and policies are separate.</sub>

```mermaid
flowchart LR
    A[Waiter] -->|Create order| B[Orders & order items]
    B --> C[Kitchen]
    C -->|Ready / served| B
    B -->|Paid or cancelled| D[Statistics]
    B -->|Tracked sale or return| E[Inventory]
    F[Reservations] --> B
    G[Authentication & authorization] -.-> B
    G -.-> E
```

### Follow one table throughout the presentation

A hypothetical customer at `m1` orders the following items. Their names and current sale prices come from the actual restaurant catalog; the order itself is a teaching example, not a customer's transaction.

| `menu_item` | `quantity` | `unit_price` (TRY) | Line amount (TRY) |
|---|---:|---:|---:|
| `firinKebab` | 1 | 1,400 | 1,400 |
| `ayran` | 2 | 100 | 200 |
| `7up` | 1 | 100 | 100 |
| **Total** | | | **1,700** |

We'll use this order to explain the entities, the constraints that protect them, the inventory effects and the resulting reports.

---

## 2. The order model

### Design decision: separate an order from its items

An order has one header, but may have several items with independent quantities, prices and preparation statuses. Keeping them in `orders` and `order_items` avoids repeating header information for every dish and lets each line be prepared, paid or cancelled independently.

<div align="center">
  <img src="docs/presentation/chen-orders.png" alt="Chen ER diagram of profiles, reservations, orders and order items" width="720" />
</div>

*Chen notation: rectangles are entities, diamonds are relationships, ellipses are attributes, underlined attributes are primary keys, and double lines show mandatory participation. The diagrams highlight selected attributes; the complete column lists are available below each subsystem.*

| Entity | Key attributes | Purpose |
|---|---|---|
| `orders` | `order_code` **PK**, `table_number`, `order_time`, `note`, `staff_name`, `reservation_code` **FK**, `created_by` **FK** | One order header; optional reservation and recorded staff creator. |
| `order_items` | `order_item_id` **PK**, `order_code` **FK**, `item_id` **FK**, `menu_item`, `quantity`, `unit_price`, `status`, `is_custom`, `is_complimentary` | One sellable line with its own status and recorded price. |
| `reservations` | `reservation_code` **PK**, `customer_name`, `phone`, `reservation_time` | Separate booking record; can exist before an order is opened. |
| `profiles` | `user_id` **PK/FK**, `full_name`, `is_active` | Connects the order creator to authenticated staff. |

**Relationships:** an order can contain many lines; every line belongs to exactly one order. A reservation can be linked to zero or many orders; an order may have no reservation. `orders.created_by` references a profile and is nullable in the schema to allow historical records to survive profile deletion.

### Refine the model: constraints prevent invalid orders

| Structural rule | Why it matters |
|---|---|
| `PRIMARY KEY (order_code)` and `PRIMARY KEY (order_item_id)` | Unique identity for both the order and individual lines; the same dish can appear more than once. |
| `FOREIGN KEY (order_code) REFERENCES orders(order_code) ON DELETE CASCADE` | A line cannot belong to a nonexistent order. Audited stock references add a separate restriction on deletion. |
| `FOREIGN KEY (reservation_code) REFERENCES reservations(reservation_code) ON DELETE SET NULL` | Removing a booking does not erase the order history. |
| `CHECK (quantity > 0)` | Prevents zero or negative line quantities. |
| `CHECK (status IN ('pending', 'ready', 'served', 'paid', 'cancelled'))` | Prevents invalid status values. |
| `table_number VARCHAR(4)` + allowed-code `CHECK` | Accepts defined restaurant tables (`m1`, `m2`, …) and `TW` for takeaway, not arbitrary labels such as `Table 1`. |

The `order_code` sequence generates codes such as `ORD0001`; a separate sequence generates line IDs such as `OM10001`. `set_order_creator()` records the authenticated profile's name and ID, and `set_order_nicosia_time()` supplies the local restaurant timestamp on insert.

```mermaid
flowchart LR
    P[pending] --> R[ready] --> S[served] --> PA[paid]
    P -.-> X[cancelled]
    R -.-> X
    S -.-> X
```

*Normal application workflow. The `CHECK` validates the allowed status set; it does not by itself enforce every transition. A database trigger explicitly prevents reactivating a cancelled item.*

### Why a function instead of two separate requests?

`create_order_with_items(...)` validates permission and requires a non-empty JSON array. It inserts the order and its lines within one database function call. If a line fails a constraint or stock rule, the transaction fails rather than leaving a partially-created order. The database-level FK alone does not require every order header to have at least one line; the function adds that business rule.

<details>
<summary><b>Attribute reference — orders, order_items and reservations</b></summary>

**`orders`**

| Attribute | Type | Important definition |
|---|---|---|
| `order_code` | varchar(20) | PK, sequence-generated default |
| `table_number` | varchar(4) | NOT NULL, fixed allowed codes |
| `order_time` | timestamp | NOT NULL, Nicosia local time |
| `note` | text | Nullable |
| `staff_name` | varchar(20) | NOT NULL, creator-name snapshot |
| `reservation_code` | varchar(20) | Nullable FK → `reservations.reservation_code` |
| `created_by` | uuid | Nullable FK → `profiles.user_id` |

**`order_items`**

| Attribute | Type | Important definition |
|---|---|---|
| `order_item_id` | varchar(20) | PK, generated default |
| `order_code` | varchar(20) | NOT NULL, FK → `orders.order_code` |
| `item_id` | bigint | Nullable FK → `stock_catalog.item_id` |
| `menu_item` | text | NOT NULL, item-name snapshot |
| `quantity` | integer | NOT NULL, default 1, positive |
| `order_time` | timestamp | NOT NULL, Nicosia local time |
| `status` | varchar(20) | NOT NULL, default `pending`, allowed set |
| `is_custom` | boolean | NOT NULL, default false |
| `unit_price` | numeric(12,2) | Nonnegative and not NaN when supplied; trigger controls required price |
| `is_complimentary` | boolean | NOT NULL, default false |

**`reservations`**: `reservation_code` varchar(20) **PK**; `customer_name` varchar(100), `phone` varchar(20) and `reservation_time` timestamp are nullable.

</details>

---

## 3. One catalog, two purposes

### Design decision: unify the menu and stock inventory

If `menu` and stock items are duplicate copies of a product, their names and prices can drift. Instead, **`stock_catalog` is the authoritative product table**. `on_menu` controls whether a product is sellable; `auto_track` controls whether orders automatically affect stock.

| Actual catalog item | Category | Sale price (TRY) | `on_menu` | `auto_track` |
|---|---|---:|:---:|:---:|
| `firinKebab` | `main_dish` | 1,400 | true | true |
| `kelle` | `main_dish` | 900 | true | true |
| `pirohu` | `main_dish` | 700 | true | false |
| `ayran` | `soft_drinks` | 100 | true | false |
| `7up` | `soft_drinks` | 100 | true | true |
| `tatli` | `desert` | 250 | true | false |

<sub>Catalog snapshot verified 20 December 2026; spelling and category values are retained exactly as stored, including `desert`.</sub>

### Refine the model: catalog integrity

| Database rule | Effect |
|---|---|
| `UNIQUE (item_name)`; trimmed, nonempty names up to 120 characters | One identifiable catalog record per stored name. |
| `unit IN ('adet', 'kg', 'litre')` | The stock unit is explicit: pieces, kilograms or litres. |
| `unit = 'adet'` → whole-number `quantity` and `min_quantity` | Prevents fractional pieces. |
| `min_quantity >= 0`; `sale_price >= 0` when non-null | Prevents invalid reorder thresholds and prices; numeric NaN is rejected. |
| `auto_track = TRUE` → `on_menu = TRUE`, `unit = 'adet'`, `archived_at IS NULL` | Automatic deduction applies only to active, piece-based sellable items. |
| `archived_at IS NOT NULL` → `on_menu = FALSE` and `auto_track = FALSE` | Retire products without erasing their history. |

Stock can become negative **only for auto-tracked menu items** under the table CHECK; the sale trigger additionally rejects insufficient stock for ordinary staff. An active owner, administrator or manager can override it, and the movement records the reason `manager_override`.

### Refine again: historical order integrity

`order_items.item_id` is the optional catalog FK. The following rule separates real catalog lines from legitimate one-off items:

```sql
CHECK (
    (is_custom AND item_id IS NULL)
    OR
    (NOT is_custom AND item_id IS NOT NULL)
)
```

- **Catalog item:** the trigger resolves the active menu product, copies the canonical name and uses its current `sale_price` as `unit_price`.
- **Custom item:** must not duplicate an active menu product; requires an explicit price. For example, hypothetical `extraMeze` at 150 TRY could be entered without inventing a permanent catalog item.
- **History:** updating catalog prices later does not update earlier `order_items.unit_price`. Direct edits to recorded line identity, quantity and price are rejected by triggers.
- **Complimentary items:** manager/owner/admin authorization is required to mark or change complimentary status; they retain their recorded price but contribute zero to chargeable revenue.

For the sample order, changing the catalog's `firinKebab` price tomorrow would not alter today's stored 1,400 TRY line.

<details>
<summary><b>Attribute reference — stock_catalog</b></summary>

| Attribute | Type | Role |
|---|---|---|
| `item_id` | bigint | Identity PK |
| `item_name` | text | NOT NULL, UNIQUE, name rules |
| `category` | text | Nullable; nonempty, trimmed when supplied |
| `sale_price` | numeric(12,2) | Nullable, nonnegative valid value |
| `quantity` | numeric(15,3) | NOT NULL, default 0 |
| `min_quantity` | numeric(15,3) | NOT NULL, default 0 |
| `unit` | text | NOT NULL, default `adet` |
| `on_menu` | boolean | NOT NULL, default false |
| `auto_track` | boolean | NOT NULL, default false |
| `archived_at` | timestamptz | Nullable archive timestamp |
| `created_at` | timestamptz | NOT NULL, default now() |
| `created_by` | uuid | Nullable FK → `profiles.user_id`, default `auth.uid()` |
| `last_manual_update` | timestamptz | Nullable timestamp of manual inventory change |
| `last_factor_at` | timestamptz | Nullable legacy invoice-related timestamp |

</details>

---

## 4. Inventory with a history

### Design decision: current stock is not enough

A number alone cannot explain **why** inventory changed. `stock_catalog.quantity` stores the current balance; `stock_movement` records the event that caused each change.

<div align="center">
  <img src="docs/presentation/chen-inventory.png" alt="Chen ER diagram connecting stock_catalog, order_items, stock_movement and profiles" width="720" />
</div>

| Entity | Key attributes | Meaning |
|---|---|---|
| `stock_catalog` | `item_id` **PK**, `quantity`, `min_quantity`, `unit`, `auto_track` | Current product balance and tracking rules. |
| `stock_movement` | `id` **PK**, `item_id` **FK**, `order_item_id` **FK**, `movement_type`, `quantity_change`, `quantity_before`, `quantity_after`, `event_key`, `movement_by` **FK** | Detailed stock-event history, optionally linked to the order line and actor. |

### Follow the sample order's `7up`

Assume a demonstration starting balance of 10 pieces, not a claim about current live inventory. Because `7up` is auto-tracked, a normal order-line insertion reduces the balance; cancelling the line returns the quantity once.

```mermaid
flowchart LR
    A[10 pieces before] -->|sale -1| B[9 pieces]
    B -->|cancel: return +1| C[10 pieces again]
```

| Event | `quantity_before` | `quantity_change` | `quantity_after` | `event_key` example |
|---|---:|---:|---:|---|
| `sale` | 10 | −1 | 9 | `sale:OM10001` |
| `return` | 9 | +1 | 10 | `return:OM10001` |

The payable amount is now **1,600 TRY** if the remaining two lines are paid. The cancelled 7up remains visible in order history but does not contribute to revenue.

### Refine the model: rules for a reliable ledger

```sql
CHECK (quantity_before + quantity_change = quantity_after)
CHECK (quantity_change <> 0)
UNIQUE (event_key)
```

| Rule | Why it exists |
|---|---|
| Valid `movement_type`: `sale`, `return`, `restock`, `waste`, `adjustment` | An explicit reason for changes. |
| Sale/waste require negative changes; return/restock require positive changes | Direction agrees with the event. Adjustments may be positive or negative. |
| Sale/return require `order_item_id` | Every automatic sale or reversal is traceable to a line. |
| `event_key` is unique when populated | Prevents duplicate automatic sale/return records; manual entries may use NULL. |
| Movement `item_id` must match its referenced order line | A drink cannot accidentally reduce a different product's stock. Enforced by `stock_movement_validate()`. |
| FK to `order_items` uses `ON DELETE RESTRICT` | An audited order line cannot simply disappear; cancel it instead. |
| `unit_cost` is nullable, nonnegative when supplied | Optional purchase cost per unit; invoice processing is outside this version's scope. |

### Refine the implementation: triggers and concurrent users

- `stock_catalog_order_sync()` locks the relevant catalog row (`FOR UPDATE`), applies the deduction or return, and adds a movement in the same transaction. The return is linked to the original sale and cannot be created twice.
- `stock_catalog_adjust_checked(...)` compares the previously displayed quantity against the locked current value before manual adjustment. If another user has changed it, the operation asks the user to refresh rather than silently overwrite the new balance.
- `stock_catalog_manage(...)` controls product creation, update, archive and restore; it prevents changing the stock unit when history or a balance already exists.

<details>
<summary><b>Attribute reference — stock_movement</b></summary>

| Attribute | Type | Role |
|---|---|---|
| `id` | bigint | Identity PK |
| `item_id` | bigint | NOT NULL, FK → `stock_catalog.item_id` |
| `movement_type` | text | NOT NULL, checked event set |
| `quantity_change` | numeric(15,3) | NOT NULL, nonzero signed delta |
| `quantity_before` | numeric(15,3) | NOT NULL, starting balance |
| `quantity_after` | numeric(15,3) | NOT NULL, ending balance |
| `reason` | text | Nullable event reason |
| `note` | text | Nullable optional explanation |
| `movement_by` | uuid | Nullable FK → `profiles.user_id` |
| `movement_at` | timestamptz | NOT NULL, default now() |
| `event_key` | text | Nullable UNIQUE event identifier |
| `order_item_id` | text | Nullable FK → `order_items.order_item_id` |
| `fac_id` | bigint | Nullable positive invoice identifier; no invoice FK in current schema |
| `unit_cost` | numeric(14,4) | Nullable valid nonnegative purchase cost |

</details>

---

## 5. Who is allowed to act

### Design decision: authentication is not authorization

Signing in identifies a staff member; it does not automatically grant the ability to cancel orders, adjust stock or configure prices. The system stores roles and permissions separately from the account identity.

<div align="center">
  <img src="docs/presentation/chen-roles.png" alt="Chen ER diagram of authentication, profiles, roles, user_roles, permissions and role_permissions" width="720" />
</div>

| Entity | Keys | Responsibility |
|---|---|---|
| `auth.users` | `id` **PK** | External Supabase Auth identity, not one of the 11 public tables. |
| `profiles` | `user_id` **PK/FK** | Staff information and active status. |
| `roles` | `id` **PK**, `code` **UNIQUE** | Named role, e.g. manager, server or cook. |
| `permissions` | `id` **PK**, `code` **UNIQUE** | Individual actions such as `orders.create` or `stock.restock`. |
| `user_roles` | `user_id` **PK/FK**, `role_id` **FK** | At most one assigned role for each profile; many staff may share a role. |
| `role_permissions` | (`role_id`, `permission_id`) **Composite PK/FKs** | Many-to-many mapping between roles and permissions. |

### Refine the model: individual exceptions

A role is a reusable default, but a specific employee may need an additional or restricted permission. Instead of creating a whole new role for one exception, `user_permissions` stores an explicit allow or deny for a specific profile and permission.

<div align="center">
  <img src="docs/presentation/chen-overrides.png" alt="Chen ER diagram of user_permissions linked to profiles, permissions and Supabase Auth" width="720" />
</div>

`PRIMARY KEY (user_id, permission_id)` prevents contradictory duplicate overrides for the same pair. `allowed` is a required boolean; `assigned_by` and `reason` identify the assignment context when available.

### Refine the implementation: `has_permission(permission_code)`

```mermaid
flowchart TD
    A[Request a permission] --> B{Authenticated active profile with active role?}
    B -->|No| N[Deny]
    B -->|Yes| C{Individual override exists?}
    C -->|Yes| D[Use explicit allowed / denied value]
    C -->|No| E{Role grants permission?}
    E -->|Yes| Y[Allow]
    E -->|No| N
```

**Example:** if a role grants `stock.restock`, but the user's override is `allowed = FALSE`, the result is denied. An inactive account is denied before any override is checked. This is the general permission resolution; certain trigger checks (complimentary items and insufficient-stock overrides) additionally require an active manager, owner or admin role.

**Database protection:** Row Level Security (RLS) policies check operations against permission codes; for example, inserting an order requires `orders.create` and `created_by = auth.uid()`. Restricted stock operations go through permission-checking database functions instead of direct balance editing. Authentication and frontend navigation alone are not authorization. The current policies and triggers are described here, not a claim that every possible security scenario has been audited.

<details>
<summary><b>Attribute reference — access control</b></summary>

| Entity | Complete attribute list (PKs and FKs marked) |
|---|---|
| `profiles` | **`user_id` PK/FK** → `auth.users.id`; `full_name` text; `username` text (unique when present, format checked); `is_active` boolean; `created_at`, `updated_at` timestamptz; `must_change_password` boolean |
| `roles` | **`id` PK** bigint identity; `code` text UNIQUE (format checked); `name` text; `description` text; `is_system`, `is_active` boolean; `created_at`, `updated_at` timestamptz |
| `permissions` | **`id` PK** bigint identity; `code` text UNIQUE (format `domain.action`); `name`, `category`, `description` text; `created_at` timestamptz |
| `user_roles` | **`user_id` PK/FK** → profiles; **`role_id` FK** → roles; `assigned_at` timestamptz; `assigned_by` uuid FK → auth.users |
| `role_permissions` | **`role_id` PK/FK**, **`permission_id` PK/FK**; `created_at` timestamptz |
| `user_permissions` | **`user_id` PK/FK**, **`permission_id` PK/FK**; `allowed` boolean; `assigned_by` uuid FK → auth.users; `reason` text; `created_at`, `updated_at` timestamptz |

Mappings are removed when their underlying profiles or permissions are deleted (`CASCADE`); assigned roles cannot be deleted while referenced by `user_roles` (`RESTRICT`). Historical actor/assigner references use `SET NULL` where specified.

</details>

---

## 6. Turning data into decisions

A sound schema is only useful if it can answer meaningful questions. These examples progress from relational joins to business reporting using course-style `SELECT`, aliases, joins, filtering and aggregation. PostgreSQL syntax is used where relevant.

> Results below are excerpts from the 19 December 2026 report's read-only PostgreSQL demonstration: 10 real catalog records and synthetic orders, reservations and stock events. They are **not** confidential restaurant sales figures. Queries were evaluated against that demonstration fixture; do not insert its sample data into the live database.

### A. How much revenue was collected for each order?

An outer join keeps order headers even when there are no qualifying paid lines. The conditional aggregation excludes cancelled, unpaid and complimentary items.

```sql
SELECT o.order_code, o.table_number,
       COUNT(i.order_item_id) AS line_count,
       COALESCE(SUM(CASE WHEN i.status = 'paid'
           AND i.is_complimentary = FALSE
           THEN i.quantity * i.unit_price ELSE 0 END), 0)
           AS paid_total
FROM orders o LEFT OUTER JOIN order_items i
ON (o.order_code = i.order_code)
GROUP BY o.order_code, o.table_number
ORDER BY o.order_code;
```

| order_code | table_number | line_count | paid_total (TRY) |
|---|---|---:|---:|
| ORD0001 | m1 | 2 | 3,000 |
| ORD0002 | m2 | 2 | 2,000 |
| ORD0003 | TW | 2 | 800 |
| ORD0004 | m3 | 3 | 4,400 |
| … | … | … | … |

### B. What are the most frequently sold catalog items?

`INNER JOIN` combines line details with the product catalog, and `GROUP BY` aggregates quantities and revenue per product. Custom items without a catalog FK are deliberately excluded.

```sql
SELECT s.item_name, SUM(i.quantity) AS units_sold,
       SUM(i.quantity * i.unit_price) AS revenue
FROM order_items i INNER JOIN stock_catalog s
ON (i.item_id = s.item_id)
WHERE i.status = 'paid' AND i.is_complimentary = FALSE
GROUP BY s.item_id, s.item_name
ORDER BY SUM(i.quantity) DESC, s.item_name;
```

| item_name | units_sold | revenue (TRY) |
|---|---:|---:|
| firinKebab | 5 | 7,000 |
| 7up | 2 | 200 |
| ayran | 2 | 200 |
| cola | 2 | 200 |
| kelle | 2 | 1,800 |
| … | … | … |

### C. Which automatically tracked products need attention?

This query distinguishes active auto-tracked products at or below their reorder threshold; a zero shortage means the threshold is exactly reached, not that extra units are required.

```sql
SELECT item_name, unit, quantity, min_quantity,
       min_quantity - quantity AS shortage
FROM stock_catalog
WHERE archived_at IS NULL AND auto_track = TRUE
      AND quantity <= min_quantity
ORDER BY shortage DESC, item_name;
```

| item_name | unit | quantity | min_quantity | shortage |
|---|---|---:|---:|---:|
| carlsberg50 | adet | 0 | 0 | 0 |
| cola | adet | 0 | 0 | 0 |
| firinKebab | adet | 0 | 0 | 0 |
| kelle | adet | 0 | 0 | 0 |
| kucukSuLilak | adet | 0 | 0 | 0 |

The course report contains **15 tested SELECT queries** covering service types, order totals, revenue, menu sales, kitchen queues, replenishment, reservations, staff, movement history and permissions, as well as DDL and DML examples.

---

## 7. Live demonstration and implementation

The presentation can now return to the application: the interfaces are visible representations of the relational model explained above.

| Screen | What to demonstrate | Database concept |
|---|---|---|
| New order | Select a table, catalog items and quantities | PK/FK, catalog price snapshot, transaction |
| Kitchen | Move pending items to ready and served | Item-level status and CHECK constraints |
| Orders | Complete or cancel an order line | Aggregation and history preservation |
| Stock | Inspect catalog, track balances and view movements | Ledger, constraints, row locking |
| Statistics | Review paid vs. cancelled orders and sales | JOIN, GROUP BY, CASE, SUM |
| Reservations | Create a booking and link it to an order | Optional FK |
| Users | View staff and role permissions | RLS, composite keys, authorization |

### Technology and repository structure

```text
src/
  components/        Orders, kitchen, stock, reservations, users, statistics
  context/           Authentication, language and restaurant state
  services/          Supabase client and database operations
  utils/             Order totals, status and table mapping
supabase/
  migrations/        Historical database changes
  functions/         Staff-account provisioning
public/              Restaurant branding and PWA assets
docs/presentation/   Chen ER diagrams for the classroom presentation
```

<details>
<summary><b>Run the web application locally</b></summary>

Install Node.js and the project dependencies. Use a separate, properly configured demonstration Supabase project when working outside the restaurant's authorized environment.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` locally with the appropriate project URL and client-safe key. Do not commit credentials, administrator secrets or service-role keys. The Vite development server uses port 3000. Use `npm run build` for the production bundle and `npm run lint` for the TypeScript check.

The repository's migrations are historical changes, not a verified clean installation script for the entire current live schema. The report and this README document the schema inspected in the actual database. An isolated demo requires its matching schema and authorization setup before connecting the app.

</details>

---

## Conclusion

We started with a restaurant order and progressively added the structures required to make it reliable: a normalized order header and line model, a single authoritative catalog, historical prices, an auditable stock ledger, and database-enforced permissions. These decisions let the same underlying data support waiters, kitchen staff and management while preserving integrity.

### Project group

| Member | Student number |
|---|---|
| Amirhossein Jamazari | 22513460 |
| Nima | 22300887 |

<sub>CMPE343 · Cyprus International University · ALTİNÖRE Restaurant Management System</sub>
