import { useEffect, useState } from 'react';
import { Eye, EyeOff, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { apiFetch } from '../lib/api';

export function AuthModal() {
  const { isAuthOpen, setIsAuthOpen, login, register, navigate } = useStore();
  const [mode, setMode] = useState<'login' | 'register' | 'forgot' | 'reset'>('login');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [info, setInfo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isAuthOpen) {
      setError(null);
      setInfo(null);
      return;
    }
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsAuthOpen(false);
    };
    document.addEventListener('keydown', onEsc);
    return () => document.removeEventListener('keydown', onEsc);
  }, [isAuthOpen, setIsAuthOpen]);

  if (!isAuthOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setSubmitting(true);
    try {
      if (mode === 'forgot') {
        const res = await apiFetch<{ message: string; previewResetCode?: string }>('/api/auth/forgot-password', {
          method: 'POST',
          body: JSON.stringify({ email }),
        });
        setInfo(
          res.previewResetCode
            ? `${res.message} Reset code: ${res.previewResetCode}`
            : res.message,
        );
        if (res.previewResetCode) setResetCode(res.previewResetCode);
        setMode('reset');
        return;
      }
      if (mode === 'reset') {
        const res = await apiFetch<{ message: string }>('/api/auth/reset-password', {
          method: 'POST',
          body: JSON.stringify({ email, code: resetCode, newPassword: password }),
        });
        setInfo(res.message);
        setPassword('');
        setResetCode('');
        setMode('login');
        return;
      }
      const user =
        mode === 'login'
          ? await login(email, password)
          : await register(name, email, phone, password);
      setIsAuthOpen(false);
      setEmail('');
      setPassword('');
      setName('');
      setPhone('');
      navigate(user.role === 'admin' ? 'admin' : 'account');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Account Access"
    >
      <div
        className="absolute inset-0 bg-[#231916]/60 backdrop-blur-[2px]"
        onClick={() => setIsAuthOpen(false)}
      />

      <div className="animate-modal-in relative z-10 w-full max-w-md rounded-xl bg-[#FFFCF7] border border-[#E5D7BF] shadow-2xl p-6 sm:p-8">
        <button
          type="button"
          onClick={() => setIsAuthOpen(false)}
          aria-label="Close sign in"
          className="absolute right-4 top-4 p-1.5 rounded hover:bg-[#FAF5EC] text-[#6D5C55] cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        <h2 className="font-display text-2xl font-semibold text-[#231916]">
          {mode === 'login'
            ? 'Sign In to Your Account'
            : mode === 'register'
              ? 'Create Customer Account'
              : mode === 'forgot'
                ? 'Forgot Password'
                : 'Reset Password'}
        </h2>
        <p className="mt-1.5 text-xs text-[#6D5C55]">
          {mode === 'forgot'
            ? 'Enter your account email to generate a secure 30-minute reset code.'
            : mode === 'reset'
              ? 'Enter the reset code and choose a new password (8+ characters).'
              : 'Access your saved wishlist, cart, and live order tracking history.'}
        </p>

        {(mode === 'login' || mode === 'register') && (
          <div className="mt-5 grid grid-cols-2 gap-1 rounded-lg bg-[#FAF5EC] border border-[#E5D7BF] p-1">
            <button
              type="button"
              onClick={() => { setMode('login'); setError(null); setInfo(null); }}
              className={`rounded py-2 text-xs font-semibold cursor-pointer ${
                mode === 'login' ? 'bg-[#7A1215] text-white' : 'text-[#453732]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => { setMode('register'); setError(null); setInfo(null); }}
              className={`rounded py-2 text-xs font-semibold cursor-pointer ${
                mode === 'register' ? 'bg-[#7A1215] text-white' : 'text-[#453732]'
              }`}
            >
              Create Account
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          {error && (
            <p className="rounded bg-[#FBF1F1] border border-[#7A1215]/30 px-3 py-2 text-xs text-[#7A1215]">
              {error}
            </p>
          )}
          {info && (
            <p className="rounded bg-emerald-50 border border-emerald-700/30 px-3 py-2 text-xs text-emerald-900">
              {info}
            </p>
          )}

          {mode === 'register' && (
            <>
              <div>
                <label className="block text-xs font-medium text-[#453732] mb-1">Full Name</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-md border border-[#E5D7BF] bg-white px-3 py-2 text-sm"
                  placeholder="Enter your name"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#453732] mb-1">Mobile Number</label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-md border border-[#E5D7BF] bg-white px-3 py-2 text-sm"
                  placeholder="+91 98XXXXXXXX"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-medium text-[#453732] mb-1">Email Address</label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-md border border-[#E5D7BF] bg-white px-3 py-2 text-sm"
              placeholder="you@example.com"
            />
          </div>

          {mode === 'reset' && (
            <div>
              <label className="block text-xs font-medium text-[#453732] mb-1">Reset Code</label>
              <input
                required
                value={resetCode}
                onChange={(e) => setResetCode(e.target.value.toUpperCase())}
                className="w-full rounded-md border border-[#E5D7BF] bg-white px-3 py-2 text-sm font-mono uppercase"
                placeholder="8-character code"
              />
            </div>
          )}

          {mode !== 'forgot' && (
            <div>
              <label className="block text-xs font-medium text-[#453732] mb-1">
                {mode === 'reset' ? 'New Password (min. 8 characters)' : mode === 'register' ? 'Password (min. 8 characters)' : 'Password'}
              </label>
              <div className="relative">
                <input
                  required
                  type={showPassword ? 'text' : 'password'}
                  minLength={mode === 'login' ? 1 : 8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-md border border-[#E5D7BF] bg-white px-3 py-2 pr-10 text-sm"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#6D5C55] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-md bg-[#7A1215] py-2.5 text-sm font-semibold text-[#FFF8EC] hover:bg-[#630E11] disabled:opacity-60 cursor-pointer"
          >
            {submitting
              ? 'Please wait...'
              : mode === 'login'
                ? 'Sign In'
                : mode === 'register'
                  ? 'Create Account'
                  : mode === 'forgot'
                    ? 'Send Reset Code'
                    : 'Set New Password'}
          </button>

          <div className="flex justify-between pt-1 text-xs">
            {mode === 'login' ? (
              <button type="button" onClick={() => { setMode('forgot'); setError(null); setInfo(null); }} className="text-[#7A1215] hover:underline cursor-pointer">
                Forgot password?
              </button>
            ) : (
              <button type="button" onClick={() => { setMode('login'); setError(null); setInfo(null); }} className="text-[#7A1215] hover:underline cursor-pointer">
                ← Back to sign in
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
