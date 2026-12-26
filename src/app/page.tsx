'use client';

import React from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { StatCards } from '@/components/dashboard/StatCards';
import { DashboardInsights } from '@/components/dashboard/DashboardInsights';

export default function DashboardPage() {
  return (
    <AppShell>
      <div className="space-y-6">
        {/* Dashboard Header */}
        <div className="pb-1 sm:pb-2">
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Gym Dashboard &amp; Operations
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Live overview of membership health, revenue collection, and alerts.
          </p>
        </div>

        {/* 1. KPI Stats Summary Cards */}
        <StatCards />

        {/* 2. Membership Donut Chart, Revenue Bar & Action Alerts */}
        <DashboardInsights />
      </div>
    </AppShell>
  );
}
