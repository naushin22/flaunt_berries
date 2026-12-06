import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LoaderCircle, Sparkles } from 'lucide-react';
import PasswordField from '@/components/PasswordField';
import { useAuth } from '@/contexts/AuthContext';
import { requireSupabase } from '@/lib/supabase';

const fieldClassName =
  'h-12 w-full rounded-xl border border-rose-200/70 bg-white/80 px-4 text-sm text-ink placeholder:text-ink/40 focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500/10';

export default function ResetPassword() {
  const navigate = useNavigate();
  const { isAuthenticated, isLoading } = useAuth();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isComplete, setIsComplete] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage('');
    if (password !== confirmPassword) {
      setErrorMessage('The passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    try {
      const { error } = await requireSupabase().auth.updateUser({ password });
      if (error) throw error;
      setIsComplete(true);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Could not update your password.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="relative flex min-h-[80vh] items-center justify-center overflow-hidden bg-gradient-to-br from-cream-100 via-rose-50/60 to-olive-100/40 px-6 py-20">
      <section className="w-full max-w-xl rounded-3xl border border-rose-200/60 bg-cream-50/90 p-7 shadow-2xl shadow-rose-900/10 backdrop-blur-sm sm:p-10">
        <div className="mb-7 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-100 to-amber-100 text-rose-700">
          <Sparkles className="h-6 w-6" />
        </div>
        <p className="eyebrow">Account recovery</p>
        <h1 className="font-display text-3xl text-ink sm:text-4xl">Choose a new password</h1>

        {isLoading ? (
          <p role="status" className="mt-6 flex items-center gap-2 text-sm text-ink/60">
            <LoaderCircle className="h-4 w-4 animate-spin" /> Checking your reset link…
          </p>
        ) : isComplete ? (
          <>
            <p role="status" className="mt-5 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              Your password has been updated.
            </p>
            <button
              type="button"
              onClick={() => navigate('/profile', { replace: true })}
              className="mt-6 h-12 w-full rounded-full bg-gradient-to-r from-rose-500 to-rose-600 px-6 text-sm font-medium text-white shadow-md shadow-rose-900/10 transition hover:from-rose-600 hover:to-rose-700"
            >
              Continue to your account
            </button>
          </>
        ) : !isAuthenticated ? (
          <>
            <p role="alert" className="mt-5 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
              This reset link is invalid or expired. Request a new one to continue.
            </p>
            <Link to="/forgot-password" className="mt-6 inline-flex font-medium text-rose-600 hover:underline">
              Request another reset link
            </Link>
          </>
        ) : (
          <>
            <p className="mt-3 text-sm leading-relaxed text-ink/60">Use at least 8 characters for your new password.</p>
            {errorMessage && <p role="alert" className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{errorMessage}</p>}
            <form onSubmit={handleSubmit} className="mt-7 space-y-5">
              <PasswordField
                label="New password"
                autoComplete="new-password"
                minLength={8}
                value={password}
                onChange={setPassword}
                className={fieldClassName}
              />
              <PasswordField
                label="Confirm new password"
                autoComplete="new-password"
                minLength={8}
                value={confirmPassword}
                onChange={setConfirmPassword}
                className={fieldClassName}
              />
              <button
                disabled={isSubmitting}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-rose-500 to-rose-600 px-6 text-sm font-medium text-white shadow-md shadow-rose-900/10 transition-all hover:from-rose-600 hover:to-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSubmitting && <LoaderCircle className="h-4 w-4 animate-spin" />}
                Update password
              </button>
            </form>
          </>
        )}
      </section>
    </main>
  );
}
