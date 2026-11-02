'use client';

import React from 'react';
import { DollarSign, Users, AlertCircle, CheckCircle, Clock } from 'lucide-react';
import { useFitness } from '@/context/FitnessContext';
import { formatCurrency } from '@/lib/utils/formatters';

export const StatCards: React.FC = () => {
  const { metrics } = useFitness();

  const totalExpected = metrics.totalRevenue + metrics.totalOwing;
  const collectionRate = totalExpected > 0 ? Math.round((metrics.totalRevenue / totalExpected) * 100) : 100;

  return (
    <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3">
      {/* 1. REVENUE (Type: Donut Chart & Bars) */}
      <div className="col-span-2 sm:col-span-1 rounded-xl bg-white border border-slate-200 p-3.5 sm:p-4 transition shadow-xs hover:shadow-sm hover:border-slate-300 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              Revenue
            </span>
            <DollarSign className="h-4 w-4 text-emerald-600" />
          </div>

          <div className="mt-2">
            <div className="text-xl font-bold font-mono text-slate-900 tracking-tight">
              {formatCurrency(metrics.totalRevenue)}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              From all subscriptions
            </div>
          </div>
        </div>

        {/* Visual Graphic: Donut Ring & Comparison Bars */}
        <div className="flex items-center gap-2.5 mt-3 pt-2.5 border-t border-slate-100">
          <svg className="w-8 h-8 shrink-0 -rotate-90" viewBox="0 0 36 36">
            <path
              d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              fill="none"
              stroke="#bfdbfe"
              strokeWidth="5"
            />
            <path
              d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              fill="none"
              stroke="#2563eb"
              strokeWidth="5"
              strokeDasharray={`${Math.min(collectionRate, 100)}, 100`}
            />
          </svg>
          <div className="flex-1 space-y-1">
            <div className="h-1.5 w-full rounded-sm bg-blue-200/90" />
            <div className="h-1.5 w-3/4 rounded-sm bg-blue-500" />
          </div>
        </div>
      </div>

      {/* 2. PENDING / OWING (Type: Stacked Bars) */}
      <div className="col-span-1 rounded-xl bg-white border border-slate-200 p-3.5 sm:p-4 transition shadow-xs hover:shadow-sm hover:border-slate-300 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              Pending
            </span>
            <AlertCircle className={`h-4 w-4 ${metrics.totalOwing > 0 ? 'text-amber-600' : 'text-slate-400'}`} />
          </div>

          <div className="mt-2">
            <div className="text-xl font-bold font-mono text-slate-900 tracking-tight">
              {formatCurrency(metrics.totalOwing)}
            </div>
            <div className="flex items-center justify-between mt-0.5">
              <span className="text-[11px] text-slate-500">
                {metrics.totalOwing > 0 ? 'Uncollected balance' : 'Zero debt'}
              </span>
              {metrics.totalOwing > 0 && (
                <span className="px-1.5 py-0.2 rounded text-[10px] font-semibold bg-amber-100 text-amber-800">
                  Due
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Visual Graphic: Stacked Horizontal Bars */}
        <div className="mt-3 pt-2.5 border-t border-slate-100 space-y-1.5">
          <div className="h-1.5 w-3/5 rounded-sm bg-slate-300" />
          <div className="h-1.5 w-full rounded-sm bg-slate-200" />
        </div>
      </div>

      {/* 3. TOTAL TRAINEES (Type: Sparkline Wave Curve) */}
      <div className="col-span-1 rounded-xl bg-white border border-slate-200 p-3.5 sm:p-4 transition shadow-xs hover:shadow-sm hover:border-slate-300 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              Total Trainees
            </span>
            <Users className="h-4 w-4 text-slate-500" />
          </div>

          <div className="mt-2">
            <div className="text-xl font-bold text-slate-900 tracking-tight">
              {metrics.totalTrainees}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              {metrics.activeTrainees} active · {metrics.inactiveTrainees} inactive
            </div>
          </div>
        </div>

        {/* Visual Graphic: Sparkline Curve with Fill */}
        <div className="mt-3 pt-2.5 border-t border-slate-100">
          <svg className="w-full h-6 overflow-visible" viewBox="0 0 100 24" preserveAspectRatio="none">
            <defs>
              <linearGradient id="traineeSparkGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#2563eb" stopOpacity="0.25" />
                <stop offset="100%" stopColor="#2563eb" stopOpacity="0.0" />
              </linearGradient>
            </defs>
            <path
              d="M 0 20 C 25 20, 40 14, 55 14 C 70 14, 80 4, 100 4 L 100 24 L 0 24 Z"
              fill="url(#traineeSparkGrad)"
            />
            <path
              d="M 0 20 C 25 20, 40 14, 55 14 C 70 14, 80 4, 100 4"
              fill="none"
              stroke="#2563eb"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </div>
      </div>

      {/* 4. ACTIVE PLANS (Type: Dual Progress Bars) */}
      <div className="col-span-1 rounded-xl bg-white border border-slate-200 p-3.5 sm:p-4 transition shadow-xs hover:shadow-sm hover:border-slate-300 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              Active Plans
            </span>
            <CheckCircle className="h-4 w-4 text-teal-600" />
          </div>

          <div className="mt-2">
            <div className="text-xl font-bold text-slate-900 tracking-tight">
              {metrics.activeSubscriptions}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Valid memberships
            </div>
          </div>
        </div>

        {/* Visual Graphic: Two-Tone Stacked Bars */}
        <div className="mt-3 pt-2.5 border-t border-slate-100 space-y-1.5">
          <div className="h-1.5 w-1/2 rounded-sm bg-emerald-500" />
          <div className="h-1.5 w-full rounded-sm bg-blue-500" />
        </div>
      </div>

      {/* 5. EXPIRING SOON (Type: Pie Chart & Legend) */}
      <div className="col-span-1 rounded-xl bg-white border border-slate-200 p-3.5 sm:p-4 transition shadow-xs hover:shadow-sm hover:border-slate-300 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              Expiring Soon
            </span>
            <Clock className={`h-4 w-4 ${metrics.expiringSubscriptionsCount > 0 ? 'text-rose-600' : 'text-slate-400'}`} />
          </div>

          <div className="mt-2">
            <div className="text-xl font-bold text-slate-900 tracking-tight">
              {metrics.expiringSubscriptionsCount}
            </div>
            <div className="flex items-center justify-between mt-0.5">
              <span className="text-[11px] text-slate-500">
                {metrics.expiredSubscriptionsCount} expired
              </span>
              {metrics.expiringSubscriptionsCount > 0 && (
                <span className="px-1.5 py-0.2 rounded text-[10px] font-semibold bg-rose-100 text-rose-800">
                  Alert
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Visual Graphic: Pie Chart & Legend Bars */}
        <div className="flex items-center gap-2.5 mt-3 pt-2.5 border-t border-slate-100">
          <svg className="w-8 h-8 shrink-0" viewBox="0 0 32 32">
            <circle r="16" cx="16" cy="16" fill="#ea580c" />
            <path d="M16 16 L16 0 A16 16 0 0 1 32 16 Z" fill="#f97316" />
            <path d="M16 16 L32 16 A16 16 0 0 1 16 32 Z" fill="#fed7aa" />
          </svg>
          <div className="flex-1 space-y-1">
            <div className="h-1.5 w-full rounded-sm bg-orange-100" />
            <div className="h-1.5 w-3/4 rounded-sm bg-orange-200" />
          </div>
        </div>
      </div>
    </div>
  );
};
