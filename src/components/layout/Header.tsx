'use client';

import React from 'react';
import Image from 'next/image';
import { Menu, Plus, UserPlus } from 'lucide-react';

interface HeaderProps {
  onOpenMobileMenu: () => void;
  onOpenAddTrainee?: () => void;
  onOpenAddSub?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenMobileMenu,
  onOpenAddTrainee,
  onOpenAddSub
}) => {
  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-slate-200 bg-white/95 px-3 sm:px-6 md:px-8 backdrop-blur-sm">
      <div className="flex items-center gap-2.5 sm:gap-3">
        <button
          onClick={onOpenMobileMenu}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition lg:hidden active:scale-95 cursor-pointer"
          aria-label="Open navigation menu"
        >
          <Menu className="h-4 w-4" />
        </button>

        {/* Mobile brand mark */}
        <div className="flex items-center gap-2 lg:hidden">
          <Image
            src="/logo.png"
            alt="Nzema Fitness Logo"
            width={24}
            height={24}
            className="h-6 w-6 object-contain"
          />
          <span className="text-sm font-bold tracking-tight text-slate-900">
            Nzema Fitness
          </span>
        </div>

        <span className="text-xs text-slate-500 font-medium hidden sm:inline-block">
          {new Date().toLocaleDateString('en-GB', {
            weekday: 'short',
            day: 'numeric',
            month: 'short',
            year: 'numeric'
          })}
        </span>
      </div>

      <div className="flex items-center gap-2">
        {onOpenAddTrainee && (
          <button
            onClick={onOpenAddTrainee}
            title="Add Trainee"
            aria-label="Add Trainee"
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition shadow-xs active:scale-95 cursor-pointer"
          >
            <UserPlus className="h-3.5 w-3.5 text-slate-600" />
            <span className="hidden sm:inline">Add Trainee</span>
          </button>
        )}

        {onOpenAddSub && (
          <button
            onClick={onOpenAddSub}
            title="New Subscription"
            aria-label="New Subscription"
            className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition shadow-xs active:scale-95 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">New Subscription</span>
          </button>
        )}
      </div>
    </header>
  );
};
