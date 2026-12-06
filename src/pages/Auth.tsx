import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Chrome, LoaderCircle, Sparkles, X } from 'lucide-react';
import PasswordField from '@/components/PasswordField';
import { useAuth } from '@/contexts/AuthContext';
import { requireSupabase } from '@/lib/supabase';
import { getAuthReturnPath } from '@/lib/authReturnPath';

const fieldClassName =
  'h-12 w-full rounded-xl border border-rose-200/70 bg-white/80 px-4 text-sm text-ink placeholder:text-ink/40 focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500/10';

export default function AuthPage() {
  const isSignup = useLocation().pathname === '/signup';
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const returnTo = getAuthReturnPath(searchParams.get('returnTo'));
  const { isAuthenticated, isConfigured } = useAuth();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleSubmitting, setIsGoogleSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (!isAuthenticated) return;
    navigate(returnTo, { replace: true });
  }, [isAuthenticated, navigate, returnTo]);

  const handleCredentialsSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage('');
    setIsSubmitting(true);

    try {
      const client = requireSupabase();
      if (isSignup) {
        const { data, error } = await client.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              first_name: firstName.trim(),
              last_name: lastName.trim(),
              phone: phone.trim(),
            },
          },
        });
        if (error) throw error;
        if (!data.session) {
          setErrorMessage(
            'Email confirmation is still enabled in Supabase. Turn off “Confirm email” in Authentication settings, then retry. If this account was created, delete it from Supabase Users before signing up again.',
          );
        }
      } else {
        const { error } = await client.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Authentication failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMessage('');
    setIsGoogleSubmitting(true);

    try {
      if (returnTo !== '/profile') {
        window.sessionStorage.setItem('flaunt-auth-return-to', returnTo);
      } else {
        window.sessionStorage.removeItem('flaunt-auth-return-to');
      }
      const { error } = await requireSupabase().auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (error) throw error;
    } catch (error) {
      window.sessionStorage.removeItem('flaunt-auth-return-to');
      setErrorMessage(error instanceof Error ? error.message : 'Google sign-in could not be started.');
    } finally {
      setIsGoogleSubmitting(false);
    }
  };

  const callbackError = searchParams.get('oauth') === 'failed'
    ? 'Google sign-in was not completed. Please try again.'
    : '';
  const accountSwitchPath = `${isSignup ? '/login' : '/signup'}${returnTo === '/profile' ? '' : `?returnTo=${encodeURIComponent(returnTo)}`}`;

  return (
    <main className="relative flex min-h-[80vh] items-center justify-center overflow-hidden bg-gradient-to-br from-cream-100 via-rose-50/60 to-olive-100/40 px-6 py-20">
      <div className="pointer-events-none absolute -left-24 top-12 h-80 w-80 rounded-full bg-rose-300/30 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 bottom-8 h-80 w-80 rounded-full bg-olive-300/30 blur-3xl" />
      <section className="relative w-full max-w-xl rounded-3xl border border-rose-200/60 bg-cream-50/90 p-7 shadow-2xl shadow-rose-900/10 backdrop-blur-sm sm:p-10">
        <button
          type="button"
          onClick={() => navigate('/', { replace: true })}
          aria-label="Close sign-in"
          className="absolute right-5 top-5 flex h-10 w-10 items-center justify-center rounded-full border border-rose-200/70 bg-white/80 text-ink transition-colors hover:bg-rose-100"
        >
          <X className="h-5 w-5" />
        </button>
        <div className="mb-7 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-100 to-amber-100 text-rose-700">
          <Sparkles className="h-6 w-6" />
        </div>
        <p className="eyebrow">{isSignup ? 'Create your account' : 'Welcome back'}</p>
        <h1 className="font-display text-3xl text-ink sm:text-4xl">
          {isSignup ? 'Join Flaunt Berries' : 'Sign in to your account'}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink/60">
          {isSignup
            ? 'Create one account for fashion, health and healing.'
            : 'Sign in with your email and password, or continue with Google.'}
        </p>

        {!isConfigured && (
          <div role="alert" className="mt-6 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
            Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> to your local <code>.env</code> file to enable accounts.
          </div>
        )}
        {(errorMessage || callbackError) && (
          <p role="alert" className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{errorMessage || callbackError}</p>
        )}
        <button
          type="button"
          disabled={!isConfigured || isGoogleSubmitting || isSubmitting}
          onClick={() => void handleGoogleSignIn()}
          className="mt-7 flex h-12 w-full items-center justify-center gap-3 rounded-full border border-rose-200/70 bg-white/80 px-6 text-sm font-medium text-ink transition-colors hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isGoogleSubmitting ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Chrome className="h-4 w-4" />}
          Continue with Google
        </button>
        <div className="my-6 flex items-center gap-4 text-xs text-ink/40">
          <span className="h-px flex-1 bg-ink/10" />
          or continue with email
          <span className="h-px flex-1 bg-ink/10" />
        </div>

        <form onSubmit={handleCredentialsSubmit} className="space-y-4">
          {isSignup && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-2 text-sm font-medium text-ink">
                  First name
                  <input required autoComplete="given-name" value={firstName} onChange={(event) => setFirstName(event.target.value)} className={fieldClassName} />
                </label>
                <label className="space-y-2 text-sm font-medium text-ink">
                  Last name
                  <input required autoComplete="family-name" value={lastName} onChange={(event) => setLastName(event.target.value)} className={fieldClassName} />
                </label>
              </div>
              <label className="block space-y-2 text-sm font-medium text-ink">
                Phone number
                <input required type="tel" autoComplete="tel" placeholder="+91 98765 43210" value={phone} onChange={(event) => setPhone(event.target.value)} className={fieldClassName} />
              </label>
            </>
          )}
          <label className="block space-y-2 text-sm font-medium text-ink">
            Email address
            <input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className={fieldClassName} />
          </label>
          <PasswordField
            label="Password"
            autoComplete={isSignup ? 'new-password' : 'current-password'}
            minLength={8}
            value={password}
            onChange={setPassword}
            className={fieldClassName}
            helperText={isSignup ? 'Use at least 8 characters.' : undefined}
          />
          {!isSignup && (
            <p className="-mt-2 text-right text-sm">
              <Link to="/forgot-password" className="font-medium text-rose-600 hover:underline">
                Forgot password?
              </Link>
            </p>
          )}
          <button disabled={!isConfigured || isSubmitting || isGoogleSubmitting} className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-rose-500 to-rose-600 px-6 text-sm font-medium text-white shadow-md shadow-rose-900/10 transition-all hover:from-rose-600 hover:to-rose-700 disabled:cursor-not-allowed disabled:opacity-50">
            {isSubmitting ? <LoaderCircle className="h-4 w-4 animate-spin" /> : null}
            {isSignup ? 'Create account' : 'Sign in'}
            {!isSubmitting && <ArrowRight className="h-4 w-4" />}
          </button>
          <p className="text-center text-sm text-ink/60">
            {isSignup ? 'Already have an account?' : 'New to Flaunt Berries?'}{' '}
            <Link to={accountSwitchPath} className="font-medium text-rose-600 hover:underline">
              {isSignup ? 'Sign in' : 'Create an account'}
            </Link>
          </p>
        </form>
      </section>
    </main>
  );
}
