import React from 'react';
import { ArrowRight, CalendarDays, ShieldCheck, UserRound } from 'lucide-react';
import { QUADRANTS, QUADRANT_ORDER } from '../lib/coveyAnalytics';
import { SUPER_ADMIN_EMAIL } from '../lib/firebase';

interface LoginScreenProps {
  onGoogleLogin: () => void;
  onGuestLogin: () => void;
  isSigningIn: boolean;
  unauthorizedEmail: string | null;
  authError: string | null;
  onClearUnauthorized: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onGoogleLogin,
  onGuestLogin,
  isSigningIn,
  unauthorizedEmail,
  authError,
  onClearUnauthorized,
}) => {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex items-center justify-center p-6 lg:p-12">
      <div className="max-w-4xl w-full grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left panel */}
        <div className="lg:col-span-7 bg-[#0F2547] dark:bg-slate-900 text-white rounded-xl p-8 flex flex-col justify-between border border-[#0F2547] dark:border-slate-800">
          <div className="space-y-6">
            <div className="flex items-center gap-2.5">
              <CalendarDays className="w-5 h-5 text-white" />
              <span className="text-base font-semibold tracking-tight">Kuadran</span>
            </div>

            <div className="space-y-2">
              <h1 className="text-2xl lg:text-3xl font-bold tracking-tight leading-snug text-balance">
                Matriks Manajemen Waktu Covey
              </h1>
              <p className="text-sm text-slate-300">
                Prioritaskan aktivitas berdasarkan tingkat penting dan mendesak.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              {QUADRANT_ORDER.map((qId) => {
                const q = QUADRANTS[qId];
                return (
                  <div
                    key={q.id}
                    className="rounded-lg bg-white/8 border border-white/12 p-3.5 space-y-1"
                  >
                    <div className="text-xs font-mono text-slate-300">{q.shortLabel}</div>
                    <div className="text-sm font-medium text-white">{q.title}</div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-6 mt-6 border-t border-white/12 text-xs text-slate-300">
            7 Habits · Important & Urgent
          </div>
        </div>

        {/* Right panel */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 flex flex-col justify-between">
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                Masuk
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Pilih akun Google terdaftar atau mode sekali pakai.
              </p>
            </div>

            {unauthorizedEmail && (
              <div className="rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 p-3.5 space-y-1.5">
                <div className="text-xs font-semibold text-rose-800 dark:text-rose-300">
                  Email belum terdaftar
                </div>
                <p className="text-xs text-rose-700 dark:text-rose-300/90">
                  <span className="font-mono">{unauthorizedEmail}</span> perlu didaftarkan oleh{' '}
                  <span className="font-mono">{SUPER_ADMIN_EMAIL}</span>.
                </p>
                <button
                  type="button"
                  onClick={onClearUnauthorized}
                  className="text-xs font-medium text-rose-800 dark:text-rose-300 underline"
                >
                  Tutup
                </button>
              </div>
            )}

            {authError && (
              <div className="rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 p-3 text-xs text-amber-800 dark:text-amber-300">
                {authError}
              </div>
            )}

            <div className="space-y-3 pt-1">
              <button
                type="button"
                onClick={onGoogleLogin}
                disabled={isSigningIn}
                className="w-full py-2.5 px-4 rounded-lg bg-[#0F2547] hover:bg-[#173666] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 font-medium text-sm flex items-center justify-between transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <span className="flex items-center gap-2.5">
                  <ShieldCheck className="w-4 h-4" />
                  <span>{isSigningIn ? 'Memverifikasi...' : 'Masuk dengan Google'}</span>
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onGuestLogin}
                disabled={isSigningIn}
                className="w-full py-2.5 px-4 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 font-medium text-sm flex items-center justify-between transition-colors whitespace-nowrap shrink-0"
              >
                <span className="flex items-center gap-2.5">
                  <UserRound className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                  <span>Masuk sebagai Guest</span>
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">Sekali Pakai</span>
              </button>
            </div>
          </div>

          <div className="pt-5 mt-5 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
            Mode Guest tidak memerlukan email dan tidak menyimpan data.
          </div>
        </div>
      </div>
    </div>
  );
};
