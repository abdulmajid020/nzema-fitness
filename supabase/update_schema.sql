-- NZEMA FITNESS - DATABASE SCHEMA UPDATE SCRIPT

-- 1. ADD MEMBER_ID (TRAINEE ID) TO TRAINEES TABLE
ALTER TABLE public.trainees 
ADD COLUMN IF NOT EXISTS member_id TEXT;

-- Create unique index for member_id if not null
CREATE UNIQUE INDEX IF NOT EXISTS idx_trainees_member_id 
ON public.trainees(member_id) 
WHERE member_id IS NOT NULL;

-- Automatically backfill member_id for any existing trainees that don't have one
DO $$
DECLARE
    rec RECORD;
    counter INT := 1001;
BEGIN
    FOR rec IN 
        SELECT id FROM public.trainees WHERE member_id IS NULL ORDER BY created_at ASC
    LOOP
        UPDATE public.trainees 
        SET member_id = 'NZM-' || counter 
        WHERE id = rec.id;
        counter := counter + 1;
    END LOOP;
END $$;

-- 2. ADD TRAINEE_NAME AND TRAINEE_PHONE TO SUBSCRIPTIONS TABLE
ALTER TABLE public.subscriptions 
ADD COLUMN IF NOT EXISTS trainee_name TEXT;

ALTER TABLE public.subscriptions 
ADD COLUMN IF NOT EXISTS trainee_phone TEXT;

-- Backfill trainee_name & trainee_phone from existing trainees
UPDATE public.subscriptions s
SET 
    trainee_name = t.full_name,
    trainee_phone = t.phone_number
FROM public.trainees t
WHERE s.trainee_id = t.id
  AND (s.trainee_name IS NULL OR s.trainee_phone IS NULL);

-- 3. FIX BALANCE RESTRICTION & DROP STRICT PLAN CONSTRAINT
-- Remove generated always constraint if present so client inserts never fail
ALTER TABLE public.subscriptions 
DROP CONSTRAINT IF EXISTS subscriptions_plan_type_check;

DO $$
BEGIN
    -- If balance is a GENERATED ALWAYS column, drop the generation expression
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'subscriptions' 
          AND column_name = 'balance' 
          AND is_generated = 'ALWAYS'
    ) THEN
        ALTER TABLE public.subscriptions ALTER COLUMN balance DROP EXPRESSION;
        ALTER TABLE public.subscriptions ALTER COLUMN balance SET DEFAULT 0.00;
    END IF;
END $$;

-- Automatic trigger to guarantee balance is always non-negative (GREATEST(0, amount - amount_paid))
CREATE OR REPLACE FUNCTION public.handle_subscription_balance()
RETURNS TRIGGER AS $$
BEGIN
    NEW.balance = GREATEST(0, COALESCE(NEW.amount, 0) - COALESCE(NEW.amount_paid, 0));
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_calculate_subscription_balance ON public.subscriptions;
CREATE TRIGGER trigger_calculate_subscription_balance
BEFORE INSERT OR UPDATE ON public.subscriptions
FOR EACH ROW EXECUTE FUNCTION public.handle_subscription_balance();

-- 4. SUBSCRIPTION_PLANS TABLE (Dynamic database-backed plans)
CREATE TABLE IF NOT EXISTS public.subscription_plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT UNIQUE NOT NULL,
    price NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    duration_days INTEGER NOT NULL DEFAULT 30,
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

DROP TRIGGER IF EXISTS trigger_subscription_plans_updated_at ON public.subscription_plans;
CREATE TRIGGER trigger_subscription_plans_updated_at
BEFORE UPDATE ON public.subscription_plans
FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.subscription_plans ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow authenticated read/write access to subscription_plans" ON public.subscription_plans;
DROP POLICY IF EXISTS "Allow authenticated full access to subscription_plans" ON public.subscription_plans;
CREATE POLICY "Allow authenticated full access to subscription_plans"
ON public.subscription_plans FOR ALL TO authenticated
USING (true) WITH CHECK (true);

-- Seed initial plans
INSERT INTO public.subscription_plans (name, price, duration_days, description)
VALUES
    ('Daily', 20.00, 1, 'Single visit pass'),
    ('1 Week', 100.00, 7, '7 days training access'),
    ('2 Weeks', 130.00, 14, '14 days training access'),
    ('Monthly (First Month)', 200.00, 30, 'First month membership with registration'),
    ('Monthly (Renewal)', 150.00, 30, 'Standard monthly renewal fee')
ON CONFLICT (name) DO UPDATE 
SET price = EXCLUDED.price, duration_days = EXCLUDED.duration_days, description = EXCLUDED.description;

-- 5. ENSURE SYSTEM_SETTINGS TABLE
CREATE TABLE IF NOT EXISTS public.system_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    setting_key TEXT UNIQUE NOT NULL,
    setting_value TEXT NOT NULL,
    description TEXT,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow authenticated read/write access to system_settings" ON public.system_settings;
DROP POLICY IF EXISTS "Allow authenticated full access to system_settings" ON public.system_settings;
CREATE POLICY "Allow authenticated full access to system_settings"
ON public.system_settings FOR ALL TO authenticated
USING (true) WITH CHECK (true);

-- 6. RELOAD POSTGREST SCHEMA CACHE
NOTIFY pgrst, 'reload schema';

