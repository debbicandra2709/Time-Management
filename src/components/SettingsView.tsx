import React, { useState } from 'react';
import { Moon, Sun, Trash2, UserPlus } from 'lucide-react';
import { SUPER_ADMIN_EMAIL } from '../lib/firebase';
import { AllowedUser, BLUEPRINT_LIMITS, ThemeMode } from '../types';

interface SettingsViewProps {
  theme: ThemeMode;
  onChangeTheme: (theme: ThemeMode) => Promise<void>;
  isGuest: boolean;
  isSuperAdmin: boolean;
  userEmail: string | null;
  allowedUsers: AllowedUser[];
  onAddAllowedUser: (email: string, displayName: string) => Promise<void>;
  onRemoveAllowedUser: (allowedId: string) => Promise<void>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  theme,
  onChangeTheme,
  isGuest,
  isSuperAdmin,
  userEmail,
  allowedUsers,
  onAddAllowedUser,
  onRemoveAllowedUser,
}) => {
  const [newEmail, setNewEmail] = useState('');
  const [newDisplayName, setNewDisplayName] = useState('');
  const [adminError, setAdminError] = useState<string | null>(null);
  const [adminSuccess, setAdminSuccess] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminError(null);
    setAdminSuccess(null);

    const normalizedEmail = newEmail.trim().toLowerCase();
    const trimmedName = newDisplayName.trim();

    if (
      normalizedEmail.length < BLUEPRINT_LIMITS.EMAIL_MIN ||
      normalizedEmail.length > BLUEPRINT_LIMITS.EMAIL_MAX ||
      !BLUEPRINT_LIMITS.EMAIL_PATTERN.test(normalizedEmail)
    ) {
      setAdminError('Email tidak valid.');
      return;
    }

    if (normalizedEmail === SUPER_ADMIN_EMAIL) {
      setAdminError('Email Super Admin sudah aktif otomatis.');
      return;
    }

    if (trimmedName.length > BLUEPRINT_LIMITS.DISPLAY_NAME_MAX) {
      setAdminError(`Nama maksimal ${BLUEPRINT_LIMITS.DISPLAY_NAME_MAX} karakter.`);
      return;
    }

    setIsAdding(true);
    try {
      await onAddAllowedUser(normalizedEmail, trimmedName);
      setNewEmail('');
      setNewDisplayName('');
      setAdminSuccess(`${normalizedEmail} ditambahkan.`);
    } catch (err) {
      setAdminError(
        err instanceof Error ? err.message : 'Gagal mendaftarkan email.',
      );
    } finally {
      setIsAdding(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Settings
        </h1>
      </div>

      {/* Theme */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Tema Tampilan
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => void onChangeTheme('light')}
            className={`p-4 rounded-xl border text-left transition-colors flex items-center justify-between gap-4 ${
              theme === 'light'
                ? 'border-[#0F2547] bg-blue-50/40 dark:bg-sky-950/30'
                : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
            }`}
          >
            <div className="flex items-center gap-2.5 text-sm font-medium text-slate-900 dark:text-slate-100">
              <Sun className="w-4 h-4 text-[#0F2547] dark:text-sky-400" />
              <span>Terang (Putih & Navy)</span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <span className="w-4 h-4 rounded border border-slate-300 bg-white inline-block" />
              <span className="w-4 h-4 rounded bg-[#0F2547] inline-block" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => void onChangeTheme('dark')}
            className={`p-4 rounded-xl border text-left transition-colors flex items-center justify-between gap-4 ${
              theme === 'dark'
                ? 'border-[#0F2547] dark:border-sky-400 bg-slate-100/70 dark:bg-slate-800/80'
                : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
            }`}
          >
            <div className="flex items-center gap-2.5 text-sm font-medium text-slate-900 dark:text-slate-100">
              <Moon className="w-4 h-4 text-[#0F2547] dark:text-sky-400" />
              <span>Gelap</span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <span className="w-4 h-4 rounded border border-slate-700 bg-slate-950 inline-block" />
              <span className="w-4 h-4 rounded bg-sky-400 inline-block" />
            </div>
          </button>
        </div>
      </section>

      {/* User Whitelist */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Akses Pengguna
          </h2>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
            Admin: {SUPER_ADMIN_EMAIL}
          </span>
        </div>

        {isSuperAdmin ? (
          <div className="space-y-4">
            <form
              onSubmit={handleAddUser}
              className="grid grid-cols-1 sm:grid-cols-12 gap-2.5"
            >
              <input
                id="admin-email-input"
                type="email"
                value={newEmail}
                maxLength={BLUEPRINT_LIMITS.EMAIL_MAX}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="Email Google pengguna"
                aria-label="Email Google pengguna"
                className="sm:col-span-5 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
                required
              />
              <input
                id="admin-name-input"
                type="text"
                value={newDisplayName}
                maxLength={BLUEPRINT_LIMITS.DISPLAY_NAME_MAX}
                onChange={(e) => setNewDisplayName(e.target.value)}
                placeholder="Nama (opsional)"
                aria-label="Nama pengguna"
                className="sm:col-span-4 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
              />
              <button
                type="submit"
                disabled={isAdding}
                className="sm:col-span-3 py-2 px-4 rounded-lg bg-[#0F2547] hover:bg-[#173666] dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <UserPlus className="w-4 h-4" />
                <span>{isAdding ? 'Menambah...' : 'Tambah'}</span>
              </button>
            </form>

            {adminError && (
              <div className="text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 rounded-lg px-3 py-2">
                {adminError}
              </div>
            )}

            {adminSuccess && (
              <div className="text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 rounded-lg px-3 py-2">
                {adminSuccess}
              </div>
            )}

            <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50/80 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-medium text-slate-400 dark:text-slate-500">
                    <th className="py-2.5 px-4">Email</th>
                    <th className="py-2.5 px-4">Nama</th>
                    <th className="py-2.5 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  <tr>
                    <td className="py-2.5 px-4 font-mono text-xs text-slate-900 dark:text-slate-100">
                      {SUPER_ADMIN_EMAIL}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-slate-500 dark:text-slate-400">
                      Super Admin
                    </td>
                    <td className="py-2.5 px-4 text-right text-xs text-slate-400">
                      —
                    </td>
                  </tr>

                  {allowedUsers.map((item) => (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors"
                    >
                      <td className="py-2.5 px-4 font-mono text-xs text-slate-900 dark:text-slate-100">
                        {item.email}
                      </td>
                      <td className="py-2.5 px-4 text-xs text-slate-600 dark:text-slate-300">
                        {item.displayName || '—'}
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => void onRemoveAllowedUser(item.id)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:text-rose-700 dark:text-rose-400 dark:hover:text-rose-300"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Hapus</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="text-xs text-slate-600 dark:text-slate-400">
            {isGuest
              ? 'Mode Guest aktif (data tidak disimpan).'
              : `Akun aktif: ${userEmail}. Pendaftaran pengguna dikelola oleh Super Admin.`}
          </div>
        )}
      </section>
    </div>
  );
};
