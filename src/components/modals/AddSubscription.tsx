'use client';

import React, { useState } from 'react';
import { X, Loader2 } from 'lucide-react';
import { useFitness } from '@/context/FitnessContext';
import { getTodayString, addDaysToDate } from '@/lib/utils/formatters';

interface AddSubscriptionModalProps {
  isOpen: boolean;
  onClose: () => void;
  preselectedTraineeId?: string;
}

const AddSubscriptionForm: React.FC<{
  preselectedTraineeId?: string;
  onClose: () => void;
}> = ({ preselectedTraineeId, onClose }) => {
  const { trainees, subscriptions, addSubscription, plans } = useFitness();

  const activeTraineeId = preselectedTraineeId || (trainees.length > 0 ? trainees[0].id : '');
  const hasPriorSub = subscriptions.some((s) => s.trainee_id === activeTraineeId);
  const activePlans = plans.filter((p) => p.is_active !== false);
  const renewalPlan = activePlans.find((p) => p.name.toLowerCase().includes('renewal'));
  const initialPlan = (hasPriorSub && renewalPlan) ? renewalPlan : (activePlans[0] || plans[0]);

  const todayStr = getTodayString();
  const initialEndStr = initialPlan ? addDaysToDate(todayStr, initialPlan.duration_days) : todayStr;

  const [traineeId, setTraineeId] = useState(activeTraineeId);
  const [planType, setPlanType] = useState<string>(initialPlan?.name || '');
  const [startDate, setStartDate] = useState(todayStr);
  const [endDate, setEndDate] = useState(initialEndStr);
  const [amount, setAmount] = useState<number>(initialPlan?.price || 0);
  const [amountPaid, setAmountPaid] = useState<number>(initialPlan?.price || 0);
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleTraineeChange = (newTraineeId: string) => {
    setTraineeId(newTraineeId);
    const traineePriorSub = subscriptions.some((s) => s.trainee_id === newTraineeId);
    const chosenPlan = (traineePriorSub && renewalPlan) ? renewalPlan : (activePlans[0] || plans[0]);
    if (chosenPlan) {
      setPlanType(chosenPlan.name);
      setAmount(chosenPlan.price);
      setAmountPaid(chosenPlan.price);
      setEndDate(addDaysToDate(startDate || todayStr, chosenPlan.duration_days));
    }
  };

  const handlePlanChange = (name: string) => {
    setPlanType(name);
    const chosen = plans.find((p) => p.name === name);
    if (chosen) {
      setAmount(chosen.price);
      setAmountPaid(chosen.price);
      setEndDate(addDaysToDate(startDate || todayStr, chosen.duration_days));
    }
  };

  const handleStartDateChange = (newStart: string) => {
    setStartDate(newStart);
    const chosen = plans.find((p) => p.name === planType);
    if (chosen && newStart) {
      setEndDate(addDaysToDate(newStart, chosen.duration_days));
    }
  };

  const balance = Math.max(0, (amount || 0) - (amountPaid || 0));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!traineeId || !endDate) return;

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const selectedTrainee = trainees.find((t) => t.id === traineeId);
      const paymentStatus = balance === 0 ? 'paid' : (amountPaid > 0 ? 'partial' : 'owing');

      await addSubscription({
        trainee_id: traineeId,
        trainee_name: selectedTrainee?.full_name,
        trainee_phone: selectedTrainee?.phone_number,
        plan_type: planType,
        start_date: startDate,
        end_date: endDate,
        amount: Number(amount),
        amount_paid: Number(amountPaid),
        payment_status: paymentStatus,
        payment_method: 'Cash',
        status: 'active',
        notes: notes.trim() || undefined
      });
      onClose();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to create subscription';
      setErrorMessage(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative w-full max-w-md rounded-xl bg-white border border-slate-200 p-4 sm:p-6 shadow-xl max-h-[90vh] overflow-y-auto">
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <div>
          <h2 className="text-base font-bold text-slate-900">Record New Subscription</h2>
          <p className="text-[11px] text-slate-500">
            Assign membership pass & record payment details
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

      <form onSubmit={handleSubmit} className="mt-4 space-y-3.5 text-xs">
        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
            Select Member *
          </label>
          <select
            value={traineeId}
            onChange={(e) => handleTraineeChange(e.target.value)}
            required
            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:bg-white focus:border-slate-300 font-medium cursor-pointer"
          >
            {trainees.length === 0 ? (
              <option value="">No trainees registered yet</option>
            ) : (
              trainees.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.full_name} {t.member_id ? `(${t.member_id})` : ''} - {t.phone_number}
                </option>
              ))
            )}
          </select>
        </div>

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
              <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                Amount Paid (GH₵) *
              </label>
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
              GH₵ {balance.toFixed(2)} {balance > 0 ? '(Pending Due)' : '(Fully Paid)'}
            </span>
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
            Notes / Receipt No. (Optional)
          </label>
          <input
            type="text"
            placeholder="e.g. Paid in cash at reception / Momo Ref: 18239"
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
            disabled={isSubmitting || trainees.length === 0}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold transition shadow-xs disabled:opacity-50 active:scale-95 cursor-pointer"
          >
            {isSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>Save Subscription</span>
          </button>
        </div>
      </form>
    </div>
  );
};

export const AddSubscriptionModal: React.FC<AddSubscriptionModalProps> = ({
  isOpen,
  onClose,
  preselectedTraineeId
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50 backdrop-blur-xs overflow-y-auto">
      <AddSubscriptionForm
        key={preselectedTraineeId || 'default-add-sub'}
        preselectedTraineeId={preselectedTraineeId}
        onClose={onClose}
      />
    </div>
  );
};
