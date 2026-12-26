'use client';

import React from 'react';
import { X, Phone, Mail, Calendar, CreditCard, Edit2, Trash2, CheckCircle2 } from 'lucide-react';
import { Trainee } from '@/types/database';
import { useFitness } from '@/context/FitnessContext';
import { formatCurrency, formatDate, getDaysRemaining } from '@/lib/utils/formatters';

interface TraineeViewModalProps {
  trainee: Trainee | null;
  onClose: () => void;
}

export const TraineeViewModal: React.FC<TraineeViewModalProps> = ({ trainee, onClose }) => {
  const {
    subscriptions,
    openAddSubscription,
    openEditSubscription,
    openAddTrainee,
    deleteTrainee,
    toggleTraineeStatus,
    markSubscriptionAsPaid,
  } = useFitness();

  if (!trainee) return null;

  const traineeSubs = subscriptions.filter((s) => s.trainee_id === trainee.id);

  const handleDelete = async () => {
    if (confirm(`Remove trainee "${trainee.full_name}" and their subscriptions?`)) {
      try {
        await deleteTrainee(trainee.id);
        onClose();
      } catch (err: unknown) {
        alert(err instanceof Error ? err.message : 'Failed to delete trainee');
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl bg-white border border-slate-200 shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 p-4 sm:p-5 border-b border-slate-100">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-10 w-10 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-sm shrink-0">
              {trainee.full_name.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-slate-900 truncate">
                {trainee.full_name}
              </h2>
              <div className="flex items-center gap-2 mt-0.5">
                {trainee.member_id && (
                  <span className="text-[11px] font-mono text-slate-500">
                    {trainee.member_id}
                  </span>
                )}
                <button
                  onClick={() => toggleTraineeStatus(trainee.id)}
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider cursor-pointer ${
                    trainee.status === 'active'
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-slate-100 text-slate-600 border border-slate-200'
                  }`}
                >
                  {trainee.status}
                </button>
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Details */}
        <div className="p-4 sm:p-5 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="flex items-center gap-2 text-slate-700">
              <Phone className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
              <a href={`tel:${trainee.phone_number}`} className="font-mono hover:underline">
                {trainee.phone_number}
              </a>
            </div>
            {trainee.email && (
              <div className="flex items-center gap-2 text-slate-700 truncate">
                <Mail className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                <span className="truncate">{trainee.email}</span>
              </div>
            )}
            <div className="flex items-center gap-2 text-slate-700">
              <Calendar className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              <span>Joined {formatDate(trainee.join_date)}</span>
            </div>
          </div>

          {/* Subscriptions */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Subscriptions ({traineeSubs.length})
              </h3>
              <button
                onClick={() => {
                  onClose();
                  openAddSubscription(trainee.id);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold cursor-pointer"
              >
                <CreditCard className="h-3 w-3" />
                <span>Add Subscription</span>
              </button>
            </div>

            {traineeSubs.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center border border-dashed border-slate-200 rounded-lg">
                No subscriptions recorded yet.
              </p>
            ) : (
              <div className="space-y-2">
                {traineeSubs.map((sub) => {
                  const owing = Math.max(0, Number(sub.amount) - Number(sub.amount_paid));
                  const daysLeft = getDaysRemaining(sub.end_date);
                  return (
                    <div
                      key={sub.id}
                      className="p-3 rounded-lg border border-slate-200 bg-slate-50/70 flex flex-col gap-2 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold text-slate-900">{sub.plan_type}</p>
                          <p className="text-[11px] text-slate-500">
                            {formatDate(sub.start_date)} – {formatDate(sub.end_date)}
                          </p>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${
                            daysLeft < 0
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : daysLeft <= 7
                              ? 'bg-amber-50 text-amber-700 border-amber-200'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          }`}
                        >
                          {daysLeft < 0 ? 'Expired' : daysLeft === 0 ? 'Expires today' : `${daysLeft}d left`}
                        </span>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-slate-200/70">
                        <div className="font-mono text-[11px]">
                          <span className="text-slate-700">
                            Paid {formatCurrency(sub.amount_paid)} / {formatCurrency(sub.amount)}
                          </span>
                          {owing > 0 && (
                            <span className="ml-2 text-rose-700 font-semibold">
                              (Owing {formatCurrency(owing)})
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          {owing > 0 && (
                            <button
                              onClick={() => markSubscriptionAsPaid(sub.id)}
                              title="Mark as paid"
                              className="p-1 rounded hover:bg-emerald-100 text-emerald-700 cursor-pointer"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <button
                            onClick={() => {
                              onClose();
                              openEditSubscription(sub);
                            }}
                            title="Edit subscription"
                            className="p-1 rounded hover:bg-slate-200 text-slate-600 cursor-pointer"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer actions */}
        <div className="flex items-center justify-between gap-2 p-4 sm:p-5 border-t border-slate-100 bg-slate-50/60">
          <button
            onClick={handleDelete}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Delete</span>
          </button>

          <button
            onClick={() => {
              onClose();
              openAddTrainee(trainee);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
          >
            <Edit2 className="h-3.5 w-3.5" />
            <span>Edit Trainee</span>
          </button>
        </div>
      </div>
    </div>
  );
};
