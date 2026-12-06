import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { LoaderCircle, Mail, Sparkles } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { requireSupabase } from '@/lib/supabase';

const fieldClassName =
  'h-12 w-full rounded-xl border border-rose-200/70 bg-white/80 px-4 text-sm text-ink placeholder:text-ink/40 focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500/10';

export default function ForgotPassword() {
  const { isConfigured } = useAuth();
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage('');
    setErrorMessage('');
    setIsSubmitting(true);

    try {
      const { error } = await requireSupabase().auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
      setMessage('If an account exists for that email, a password reset link is on its way.');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Could not send a password reset link.');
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
        <h1 className="font-display text-3xl text-ink sm:text-4xl">Forgot your password?</h1>
        <p className="mt-3 text-sm leading-relaxed text-ink/60">
          Enter your account email and we’ll send you a secure link to choose a new password.
        </p>

        {!isConfigured && (
          <p role="alert" className="mt-5 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
            Password recovery is unavailable because Supabase is not configured.
          </p>
        )}
        {message && <p role="status" className="mt-5 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{message}</p>}
        {errorMessage && <p role="alert" className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{errorMessage}</p>}

        <form onSubmit={handleSubmit} className="mt-7 space-y-5">
          <label className="block space-y-2 text-sm font-medium text-ink">
            Email address
            <input
              required
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className={fieldClassName}
            />
          </label>
          <button
            disabled={!isConfigured || isSubmitting}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-rose-500 to-rose-600 px-6 text-sm font-medium text-white shadow-md shadow-rose-900/10 transition-all hover:from-rose-600 hover:to-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
            Send reset link
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-ink/60">
          Remembered it? <Link to="/login" className="font-medium text-rose-600 hover:underline">Back to sign in</Link>
        </p>
      </section>
    </main>
  );
}
