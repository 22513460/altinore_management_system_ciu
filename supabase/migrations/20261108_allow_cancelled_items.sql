-- Preserve legacy American spelling 'canceled' while allowing app spelling 'cancelled'.
-- The live database currently permits 'canceled', not 'cancelled'.
BEGIN;
ALTER TABLE public.order_menu DROP CONSTRAINT IF EXISTS chk_order_menu_status;
ALTER TABLE public.order_menu DROP CONSTRAINT IF EXISTS order_menu_status_check;
ALTER TABLE public.order_menu ADD CONSTRAINT chk_order_menu_status
  CHECK (status IN ('pending', 'ready', 'served', 'paid', 'canceled', 'cancelled'));
COMMIT;
