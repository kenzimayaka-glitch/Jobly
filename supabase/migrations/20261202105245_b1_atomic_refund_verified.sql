-- B1: atomic internal refund recording, no provider call or transfer.
CREATE OR REPLACE FUNCTION public.jobly_record_refund(p_payment_id text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog, public
AS $$
DECLARE
  p public."Payment"%ROWTYPE;
  s public."Subscription"%ROWTYPE;
  was_refunded boolean;
  ts timestamptz := now();
BEGIN
  SELECT * INTO p FROM public."Payment" WHERE id = p_payment_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION USING ERRCODE='P0002', MESSAGE='PAYMENT_NOT_FOUND'; END IF;
  IF p.status NOT IN ('SUCCESSFUL','REFUNDED') THEN
    RAISE EXCEPTION USING ERRCODE='22023', MESSAGE='INVALID_PAYMENT_TRANSITION';
  END IF;
  was_refunded := p.status = 'REFUNDED';
  IF p."subscriptionId" IS NOT NULL THEN
    SELECT * INTO s FROM public."Subscription" WHERE id = p."subscriptionId" FOR UPDATE;
    IF NOT FOUND OR s."userId"::text IS DISTINCT FROM p."userId"::text THEN
      RAISE EXCEPTION USING ERRCODE='23514', MESSAGE='REFUND_SUBSCRIPTION_MISMATCH';
    END IF;
    -- An expired or already canceled subscription grants no rights. Do not touch
    -- any other subscription, including a later renewal.
    IF s.status NOT IN ('CANCELED','EXPIRED') THEN
      UPDATE public."Subscription"
        SET status='CANCELED', "canceledAt"=ts, "updatedAt"=ts
        WHERE id=s.id;
    END IF;
  END IF;
  IF NOT was_refunded THEN
    UPDATE public."Payment" SET status='REFUNDED', "refundedAt"=ts, "updatedAt"=ts
      WHERE id=p.id RETURNING * INTO p;
  END IF;
  RETURN jsonb_build_object('payment',to_jsonb(p),'idempotent',was_refunded);
END;
$$;
REVOKE ALL ON FUNCTION public.jobly_record_refund(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.jobly_record_refund(text) TO service_role;
