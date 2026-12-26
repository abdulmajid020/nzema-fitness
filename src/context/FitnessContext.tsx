'use client';

import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import { Trainee, Subscription, DashboardMetrics, SubscriptionPlanItem } from '@/types/database';
import { isConfigured } from '@/lib/supabase/client';
import { getDaysRemaining } from '@/lib/utils/formatters';
import { useAuth } from '@/context/AuthContext';
import { fetchDashboardDataAction, createTraineeAction, updateTraineeAction, deleteTraineeAction, createSubscriptionAction, updateSubscriptionAction, deleteSubscriptionAction, createPlanAction, updatePlanAction, deletePlanAction } from '@/app/actions/fitness';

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

  // Centralized Modal Management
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
  const { user, loading: authLoading } = useAuth();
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

  // Load live data via Next.js Server Action only after the user is authenticated
  useEffect(() => {
    if (authLoading || !user || !isConfigured) {
      return;
    }

    let isMounted = true;

    fetchDashboardDataAction()
      .then(({ trainees: tData, subscriptions: sData, plans: pData }) => {
        if (!isMounted) return;
        setTrainees(tData);
        setSubscriptions(sData);
        if (pData.length > 0) setPlans(pData);
      })
      .catch((err) => {
        console.error('Data loading error:', err);
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [user, authLoading]);

  // Derived Metrics
  const metrics: DashboardMetrics = useMemo(() => {
    const totalPaid = subscriptions.reduce((sum, s) => sum + (Number(s.amount_paid) || 0), 0);
    const totalOwing = subscriptions.reduce(
      (sum, s) => sum + Math.max(0, (Number(s.amount) || 0) - (Number(s.amount_paid) || 0)),
      0
    );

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
      expiredSubscriptionsCount,
    };
  }, [trainees, subscriptions]);

  // Trainee Actions (via Server Actions)
  const addTrainee = useCallback(async (data: Omit<Trainee, 'id' | 'created_at'>): Promise<Trainee> => {
    const inserted = await createTraineeAction(data);
    setTrainees((prev) => [inserted, ...prev]);
    return inserted;
  }, []);

  const updateTrainee = useCallback(async (id: string, updates: Partial<Trainee>) => {
    const updated = await updateTraineeAction(id, updates);
    setTrainees((prev) => prev.map((t) => (t.id === id ? updated : t)));
    setSubscriptions((prev) =>
      prev.map((s) =>
        s.trainee_id === id
          ? {
              ...s,
              trainee_name: updated.full_name ?? s.trainee_name,
              trainee_phone: updated.phone_number ?? s.trainee_phone,
            }
          : s
      )
    );
  }, []);

  const deleteTrainee = useCallback(async (id: string) => {
    await deleteTraineeAction(id);
    setTrainees((prev) => prev.filter((t) => t.id !== id));
    setSubscriptions((prev) => prev.filter((s) => s.trainee_id !== id));
  }, []);

  const toggleTraineeStatus = useCallback(
    async (id: string) => {
      const t = trainees.find((x) => x.id === id);
      if (t) await updateTrainee(id, { status: t.status === 'active' ? 'inactive' : 'active' });
    },
    [trainees, updateTrainee]
  );

  // Subscription Actions (via Server Actions)
  const addSubscription = useCallback(
    async (data: Omit<Subscription, 'id' | 'created_at' | 'balance'>): Promise<Subscription> => {
      const trainee = trainees.find((t) => t.id === data.trainee_id);
      const inserted = await createSubscriptionAction({
        ...data,
        trainee_name: data.trainee_name || trainee?.full_name || 'Member',
        trainee_phone: data.trainee_phone || trainee?.phone_number || '',
      });
      const enriched: Subscription = {
        ...inserted,
        trainee_name: trainee?.full_name || inserted.trainee_name || 'Member',
        trainee_phone: trainee?.phone_number || inserted.trainee_phone || '',
      };
      setSubscriptions((prev) => [enriched, ...prev]);
      return enriched;
    },
    [trainees]
  );

  const updateSubscription = useCallback(async (id: string, updates: Partial<Subscription>) => {
    const updated = await updateSubscriptionAction(id, updates);
    setSubscriptions((prev) =>
      prev.map((s) =>
        s.id === id
          ? {
              ...updated,
              trainee_name: s.trainee_name,
              trainee_phone: s.trainee_phone,
            }
          : s
      )
    );
  }, []);

  const deleteSubscription = useCallback(async (id: string) => {
    await deleteSubscriptionAction(id);
    setSubscriptions((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const markSubscriptionAsPaid = useCallback(
    async (id: string) => {
      const s = subscriptions.find((x) => x.id === id);
      if (s) await updateSubscription(id, { amount_paid: s.amount, payment_status: 'paid' });
    },
    [subscriptions, updateSubscription]
  );

  // Plan Actions (via Server Actions)
  const addPlan = useCallback(
    async (data: Omit<SubscriptionPlanItem, 'id' | 'created_at' | 'updated_at'>): Promise<SubscriptionPlanItem> => {
      const inserted = await createPlanAction(data);
      setPlans((prev) => [...prev, inserted]);
      return inserted;
    },
    []
  );

  const updatePlan = useCallback(async (id: string, updates: Partial<SubscriptionPlanItem>) => {
    const updated = await updatePlanAction(id, updates);
    setPlans((prev) => prev.map((p) => (p.id === id ? updated : p)));
  }, []);

  const deletePlan = useCallback(async (id: string) => {
    await deletePlanAction(id);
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
        closeEditSubscription,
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
