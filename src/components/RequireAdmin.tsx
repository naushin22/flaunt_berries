import { Link, Navigate, useLocation } from 'react-router-dom';
import { LoaderCircle, ShieldAlert } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { ADMIN_EMAIL, isAdminEmail } from '@/lib/adminAccess';

export default function RequireAdmin({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const { isLoading, isConfigured, isAuthenticated, user } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream-100">
        <LoaderCircle className="h-8 w-8 animate-spin text-rose-500" />
      </div>
    );
  }

  if (!isConfigured || !isAuthenticated) {
    return <Navigate to="/login?returnTo=%2Fadmin" state={{ from: location }} replace />;
  }

  if (!isAdminEmail(user?.email)) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-cream-100 px-6 py-16 text-ink">
        <section className="max-w-lg rounded-3xl border border-rose-200 bg-white p-8 text-center shadow-xl shadow-rose-900/5">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <p className="eyebrow mt-5">Restricted area</p>
          <h1 className="mt-2 font-display text-3xl">Admin access required</h1>
          <p className="mt-3 text-sm leading-relaxed text-ink/60">
            Only {ADMIN_EMAIL} can access the admin workspace. Sign in with that account to continue.
          </p>
          <Link to="/" className="mt-6 inline-flex rounded-full bg-rose-500 px-6 py-3 text-sm font-medium text-white hover:bg-rose-600">
            Return to the website
          </Link>
        </section>
      </main>
    );
  }

  return children;
}
