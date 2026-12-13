import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import type { Profile } from './financeTypes';
import {
  ensureUserSetup,
  resolveAvatarUrl,
  signOutUser,
} from './authService';
import { isSupabaseConfigured, supabase } from './supabaseClient';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  avatarDisplayUrl: string | null;
  loading: boolean;
  isPasswordRecovery: boolean;
  clearPasswordRecovery: () => void;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [avatarDisplayUrl, setAvatarDisplayUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    return params.get('mode') === 'reset-password' || window.location.hash.includes('type=recovery');
  });

  const loadUserProfile = useCallback(async (currentUser: User | null) => {
    if (!currentUser || !isSupabaseConfigured) {
      setProfile(null);
      setAvatarDisplayUrl(null);
      return;
    }
    try {
      const prof = await ensureUserSetup(currentUser);
      setProfile(prof);
      const resolved = await resolveAvatarUrl(prof?.avatar_url);
      setAvatarDisplayUrl(resolved);
    } catch {
      setProfile({
        id: currentUser.id,
        nome:
          (currentUser.user_metadata?.nome as string) ||
          currentUser.email?.split('@')[0] ||
          'Utilizador',
        email: currentUser.email || '',
        avatar_url: null,
        moeda_preferida: (currentUser.user_metadata?.moeda_preferida as string) || 'AOA',
        created_at: currentUser.created_at,
        updated_at: currentUser.created_at,
      });
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    let isMounted = true;

    supabase.auth.getSession().then(async ({ data: { session: initialSession } }) => {
      if (!isMounted) return;
      setSession(initialSession);
      await loadUserProfile(initialSession?.user ?? null);
      if (isMounted) setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, newSession) => {
      if (!isMounted) return;
      setSession(newSession);

      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true);
      }

      if (event === 'SIGNED_OUT') {
        setProfile(null);
        setAvatarDisplayUrl(null);
        setIsPasswordRecovery(false);
      } else if (newSession?.user) {
        await loadUserProfile(newSession.user);
      }

      setLoading(false);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [loadUserProfile]);

  const refreshProfile = useCallback(async () => {
    if (session?.user) {
      await loadUserProfile(session.user);
    }
  }, [session, loadUserProfile]);

  const signOut = useCallback(async () => {
    await signOutUser();
    setSession(null);
    setProfile(null);
    setAvatarDisplayUrl(null);
  }, []);

  const clearPasswordRecovery = useCallback(() => {
    setIsPasswordRecovery(false);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        profile,
        avatarDisplayUrl,
        loading,
        isPasswordRecovery,
        clearPasswordRecovery,
        refreshProfile,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth deve ser utilizado dentro de AuthProvider.');
  }
  return ctx;
}
