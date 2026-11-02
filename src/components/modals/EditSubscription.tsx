'use client';

import React, { useState } from 'react';
import { X, Loader2 } from 'lucide-react';
import { useFitness } from '@/context/FitnessContext';
import { Subscription, PaymentStatus } from '@/types/database';
import { addDaysToDate } from '@/lib/utils/formatters';

interface EditSubscriptionModalProps {
  subscription?: Subscription | null;
  isOpen: boolean;
  onClose: () => void;
}

const EditSubscriptionForm: React.FC<{
  subscription: Subscription;
  onClose: () => void;
}> = ({ subscription, onClose }) => {
  const { trainees, updateSubscription, plans } = useFitness();

  const [planType, setPlanType] = useState<string>(subscription.plan_type || '');
  const [startDate, setStartDate] = useState(subscription.start_date || '');
  const [endDate, setEndDate] = useState(subscription.end_date || '');
  const [amount, setAmount] = useState<number>(Number(subscription.amount) || 0);
  const [amountPaid, setAmountPaid] = useState<number>(Number(subscription.amount_paid) || 0);
  const [notes, setNotes] = useState(subscription.notes || '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const currentTrainee = trainees.find((t) => t.id === subscription.trainee_id);
  const traineeDisplayName = subscription.trainee_name || currentTrainee?.full_name || 'Member';
  const traineeDisplayPhone = subscription.trainee_phone || currentTrainee?.phone_number || '';
  const traineeMemberId = currentTrainee?.member_id;

  const balance = Math.max(0, (Number(amount) || 0) - (Number(amountPaid) || 0));

  const handlePlanChange = (name: string) => {
    setPlanType(name);
    const chosen = plans.find((p) => p.name === name);
    if (chosen) {
      setAmount(chosen.price);
      if (startDate) {
        setEndDate(addDaysToDate(startDate, chosen.duration_days));
      }
    }
  };

  const handleStartDateChange = (newStart: string) => {
    setStartDate(newStart);
    const chosen = plans.find((p) => p.name === planType);
    if (chosen && newStart) {
      setEndDate(addDaysToDate(newStart, chosen.duration_days));
    }
  };

  const handleQuickPayFull = () => {
    setAmountPaid(Number(amount) || 0);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subscription || !endDate) return;

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const paymentStatus: PaymentStatus =
        balance === 0 ? 'paid' : amountPaid > 0 ? 'partial' : 'owing';

      await updateSubscription(subscription.id, {
        plan_type: planType,
        start_date: startDate,
        end_date: endDate,
        amount: Number(amount),
        amount_paid: Number(amountPaid),
        balance,
        payment_status: paymentStatus,
        payment_method: subscription.payment_method || 'Cash',
        notes: notes.trim() || undefined
      });
      onClose();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to update subscription';
      setErrorMessage(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative w-full max-w-md rounded-xl bg-white border border-slate-200 p-4 sm:p-6 shadow-xl max-h-[90vh] overflow-y-auto">
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <div>
          <h2 className="text-base font-bold text-slate-900">Edit Subscription</h2>
          <p className="text-[11px] text-slate-500">
            Adjust payment records, active pass, or duration dates
          </p>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {errorMessage && (
        <div className="mt-3 p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
          {errorMessage}
        </div>
      )}

      {/* Member Details Readout */}
      <div className="mt-3 p-2.5 rounded-lg bg-slate-50 border border-slate-200/80 flex items-center justify-between">
        <div>
          <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-semibold">
            Member
          </span>
          <span className="text-xs font-bold text-slate-900">{traineeDisplayName}</span>
          {traineeMemberId && (
            <span className="ml-1 text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-200/70 text-slate-700 font-semibold">
              {traineeMemberId}
            </span>
          )}
        </div>
        <span className="text-xs font-mono text-slate-500">{traineeDisplayPhone}</span>
      </div>

      <form onSubmit={handleSubmit} className="mt-4 space-y-3.5 text-xs">
        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
            Subscription Plan *
          </label>
          <select
            value={planType}
            onChange={(e) => handlePlanChange(e.target.value)}
            required
            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:bg-white focus:border-slate-300 font-medium cursor-pointer"
          >
            {plans.map((p) => (
              <option key={p.id} value={p.name}>
                {p.name} - GH₵{p.price} ({p.duration_days} {p.duration_days === 1 ? 'day' : 'days'})
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Start Date *
            </label>
            <input
              type="date"
              required
              value={startDate}
              onChange={(e) => handleStartDateChange(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:bg-white focus:border-slate-300"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Expiry Date *
            </label>
            <input
              type="date"
              required
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:bg-white focus:border-slate-300"
            />
          </div>
        </div>

        <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-2.5">
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                Plan Fee (GH₵) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-900 font-bold focus:outline-none focus:border-slate-300"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                  Paid (GH₵) *
                </label>
                {balance > 0 && (
                  <button
                    type="button"
                    onClick={handleQuickPayFull}
                    className="text-[10px] text-emerald-600 hover:text-emerald-700 font-semibold cursor-pointer"
                  >
                    Pay in Full
                  </button>
                )}
              </div>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={amountPaid}
                onChange={(e) => setAmountPaid(Number(e.target.value))}
                className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-900 font-bold focus:outline-none focus:border-slate-300"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-1 border-t border-slate-200/70 text-xs font-semibold">
            <span className="text-slate-500">Remaining Balance:</span>
            <span className={balance > 0 ? 'text-amber-700 font-mono' : 'text-emerald-700 font-mono'}>
              GH₵ {balance.toFixed(2)} {balance > 0 ? '(Pending Balance)' : '(Paid in Full)'}
            </span>
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
            Notes / Receipt Reference
          </label>
          <input
            type="text"
            placeholder="e.g. Paid in full via Cash / Momo"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-slate-300"
          />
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
            <span>Update Record</span>
          </button>
        </div>
      </form>
    </div>
  );
};

export const EditSubscriptionModal: React.FC<EditSubscriptionModalProps> = ({
  subscription,
  isOpen,
  onClose
}) => {
  if (!isOpen || !subscription) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50 backdrop-blur-xs overflow-y-auto">
      <EditSubscriptionForm
        key={subscription.id}
        subscription={subscription}
        onClose={onClose}
      />
    </div>
  );
};
