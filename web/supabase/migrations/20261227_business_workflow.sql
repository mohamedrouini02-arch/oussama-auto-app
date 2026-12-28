-- =================================================================
-- MIGRATION: LEAD FOLLOW-UP, SALE STAGES, PAYMENT HISTORY, SHIPMENTS
-- Adds tables, columns and functions. Existing rows are kept. The only
-- existing values it changes are batch names with stray spaces.
-- Safe to run more than once.
-- =================================================================

BEGIN;

-- 1. Lead follow-up -------------------------------------------------

ALTER TABLE public.orders
ADD COLUMN IF NOT EXISTS next_follow_up_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS last_contacted_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS contact_attempts INTEGER NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS lost_reason TEXT;

CREATE TABLE IF NOT EXISTS public.lead_activities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id BIGINT NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    outcome TEXT NOT NULL CHECK (outcome IN ('messaged', 'no_answer', 'interested', 'confirmed', 'lost', 'reopened', 'note')),
    note TEXT,
    next_follow_up_at TIMESTAMPTZ,
    created_by UUID DEFAULT auth.uid(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS lead_activities_order_idx ON public.lead_activities (order_id, created_at DESC);

-- 2. Sale stage and payment history ---------------------------------
-- Stages use the same words as orders.status, which the website tracks.

ALTER TABLE public.financial_transactions
ADD COLUMN IF NOT EXISTS stage TEXT,
ADD COLUMN IF NOT EXISTS stage_updated_at TIMESTAMPTZ;

ALTER TABLE public.financial_transactions DROP CONSTRAINT IF EXISTS financial_transactions_stage_check;
ALTER TABLE public.financial_transactions ADD CONSTRAINT financial_transactions_stage_check
    CHECK (stage IN ('confirmed', 'bought', 'shipped', 'customs', 'ready', 'delivered', 'cancelled'));

CREATE TABLE IF NOT EXISTS public.sale_payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transaction_id UUID NOT NULL REFERENCES public.financial_transactions(id) ON DELETE CASCADE,
    amount NUMERIC NOT NULL,
    paid_at DATE NOT NULL DEFAULT CURRENT_DATE,
    method TEXT,
    note TEXT,
    created_by UUID DEFAULT auth.uid(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS sale_payments_transaction_idx ON public.sale_payments (transaction_id, paid_at DESC);

-- What each client had already paid becomes the first line of the history.
INSERT INTO public.sale_payments (transaction_id, amount, paid_at, method, note)
SELECT f.id, f.paid_amount, COALESCE(f.transaction_date, f.created_at)::date, f.payment_method, 'opening'
FROM public.financial_transactions f
WHERE f.category = 'Car Sale' AND COALESCE(f.paid_amount, 0) > 0
  AND NOT EXISTS (SELECT 1 FROM public.sale_payments p WHERE p.transaction_id = f.id);

-- 3. Shipments ------------------------------------------------------

ALTER TABLE public.shipment_batches
ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'preparing',
ADD COLUMN IF NOT EXISTS carrier TEXT,
ADD COLUMN IF NOT EXISTS vessel TEXT,
ADD COLUMN IF NOT EXISTS tracking_number TEXT,
ADD COLUMN IF NOT EXISTS files_deadline DATE,
ADD COLUMN IF NOT EXISTS departure_date DATE,
ADD COLUMN IF NOT EXISTS eta DATE;

ALTER TABLE public.shipment_batches DROP CONSTRAINT IF EXISTS shipment_batches_status_check;
ALTER TABLE public.shipment_batches ADD CONSTRAINT shipment_batches_status_check
    CHECK (status IN ('preparing', 'shipped', 'customs', 'ready', 'delivered'));

-- "Roro 7 " and "Roro 7" are the same shipment. Batches typed on a sale but
-- never created in the list get their row, so they show up.
UPDATE public.financial_transactions SET batch_name = NULLIF(btrim(batch_name), '')
WHERE batch_name IS DISTINCT FROM NULLIF(btrim(batch_name), '');

INSERT INTO public.shipment_batches (name)
SELECT DISTINCT batch_name FROM public.financial_transactions WHERE batch_name IS NOT NULL
ON CONFLICT (name) DO NOTHING;

-- Clients must clear customs before the car turns three.
ALTER TABLE public.car_inventory ADD COLUMN IF NOT EXISTS first_registration DATE;

-- 4. Functions the app calls ----------------------------------------
-- They run as the signed-in user, so the row rules still decide access.

CREATE OR REPLACE FUNCTION public.stage_rank(p_stage TEXT) RETURNS INTEGER
LANGUAGE sql IMMUTABLE SET search_path = '' AS $$
    SELECT COALESCE(array_position(ARRAY['confirmed', 'bought', 'shipped', 'customs', 'ready', 'delivered'], p_stage), 0)
$$;

-- Change an order's status and keep the history the website reads.
CREATE OR REPLACE FUNCTION public.set_order_status(p_order_id BIGINT, p_status TEXT, p_note TEXT DEFAULT NULL)
RETURNS VOID LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
    IF p_status NOT IN ('pending', 'confirmed', 'bought', 'shipped', 'customs', 'ready', 'delivered', 'cancelled') THEN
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

-- Save the result of a call or message, and when to follow up next.
CREATE OR REPLACE FUNCTION public.log_lead_outcome(
    p_order_id BIGINT, p_outcome TEXT, p_note TEXT DEFAULT NULL, p_next_follow_up_at TIMESTAMPTZ DEFAULT NULL
) RETURNS VOID LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE
    v_is_contact BOOLEAN := p_outcome IN ('messaged', 'no_answer', 'interested', 'confirmed', 'lost');
BEGIN
    INSERT INTO public.lead_activities (order_id, outcome, note, next_follow_up_at)
    VALUES (p_order_id, p_outcome, NULLIF(btrim(p_note), ''), p_next_follow_up_at);

    UPDATE public.orders SET
        contact_attempts = contact_attempts + CASE WHEN v_is_contact THEN 1 ELSE 0 END,
        last_contacted_at = CASE WHEN v_is_contact THEN now() ELSE last_contacted_at END,
        next_follow_up_at = CASE
            WHEN p_outcome = 'note' THEN next_follow_up_at
            WHEN p_outcome IN ('lost', 'reopened') THEN NULL
            ELSE p_next_follow_up_at END,
        lost_reason = CASE
            WHEN p_outcome = 'lost' THEN NULLIF(btrim(p_note), '')
            WHEN p_outcome = 'reopened' THEN NULL
            ELSE lost_reason END,
        updated_at = now()
    WHERE id = p_order_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Order % not found', p_order_id; END IF;

    IF p_outcome = 'confirmed' THEN PERFORM public.set_order_status(p_order_id, 'confirmed');
    ELSIF p_outcome = 'lost' THEN PERFORM public.set_order_status(p_order_id, 'cancelled');
    ELSIF p_outcome = 'reopened' THEN PERFORM public.set_order_status(p_order_id, 'pending');
    END IF;
END $$;

-- Move a sold car to a stage. The client's order and the stock car follow.
CREATE OR REPLACE FUNCTION public.set_sale_stage(p_transaction_id UUID, p_stage TEXT)
RETURNS VOID LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE
    v_sale public.financial_transactions;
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
            status = CASE p_stage WHEN 'confirmed' THEN 'reserved' ELSE 'sold' END,
            sold_at = CASE p_stage WHEN 'confirmed' THEN NULL ELSE COALESCE(sold_at, now()) END,
            updated_at = now()
        WHERE id = v_sale.related_car_id;
    END IF;
END $$;

-- Move a shipment, and every car in it that is not already further along.
CREATE OR REPLACE FUNCTION public.set_shipment_status(p_batch_id UUID, p_status TEXT)
RETURNS INTEGER LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE
    v_name TEXT;
    v_sale_id UUID;
    v_moved INTEGER := 0;
BEGIN
    UPDATE public.shipment_batches SET status = p_status, updated_at = now()
    WHERE id = p_batch_id RETURNING name INTO v_name;
    IF NOT FOUND THEN RAISE EXCEPTION 'Shipment not found'; END IF;

    IF p_status <> 'preparing' THEN
        FOR v_sale_id IN
            SELECT id FROM public.financial_transactions
            WHERE batch_name = v_name AND category = 'Car Sale'
              AND stage IS DISTINCT FROM 'cancelled'
              AND public.stage_rank(stage) < public.stage_rank(p_status)
        LOOP
            PERFORM public.set_sale_stage(v_sale_id, p_status);
            v_moved := v_moved + 1;
        END LOOP;
    END IF;
    RETURN v_moved;
END $$;

-- Record money received (or a negative amount for a refund or correction).
CREATE OR REPLACE FUNCTION public.record_sale_payment(
    p_transaction_id UUID, p_amount NUMERIC, p_paid_at DATE, p_method TEXT DEFAULT NULL, p_note TEXT DEFAULT NULL
) RETURNS NUMERIC LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE
    v_total NUMERIC;
    v_paid NUMERIC;
BEGIN
    IF COALESCE(p_amount, 0) = 0 THEN RAISE EXCEPTION 'Enter an amount'; END IF;
    SELECT amount, COALESCE(paid_amount, 0) + p_amount INTO v_total, v_paid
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
    RETURN v_paid;
END $$;

-- Any change to a sale's paid amount leaves a line in its history, whichever
-- screen made it.
CREATE OR REPLACE FUNCTION public.log_sale_payment() RETURNS TRIGGER
LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE
    v_delta NUMERIC := COALESCE(NEW.paid_amount, 0);
BEGIN
    IF TG_OP = 'UPDATE' THEN v_delta := v_delta - COALESCE(OLD.paid_amount, 0); END IF;
    IF NEW.category = 'Car Sale' AND v_delta <> 0 THEN
        INSERT INTO public.sale_payments (transaction_id, amount, paid_at, method, note)
        VALUES (
            NEW.id, v_delta,
            COALESCE(NULLIF(current_setting('app.payment_date', true), '')::date, CURRENT_DATE),
            COALESCE(NULLIF(current_setting('app.payment_method', true), ''), NEW.payment_method),
            NULLIF(current_setting('app.payment_note', true), '')
        );
    END IF;
    RETURN NULL;
END $$;

DROP TRIGGER IF EXISTS log_sale_payment ON public.financial_transactions;
CREATE TRIGGER log_sale_payment AFTER INSERT OR UPDATE OF paid_amount ON public.financial_transactions
FOR EACH ROW EXECUTE FUNCTION public.log_sale_payment();

-- The team screen shows who can sign in. Emails live in auth.users, which the app
-- cannot read, so this returns them to admins only.
CREATE OR REPLACE FUNCTION public.team_accounts()
RETURNS TABLE (id UUID, email TEXT, role TEXT, last_sign_in_at TIMESTAMPTZ)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
    SELECT p.id, u.email::text, p.role, u.last_sign_in_at
    FROM public.profiles p JOIN auth.users u ON u.id = p.id
    WHERE public.is_admin()
    ORDER BY p.created_at
$$;

-- 5. Access: staff follow up leads, only admins see money ------------

ALTER TABLE public.lead_activities ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Staff manage lead_activities" ON public.lead_activities;
CREATE POLICY "Staff manage lead_activities" ON public.lead_activities
    FOR ALL TO authenticated USING (public.is_staff()) WITH CHECK (public.is_staff());

-- Website leads belong to nobody, so any staff member must be able to follow them up.
DROP POLICY IF EXISTS "Staff follow up orders" ON public.orders;
CREATE POLICY "Staff follow up orders" ON public.orders
    FOR UPDATE TO authenticated USING (public.is_staff()) WITH CHECK (public.is_staff());

ALTER TABLE public.sale_payments ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins manage sale_payments" ON public.sale_payments;
CREATE POLICY "Admins manage sale_payments" ON public.sale_payments
    FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

REVOKE ALL ON public.lead_activities, public.sale_payments FROM anon;
REVOKE EXECUTE ON FUNCTION
    public.set_order_status(BIGINT, TEXT, TEXT),
    public.log_lead_outcome(BIGINT, TEXT, TEXT, TIMESTAMPTZ),
    public.set_sale_stage(UUID, TEXT),
    public.set_shipment_status(UUID, TEXT),
    public.record_sale_payment(UUID, NUMERIC, DATE, TEXT, TEXT),
    public.team_accounts()
FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION
    public.set_order_status(BIGINT, TEXT, TEXT),
    public.log_lead_outcome(BIGINT, TEXT, TEXT, TIMESTAMPTZ),
    public.set_sale_stage(UUID, TEXT),
    public.set_shipment_status(UUID, TEXT),
    public.record_sale_payment(UUID, NUMERIC, DATE, TEXT, TEXT),
    public.team_accounts()
TO authenticated;

COMMIT;
