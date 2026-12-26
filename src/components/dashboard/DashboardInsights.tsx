'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { AlertTriangle, Clock, ArrowRight } from 'lucide-react';
import { useFitness } from '@/context/FitnessContext';
import { formatCurrency, formatDate, getDaysRemaining } from '@/lib/utils/formatters';

interface DonutSegment {
  label: string;
  value: number;
  color: string;
}

function DonutChart({ segments, centerLabel, centerValue }: {
  segments: DonutSegment[];
  centerLabel: string;
  centerValue: string;
}) {
  const total = segments.reduce((sum, s) => sum + s.value, 0);
  const radius = 52;
  const circumference = 2 * Math.PI * radius;

  const computed = useMemo(() => {
    if (total <= 0) return [];
    let offset = 0;
    return segments
      .filter((s) => s.value > 0)
      .map((s) => {
        const dash = (s.value / total) * circumference;
        const item = { ...s, dash, offset };
        offset += dash;
        return item;
      });
  }, [segments, total, circumference]);

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative h-36 w-36 shrink-0">
        <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="16"
          />
          {computed.map((seg) => (
            <circle
              key={seg.label}
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              stroke={seg.color}
              strokeWidth="16"
              strokeDasharray={`${seg.dash} ${circumference - seg.dash}`}
              strokeDashoffset={-seg.offset}
              className="transition-all duration-500"
            />
          ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">
            {centerLabel}
          </span>
          <span className="text-sm font-bold text-slate-900 mt-0.5">
            {centerValue}
          </span>
        </div>
      </div>

      <div className="flex-1 w-full space-y-2.5">
        {segments.map((seg) => {
          const pct = total > 0 ? Math.round((seg.value / total) * 100) : 0;
          return (
            <div key={seg.label} className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: seg.color }}
                />
                <span className="text-slate-600 font-medium">{seg.label}</span>
              </div>
              <div className="flex items-center gap-2 font-mono">
                <span className="font-semibold text-slate-900">{seg.value}</span>
                <span className="text-[10px] text-slate-400 w-8 text-right">{pct}%</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export const DashboardInsights: React.FC = () => {
  const { subscriptions, metrics, markSubscriptionAsPaid } = useFitness();

  const owingSubs = useMemo(
    () =>
      subscriptions
        .filter((s) => Number(s.balance) > 0 || s.payment_status !== 'paid')
        .slice(0, 5),
    [subscriptions]
  );

  const expiringSubs = useMemo(
    () =>
      subscriptions
        .map((s) => ({ ...s, daysLeft: getDaysRemaining(s.end_date) }))
        .filter((s) => s.daysLeft <= 7)
        .sort((a, b) => a.daysLeft - b.daysLeft)
        .slice(0, 5),
    [subscriptions]
  );

  const statusSegments: DonutSegment[] = [
    { label: 'Active', value: Math.max(0, metrics.activeSubscriptions - metrics.expiringSubscriptionsCount), color: '#059669' },
    { label: 'Expiring Soon', value: metrics.expiringSubscriptionsCount, color: '#f59e0b' },
    { label: 'Expired', value: metrics.expiredSubscriptionsCount, color: '#ef4444' },
  ];

  const totalRevenueAll = metrics.totalPaid + metrics.totalOwing;
  const paidPercent = totalRevenueAll > 0 ? Math.round((metrics.totalPaid / totalRevenueAll) * 100) : 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
      {/* Left: Subscription Status Donut + Revenue Collection Bar */}
      <div className="rounded-xl bg-white border border-slate-200 shadow-xs p-4 sm:p-5 flex flex-col justify-between gap-5">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Membership Overview</h2>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Distribution of active, expiring, and expired subscriptions
          </p>
        </div>

        <DonutChart
          segments={statusSegments}
          centerLabel="Total"
          centerValue={`${subscriptions.length}`}
        />

        <div className="pt-4 border-t border-slate-100">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="font-medium text-slate-600">Revenue Collected</span>
            <span className="font-mono font-bold text-slate-900">{paidPercent}%</span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-600 transition-all duration-500"
              style={{ width: `${paidPercent}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-500 mt-1.5 font-mono">
            <span>Paid: {formatCurrency(metrics.totalPaid)}</span>
            <span>Owing: {formatCurrency(metrics.totalOwing)}</span>
          </div>
        </div>
      </div>

      {/* Right: Alerts Card (Owing & Expiring Subscriptions) */}
      <div className="rounded-xl bg-white border border-slate-200 shadow-xs p-4 sm:p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Action Alerts</h2>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Owing balances &amp; passes expiring within 7 days
            </p>
          </div>
          <Link
            href="/trainees"
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:text-emerald-800"
          >
            <span>Trainees</span>
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        {/* Owing Trainees */}
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-rose-700">
            <AlertTriangle className="h-3.5 w-3.5" />
            <span>Owing ({owingSubs.length})</span>
          </div>

          {owingSubs.length === 0 ? (
            <p className="text-xs text-slate-400 py-2">No outstanding balances.</p>
          ) : (
            <div className="divide-y divide-slate-100 rounded-lg border border-slate-100">
              {owingSubs.map((sub) => (
                <div key={sub.id} className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 truncate">
                      {sub.trainee_name || 'Member'}
                    </p>
                    <p className="text-[10px] text-slate-500 truncate">{sub.plan_type}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono font-semibold text-rose-700">
                      {formatCurrency(Math.max(0, Number(sub.amount) - Number(sub.amount_paid)))}
                    </span>
                    <button
                      onClick={() => markSubscriptionAsPaid(sub.id)}
                      className="px-2 py-0.5 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[10px] font-semibold cursor-pointer"
                    >
                      Mark Paid
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Expiring / Expired Soon */}
        <div className="space-y-2 pt-2 border-t border-slate-100">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-700">
            <Clock className="h-3.5 w-3.5" />
            <span>Expiring / Expired ({expiringSubs.length})</span>
          </div>

          {expiringSubs.length === 0 ? (
            <p className="text-xs text-slate-400 py-2">All active passes have more than 7 days left.</p>
          ) : (
            <div className="divide-y divide-slate-100 rounded-lg border border-slate-100">
              {expiringSubs.map((sub) => (
                <div key={sub.id} className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 truncate">
                      {sub.trainee_name || 'Member'}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      {sub.plan_type} • {formatDate(sub.end_date)}
                    </p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold shrink-0 border ${
                      sub.daysLeft < 0
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : 'bg-amber-50 text-amber-700 border-amber-200'
                    }`}
                  >
                    {sub.daysLeft < 0
                      ? `${Math.abs(sub.daysLeft)}d ago`
                      : sub.daysLeft === 0
                      ? 'Today'
                      : `${sub.daysLeft}d left`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
