'use client';

import React, { useState } from 'react';
import { X, Loader2 } from 'lucide-react';
import { useFitness } from '@/context/FitnessContext';
import { SubscriptionPlanItem } from '@/types/database';

interface PlanModalProps {
  plan?: SubscriptionPlanItem | null;
  isOpen: boolean;
  onClose: () => void;
}

const PlanForm: React.FC<{
  plan?: SubscriptionPlanItem | null;
  onClose: () => void;
}> = ({ plan, onClose }) => {
  const { addPlan, updatePlan } = useFitness();
  const [name, setName] = useState(plan?.name || '');
  const [price, setPrice] = useState<number | ''>(plan?.price ?? '');
  const [durationDays, setDurationDays] = useState<number | ''>(plan?.duration_days ?? 30);
  const [description, setDescription] = useState(plan?.description || '');
  const [isActive, setIsActive] = useState(plan?.is_active !== false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please provide a plan name');
      return;
    }
    if (price === '' || Number(price) < 0) {
      setError('Please provide a valid price');
      return;
    }
    if (durationDays === '' || Number(durationDays) < 1) {
      setError('Duration must be at least 1 day');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      if (plan) {
        await updatePlan(plan.id, {
          name: name.trim(),
          price: Number(price),
          duration_days: Number(durationDays),
          description: description.trim() || undefined,
          is_active: isActive
        });
      } else {
        await addPlan({
          name: name.trim(),
          price: Number(price),
          duration_days: Number(durationDays),
          description: description.trim() || undefined,
          is_active: isActive
        });
      }
      onClose();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to save subscription plan';
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative w-full max-w-md rounded-xl bg-white border border-slate-200 p-4 sm:p-6 shadow-xl max-h-[90vh] overflow-y-auto">
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            {plan ? 'Edit Subscription Plan' : 'Create Subscription Plan'}
          </h2>
          <p className="text-[11px] text-slate-500">
            Configure plan name, rate, and duration for members
          </p>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {error && (
        <div className="mt-3 p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-4 space-y-3.5 text-xs">
        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
            Plan Name *
          </label>
          <input
            type="text"
            required
            placeholder="e.g. Monthly Standard, 3 Months Pass"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-slate-300 font-medium"
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Rate / Fee (GH₵) *
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              required
              placeholder="0.00"
              value={price}
              onChange={(e) => setPrice(e.target.value === '' ? '' : Number(e.target.value))}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 font-bold focus:outline-none focus:bg-white focus:border-slate-300 font-mono"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Validity (Days) *
            </label>
            <input
              type="number"
              min="1"
              required
              placeholder="30"
              value={durationDays}
              onChange={(e) => setDurationDays(e.target.value === '' ? '' : Number(e.target.value))}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 font-bold focus:outline-none focus:bg-white focus:border-slate-300 font-mono"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
            Description (Optional)
          </label>
          <input
            type="text"
            placeholder="e.g. Standard gym access for returning members"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-slate-300"
          />
        </div>

        <div className="pt-1 flex items-center justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-200">
          <div>
            <span className="block text-xs font-semibold text-slate-900">Active Status</span>
            <span className="block text-[11px] text-slate-500">Allow assigning this plan to trainees</span>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600"></div>
          </label>
        </div>

        <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-lg text-slate-600 hover:text-slate-800 hover:bg-slate-100 transition font-medium cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold transition shadow-xs disabled:opacity-50 active:scale-95 cursor-pointer"
          >
            {isSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>{plan ? 'Save Changes' : 'Create Plan'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};

export const PlanModal: React.FC<PlanModalProps> = ({ plan, isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50 backdrop-blur-xs overflow-y-auto">
      <PlanForm
        key={plan?.id || 'new-plan'}
        plan={plan}
        onClose={onClose}
      />
    </div>
  );
};
