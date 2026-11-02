'use client';

import React from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { StatCards } from '@/components/dashboard/StatCards';
import { SubscriptionsTable } from '@/components/dashboard/SubscriptionsTable';
import { useFitness } from '@/context/FitnessContext';
import { Plus } from 'lucide-react';

export default function DashboardPage() {
  const { openAddSubscription } = useFitness();

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Dashboard Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1 sm:pb-2">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Gym Dashboard & Operations
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Live overview of member attendance, revenue collection, and subscriptions.
            </p>
          </div>

          <div>
            <button
              onClick={() => openAddSubscription()}
              className="flex items-center justify-center gap-1.5 px-3.5 py-2 sm:py-1.5 rounded-lg sm:rounded-md bg-emerald-600 hover:bg-emerald-700 text-xs font-semibold text-white transition shadow-xs active:scale-95 cursor-pointer w-full sm:w-auto"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Record Payment</span>
            </button>
          </div>
        </div>

        {/* 1. KPI Stats Summary Cards */}
        <StatCards />

        {/* 2. Subscriptions & Payment Records Table */}
        <SubscriptionsTable />
      </div>
    </AppShell>
  );
}
