/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { supabase } from '../lib/supabaseClient.js';

const AuthContext = createContext(null);

const INACTIVITY_LIMIT_MS = 2 * 60 * 60 * 1000; // 2 horas
const ACTIVITY_STORAGE_KEY = 'celotex:last-activity-at';
const ACTIVITY_EVENTS = ['pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll'];

function readLastActivity() {
  const raw = window.localStorage.getItem(ACTIVITY_STORAGE_KEY);
  const ts = raw ? Number(raw) : 0;
  return Number.isFinite(ts) ? ts : 0;
}

function touchLastActivity() {
  window.localStorage.setItem(ACTIVITY_STORAGE_KEY, String(Date.now()));
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const hasInitialized = useRef(false);

  useEffect(() => {
    let isMounted = true;

    async function load() {
      if (!hasInitialized.current) {
        setIsLoading(true);
      }
      setError(null);
      try {
        const { data, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) throw sessionError;

        let currentSession = data.session ?? null;

        if (currentSession && Date.now() - readLastActivity() > INACTIVITY_LIMIT_MS) {
          await supabase.auth.signOut();
          currentSession = null;
          toast.info('Sessão expirada por inatividade. Faça login novamente.');
        }

        setSession(currentSession);

        if (!currentSession) {
          setProfile(null);
          return;
        }

        const userId = currentSession.user.id;

        // Perfis inativos não são retornados pelas policies; neste caso
        // trataremos como "sem perfil válido" na camada de apresentação.
        const { data: profiles, error: profileError } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', userId)
          .maybeSingle();

        if (profileError && profileError.code !== 'PGRST116') {
          throw profileError;
        }

        setProfile(profiles ?? null);

        // Atualiza last_login_at somente para usuários ativos.
        if (profiles?.is_active) {
          await supabase.rpc('touch_last_login');
        }
      } catch (e) {
        if (!isMounted) return;
        setError(e);
        setSession(null);
        setProfile(null);
      } finally {
        if (isMounted) {
          setIsLoading(false);
          hasInitialized.current = true;
        }
      }
    }

    load();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      load();
    });

    let lastTouch = 0;
    const handleActivity = () => {
      if (!hasInitialized.current) return;
      const now = Date.now();
      if (now - lastTouch < 30 * 1000) return;
      lastTouch = now;
      touchLastActivity();
    };

    ACTIVITY_EVENTS.forEach((eventName) =>
      window.addEventListener(eventName, handleActivity, { passive: true }),
    );

    const inactivityTimer = window.setInterval(() => {
      supabase.auth.getSession().then(({ data }) => {
        if (!data.session) return;
        if (Date.now() - readLastActivity() > INACTIVITY_LIMIT_MS) {
          supabase.auth.signOut().then(() => {
            toast.info('Sessão expirada por inatividade. Faça login novamente.');
          });
        }
      });
    }, 60 * 1000);

    return () => {
      isMounted = false;
      subscription.unsubscribe();
      ACTIVITY_EVENTS.forEach((eventName) =>
        window.removeEventListener(eventName, handleActivity),
      );
      window.clearInterval(inactivityTimer);
    };
  }, []);

  const signIn = async ({ email, password }) => {
    setIsLoading(true);
    setError(null);
    try {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({ email, password });
      if (signInError) throw signInError;
      touchLastActivity();
      setSession(data.session ?? null);
      return { success: true };
    } catch (e) {
      setError(e);
      return { success: false, error: e };
    } finally {
      setIsLoading(false);
    }
  };

  const signOut = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const { error: signOutError } = await supabase.auth.signOut();
      if (signOutError) throw signOutError;
      setSession(null);
      setProfile(null);
    } catch (e) {
      setError(e);
    } finally {
      setIsLoading(false);
    }
  };

  const value = useMemo(
    () => ({
      session,
      profile,
      isLoading,
      error,
      isAuthenticated: Boolean(session),
      hasValidProfile: Boolean(profile?.is_active),
      role: profile?.role ?? null,
      unitId: profile?.unit_id ?? null,
      isMaster: profile?.role === 'master',
      isEditor: profile?.role === 'editor',
      isViewer: profile?.role === 'viewer',
      signIn,
      signOut,
    }),
    [session, profile, isLoading, error],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth deve ser usado dentro de AuthProvider');
  }
  return ctx;
}
