-- Restrict catalog administration to explicitly allowlisted admin users.
CREATE TABLE IF NOT EXISTS public.admin_users (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE
);

ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users
    WHERE user_id = auth.uid()
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;

-- Admin access is granted explicitly by inserting the auth user ID into admin_users.

-- Public shoppers can only see published products; admins can see everything.
DROP POLICY IF EXISTS "public_select_products" ON public.products;
CREATE POLICY "public_select_active_products" ON public.products
FOR SELECT TO anon, authenticated USING (is_active = true);

DROP POLICY IF EXISTS "admin_select_products" ON public.products;
CREATE POLICY "admin_select_products" ON public.products
FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "admin_insert_products" ON public.products;
CREATE POLICY "admin_insert_products" ON public.products
FOR INSERT TO authenticated WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admin_update_products" ON public.products;
CREATE POLICY "admin_update_products" ON public.products
FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admin_delete_products" ON public.products;
CREATE POLICY "admin_delete_products" ON public.products
FOR DELETE TO authenticated USING (public.is_admin());

-- Keep the product image bucket public to read and admin-only to modify.
INSERT INTO storage.buckets (id, name, public)
VALUES ('product-images', 'product-images', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "public_read_product_images" ON storage.objects;
CREATE POLICY "public_read_product_images" ON storage.objects
FOR SELECT TO anon, authenticated USING (bucket_id = 'product-images');

DROP POLICY IF EXISTS "admin_insert_product_images" ON storage.objects;
CREATE POLICY "admin_insert_product_images" ON storage.objects
FOR INSERT TO authenticated WITH CHECK (bucket_id = 'product-images' AND public.is_admin());

DROP POLICY IF EXISTS "admin_update_product_images" ON storage.objects;
CREATE POLICY "admin_update_product_images" ON storage.objects
FOR UPDATE TO authenticated USING (bucket_id = 'product-images' AND public.is_admin());

DROP POLICY IF EXISTS "admin_delete_product_images" ON storage.objects;
CREATE POLICY "admin_delete_product_images" ON storage.objects
FOR DELETE TO authenticated USING (bucket_id = 'product-images' AND public.is_admin());

ALTER TABLE public.orders
ADD COLUMN IF NOT EXISTS payment_method text NOT NULL DEFAULT 'cod';

ALTER TABLE public.orders
DROP CONSTRAINT IF EXISTS orders_payment_method_check;
ALTER TABLE public.orders
ADD CONSTRAINT orders_payment_method_check
CHECK (payment_method IN ('card', 'mobile_money', 'cod'));

ALTER TABLE public.orders
DROP CONSTRAINT IF EXISTS orders_status_check;
ALTER TABLE public.orders
ADD CONSTRAINT orders_status_check
CHECK (status IN ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'));

-- Guest checkout is atomic and derives every price from the catalog.
CREATE OR REPLACE FUNCTION public.place_order(payload jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_email text := lower(COALESCE(trim(payload -> 'shipping' ->> 'email'), ''));
  v_full_name text := COALESCE(trim(payload -> 'shipping' ->> 'full_name'), '');
  v_phone text := COALESCE(trim(payload -> 'shipping' ->> 'phone'), '');
  v_address text := COALESCE(trim(payload -> 'shipping' ->> 'address'), '');
  v_city text := COALESCE(trim(payload -> 'shipping' ->> 'city'), '');
  v_region text := nullif(trim(payload -> 'shipping' ->> 'region'), '');
  v_country text := COALESCE(trim(payload -> 'shipping' ->> 'country'), '');
  v_notes text := nullif(trim(payload -> 'shipping' ->> 'notes'), '');
  v_promo text := upper(COALESCE(trim(payload ->> 'promo_code'), ''));
  v_payment text := lower(COALESCE(trim(payload ->> 'payment_method'), 'cod'));
  v_items jsonb := COALESCE(payload -> 'items', '[]'::jsonb);
  v_item jsonb;
  v_product public.products%ROWTYPE;
  v_product_id integer;
  v_quantity integer;
  v_size text;
  v_subtotal numeric(10,2) := 0;
  v_shipping numeric(10,2) := 0;
  v_discount numeric(10,2) := 0;
  v_total numeric(10,2);
  v_order_id uuid;
  v_order_number text;
BEGIN
  IF jsonb_typeof(v_items) IS DISTINCT FROM 'array'
    OR jsonb_array_length(v_items) = 0
    OR jsonb_array_length(v_items) > 50 THEN
    RAISE EXCEPTION 'Your cart must contain between 1 and 50 items.';
  END IF;

  IF v_email !~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
    OR char_length(v_email) > 254 THEN
    RAISE EXCEPTION 'Enter a valid email address.';
  END IF;
  IF nullif(v_full_name, '') IS NULL OR char_length(v_full_name) > 120 THEN
    RAISE EXCEPTION 'Enter a valid full name.';
  END IF;
  IF nullif(v_phone, '') IS NULL OR char_length(v_phone) > 40 THEN
    RAISE EXCEPTION 'Enter a valid phone number.';
  END IF;
  IF nullif(v_address, '') IS NULL OR char_length(v_address) > 255 THEN
    RAISE EXCEPTION 'Enter a valid street address.';
  END IF;
  IF nullif(v_city, '') IS NULL OR char_length(v_city) > 120 THEN
    RAISE EXCEPTION 'Enter a valid city.';
  END IF;
  IF nullif(v_country, '') IS NULL OR char_length(v_country) > 120 THEN
    RAISE EXCEPTION 'Select a valid country.';
  END IF;
  IF char_length(COALESCE(v_notes, '')) > 1000 THEN
    RAISE EXCEPTION 'Delivery notes must be 1000 characters or fewer.';
  END IF;
  IF v_payment NOT IN ('card', 'mobile_money', 'cod') THEN
    RAISE EXCEPTION 'Select a valid payment method.';
  END IF;
  IF v_promo <> '' AND v_promo NOT IN ('WELCOME10', 'FREESHIP', 'LUXE15') THEN
    RAISE EXCEPTION 'That promo code is not valid.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM (
      SELECT (value ->> 'product_id') AS product_id,
             nullif(trim(value ->> 'size'), '') AS size
      FROM jsonb_array_elements(v_items)
    ) AS cart
    GROUP BY product_id, size
    HAVING count(*) > 1
  ) THEN
    RAISE EXCEPTION 'Combine duplicate cart items before checkout.';
  END IF;

  FOR v_item IN SELECT value FROM jsonb_array_elements(v_items) LOOP
    v_product_id := nullif(v_item ->> 'product_id', '')::integer;
    v_quantity := nullif(v_item ->> 'quantity', '')::integer;
    v_size := nullif(trim(v_item ->> 'size'), '');

    IF v_product_id IS NULL OR v_product_id <= 0 THEN
      RAISE EXCEPTION 'Your cart contains an invalid product.';
    END IF;
    IF v_quantity IS NULL OR v_quantity < 1 OR v_quantity > 99 THEN
      RAISE EXCEPTION 'Item quantities must be between 1 and 99.';
    END IF;
    IF v_size IS NULL OR v_size !~ '^(35|36|37|38|39|40|41)$' THEN
      RAISE EXCEPTION 'Select a valid shoe size.';
    END IF;

    SELECT *
    INTO v_product
    FROM public.products
    WHERE id = v_product_id AND is_active = true
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Product % is no longer available.', v_product_id;
    END IF;

    v_subtotal := round(v_subtotal + (v_product.price * v_quantity), 2);
  END LOOP;

  v_shipping := CASE WHEN v_subtotal >= 300 THEN 0 ELSE 30 END;
  v_discount := CASE
    WHEN v_promo = 'WELCOME10' THEN round(v_subtotal * 0.10, 2)
    WHEN v_promo = 'LUXE15' THEN round(v_subtotal * 0.15, 2)
    WHEN v_promo = 'FREESHIP' THEN v_shipping
    ELSE 0
  END;
  v_total := round(GREATEST(0, v_subtotal + v_shipping - v_discount), 2);
  v_order_number := 'ANI-' || to_char(now(), 'YYYYMMDD') || '-' ||
    upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

  INSERT INTO public.orders (
    order_number,
    email,
    full_name,
    phone,
    address,
    city,
    region,
    country,
    notes,
    subtotal,
    shipping,
    discount,
    total,
    promo_code,
    payment_method,
    status
  ) VALUES (
    v_order_number,
    v_email,
    v_full_name,
    v_phone,
    v_address,
    v_city,
    v_region,
    v_country,
    v_notes,
    v_subtotal,
    v_shipping,
    v_discount,
    v_total,
    nullif(v_promo, ''),
    v_payment,
    'pending'
  ) RETURNING id INTO v_order_id;

  FOR v_item IN SELECT value FROM jsonb_array_elements(v_items) LOOP
    v_product_id := (v_item ->> 'product_id')::integer;
    v_quantity := (v_item ->> 'quantity')::integer;
    v_size := nullif(trim(v_item ->> 'size'), '');

    SELECT * INTO v_product FROM public.products WHERE id = v_product_id;

    INSERT INTO public.order_items (
      order_id,
      product_id,
      name,
      image,
      price,
      quantity,
      size
    ) VALUES (
      v_order_id,
      v_product_id,
      v_product.name,
      v_product.image,
      v_product.price,
      v_quantity,
      v_size
    );
  END LOOP;

  RETURN jsonb_build_object(
    'orderNumber', v_order_number,
    'orderId', v_order_id,
    'subtotal', v_subtotal,
    'shipping', v_shipping,
    'discount', v_discount,
    'total', v_total
  );
END;
$$;

-- Order details require both the order number and checkout email.
CREATE OR REPLACE FUNCTION public.get_order(
  p_order_number text,
  p_email text
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_result jsonb;
BEGIN
  SELECT jsonb_build_object(
    'order', to_jsonb(o),
    'items', COALESCE(
      (
        SELECT jsonb_agg(to_jsonb(oi) ORDER BY oi.id)
        FROM public.order_items oi
        WHERE oi.order_id = o.id
      ),
      '[]'::jsonb
    )
  )
  INTO v_result
  FROM public.orders o
  WHERE o.order_number = p_order_number
    AND lower(o.email) = lower(trim(p_email));

  RETURN v_result;
END;
$$;

CREATE OR REPLACE FUNCTION public.update_order_status(
  p_order_id uuid,
  p_status text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Not authorized.';
  END IF;
  IF p_status NOT IN ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled') THEN
    RAISE EXCEPTION 'Invalid order status.';
  END IF;

  UPDATE public.orders
  SET status = p_status
  WHERE id = p_order_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found.';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.place_order(jsonb) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_order(text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.update_order_status(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.place_order(jsonb) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_order(text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.update_order_status(uuid, text) TO authenticated;

-- Remove the previous public order read/write policies.
DROP POLICY IF EXISTS "anon_select_orders" ON public.orders;
DROP POLICY IF EXISTS "anon_insert_orders" ON public.orders;
DROP POLICY IF EXISTS "anon_update_orders" ON public.orders;
DROP POLICY IF EXISTS "anon_select_order_items" ON public.order_items;
DROP POLICY IF EXISTS "anon_insert_order_items" ON public.order_items;

CREATE POLICY "admin_select_orders" ON public.orders
FOR SELECT TO authenticated USING (public.is_admin());

CREATE POLICY "admin_select_order_items" ON public.order_items
FOR SELECT TO authenticated USING (public.is_admin());
