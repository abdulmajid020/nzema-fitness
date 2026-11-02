'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { AddTraineeModal } from '@/components/modals/AddTrainee';
import { AddSubscriptionModal } from '@/components/modals/AddSubscription';
import { EditSubscriptionModal } from '@/components/modals/EditSubscription';
import { useAuth } from '@/context/AuthContext';
import { useFitness } from '@/context/FitnessContext';

interface AppShellProps {
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const router = useRouter();
  const { user, loading } = useAuth();
  const {
    isAddTraineeOpen,
    editingTrainee,
    closeAddTrainee,
    openAddTrainee,
    isAddSubOpen,
    preselectedTraineeId,
    closeAddSubscription,
    openAddSubscription,
    editingSubscription,
    closeEditSubscription
  } = useFitness();

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="h-6 w-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row">
      <Sidebar
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        <Header
          onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
          onOpenAddTrainee={() => openAddTrainee()}
          onOpenAddSub={() => openAddSubscription()}
        />

        <main className="flex-1 p-3.5 sm:p-5 md:p-8 max-w-6xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Centralized Global Modals - Single Instance Across App */}
      <AddTraineeModal
        isOpen={isAddTraineeOpen}
        trainee={editingTrainee}
        onClose={closeAddTrainee}
      />
      <AddSubscriptionModal
        isOpen={isAddSubOpen}
        preselectedTraineeId={preselectedTraineeId}
        onClose={closeAddSubscription}
      />
      <EditSubscriptionModal
        isOpen={Boolean(editingSubscription)}
        subscription={editingSubscription}
        onClose={closeEditSubscription}
      />
    </div>
  );
};
