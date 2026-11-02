'use client';

import React, { useState } from 'react';
import { useFitness } from '@/context/FitnessContext';
import { Search, Plus, Edit2, Trash2, CreditCard, Check } from 'lucide-react';
import { PaymentStatus } from '@/types/database';
import { formatCurrency, formatDate, getDaysRemaining } from '@/lib/utils/formatters';

type PaymentFilter = 'all' | PaymentStatus;
type StatusFilter = 'all' | 'active' | 'expiring_soon' | 'expired';

export const SubscriptionsTable: React.FC = () => {
  const {
    subscriptions,
    trainees,
    markSubscriptionAsPaid,
    deleteSubscription,
    openAddSubscription,
    openEditSubscription
  } = useFitness();

  const [searchTerm, setSearchTerm] = useState('');
  const [paymentFilter, setPaymentFilter] = useState<PaymentFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const filteredSubscriptions = subscriptions
    .map((sub) => {
      const trainee = trainees.find((t) => t.id === sub.trainee_id);
      const diffDays = getDaysRemaining(sub.end_date);

      return {
        ...sub,
        trainee_name: sub.trainee_name || trainee?.full_name || 'Member',
        trainee_phone: sub.trainee_phone || trainee?.phone_number || '',
        member_id: trainee?.member_id,
        diffDays
      };
    })
    .filter((sub) => {
      const term = searchTerm.toLowerCase();
      const matchesSearch =
        sub.trainee_name.toLowerCase().includes(term) ||
        sub.trainee_phone.includes(term) ||
        (sub.member_id && sub.member_id.toLowerCase().includes(term)) ||
        sub.plan_type.toLowerCase().includes(term);

      const matchesPayment = paymentFilter === 'all' || sub.payment_status === paymentFilter;

      let matchesStatus = true;
      if (statusFilter === 'expired') {
        matchesStatus = sub.diffDays < 0;
      } else if (statusFilter === 'expiring_soon') {
        matchesStatus = sub.diffDays >= 0 && sub.diffDays <= 7;
      } else if (statusFilter === 'active') {
        matchesStatus = sub.diffDays >= 0;
      }

      return matchesSearch && matchesPayment && matchesStatus;
    });

  const handleDelete = async (id: string, traineeName: string) => {
    if (confirm(`Delete subscription record for ${traineeName}?`)) {
      try {
        await deleteSubscription(id);
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Failed to delete subscription';
        alert(message);
      }
    }
  };

  return (
    <div id="subscriptions" className="rounded-xl bg-white border border-slate-200 shadow-xs overflow-hidden">
      {/* Section Header */}
      <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-emerald-50 text-emerald-700">
            <CreditCard className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Subscription & Payment Records
            </h2>
            <p className="text-[11px] text-slate-500">
              {subscriptions.length} total subscriptions · Manage dues, active passes, and payment status
            </p>
          </div>
        </div>

        <button
          onClick={() => openAddSubscription()}
          className="flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-lg sm:rounded-md bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition shadow-xs w-full sm:w-auto active:scale-95 cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>New Subscription</span>
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="p-3 sm:p-4 bg-slate-50/60 border-b border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-2.5 sm:gap-3 text-xs">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search member, phone, ID, or plan..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 sm:py-1.5 bg-white border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-500 text-xs"
          />
        </div>

        <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto">
          <select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value as PaymentFilter)}
            className="w-full sm:w-auto px-2.5 py-2 sm:py-1.5 bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none font-medium text-xs cursor-pointer"
          >
            <option value="all">All Payments</option>
            <option value="paid">Paid in Full</option>
            <option value="owing">Owing</option>
            <option value="partial">Partial</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            className="w-full sm:w-auto px-2.5 py-2 sm:py-1.5 bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none font-medium text-xs cursor-pointer"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="expiring_soon">Expiring (≤ 7d)</option>
            <option value="expired">Expired</option>
          </select>
        </div>
      </div>

      {/* Responsive Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs min-w-[640px]">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold text-[11px]">
            <tr>
              <th className="px-4 py-3">Member</th>
              <th className="px-4 py-3">Plan & Dates</th>
              <th className="px-4 py-3">Fee / Paid / Due</th>
              <th className="px-4 py-3">Payment Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredSubscriptions.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-slate-400">
                  <CreditCard className="h-6 w-6 mx-auto mb-2 text-slate-300" />
                  <p className="font-medium text-slate-600">No subscriptions found</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {subscriptions.length === 0
                      ? 'No subscriptions recorded yet. Click "New Subscription" above.'
                      : 'Try adjusting your search or filters.'}
                  </p>
                </td>
              </tr>
            ) : (
              filteredSubscriptions.map((sub) => {
                const isExpired = sub.diffDays < 0;
                const isExpiringSoon = sub.diffDays >= 0 && sub.diffDays <= 7;

                return (
                  <tr key={sub.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-semibold text-slate-900">{sub.trainee_name}</span>
                        {sub.member_id && (
                          <span className="text-[10px] font-mono font-semibold px-1.5 py-0.2 rounded bg-slate-100 text-slate-600 border border-slate-200">
                            {sub.member_id}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono">
                        {sub.trainee_phone}
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <span className="text-slate-800 font-medium">{sub.plan_type}</span>
                        {isExpired ? (
                          <span className="px-1.5 py-0.2 rounded text-[10px] text-rose-700 bg-rose-50 border border-rose-200 font-semibold">
                            Expired
                          </span>
                        ) : isExpiringSoon ? (
                          <span className="px-1.5 py-0.2 rounded text-[10px] text-amber-800 bg-amber-50 border border-amber-200 font-semibold">
                            {sub.diffDays}d left
                          </span>
                        ) : (
                          <span className="px-1.5 py-0.2 rounded text-[10px] text-slate-600 bg-slate-100 font-medium">
                            Active
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {formatDate(sub.start_date)} → {formatDate(sub.end_date)}
                      </div>
                    </td>

                    <td className="px-4 py-3 font-mono">
                      <div className="text-slate-900 font-semibold">
                        {formatCurrency(sub.amount)}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Paid: <span className="text-emerald-700 font-medium">{formatCurrency(sub.amount_paid)}</span>
                      </div>
                      {sub.balance > 0 && (
                        <div className="text-[11px] text-amber-700 font-semibold">
                          Owes: {formatCurrency(sub.balance)}
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            sub.payment_status === 'paid'
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : sub.payment_status === 'partial'
                              ? 'bg-amber-50 text-amber-800 border border-amber-200'
                              : 'bg-rose-50 text-rose-800 border border-rose-200'
                          }`}
                        >
                          {sub.payment_status}
                        </span>
                        {sub.payment_status !== 'paid' && (
                          <button
                            onClick={() => markSubscriptionAsPaid(sub.id)}
                            title="Mark as Paid in Full"
                            className="p-1 rounded text-emerald-700 hover:bg-emerald-50 transition cursor-pointer"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>

                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => openEditSubscription(sub)}
                          title="Edit Subscription"
                          className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(sub.id, sub.trainee_name || 'Member')}
                          title="Delete Record"
                          className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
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
  );
};
