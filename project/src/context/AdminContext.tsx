import {
  createContext,
  useContext,
  useEffect,
  useState,
  useMemo,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

type AdminContextValue = {
  user: User | null;
  session: Session | null;
  isAdmin: boolean;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const AdminContext = createContext<AdminContextValue | null>(null);

export function AdminProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    let requestId = 0;

    const establishSession = async (newSession: Session | null) => {
      const currentRequest = ++requestId;
      if (!active) return;
      setSession(newSession);

      if (!newSession) {
        setIsAdmin(false);
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const { data, error } = await supabase.rpc('is_admin');
        if (!active || currentRequest !== requestId) return;
        setIsAdmin(!error && data === true);
      } catch {
        if (active && currentRequest === requestId) setIsAdmin(false);
      } finally {
        if (active && currentRequest === requestId) setLoading(false);
      }
    };

    supabase.auth.getSession().then(({ data }) => establishSession(data.session));

    const { data: sub } = supabase.auth.onAuthStateChange((_event, newSession) => {
      void establishSession(newSession);
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const value = useMemo<AdminContextValue>(
    () => ({
      user: session?.user ?? null,
      session,
      isAdmin,
      loading,
      signIn: async (email, password) => {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
      },
      signOut: async () => {
        await supabase.auth.signOut();
        setSession(null);
        setIsAdmin(false);
        setLoading(false);
      },
    }),
    [session, isAdmin, loading]
  );

  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error('useAdmin must be used within AdminProvider');
  return ctx;
}
