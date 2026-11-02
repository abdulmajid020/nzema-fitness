'use client';

import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import { Trainee, Subscription, DashboardMetrics, PaymentStatus, SubscriptionPlanItem } from '@/types/database';
import { supabase, isConfigured } from '@/lib/supabase/client';
import { getDaysRemaining } from '@/lib/utils/formatters';

export const DEFAULT_PLANS: SubscriptionPlanItem[] = [
  { id: '1', name: 'Daily', price: 20, duration_days: 1, description: 'Single visit pass', is_active: true },
  { id: '2', name: '1 Week', price: 100, duration_days: 7, description: '7 days training access', is_active: true },
  { id: '3', name: '2 Weeks', price: 130, duration_days: 14, description: '14 days training access', is_active: true },
  { id: '4', name: 'Monthly (First Month)', price: 200, duration_days: 30, description: 'First month membership with registration', is_active: true },
  { id: '5', name: 'Monthly (Renewal)', price: 150, duration_days: 30, description: 'Standard monthly renewal fee', is_active: true }
];

interface FitnessContextType {
  trainees: Trainee[];
  subscriptions: Subscription[];
  plans: SubscriptionPlanItem[];
  isLoading: boolean;
  metrics: DashboardMetrics;
  
  // Trainee actions
  addTrainee: (trainee: Omit<Trainee, 'id' | 'created_at'>) => Promise<Trainee>;
  updateTrainee: (id: string, updates: Partial<Trainee>) => Promise<void>;
  deleteTrainee: (id: string) => Promise<void>;
  toggleTraineeStatus: (id: string) => Promise<void>;

  // Subscription actions
  addSubscription: (sub: Omit<Subscription, 'id' | 'created_at' | 'balance'>) => Promise<Subscription>;
  updateSubscription: (id: string, updates: Partial<Subscription>) => Promise<void>;
  deleteSubscription: (id: string) => Promise<void>;
  markSubscriptionAsPaid: (id: string) => Promise<void>;

  // Plan actions
  addPlan: (plan: Omit<SubscriptionPlanItem, 'id' | 'created_at' | 'updated_at'>) => Promise<SubscriptionPlanItem>;
  updatePlan: (id: string, updates: Partial<SubscriptionPlanItem>) => Promise<void>;
  deletePlan: (id: string) => Promise<void>;

  // Centralized Modal Management (eliminates duplicate mounting)
  isAddTraineeOpen: boolean;
  editingTrainee: Trainee | null;
  openAddTrainee: (trainee?: Trainee | null) => void;
  closeAddTrainee: () => void;

  isAddSubOpen: boolean;
  preselectedTraineeId?: string;
  openAddSubscription: (traineeId?: string) => void;
  closeAddSubscription: () => void;

  editingSubscription: Subscription | null;
  openEditSubscription: (sub: Subscription) => void;
  closeEditSubscription: () => void;
}

const FitnessContext = createContext<FitnessContextType | undefined>(undefined);

export const FitnessProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [trainees, setTrainees] = useState<Trainee[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [plans, setPlans] = useState<SubscriptionPlanItem[]>(DEFAULT_PLANS);
  const [isLoading, setIsLoading] = useState(isConfigured);

  // Centralized Modal State
  const [isAddTraineeOpen, setIsAddTraineeOpen] = useState(false);
  const [editingTrainee, setEditingTrainee] = useState<Trainee | null>(null);

  const [isAddSubOpen, setIsAddSubOpen] = useState(false);
  const [preselectedTraineeId, setPreselectedTraineeId] = useState<string | undefined>(undefined);

  const [editingSubscription, setEditingSubscription] = useState<Subscription | null>(null);

  const openAddTrainee = useCallback((trainee: Trainee | null = null) => {
    setEditingTrainee(trainee);
    setIsAddTraineeOpen(true);
  }, []);

  const closeAddTrainee = useCallback(() => {
    setIsAddTraineeOpen(false);
    setEditingTrainee(null);
  }, []);

  const openAddSubscription = useCallback((traineeId?: string) => {
    setPreselectedTraineeId(traineeId);
    setIsAddSubOpen(true);
  }, []);

  const closeAddSubscription = useCallback(() => {
    setIsAddSubOpen(false);
    setPreselectedTraineeId(undefined);
  }, []);

  const openEditSubscription = useCallback((sub: Subscription) => {
    setEditingSubscription(sub);
  }, []);

  const closeEditSubscription = useCallback(() => {
    setEditingSubscription(null);
  }, []);

  // Load live data from Supabase cleanly
  useEffect(() => {
    if (!supabase) {
      return;
    }

    let isMounted = true;

    async function fetchData() {
      if (!supabase) return;

      try {
        const [{ data: tData, error: tErr }, { data: sData, error: sErr }, { data: plansData, error: pErr }] = await Promise.all([
          supabase.from('trainees').select('*').order('created_at', { ascending: false }),
          supabase.from('subscriptions').select('*').order('created_at', { ascending: false }),
          supabase.from('subscription_plans').select('*').order('price', { ascending: true })
        ]);

        if (tErr) console.error('Error fetching trainees:', tErr);
        if (sErr) console.error('Error fetching subscriptions:', sErr);
        if (pErr) console.error('Error fetching subscription plans:', pErr);

        if (!isMounted) return;

        if (tData) {
          setTrainees(tData as Trainee[]);
        }

        if (sData) {
          const traineeMap = new Map((tData as Trainee[] || []).map((t) => [t.id, t]));
          const enriched = (sData as Subscription[]).map((sub) => {
            const trainee = traineeMap.get(sub.trainee_id);
            return {
              ...sub,
              trainee_name: sub.trainee_name || trainee?.full_name || 'Member',
              trainee_phone: sub.trainee_phone || trainee?.phone_number || ''
            };
          });
          setSubscriptions(enriched);
        }

        if (plansData && plansData.length > 0) {
          setPlans(plansData as SubscriptionPlanItem[]);
        }
      } catch (err) {
        console.error('Data loading error:', err);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    fetchData();

    return () => {
      isMounted = false;
    };
  }, []);

  // Derived Metrics
  const metrics: DashboardMetrics = useMemo(() => {
    const totalPaid = subscriptions.reduce((sum, s) => sum + (Number(s.amount_paid) || 0), 0);
    const totalOwing = subscriptions.reduce((sum, s) => sum + Math.max(0, (Number(s.amount) || 0) - (Number(s.amount_paid) || 0)), 0);

    let activeSubscriptions = 0;
    let expiringSubscriptionsCount = 0;
    let expiredSubscriptionsCount = 0;

    subscriptions.forEach((sub) => {
      const diff = getDaysRemaining(sub.end_date);
      if (diff < 0) {
        expiredSubscriptionsCount++;
      } else {
        activeSubscriptions++;
        if (diff <= 7) expiringSubscriptionsCount++;
      }
    });

    return {
      totalRevenue: totalPaid,
      totalPaid,
      totalOwing,
      totalTrainees: trainees.length,
      activeTrainees: trainees.filter((t) => t.status === 'active').length,
      inactiveTrainees: trainees.filter((t) => t.status === 'inactive').length,
      activeSubscriptions,
      expiringSubscriptionsCount,
      expiredSubscriptionsCount
    };
  }, [trainees, subscriptions]);

  // Trainee Actions
  const addTrainee = useCallback(async (data: Omit<Trainee, 'id' | 'created_at'>): Promise<Trainee> => {
    const member_id = data.member_id?.trim() || `NZM-${Math.floor(1000 + Math.random() * 9000)}`;
    const newItem: Trainee = {
      ...data,
      member_id,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString()
    };

    if (supabase) {
      const { data: inserted, error } = await supabase.from('trainees').insert([newItem]).select().single();
      if (error) {
        console.error('Error adding trainee to Supabase:', error);
        throw new Error(error.message || 'Failed to save trainee to database');
      }
      if (inserted) {
        setTrainees((prev) => [inserted as Trainee, ...prev]);
        return inserted as Trainee;
      }
    }

    setTrainees((prev) => [newItem, ...prev]);
    return newItem;
  }, []);

  const updateTrainee = useCallback(async (id: string, updates: Partial<Trainee>) => {
    if (supabase) {
      const { error } = await supabase.from('trainees').update(updates).eq('id', id);
      if (error) {
        console.error('Error updating trainee in Supabase:', error);
        throw new Error(error.message || 'Failed to update trainee in database');
      }
    }
    setTrainees((prev) => prev.map((t) => (t.id === id ? { ...t, ...updates } : t)));
    setSubscriptions((prev) => prev.map((s) => s.trainee_id === id ? {
      ...s,
      trainee_name: updates.full_name ?? s.trainee_name,
      trainee_phone: updates.phone_number ?? s.trainee_phone
    } : s));
  }, []);

  const deleteTrainee = useCallback(async (id: string) => {
    if (supabase) {
      const { error } = await supabase.from('trainees').delete().eq('id', id);
      if (error) {
        console.error('Error deleting trainee in Supabase:', error);
        throw new Error(error.message || 'Failed to delete trainee from database');
      }
    }
    setTrainees((prev) => prev.filter((t) => t.id !== id));
    setSubscriptions((prev) => prev.filter((s) => s.trainee_id !== id));
  }, []);

  const toggleTraineeStatus = useCallback(async (id: string) => {
    const t = trainees.find((x) => x.id === id);
    if (t) await updateTrainee(id, { status: t.status === 'active' ? 'inactive' : 'active' });
  }, [trainees, updateTrainee]);

  // Subscription Actions
  const addSubscription = useCallback(async (data: Omit<Subscription, 'id' | 'created_at' | 'balance'>): Promise<Subscription> => {
    const balance = Math.max(0, (Number(data.amount) || 0) - (Number(data.amount_paid) || 0));
    const trainee = trainees.find((t) => t.id === data.trainee_id);
    const item: Subscription = {
      ...data,
      trainee_name: data.trainee_name || trainee?.full_name || 'Member',
      trainee_phone: data.trainee_phone || trainee?.phone_number || '',
      id: crypto.randomUUID(),
      balance,
      created_at: new Date().toISOString()
    };

    if (supabase) {
      const { data: inserted, error } = await supabase.from('subscriptions').insert([item]).select().single();
      if (error) {
        console.error('Error adding subscription to Supabase:', error);
        throw new Error(error.message || 'Failed to save subscription to database');
      }
      if (inserted) {
        const fullItem = {
          ...(inserted as Subscription),
          trainee_name: item.trainee_name,
          trainee_phone: item.trainee_phone
        };
        setSubscriptions((prev) => [fullItem, ...prev]);
        return fullItem;
      }
    }

    setSubscriptions((prev) => [item, ...prev]);
    return item;
  }, [trainees]);

  const updateSubscription = useCallback(async (id: string, updates: Partial<Subscription>) => {
    const cur = subscriptions.find((s) => s.id === id);
    if (!cur) return;
    const amount = updates.amount ?? cur.amount;
    const amount_paid = updates.amount_paid ?? cur.amount_paid;
    const balance = Math.max(0, Number(amount) - Number(amount_paid));
    const payment_status: PaymentStatus = updates.payment_status || (balance === 0 ? 'paid' : amount_paid > 0 ? 'partial' : 'owing');
    const merged: Subscription = { ...cur, ...updates, balance, payment_status };

    if (supabase) {
      const { error } = await supabase.from('subscriptions').update({
        plan_type: merged.plan_type,
        start_date: merged.start_date,
        end_date: merged.end_date,
        amount: merged.amount,
        amount_paid: merged.amount_paid,
        balance: merged.balance,
        payment_status: merged.payment_status,
        payment_method: merged.payment_method,
        status: merged.status,
        notes: merged.notes,
        updated_at: new Date().toISOString()
      }).eq('id', id);
      if (error) {
        console.error('Error updating subscription in Supabase:', error);
        throw new Error(error.message || 'Failed to update subscription in database');
      }
    }
    setSubscriptions((prev) => prev.map((s) => (s.id === id ? merged : s)));
  }, [subscriptions]);

  const deleteSubscription = useCallback(async (id: string) => {
    if (supabase) {
      const { error } = await supabase.from('subscriptions').delete().eq('id', id);
      if (error) {
        console.error('Error deleting subscription in Supabase:', error);
        throw new Error(error.message || 'Failed to delete subscription');
      }
    }
    setSubscriptions((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const markSubscriptionAsPaid = useCallback(async (id: string) => {
    const s = subscriptions.find((x) => x.id === id);
    if (s) await updateSubscription(id, { amount_paid: s.amount, balance: 0, payment_status: 'paid' });
  }, [subscriptions, updateSubscription]);

  // Plan Actions
  const addPlan = useCallback(async (data: Omit<SubscriptionPlanItem, 'id' | 'created_at' | 'updated_at'>): Promise<SubscriptionPlanItem> => {
    const item: SubscriptionPlanItem = {
      ...data,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    if (supabase) {
      const { data: inserted, error } = await supabase.from('subscription_plans').insert([item]).select().single();
      if (error) {
        console.error('Error adding plan to Supabase:', error);
        throw new Error(error.message || 'Failed to add subscription plan');
      } else if (inserted) {
        const validPlan = inserted as SubscriptionPlanItem;
        setPlans((prev) => [...prev, validPlan]);
        return validPlan;
      }
    }
    setPlans((prev) => [...prev, item]);
    return item;
  }, []);

  const updatePlan = useCallback(async (id: string, updates: Partial<SubscriptionPlanItem>) => {
    if (supabase) {
      const { error } = await supabase.from('subscription_plans').update({
        ...updates,
        updated_at: new Date().toISOString()
      }).eq('id', id);
      if (error) {
        console.error('Error updating plan in Supabase:', error);
        throw new Error(error.message || 'Failed to update plan');
      }
    }
    setPlans((prev) => prev.map((p) => (p.id === id ? { ...p, ...updates } : p)));
  }, []);

  const deletePlan = useCallback(async (id: string) => {
    if (supabase) {
      const { error } = await supabase.from('subscription_plans').delete().eq('id', id);
      if (error) {
        console.error('Error deleting plan in Supabase:', error);
        throw new Error(error.message || 'Failed to delete plan');
      }
    }
    setPlans((prev) => prev.filter((p) => p.id !== id));
  }, []);

  return (
    <FitnessContext.Provider
      value={{
        trainees,
        subscriptions,
        plans,
        isLoading,
        metrics,
        addTrainee,
        updateTrainee,
        deleteTrainee,
        toggleTraineeStatus,
        addSubscription,
        updateSubscription,
        deleteSubscription,
        markSubscriptionAsPaid,
        addPlan,
        updatePlan,
        deletePlan,
        // Modal helpers
        isAddTraineeOpen,
        editingTrainee,
        openAddTrainee,
        closeAddTrainee,
        isAddSubOpen,
        preselectedTraineeId,
        openAddSubscription,
        closeAddSubscription,
        editingSubscription,
        openEditSubscription,
        closeEditSubscription
      }}
    >
      {children}
    </FitnessContext.Provider>
  );
};

export const useFitness = () => {
  const context = useContext(FitnessContext);
  if (!context) {
    throw new Error('useFitness must be used within a FitnessProvider');
  }
  return context;
};
