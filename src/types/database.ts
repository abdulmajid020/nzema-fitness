export type TraineeStatus = 'active' | 'inactive';
export type PaymentStatus = 'paid' | 'owing' | 'partial';
export type SubscriptionPlan = string;

export interface SubscriptionPlanItem {
  id: string;
  name: string;
  price: number;
  duration_days: number;
  description?: string;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

export type SubscriptionStatus = 'active' | 'expiring_soon' | 'expired' | 'cancelled';

export interface Trainee {
  id: string;
  member_id?: string;
  full_name: string;
  phone_number: string;
  email?: string;
  emergency_contact?: string;
  gender: 'male' | 'female' | 'other';
  date_of_birth?: string;
  join_date: string;
  status: TraineeStatus;
  notes?: string;
  created_at: string;
  updated_at?: string;
}

export interface Subscription {
  id: string;
  trainee_id: string;
  trainee_name?: string;
  trainee_phone?: string;
  plan_type: SubscriptionPlan;
  start_date: string;
  end_date: string;
  amount: number;
  amount_paid: number;
  balance: number;
  payment_status: PaymentStatus;
  payment_method?: 'Cash' | 'Mobile Money' | 'Card' | 'Bank Transfer';
  status: SubscriptionStatus;
  notes?: string;
  created_at: string;
  updated_at?: string;
}

export interface DashboardMetrics {
  totalRevenue: number;
  totalPaid: number;
  totalOwing: number;
  totalTrainees: number;
  activeTrainees: number;
  inactiveTrainees: number;
  activeSubscriptions: number;
  expiringSubscriptionsCount: number;
  expiredSubscriptionsCount: number;
}
