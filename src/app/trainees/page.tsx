'use client';

import React, { useState, useMemo } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { useFitness } from '@/context/FitnessContext';
import { Trainee } from '@/types/database';
import { TraineeViewModal } from '@/components/modals/TraineeViewModal';
import { Search, UserPlus, Edit2, Trash2, CreditCard, Eye } from 'lucide-react';
import { ExpiryAlertWidget } from '@/components/dashboard/ExpiryAlertWidget';
import { formatCurrency } from '@/lib/utils/formatters';

export default function TraineesPage() {
  const {
    trainees,
    subscriptions,
    toggleTraineeStatus,
    deleteTrainee,
    openAddTrainee,
    openAddSubscription,
  } = useFitness();

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [viewingTrainee, setViewingTrainee] = useState<Trainee | null>(null);

  const subsByTrainee = useMemo(() => {
    const map = new Map<string, typeof subscriptions>();
    for (const sub of subscriptions) {
      const list = map.get(sub.trainee_id) || [];
      list.push(sub);
      map.set(sub.trainee_id, list);
    }
    return map;
  }, [subscriptions]);

  const filteredTrainees = useMemo(() => {
    const term = searchTerm.toLowerCase();
    return trainees.filter((t) => {
      const matchesSearch =
        t.full_name.toLowerCase().includes(term) ||
        t.phone_number.includes(term) ||
        (t.member_id && t.member_id.toLowerCase().includes(term)) ||
        (t.email && t.email.toLowerCase().includes(term));

      const matchesStatus = statusFilter === 'all' || t.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [trainees, searchTerm, statusFilter]);

  const handleDelete = async (id: string, name: string) => {
    if (confirm(`Remove trainee "${name}" and their subscriptions?`)) {
      try {
        await deleteTrainee(id);
      } catch (err: unknown) {
        alert(err instanceof Error ? err.message : 'Failed to delete trainee');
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
                className={`px-3 py-1.5 sm:py-1 rounded-md sm:rounded capitalize font-medium transition text-center cursor-pointer ${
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

        {/* Responsive Table: Name, Status, View on small screens; full details on sm+ */}
        <div className="rounded-xl bg-white border border-slate-200 overflow-hidden shadow-xs">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold text-[11px]">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3 hidden md:table-cell">Phone</th>
                <th className="px-4 py-3 hidden sm:table-cell">Subscription</th>
                <th className="px-4 py-3 hidden sm:table-cell">Owing</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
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
                  const traineeSubs = subsByTrainee.get(trainee.id) || [];
                  const activeSub = traineeSubs.find((s) => s.status === 'active') || traineeSubs[0];
                  const totalOwing = traineeSubs.reduce(
                    (sum, s) => sum + Math.max(0, Number(s.amount) - Number(s.amount_paid)),
                    0
                  );

                  return (
                    <tr key={trainee.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900">
                          {trainee.full_name}
                        </div>
                        {trainee.member_id && (
                          <div className="text-[10px] font-mono text-slate-500 hidden sm:block">
                            {trainee.member_id}
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-3 font-mono text-slate-700 hidden md:table-cell">
                        {trainee.phone_number}
                      </td>

                      <td className="px-4 py-3 hidden sm:table-cell">
                        {activeSub ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            {activeSub.plan_type}
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-400">No pass</span>
                        )}
                      </td>

                      <td className="px-4 py-3 hidden sm:table-cell font-mono">
                        {totalOwing > 0 ? (
                          <span className="text-[11px] font-semibold text-rose-700">
                            {formatCurrency(totalOwing)}
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-400">—</span>
                        )}
                      </td>

                      <td className="px-4 py-3">
                        <button
                          onClick={() => toggleTraineeStatus(trainee.id)}
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider transition cursor-pointer ${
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
                          <button
                            onClick={() => setViewingTrainee(trainee)}
                            title="View trainee"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-[11px] transition cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>View</span>
                          </button>

                          <button
                            onClick={() => openAddSubscription(trainee.id)}
                            title="Add Subscription"
                            className="hidden sm:inline-flex p-1.5 rounded-md hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition cursor-pointer"
                          >
                            <CreditCard className="h-3.5 w-3.5" />
                          </button>

                          <button
                            onClick={() => openAddTrainee(trainee)}
                            title="Edit"
                            className="hidden sm:inline-flex p-1.5 rounded-md hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition cursor-pointer"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>

                          <button
                            onClick={() => handleDelete(trainee.id, trainee.full_name)}
                            title="Delete"
                            className="hidden sm:inline-flex p-1.5 rounded-md hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition cursor-pointer"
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

      {/* Trainee Details & Subscriptions Modal */}
      <TraineeViewModal
        trainee={viewingTrainee}
        onClose={() => setViewingTrainee(null)}
      />
    </AppShell>
  );
}
