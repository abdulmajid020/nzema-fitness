'use client';

import React, { useState } from 'react';
import { X, Loader2 } from 'lucide-react';
import { useFitness } from '@/context/FitnessContext';
import { Trainee } from '@/types/database';
import { getTodayString } from '@/lib/utils/formatters';

interface TraineeModalProps {
  trainee?: Trainee | null;
  isOpen: boolean;
  onClose: () => void;
}

const TraineeForm: React.FC<{
  trainee?: Trainee | null;
  onClose: () => void;
}> = ({ trainee, onClose }) => {
  const { addTrainee, updateTrainee } = useFitness();

  const [memberId, setMemberId] = useState(trainee?.member_id || '');
  const [fullName, setFullName] = useState(trainee?.full_name || '');
  const [phoneNumber, setPhoneNumber] = useState(trainee?.phone_number || '');
  const [email, setEmail] = useState(trainee?.email || '');
  const [emergencyContact, setEmergencyContact] = useState(trainee?.emergency_contact || '');
  const [gender, setGender] = useState<'male' | 'female' | 'other'>(trainee?.gender || 'male');
  const [notes, setNotes] = useState(trainee?.notes || '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !phoneNumber.trim()) return;

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      if (trainee) {
        await updateTrainee(trainee.id, {
          member_id: memberId.trim() || undefined,
          full_name: fullName.trim(),
          phone_number: phoneNumber.trim(),
          email: email.trim() || undefined,
          emergency_contact: emergencyContact.trim() || undefined,
          gender,
          notes: notes.trim() || undefined
        });
      } else {
        await addTrainee({
          member_id: memberId.trim() || undefined,
          full_name: fullName.trim(),
          phone_number: phoneNumber.trim(),
          email: email.trim() || undefined,
          emergency_contact: emergencyContact.trim() || undefined,
          gender,
          join_date: getTodayString(),
          status: 'active',
          notes: notes.trim() || undefined
        });
      }
      onClose();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to save trainee';
      setErrorMessage(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative w-full max-w-md rounded-xl bg-white border border-slate-200 p-4 sm:p-6 shadow-xl max-h-[90vh] overflow-y-auto">
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <h2 className="text-base font-bold text-slate-900">{trainee ? 'Edit Trainee' : 'Add Trainee'}</h2>
        <button
          onClick={onClose}
          className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {errorMessage && (
        <div className="mt-3 p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
          {errorMessage}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-4 space-y-3.5 text-xs">
        <div className="grid grid-cols-3 gap-2.5">
          <div className="col-span-2">
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Full Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Kwame Mensah"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-slate-300 font-medium"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Member ID
            </label>
            <input
              type="text"
              placeholder="Auto-gen"
              value={memberId}
              onChange={(e) => setMemberId(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-slate-300 font-mono"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Phone Number *
            </label>
            <input
              type="tel"
              required
              placeholder="024 000 0000"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-slate-300 font-mono"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Gender
            </label>
            <select
              value={gender}
              onChange={(e) => setGender(e.target.value as 'male' | 'female' | 'other')}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:bg-white focus:border-slate-300 cursor-pointer"
            >
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
            Email Address (Optional)
          </label>
          <input
            type="email"
            placeholder="member@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-slate-300"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
            Emergency Contact / Next of Kin
          </label>
          <input
            type="text"
            placeholder="Name & Contact number"
            value={emergencyContact}
            onChange={(e) => setEmergencyContact(e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-slate-300"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
            Medical Notes / Goals (Optional)
          </label>
          <textarea
            rows={2}
            placeholder="e.g. Weight loss focus, asthma precautions, etc."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-slate-300 resize-none"
          />
        </div>

        <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-lg text-slate-600 hover:text-slate-800 hover:bg-slate-100 transition font-medium cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold transition shadow-xs disabled:opacity-50 active:scale-95 cursor-pointer"
          >
            {isSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>{trainee ? 'Update Member' : 'Register Member'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};

export const AddTraineeModal: React.FC<TraineeModalProps> = ({ trainee, isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50 backdrop-blur-xs overflow-y-auto">
      <TraineeForm
        key={trainee?.id || 'new-trainee'}
        trainee={trainee}
        onClose={onClose}
      />
    </div>
  );
};
