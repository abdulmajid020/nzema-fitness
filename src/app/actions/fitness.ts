'use server';

import { createClient } from '@/lib/supabase/server';
import type { Trainee, Subscription, SubscriptionPlanItem, PaymentStatus } from '@/types/database';

async function getAuthenticatedClient() {
  const supabase = await createClient();
  if (!supabase) {
    throw new Error('Database connection is not configured.');
  }
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) {
    throw new Error('Unauthorized: please sign in.');
  }
  return supabase;
}

function computePaymentStatus(amount: number, amountPaid: number): PaymentStatus {
  const balance = Math.max(0, amount - amountPaid);
  if (balance === 0 && amount >= 0) return 'paid';
  if (amountPaid > 0) return 'partial';
  return 'owing';
}

export async function fetchDashboardDataAction() {
  const supabase = await getAuthenticatedClient();

  const [
    { data: trainees, error: tErr },
    { data: subscriptions, error: sErr },
    { data: plans, error: pErr },
  ] = await Promise.all([
    supabase.from('trainees').select('*').order('created_at', { ascending: false }),
    supabase.from('subscriptions').select('*').order('created_at', { ascending: false }),
    supabase.from('subscription_plans').select('*').order('price', { ascending: true }),
  ]);

  if (tErr) throw new Error(tErr.message);
  if (sErr) throw new Error(sErr.message);
  if (pErr) throw new Error(pErr.message);

  const traineeMap = new Map((trainees as Trainee[] || []).map((t) => [t.id, t]));
  const enrichedSubscriptions = ((subscriptions as Subscription[]) || []).map((sub) => {
    const trainee = traineeMap.get(sub.trainee_id);
    return {
      ...sub,
      trainee_name: trainee?.full_name || sub.trainee_name || 'Member',
      trainee_phone: trainee?.phone_number || sub.trainee_phone || '',
    };
  });

  return {
    trainees: (trainees as Trainee[]) || [],
    subscriptions: enrichedSubscriptions,
    plans: (plans as SubscriptionPlanItem[]) || [],
  };
}

export async function createTraineeAction(data: Omit<Trainee, 'id' | 'created_at'>): Promise<Trainee> {
  const supabase = await getAuthenticatedClient();

  const fullName = data.full_name?.trim();
  const phoneNumber = data.phone_number?.trim();
  if (!fullName) throw new Error('Full name is required.');
  if (!phoneNumber) throw new Error('Phone number is required.');

  const payload = {
    full_name: fullName,
    phone_number: phoneNumber,
    email: data.email?.trim() || null,
    emergency_contact: data.emergency_contact?.trim() || null,
    gender: data.gender || 'male',
    date_of_birth: data.date_of_birth || null,
    join_date: data.join_date || new Date().toISOString().split('T')[0],
    status: data.status || 'active',
    notes: data.notes?.trim() || null,
    ...(data.member_id?.trim() ? { member_id: data.member_id.trim() } : {}),
  };

  const { data: inserted, error } = await supabase
    .from('trainees')
    .insert([payload])
    .select()
    .single();

  if (error) throw new Error(error.message);
  return inserted as Trainee;
}

export async function updateTraineeAction(id: string, updates: Partial<Trainee>): Promise<Trainee> {
  const supabase = await getAuthenticatedClient();
  if (!id) throw new Error('Trainee ID is required.');

  const { data: updated, error } = await supabase
    .from('trainees')
    .update({
      ...updates,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return updated as Trainee;
}

export async function deleteTraineeAction(id: string): Promise<void> {
  const supabase = await getAuthenticatedClient();
  if (!id) throw new Error('Trainee ID is required.');

  const { error } = await supabase.from('trainees').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function createSubscriptionAction(
  data: Omit<Subscription, 'id' | 'created_at' | 'balance'>
): Promise<Subscription> {
  const supabase = await getAuthenticatedClient();

  if (!data.trainee_id) throw new Error('Trainee is required.');
  if (!data.plan_type?.trim()) throw new Error('Plan type is required.');

  const amount = Math.max(0, Number(data.amount) || 0);
  const amountPaid = Math.max(0, Number(data.amount_paid) || 0);
  const paymentStatus = computePaymentStatus(amount, amountPaid);

  const payload = {
    trainee_id: data.trainee_id,
    trainee_name: data.trainee_name?.trim() || null,
    trainee_phone: data.trainee_phone?.trim() || null,
    plan_type: data.plan_type.trim(),
    start_date: data.start_date,
    end_date: data.end_date,
    amount,
    amount_paid: amountPaid,
    payment_status: paymentStatus,
    payment_method: data.payment_method || 'Mobile Money',
    status: data.status || 'active',
    notes: data.notes?.trim() || null,
  };

  const { data: inserted, error } = await supabase
    .from('subscriptions')
    .insert([payload])
    .select()
    .single();

  if (error) throw new Error(error.message);
  return inserted as Subscription;
}

export async function updateSubscriptionAction(
  id: string,
  updates: Partial<Subscription>
): Promise<Subscription> {
  const supabase = await getAuthenticatedClient();
  if (!id) throw new Error('Subscription ID is required.');

  const { data: existing, error: fetchErr } = await supabase
    .from('subscriptions')
    .select('*')
    .eq('id', id)
    .single();

  if (fetchErr || !existing) throw new Error(fetchErr?.message || 'Subscription not found.');

  const amount = Math.max(0, Number(updates.amount ?? existing.amount) || 0);
  const amountPaid = Math.max(0, Number(updates.amount_paid ?? existing.amount_paid) || 0);
  const paymentStatus = updates.payment_status || computePaymentStatus(amount, amountPaid);

  const payload = {
    plan_type: updates.plan_type ?? existing.plan_type,
    start_date: updates.start_date ?? existing.start_date,
    end_date: updates.end_date ?? existing.end_date,
    amount,
    amount_paid: amountPaid,
    payment_status: paymentStatus,
    payment_method: updates.payment_method ?? existing.payment_method,
    status: updates.status ?? existing.status,
    notes: updates.notes ?? existing.notes,
    updated_at: new Date().toISOString(),
  };

  const { data: updated, error } = await supabase
    .from('subscriptions')
    .update(payload)
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return updated as Subscription;
}

export async function deleteSubscriptionAction(id: string): Promise<void> {
  const supabase = await getAuthenticatedClient();
  if (!id) throw new Error('Subscription ID is required.');

  const { error } = await supabase.from('subscriptions').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function createPlanAction(
  data: Omit<SubscriptionPlanItem, 'id' | 'created_at' | 'updated_at'>
): Promise<SubscriptionPlanItem> {
  const supabase = await getAuthenticatedClient();

  const name = data.name?.trim();
  if (!name) throw new Error('Plan name is required.');

  const payload = {
    name,
    price: Math.max(0, Number(data.price) || 0),
    duration_days: Math.max(1, Math.round(Number(data.duration_days) || 30)),
    description: data.description?.trim() || null,
    is_active: data.is_active !== false,
  };

  const { data: inserted, error } = await supabase
    .from('subscription_plans')
    .insert([payload])
    .select()
    .single();

  if (error) throw new Error(error.message);
  return inserted as SubscriptionPlanItem;
}

export async function updatePlanAction(
  id: string,
  updates: Partial<SubscriptionPlanItem>
): Promise<SubscriptionPlanItem> {
  const supabase = await getAuthenticatedClient();
  if (!id) throw new Error('Plan ID is required.');

  const { data: updated, error } = await supabase
    .from('subscription_plans')
    .update({
      ...updates,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return updated as SubscriptionPlanItem;
}

export async function deletePlanAction(id: string): Promise<void> {
  const supabase = await getAuthenticatedClient();
  if (!id) throw new Error('Plan ID is required.');

  const { error } = await supabase.from('subscription_plans').delete().eq('id', id);
  if (error) throw new Error(error.message);
}
