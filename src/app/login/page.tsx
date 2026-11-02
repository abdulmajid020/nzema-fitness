'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Mail, Lock, Eye, EyeOff, Loader2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export default function LoginPage() {
  const router = useRouter();
  const { user, loading: authLoading, signIn } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && user) {
      router.push('/');
    }
  }, [user, authLoading, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const res = await signIn(email.trim(), password);
    if (res.success) {
      router.push('/');
    } else {
      setError(res.error || 'Invalid ID or password');
      setLoading(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#051c19] flex items-center justify-center">
        <div className="h-7 w-7 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-[#051c19] flex flex-col md:flex-row">
      {/* Left Half: Clean Brand Logo */}
      <div className="w-full md:w-1/2 min-h-[240px] md:min-h-screen flex items-center justify-center p-6 sm:p-10 md:p-16 select-none relative md:border-r border-slate-700/40">
        <Image
          src="/logo.png"
          alt="Nzema Fitness Logo"
          width={220}
          height={220}
          priority
          className="w-36 h-36 sm:w-48 sm:h-48 md:w-60 md:h-60 object-contain"
        />
      </div>

      {/* Right Half: Welcome Form (50% width) */}
      <div className="w-full md:w-1/2 flex-1 md:min-h-screen flex items-center justify-center p-6 sm:p-10 md:p-16">
        <div className="w-full max-w-sm sm:max-w-md flex flex-col">
          <div className="text-center md:text-left mb-6 sm:mb-8">
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-semibold text-white tracking-normal font-sans">
              Login
            </h1>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-rose-950/80 border border-rose-700/80 text-rose-200 text-xs">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email Input with Mail Icon */}
            <div className="relative flex items-center bg-[#eef4fb] border border-[#c8d8ec] rounded-sm transition focus-within:ring-2 focus-within:ring-sky-400 focus-within:border-sky-400">
              <Mail className="absolute left-3.5 h-4 w-4 text-[#8da8d6] stroke-[1.8] pointer-events-none" />
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ENTER YOUR EMAIL"
                className="w-full bg-transparent pl-11 pr-4 py-3 text-sm font-bold text-slate-900 placeholder:text-slate-400 placeholder:font-normal placeholder:text-xs placeholder:tracking-wider focus:outline-none"
              />
            </div>

            {/* Password Input with Lock Icon & Eye Toggle */}
            <div className="relative flex items-center bg-[#eef4fb] border border-[#c8d8ec] rounded-sm transition focus-within:ring-2 focus-within:ring-sky-400 focus-within:border-sky-400">
              <Lock className="absolute left-3.5 h-4 w-4 text-[#8da8d6] stroke-[1.8] pointer-events-none" />
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="PASSWORD"
                className="w-full bg-transparent pl-11 pr-11 py-3 text-sm font-bold text-slate-900 placeholder:text-slate-400 placeholder:font-normal placeholder:text-xs placeholder:tracking-wider focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 flex items-center text-slate-600 hover:text-slate-800 transition cursor-pointer"
                tabIndex={-1}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4 stroke-[1.8]" />
                ) : (
                  <Eye className="h-4 w-4 stroke-[1.8]" />
                )}
              </button>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 px-4 rounded-lg bg-[#0e2723] hover:bg-[#14352f] active:scale-[0.99] border border-teal-900/60 text-white font-bold text-xs uppercase tracking-widest transition flex items-center justify-center gap-2 shadow-xs disabled:opacity-60 cursor-pointer"
              >
                {loading && <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-400" />}
                <span>LOGIN</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
