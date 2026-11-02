'use client';

import React, { useState } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { useFitness } from '@/context/FitnessContext';
import { Search, UserPlus, Edit2, Trash2, Phone, CreditCard } from 'lucide-react';
import { ExpiryAlertWidget } from '@/components/dashboard/ExpiryAlertWidget';
import { formatDate } from '@/lib/utils/formatters';

export default function TraineesPage() {
  const { trainees, subscriptions, toggleTraineeStatus, deleteTrainee, openAddTrainee, openAddSubscription } = useFitness();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');

  const filteredTrainees = trainees.filter((t) => {
    const term = searchTerm.toLowerCase();
    const matchesSearch =
      t.full_name.toLowerCase().includes(term) ||
      t.phone_number.includes(term) ||
      (t.member_id && t.member_id.toLowerCase().includes(term)) ||
      (t.email && t.email.toLowerCase().includes(term));

    const matchesStatus = statusFilter === 'all' || t.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleDelete = async (id: string, name: string) => {
    if (confirm(`Remove trainee "${name}" and their subscriptions?`)) {
      try {
        await deleteTrainee(id);
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Failed to delete trainee';
        alert(message);
      }
    }
  };

  return (
    <AppShell>
      <div className="space-y-4">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1 sm:pb-2">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Trainees
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              {trainees.length} registered gym members
            </p>
          </div>

          <button
            onClick={() => openAddTrainee()}
            className="flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-lg sm:rounded-md bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs transition shadow-xs w-full sm:w-auto active:scale-95 cursor-pointer"
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>Add Trainee</span>
          </button>
        </div>

        {/* Membership Expiry Alerts */}
        <ExpiryAlertWidget />

        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5 sm:gap-3 bg-white border border-slate-200 p-3 rounded-xl shadow-xs">
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search by name, phone, or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 sm:py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-slate-300"
            />
          </div>

          <div className="grid grid-cols-3 sm:flex items-center gap-1 bg-slate-100 p-1 rounded-lg text-xs w-full sm:w-auto">
            {(['all', 'active', 'inactive'] as const).map((filter) => (
              <button
                key={filter}
                onClick={() => setStatusFilter(filter)}
                className={`px-3 py-1.5 sm:py-1 rounded-md sm:rounded capitalize font-medium transition text-center ${
                  statusFilter === filter
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {filter}
              </button>
            ))}
          </div>
        </div>

        {/* Responsive Table */}
        <div className="rounded-xl bg-white border border-slate-200 overflow-x-auto shadow-xs">
          <table className="w-full text-left text-xs min-w-[560px]">
            <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold text-[11px]">
              <tr>
                <th className="px-4 py-3">Member</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Plan Status</th>
                <th className="px-4 py-3">Join Date</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTrainees.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                    No trainees found matching your criteria.
                  </td>
                </tr>
              ) : (
                filteredTrainees.map((trainee) => {
                  const traineeSubs = subscriptions.filter((s) => s.trainee_id === trainee.id);
                  const activeSub = traineeSubs.find((s) => s.status === 'active');

                  return (
                    <tr key={trainee.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="h-7 w-7 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-[11px] shrink-0">
                            {trainee.full_name.slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <div className="font-semibold text-slate-900">
                              {trainee.full_name}
                            </div>
                            {trainee.member_id && (
                              <div className="text-[10px] font-mono text-slate-500">
                                {trainee.member_id}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3 font-mono text-slate-700">
                        {trainee.phone_number}
                      </td>

                      <td className="px-4 py-3">
                        {activeSub ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            {activeSub.plan_type}
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-400">No active pass</span>
                        )}
                      </td>

                      <td className="px-4 py-3 text-slate-500">
                        {formatDate(trainee.join_date)}
                      </td>

                      <td className="px-4 py-3">
                        <button
                          onClick={() => toggleTraineeStatus(trainee.id)}
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider transition ${
                            trainee.status === 'active'
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                              : 'bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200'
                          }`}
                        >
                          {trainee.status}
                        </button>
                      </td>

                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          {trainee.phone_number && (
                            <a
                              href={`tel:${trainee.phone_number}`}
                              title="Call member"
                              className="p-1.5 rounded-md hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition"
                            >
                              <Phone className="h-3.5 w-3.5 text-emerald-600" />
                            </a>
                          )}

                          <button
                            onClick={() => openAddSubscription(trainee.id)}
                            title="Assign Subscription"
                            className="p-1.5 rounded-md hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition cursor-pointer"
                          >
                            <CreditCard className="h-3.5 w-3.5" />
                          </button>

                          <button
                            onClick={() => openAddTrainee(trainee)}
                            title="Edit"
                            className="p-1.5 rounded-md hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition cursor-pointer"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>

                          <button
                            onClick={() => handleDelete(trainee.id, trainee.full_name)}
                            title="Delete"
                            className="p-1.5 rounded-md hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
