'use client';

import React, { useState } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { useFitness } from '@/context/FitnessContext';
import { useAuth } from '@/context/AuthContext';
import { SubscriptionPlanItem } from '@/types/database';
import { PlanModal } from '@/components/modals/PlanModal';
import { CreditCard, Lock, CheckCircle2, AlertCircle, Eye, EyeOff, Plus, Edit2, Trash2, Calendar, Layers } from 'lucide-react';
import { formatCurrency } from '@/lib/utils/formatters';

export default function SettingsPage() {
  const { plans, deletePlan } = useFitness();
  const { updatePassword, user } = useAuth();

  // Plan Modal state
  const [isPlanModalOpen, setIsPlanModalOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlanItem | null>(null);

  // Password reset state
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState(false);

  const handleOpenCreatePlan = () => {
    setSelectedPlan(null);
    setIsPlanModalOpen(true);
  };

  const handleOpenEditPlan = (plan: SubscriptionPlanItem) => {
    setSelectedPlan(plan);
    setIsPlanModalOpen(true);
  };

  const handleDeletePlan = async (id: string, name: string) => {
    if (confirm(`Are you sure you want to delete the plan "${name}"?`)) {
      try {
        await deletePlan(id);
      } catch {
        alert('Failed to delete plan.');
      }
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(false);

    if (newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('Passwords do not match.');
      return;
    }

    setPasswordLoading(true);
    const res = await updatePassword(newPassword);
    setPasswordLoading(false);

    if (res.success) {
      setPasswordSuccess(true);
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => setPasswordSuccess(false), 4000);
    } else {
      setPasswordError(res.error || 'Failed to update password');
    }
  };

  return (
    <AppShell>
      <div className="space-y-6 max-w-4xl">
        {/* Page Header */}
        <div className="pb-1 sm:pb-2">
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            System Settings
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage database-backed subscription plans and update administrator security credentials.
          </p>
        </div>

        {/* 1. DYNAMIC SUBSCRIPTION PLANS */}
        <div className="rounded-xl bg-white border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-emerald-50 text-emerald-700">
                <CreditCard className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Subscription Plans
                </h2>
                <p className="text-[11px] text-slate-500">
                  {plans.length} plans configured and stored directly in your Supabase database
                </p>
              </div>
            </div>

            <button
              onClick={handleOpenCreatePlan}
              className="flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition shadow-xs active:scale-95 cursor-pointer w-full sm:w-auto"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add New Plan</span>
            </button>
          </div>

          <div className="p-4 sm:p-5">
            {plans.length === 0 ? (
              <div className="text-center py-8 px-4 border border-dashed border-slate-200 rounded-xl bg-slate-50">
                <Layers className="h-8 w-8 text-slate-400 mx-auto mb-2" />
                <p className="text-xs font-semibold text-slate-700">No subscription plans found</p>
                <p className="text-[11px] text-slate-500 mt-0.5 mb-3">
                  Create your first plan to start assigning subscriptions to gym members.
                </p>
                <button
                  onClick={handleOpenCreatePlan}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Create Plan</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {plans.map((plan) => (
                  <div
                    key={plan.id}
                    className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-white hover:border-slate-300 transition-all shadow-xs flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 pb-2 border-b border-slate-200/60">
                        <div>
                          <h3 className="text-xs font-bold text-slate-900 leading-tight">
                            {plan.name}
                          </h3>
                          {plan.description && (
                            <p className="text-[10px] text-slate-500 mt-0.5 line-clamp-1">
                              {plan.description}
                            </p>
                          )}
                        </div>
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded shrink-0 border ${
                            plan.is_active !== false
                              ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                              : 'text-slate-500 bg-slate-100 border-slate-200'
                          }`}
                        >
                          {plan.is_active !== false ? 'Active' : 'Inactive'}
                        </span>
                      </div>

                      <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                        <div className="p-2 rounded-lg bg-white border border-slate-100">
                          <span className="block text-[10px] text-slate-500 font-medium uppercase tracking-wider">
                            Rate
                          </span>
                          <span className="text-sm font-bold text-slate-900 font-mono">
                            {formatCurrency(plan.price)}
                          </span>
                        </div>

                        <div className="p-2 rounded-lg bg-white border border-slate-100">
                          <span className="block text-[10px] text-slate-500 font-medium uppercase tracking-wider flex items-center gap-1">
                            <Calendar className="h-2.5 w-2.5" />
                            Duration
                          </span>
                          <span className="text-sm font-bold text-slate-900 font-mono">
                            {plan.duration_days} {plan.duration_days === 1 ? 'day' : 'days'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-3.5 pt-2.5 border-t border-slate-100 flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => handleOpenEditPlan(plan)}
                        className="flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
                      >
                        <Edit2 className="h-3 w-3" />
                        <span>Edit</span>
                      </button>
                      <button
                        onClick={() => handleDeletePlan(plan.id, plan.name)}
                        className="flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium text-rose-600 hover:text-rose-700 hover:bg-rose-50 transition cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* 2. RESET PASSWORD */}
        <div className="rounded-xl bg-white border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-slate-100 text-slate-700">
              <Lock className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Reset Administrator Password
              </h2>
              <p className="text-[11px] text-slate-500">
                Update the security credentials for {user?.email ? <span className="font-medium text-slate-700 font-mono">{user.email}</span> : 'your admin account'}
              </p>
            </div>
          </div>

          <div className="p-4 sm:p-5">
            {passwordSuccess && (
              <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>Password updated successfully. Use your new password on your next sign in.</span>
              </div>
            )}

            {passwordError && (
              <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
                <span>{passwordError}</span>
              </div>
            )}

            <form onSubmit={handleResetPassword} className="space-y-4 max-w-md text-xs">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  New Password *
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    placeholder="Enter at least 6 characters"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full pl-3 pr-10 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-slate-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Confirm New Password *
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  placeholder="Re-type your new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-slate-400"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={passwordLoading || !newPassword}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold transition disabled:opacity-50 shadow-xs cursor-pointer active:scale-95"
                >
                  <Lock className="h-3.5 w-3.5" />
                  <span>{passwordLoading ? 'Updating Password...' : 'Save New Password'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* Plan Create/Edit Modal */}
      <PlanModal
        plan={selectedPlan}
        isOpen={isPlanModalOpen}
        onClose={() => {
          setIsPlanModalOpen(false);
          setSelectedPlan(null);
        }}
      />
    </AppShell>
  );
}
