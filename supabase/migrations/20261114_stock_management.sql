-- ALTINORE stock module - REVIEW before running in Supabase SQL Editor.
-- Assumptions: menu(itemid varchar PK, item varchar), order_menu(order_menu_id,menu_item,quantity,status).
-- Existing order_menu rows are NOT backfilled; link products before new orders.
CREATE TABLE IF NOT EXISTS public.stock_products (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  menu_itemid varchar NOT NULL UNIQUE REFERENCES public.menu(itemid) ON UPDATE CASCADE ON DELETE RESTRICT,
  quantity integer NOT NULL DEFAULT 0,
  min_quantity integer NOT NULL DEFAULT 0 CHECK (min_quantity >= 0),
  enabled boolean NOT NULL DEFAULT true,
  created_at timestamp without time zone NOT NULL DEFAULT (now() AT TIME ZONE 'Asia/Nicosia')
);
CREATE TABLE IF NOT EXISTS public.stock_movements (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  stock_product_id bigint NOT NULL REFERENCES public.stock_products(id) ON DELETE RESTRICT,
  movement_type text NOT NULL CHECK (movement_type IN ('sale','return','restock','waste','adjustment')),
  quantity_change integer NOT NULL CHECK (quantity_change <> 0),
  quantity_before integer NOT NULL,
  quantity_after integer NOT NULL,
  order_menu_id text,
  event_key text UNIQUE,
  staff_name text,
  note text,
  created_at timestamp without time zone NOT NULL DEFAULT (now() AT TIME ZONE 'Asia/Nicosia'),
  CHECK (quantity_after = quantity_before + quantity_change)
);
CREATE INDEX IF NOT EXISTS stock_movements_product_time_idx ON public.stock_movements(stock_product_id, created_at DESC);

-- Server-owned timestamp, including when a caller sends an explicit value.
CREATE OR REPLACE FUNCTION public.stock_movement_timestamp()
RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  NEW.created_at := now() AT TIME ZONE 'Asia/Nicosia';
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS stock_movement_timestamp_insert ON public.stock_movements;
CREATE TRIGGER stock_movement_timestamp_insert BEFORE INSERT ON public.stock_movements
FOR EACH ROW EXECUTE FUNCTION public.stock_movement_timestamp();

-- Apply each movement atomically; lock product row to serialize concurrent sales.
CREATE OR REPLACE FUNCTION public.stock_apply_movement(
  p_product_id bigint, p_delta integer, p_kind text, p_event_key text,
  p_order_menu_id text DEFAULT NULL, p_staff_name text DEFAULT NULL, p_note text DEFAULT NULL
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_before integer;
BEGIN
  IF p_delta = 0 THEN RETURN; END IF;
  SELECT quantity INTO v_before FROM public.stock_products WHERE id = p_product_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Stock product not found: %', p_product_id; END IF;
  IF p_event_key IS NOT NULL AND EXISTS (SELECT 1 FROM public.stock_movements WHERE event_key = p_event_key) THEN RETURN; END IF;
  UPDATE public.stock_products SET quantity = v_before + p_delta WHERE id = p_product_id;
  INSERT INTO public.stock_movements(stock_product_id,movement_type,quantity_change,quantity_before,quantity_after,order_menu_id,event_key,staff_name,note)
  VALUES (p_product_id,p_kind,p_delta,v_before,v_before+p_delta,p_order_menu_id,p_event_key,p_staff_name,p_note);
END $$;
REVOKE ALL ON FUNCTION public.stock_apply_movement(bigint,integer,text,text,text,text,text) FROM PUBLIC, anon, authenticated;

-- Database trigger ensures sales are counted regardless of which client writes order_menu.
-- Matches menu by its current item text; custom items are excluded.
CREATE OR REPLACE FUNCTION public.stock_order_item_sync()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_product_id bigint; v_staff text; v_id text; v_old_active boolean; v_new_active boolean; v_matches integer;
BEGIN
  IF TG_OP = 'DELETE' THEN v_id := OLD.order_menu_id::text; ELSE v_id := NEW.order_menu_id::text; END IF;
  IF TG_OP = 'INSERT' THEN
    IF NEW.status IN ('cancelled','canceled') OR COALESCE(NEW.is_custom,false) THEN RETURN NEW; END IF;
    -- Fail closed on ambiguous menu names; never deduct an arbitrary product.
    SELECT count(*), min(sp.id) INTO v_matches, v_product_id FROM public.stock_products sp
      JOIN public.menu m ON m.itemid = sp.menu_itemid
      WHERE m.item = NEW.menu_item AND sp.enabled;
    IF v_matches > 1 THEN RAISE EXCEPTION 'Ambiguous stock mapping for menu item %', NEW.menu_item; END IF;
    IF v_product_id IS NOT NULL THEN
      SELECT o.staff_name INTO v_staff FROM public.orders o WHERE o.order_code = NEW.order_code;
      PERFORM public.stock_apply_movement(v_product_id,-NEW.quantity,'sale','sale:'||v_id,v_id,v_staff,NULL);
    END IF;
    RETURN NEW;
  END IF;
  SELECT sm.stock_product_id INTO v_product_id FROM public.stock_movements sm
    WHERE sm.event_key = 'sale:'||v_id LIMIT 1;
  IF v_product_id IS NULL THEN
    IF TG_OP = 'DELETE' THEN RETURN OLD; ELSE RETURN NEW; END IF;
  END IF;
  IF TG_OP = 'DELETE' THEN
    IF NOT EXISTS (SELECT 1 FROM public.stock_movements WHERE event_key='return:'||v_id) THEN
      PERFORM public.stock_apply_movement(v_product_id,OLD.quantity,'return','return:'||v_id,v_id,NULL,'Order item deleted');
    END IF;
    RETURN OLD;
  END IF;
  IF NEW.menu_item IS DISTINCT FROM OLD.menu_item OR NEW.is_custom IS DISTINCT FROM OLD.is_custom OR NEW.order_menu_id IS DISTINCT FROM OLD.order_menu_id THEN
    RAISE EXCEPTION 'Cannot change identity of a stock-tracked order item';
  END IF;
  v_old_active := OLD.status NOT IN ('cancelled','canceled');
  v_new_active := NEW.status NOT IN ('cancelled','canceled');
  IF v_old_active AND NOT v_new_active THEN
    PERFORM public.stock_apply_movement(v_product_id,OLD.quantity,'return','return:'||v_id,v_id,NULL,'Item cancelled');
  ELSIF NOT v_old_active AND v_new_active THEN
    RAISE EXCEPTION 'Cannot reactivate a cancelled stock-tracked item; create a new item';
  ELSIF v_old_active AND v_new_active AND NEW.quantity <> OLD.quantity THEN
    RAISE EXCEPTION 'Cannot change stock-tracked quantity after creation; cancel and recreate';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS stock_order_item_insert ON public.order_menu;
CREATE TRIGGER stock_order_item_insert AFTER INSERT ON public.order_menu
FOR EACH ROW EXECUTE FUNCTION public.stock_order_item_sync();
DROP TRIGGER IF EXISTS stock_order_item_update ON public.order_menu;
CREATE TRIGGER stock_order_item_update AFTER UPDATE ON public.order_menu
FOR EACH ROW EXECUTE FUNCTION public.stock_order_item_sync();
DROP TRIGGER IF EXISTS stock_order_item_delete ON public.order_menu;
CREATE TRIGGER stock_order_item_delete BEFORE DELETE ON public.order_menu
FOR EACH ROW EXECUTE FUNCTION public.stock_order_item_sync();

-- RLS enabled: do NOT grant direct writes; a secured manager-only RPC is required
-- before the manual adjustment UI can be enabled.
ALTER TABLE public.stock_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;

-- Safe read-only access for the stock screen. Do not grant client writes.
GRANT SELECT ON public.stock_products, public.stock_movements TO anon, authenticated;
DROP POLICY IF EXISTS stock_products_read ON public.stock_products;
CREATE POLICY stock_products_read ON public.stock_products FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS stock_movements_read ON public.stock_movements;
CREATE POLICY stock_movements_read ON public.stock_movements FOR SELECT TO anon, authenticated USING (true);
-- NOTE: Public read access exposes staff names and history. Replace with authenticated
-- staff policies before production; the app currently has no trusted login.
-- Never grant anon EXECUTE on stock_apply_movement or direct INSERT/UPDATE/DELETE.
