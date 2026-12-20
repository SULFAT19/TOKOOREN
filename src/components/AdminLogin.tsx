import { useEffect, useState } from 'react';
import { Eye, EyeOff, Lock, ShieldCheck, X } from 'lucide-react';
import { api } from '../lib/api';
import type { AuthStatus } from '../types/store';

interface AdminLoginProps {
  storeName: string;
  onAuthenticated: (token: string, username: string) => void;
  onClose: () => void;
}

export function AdminLogin({ storeName, onAuthenticated, onClose }: AdminLoginProps) {
  const [status, setStatus] = useState<AuthStatus | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [username, setUsername] = useState('adminoren');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api
      .getAuthStatus()
      .then((res) => {
        if (!active) return;
        setStatus(res);
        setUsername(res.defaultUsername || 'adminoren');
      })
      .catch(() => {
        if (!active) return;
        setError('Tidak dapat memeriksa status autentikasi server.');
      })
      .finally(() => {
        if (active) setLoadingStatus(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const isSetupMode = status ? !status.initialized : false;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!username.trim() || !password) {
      setError('Mohon isi username dan password.');
      return;
    }

    if (isSetupMode) {
      if (password.length < 4) {
        setError('Password minimal 4 karakter.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Konfirmasi password tidak sama.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const result = isSetupMode
        ? await api.setupAdmin(username.trim(), password)
        : await api.loginAdmin(username.trim(), password);
      onAuthenticated(result.token, result.username);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal masuk ke dasbor admin.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px] animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="Login Administrator"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white rounded-2xl border border-black/10 shadow-2xl p-7 animate-fade-slide relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100 rounded-lg transition-colors cursor-pointer"
          aria-label="Tutup dialog login"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="w-11 h-11 rounded-xl bg-brand-soft text-brand flex items-center justify-center mb-5">
          {isSetupMode ? <ShieldCheck className="w-6 h-6" /> : <Lock className="w-5 h-5" />}
        </div>

        <h2 className="text-xl font-bold text-zinc-900 leading-tight">
          {isSetupMode ? 'Aktivasi Akun Admin' : `Akses Admin ${storeName}`}
        </h2>
        <p className="mt-1.5 text-sm text-zinc-600 leading-relaxed">
          {isSetupMode
            ? 'Tentukan password awal administrator Anda satu kali. Setelah disimpan, password dienkripsi aman di server.'
            : 'Masukkan username dan password administrator untuk mengelola seluruh konten toko.'}
        </p>

        {loadingStatus ? (
          <div className="mt-6 space-y-3 animate-pulse">
            <div className="h-10 bg-zinc-100 rounded-lg" />
            <div className="h-10 bg-zinc-100 rounded-lg" />
            <div className="h-11 bg-zinc-100 rounded-lg" />
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {error && (
              <div className="p-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg">
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="admin-username" className="block text-xs font-semibold text-zinc-700">
                Username
              </label>
              <input
                id="admin-username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="adminoren"
                className="w-full px-3.5 py-2.5 text-sm border border-black/15 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="admin-password" className="block text-xs font-semibold text-zinc-700">
                {isSetupMode ? 'Password Admin Baru' : 'Password'}
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={isSetupMode ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isSetupMode ? 'Masukkan password (contoh: 12345)' : 'Masukkan password'}
                  className="w-full pl-3.5 pr-11 py-2.5 text-sm border border-black/15 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-zinc-400 hover:text-zinc-700 cursor-pointer"
                  aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {isSetupMode && (
              <div className="space-y-1.5">
                <label htmlFor="admin-password-confirm" className="block text-xs font-semibold text-zinc-700">
                  Ulangi Password Baru
                </label>
                <input
                  id="admin-password-confirm"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ketik ulang password"
                  className="w-full px-3.5 py-2.5 text-sm border border-black/15 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
                  required
                />
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 text-sm font-semibold rounded-lg bg-brand hover:bg-brand-hover text-brand-contrast transition-colors disabled:opacity-60 cursor-pointer min-h-[44px]"
            >
              {submitting
                ? 'Memproses...'
                : isSetupMode
                ? 'Simpan & Masuk Dasbor'
                : 'Masuk'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
