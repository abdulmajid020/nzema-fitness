-- =========================================================================
-- NZEMA FITNESS - SUPABASE DATABASE SCHEMA
-- Gym Admin Panel: Trainees, Subscriptions & Payments
-- =========================================================================

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. TRAINEES TABLE
CREATE TABLE IF NOT EXISTS public.trainees (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    member_id TEXT UNIQUE,
    full_name TEXT NOT NULL,
    phone_number TEXT NOT NULL,
    email TEXT,
    emergency_contact TEXT,
    gender TEXT CHECK (gender IN ('male', 'female', 'other')) DEFAULT 'male',
    date_of_birth DATE,
    join_date DATE NOT NULL DEFAULT CURRENT_DATE,
    status TEXT NOT NULL CHECK (status IN ('active', 'inactive')) DEFAULT 'active',
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. SUBSCRIPTIONS TABLE
CREATE TABLE IF NOT EXISTS public.subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    trainee_id UUID NOT NULL REFERENCES public.trainees(id) ON DELETE CASCADE,
    trainee_name TEXT,
    trainee_phone TEXT,
    plan_type TEXT NOT NULL,
    start_date DATE NOT NULL DEFAULT CURRENT_DATE,
    end_date DATE NOT NULL,
    amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    amount_paid NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    balance NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    payment_status TEXT NOT NULL CHECK (payment_status IN ('paid', 'owing', 'partial')) DEFAULT 'owing',
    payment_method TEXT CHECK (payment_method IN ('Cash', 'Mobile Money', 'Card', 'Bank Transfer')) DEFAULT 'Mobile Money',
    status TEXT NOT NULL CHECK (status IN ('active', 'expiring_soon', 'expired', 'cancelled')) DEFAULT 'active',
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. SUBSCRIPTION_PLANS TABLE (Dynamic database-backed plans)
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

-- 4. SYSTEM SETTINGS TABLE (Gym preferences)
CREATE TABLE IF NOT EXISTS public.system_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    setting_key TEXT UNIQUE NOT NULL,
    setting_value TEXT NOT NULL,
    description TEXT,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- INDEXES for fast querying
CREATE INDEX IF NOT EXISTS idx_trainees_status ON public.trainees(status);
CREATE INDEX IF NOT EXISTS idx_trainees_phone ON public.trainees(phone_number);
CREATE INDEX IF NOT EXISTS idx_trainees_member_id ON public.trainees(member_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_trainee ON public.subscriptions(trainee_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_end_date ON public.subscriptions(end_date);
CREATE INDEX IF NOT EXISTS idx_subscriptions_payment ON public.subscriptions(payment_status);
CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON public.subscriptions(status);

-- AUTOMATIC UPDATED_AT TRIGGER FUNCTION
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = timezone('utc'::text, now());
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_trainees_updated_at ON public.trainees;
CREATE TRIGGER trigger_trainees_updated_at
BEFORE UPDATE ON public.trainees
FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trigger_subscriptions_updated_at ON public.subscriptions;
CREATE TRIGGER trigger_subscriptions_updated_at
BEFORE UPDATE ON public.subscriptions
FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trigger_subscription_plans_updated_at ON public.subscription_plans;
CREATE TRIGGER trigger_subscription_plans_updated_at
BEFORE UPDATE ON public.subscription_plans
FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- AUTOMATIC BALANCE CALCULATION TRIGGER (clamped to >= 0 to match application logic)
CREATE OR REPLACE FUNCTION public.handle_subscription_balance()
RETURNS TRIGGER AS $$
BEGIN
    NEW.balance = GREATEST(0, COALESCE(NEW.amount, 0) - COALESCE(NEW.amount_paid, 0));
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- AUTOMATIC SEQUENTIAL MEMBER_ID GENERATOR (avoids random collision risk)
CREATE SEQUENCE IF NOT EXISTS public.trainee_member_id_seq START 1001;

CREATE OR REPLACE FUNCTION public.generate_trainee_member_id()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.member_id IS NULL OR btrim(NEW.member_id) = '' THEN
        NEW.member_id = 'NZM-' || nextval('public.trainee_member_id_seq');
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_generate_trainee_member_id ON public.trainees;
CREATE TRIGGER trigger_generate_trainee_member_id
BEFORE INSERT ON public.trainees
FOR EACH ROW EXECUTE FUNCTION public.generate_trainee_member_id();

DROP TRIGGER IF EXISTS trigger_calculate_subscription_balance ON public.subscriptions;
CREATE TRIGGER trigger_calculate_subscription_balance
BEFORE INSERT OR UPDATE ON public.subscriptions
FOR EACH ROW EXECUTE FUNCTION public.handle_subscription_balance();

-- ENABLE ROW LEVEL SECURITY (RLS)
ALTER TABLE public.trainees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscription_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;

-- Secure RLS policies: Only authenticated gym staff / admin have access
DROP POLICY IF EXISTS "Allow authenticated read/write access to trainees" ON public.trainees;
DROP POLICY IF EXISTS "Allow authenticated full access to trainees" ON public.trainees;
CREATE POLICY "Allow authenticated full access to trainees"
ON public.trainees FOR ALL TO authenticated
USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow authenticated read/write access to subscriptions" ON public.subscriptions;
DROP POLICY IF EXISTS "Allow authenticated full access to subscriptions" ON public.subscriptions;
CREATE POLICY "Allow authenticated full access to subscriptions"
ON public.subscriptions FOR ALL TO authenticated
USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow authenticated read/write access to subscription_plans" ON public.subscription_plans;
DROP POLICY IF EXISTS "Allow authenticated full access to subscription_plans" ON public.subscription_plans;
CREATE POLICY "Allow authenticated full access to subscription_plans"
ON public.subscription_plans FOR ALL TO authenticated
USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow authenticated read/write access to system_settings" ON public.system_settings;
DROP POLICY IF EXISTS "Allow authenticated full access to system_settings" ON public.system_settings;
CREATE POLICY "Allow authenticated full access to system_settings"
ON public.system_settings FOR ALL TO authenticated
USING (true) WITH CHECK (true);

-- Drop legacy check constraint if exists so flexible custom plans can be saved
ALTER TABLE public.subscriptions DROP CONSTRAINT IF EXISTS subscriptions_plan_type_check;

-- SEED INITIAL PLANS
INSERT INTO public.subscription_plans (name, price, duration_days, description)
VALUES
    ('Daily', 20.00, 1, 'Single visit pass'),
    ('1 Week', 100.00, 7, '7 days training access'),
    ('2 Weeks', 130.00, 14, '14 days training access'),
    ('Monthly (First Month)', 200.00, 30, 'First month membership with registration'),
    ('Monthly (Renewal)', 150.00, 30, 'Standard monthly renewal fee')
ON CONFLICT (name) DO UPDATE 
SET price = EXCLUDED.price, duration_days = EXCLUDED.duration_days, description = EXCLUDED.description;

-- DEFAULT SYSTEM SETTINGS
INSERT INTO public.system_settings (setting_key, setting_value, description)
VALUES
    ('gym_name', 'Nzema Fitness Center', 'Official name of the gym'),
    ('currency', 'GHS', 'Currency code (GH₵)'),
    ('currency_symbol', 'GH₵', 'Currency symbol')
ON CONFLICT (setting_key) DO NOTHING;

-- Reload schema cache
NOTIFY pgrst, 'reload schema';
