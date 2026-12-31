-- =================================================================
-- MIGRATION: "RESERVED" AS ITS OWN STEP AFTER "CONFIRMED"
-- An order is confirmed first. It is reserved once a deposit is paid or a
-- stock car is set aside. No existing row is changed.
-- Safe to run more than once.
-- =================================================================

BEGIN;

ALTER TABLE public.financial_transactions DROP CONSTRAINT IF EXISTS financial_transactions_stage_check;
ALTER TABLE public.financial_transactions ADD CONSTRAINT financial_transactions_stage_check
    CHECK (stage IN ('confirmed', 'reserved', 'bought', 'shipped', 'customs', 'ready', 'delivered', 'cancelled'));

CREATE OR REPLACE FUNCTION public.stage_rank(p_stage TEXT) RETURNS INTEGER
LANGUAGE sql IMMUTABLE SET search_path = '' AS $$
    SELECT COALESCE(array_position(ARRAY['confirmed', 'reserved', 'bought', 'shipped', 'customs', 'ready', 'delivered'], p_stage), 0)
$$;

-- Change an order's status and keep the history the website reads.
CREATE OR REPLACE FUNCTION public.set_order_status(p_order_id BIGINT, p_status TEXT, p_note TEXT DEFAULT NULL)
RETURNS VOID LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
    IF p_status NOT IN ('pending', 'confirmed', 'reserved', 'bought', 'shipped', 'customs', 'ready', 'delivered', 'cancelled') THEN
        RAISE EXCEPTION 'Unknown status %', p_status;
    END IF;
    UPDATE public.orders SET
        status = p_status,
        updated_at = now(),
        order_data = COALESCE(order_data, '{}'::jsonb) || jsonb_build_object(
            'status', p_status,
            'lastUpdated', now(),
            'statusHistory', COALESCE(order_data -> 'statusHistory', '[]'::jsonb) || jsonb_build_array(jsonb_build_object(
                'status', p_status,
                'timestamp', (extract(epoch FROM now()) * 1000)::bigint,
                'date', to_char(now(), 'YYYY-MM-DD'),
                'note', COALESCE(p_note, '')
            ))
        )
    WHERE id = p_order_id AND status IS DISTINCT FROM p_status;
END $$;

-- Move a sold car to a stage. The client's order and the stock car follow.
CREATE OR REPLACE FUNCTION public.set_sale_stage(p_transaction_id UUID, p_stage TEXT)
RETURNS VOID LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE
    v_sale public.financial_transactions;
    -- A stock car named on a sale is never offered to someone else.
    v_is_held BOOLEAN := p_stage IN ('confirmed', 'reserved');
BEGIN
    UPDATE public.financial_transactions
    SET stage = p_stage, stage_updated_at = now(), updated_at = now()
    WHERE id = p_transaction_id AND category = 'Car Sale'
    RETURNING * INTO v_sale;
    IF NOT FOUND THEN RAISE EXCEPTION 'Sale not found'; END IF;

    IF v_sale.related_order_id ~ '^\d+$' THEN
        PERFORM public.set_order_status(v_sale.related_order_id::bigint, p_stage);
    END IF;
    IF v_sale.related_car_id IS NULL THEN RETURN; END IF;

    IF p_stage = 'cancelled' THEN
        -- The link goes too: by the time a cancelled sale is restored, the car
        -- may belong to somebody else.
        UPDATE public.car_inventory SET status = 'available', assigned_to_order = NULL, sold_at = NULL, updated_at = now()
        WHERE id = v_sale.related_car_id;
        UPDATE public.orders SET assigned_car_id = NULL WHERE assigned_car_id = v_sale.related_car_id::text;
        UPDATE public.financial_transactions SET related_car_id = NULL WHERE id = v_sale.id;
    ELSE
        UPDATE public.car_inventory SET
            status = CASE WHEN v_is_held THEN 'reserved' ELSE 'sold' END,
            sold_at = CASE WHEN v_is_held THEN NULL ELSE COALESCE(sold_at, now()) END,
            updated_at = now()
        WHERE id = v_sale.related_car_id;
    END IF;
END $$;

-- Record money received (or a negative amount for a refund or correction).
-- The first money on a confirmed order is its deposit, which reserves it.
CREATE OR REPLACE FUNCTION public.record_sale_payment(
    p_transaction_id UUID, p_amount NUMERIC, p_paid_at DATE, p_method TEXT DEFAULT NULL, p_note TEXT DEFAULT NULL
) RETURNS NUMERIC LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE
    v_total NUMERIC;
    v_paid NUMERIC;
    v_stage TEXT;
BEGIN
    IF COALESCE(p_amount, 0) = 0 THEN RAISE EXCEPTION 'Enter an amount'; END IF;
    SELECT amount, COALESCE(paid_amount, 0) + p_amount, COALESCE(stage, 'confirmed') INTO v_total, v_paid, v_stage
    FROM public.financial_transactions
    WHERE id = p_transaction_id AND category = 'Car Sale' FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Sale not found'; END IF;
    IF v_paid < 0 OR v_paid > v_total THEN
        RAISE EXCEPTION 'The total paid would be % for a price of %', v_paid, v_total;
    END IF;

    PERFORM set_config('app.payment_date', p_paid_at::text, true),
            set_config('app.payment_method', COALESCE(p_method, ''), true),
            set_config('app.payment_note', COALESCE(p_note, ''), true);
    UPDATE public.financial_transactions SET
        paid_amount = v_paid,
        payment_status = CASE WHEN v_paid >= v_total THEN 'Paid' WHEN v_paid > 0 THEN 'Partial' ELSE 'Pending' END,
        updated_at = now()
    WHERE id = p_transaction_id;
    PERFORM set_config('app.payment_date', '', true),
            set_config('app.payment_method', '', true),
            set_config('app.payment_note', '', true);

    IF v_stage = 'confirmed' AND v_paid > 0 THEN
        PERFORM public.set_sale_stage(p_transaction_id, 'reserved');
    END IF;
    RETURN v_paid;
END $$;

-- Already live since 2026-12-28, and missing from these files until now.
REVOKE SELECT (vin, vin_number) ON public.car_inventory FROM anon;

COMMIT;
