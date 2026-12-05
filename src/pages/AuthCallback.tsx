import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { LoaderCircle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { getAuthReturnPath } from '@/lib/authReturnPath';

export default function AuthCallback() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const returnTo = getAuthReturnPath(
    searchParams.get('returnTo') ?? window.sessionStorage.getItem('flaunt-auth-return-to'),
  );
  const { session, isLoading } = useAuth();

  useEffect(() => {
    if (isLoading) return;
    window.sessionStorage.removeItem('flaunt-auth-return-to');
    const loginPath = returnTo === '/profile'
      ? '/login?oauth=failed'
      : `/login?oauth=failed&returnTo=${encodeURIComponent(returnTo)}`;
    navigate(session ? returnTo : loginPath, { replace: true });
  }, [isLoading, navigate, returnTo, session]);

  return (
    <main className="flex min-h-[70vh] items-center justify-center px-6 text-center">
      <div>
        <LoaderCircle className="mx-auto h-8 w-8 animate-spin text-rose-500" />
        <p className="mt-4 text-sm text-ink/60">Completing sign-in…</p>
      </div>
    </main>
  );
}
