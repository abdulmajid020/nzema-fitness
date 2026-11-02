'use client';

import React from 'react';
import { CalendarClock, Phone } from 'lucide-react';
import { useFitness } from '@/context/FitnessContext';
import { getDaysRemaining, formatCurrency, formatDate } from '@/lib/utils/formatters';

export const ExpiryAlertWidget: React.FC = () => {
  const { subscriptions, trainees } = useFitness();

  const expiringList = subscriptions
    .map((sub) => {
      const diffDays = getDaysRemaining(sub.end_date);
      const trainee = trainees.find((t) => t.id === sub.trainee_id);

      return {
        ...sub,
        trainee_name: sub.trainee_name || trainee?.full_name || 'Member',
        trainee_phone: sub.trainee_phone || trainee?.phone_number || '',
        diffDays
      };
    })
    .filter((sub) => sub.diffDays <= 7 && sub.diffDays >= -7)
    .sort((a, b) => a.diffDays - b.diffDays);

  return (
    <div className="rounded-xl bg-white border border-slate-200 p-5 shadow-xs">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-200">
        <div className="flex items-center gap-2.5">
          <CalendarClock className="h-4 w-4 text-slate-500" />
          <h2 className="text-sm font-bold text-slate-900">
            Membership Expiry Alerts
          </h2>
          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
            {expiringList.length} due
          </span>
        </div>
      </div>

      {/* Member rows */}
      <div className="mt-3 divide-y divide-slate-100">
        {expiringList.length === 0 ? (
          <div className="py-6 text-center text-xs text-slate-400 font-medium">
            No memberships expiring within the next 7 days.
          </div>
        ) : (
          expiringList.map((item) => {
            const isExpired = item.diffDays < 0;
            const isToday = item.diffDays === 0;

            let statusLabel = '';
            let statusClass = '';

            if (isExpired) {
              statusLabel = `Expired ${Math.abs(item.diffDays)}d ago`;
              statusClass = 'text-rose-700 bg-rose-50 border-rose-200';
            } else if (isToday) {
              statusLabel = 'Expires today';
              statusClass = 'text-amber-800 bg-amber-50 border-amber-200';
            } else {
              statusLabel = `In ${item.diffDays} days`;
              statusClass = 'text-slate-700 bg-slate-100 border-slate-200';
            }

            return (
              <div
                key={item.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 text-xs"
              >
                <div className="flex items-start sm:items-center gap-2.5 sm:gap-3 min-w-0">
                  <div className="h-8 w-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5 sm:mt-0">
                    {item.trainee_name.slice(0, 2).toUpperCase()}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center flex-wrap gap-1.5 sm:gap-2">
                      <span className="font-semibold text-slate-900 truncate max-w-[140px] sm:max-w-none">
                        {item.trainee_name}
                      </span>
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border shrink-0 ${statusClass}`}>
                        {statusLabel}
                      </span>
                      {item.balance > 0 && (
                        <span className="text-[10px] text-amber-700 font-semibold bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200 shrink-0">
                          Owes {formatCurrency(item.balance)}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center flex-wrap gap-1.5 text-[11px] text-slate-500 mt-1 sm:mt-0.5">
                      <span className="font-mono">{item.trainee_phone}</span>
                      <span>·</span>
                      <span>{item.plan_type}</span>
                      <span>·</span>
                      <span>Expires {formatDate(item.end_date)}</span>
                    </div>
                  </div>
                </div>

                {item.trainee_phone && (
                  <div className="flex items-center gap-2 self-start sm:self-auto pl-10.5 sm:pl-0">
                    <a
                      href={`tel:${item.trainee_phone}`}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg sm:rounded bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 transition font-medium shadow-xs text-xs active:scale-95"
                    >
                      <Phone className="h-3 w-3 text-emerald-600" />
                      <span>Call Member</span>
                    </a>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
