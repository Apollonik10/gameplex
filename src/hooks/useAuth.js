import { useState, useEffect } from 'react';
import { getSupabase } from '@/lib/supabase/client';

export function useAuth() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(getSupabase()));

  useEffect(() => {
    try {
      const supabase = getSupabase();
      if (!supabase) return;

      supabase.auth.getSession().then(({ data: { session } }) => {
        setUser(session?.user ?? null);
        setLoading(false);
      }).catch(() => {
        setLoading(false);
      });

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, session) => {
        setUser(session?.user ?? null);
      });

      return () => subscription.unsubscribe();
    } catch {
      // sem Supabase configurado: loading ja nasce false
    }
  }, []);

  return { user, loading };
}
