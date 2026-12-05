import { useCallback, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { AuthContext } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const client = supabase;
    if (!client) {
      setIsLoading(false);
      return;
    }

    let mounted = true;
    const applySession = (nextSession: Session | null) => {
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      setIsLoading(false);
    };

    const { data: authListener } = client.auth.onAuthStateChange((event, nextSession) => {
      applySession(nextSession);

      if (event === 'SIGNED_IN' && nextSession) {
        window.setTimeout(() => {
          void client.functions.invoke('auth-login-notification').then(({ error }) => {
            if (error) {
              console.error('Could not send the sign-in notification.', error);
            }
          }).catch((error: unknown) => {
            console.error('Could not contact the sign-in notification service.', error);
          });
        }, 0);
      }
    });

    void client.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;
      if (error) {
        setIsLoading(false);
        return;
      }
      applySession(data.session);
    });

    return () => {
      mounted = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  const signOut = useCallback(async () => {
    if (!supabase) throw new Error('Authentication is not configured.');
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        isLoading,
        isConfigured: Boolean(supabase),
        isAuthenticated: Boolean(user && session),
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
