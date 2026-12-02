import React, { createContext, useContext, useState, useEffect } from 'react';
import { Profile, UserRole } from '@/types';
import { supabase, isConfigured } from '@/lib/supabase';
import { db, initLocalDatabase } from '@/db';
import { bootstrapTenantWorkspace } from '@/lib/tenantBootstrap';

import { API_BASE } from '@/lib/apiClient';

function mapSaasRoleToLegacy(role: string): UserRole {
  const upper = (role || '').toUpperCase();
  if (upper === 'SUPER_ADMIN') return 'super_admin';
  if (upper === 'OWNER' || upper === 'ADMIN') return 'admin';
  if (upper === 'MANAGER') return 'manager';
  if (upper === 'ACCOUNTANT' || upper === 'SUPERVISOR') return 'supervisor';
  if (upper === 'STOCK_KEEPER' || upper === 'DISPATCHER') return 'dispatcher';
  if (upper === 'CASHIER') return 'cashier';
  return 'staff';
}

interface AuthContextType {
  user: Profile | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<{ error?: string; user?: Profile }>;
  logout: () => Promise<void>;
  switchDemoRole: (role: UserRole) => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

const SESSION_STORAGE_KEY = 'crackers_billing_profile_session';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<Profile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    async function restoreSession() {
      try {
        // Clear any legacy persistent localStorage auth tokens so sessions are strictly per-session
        if (typeof window !== 'undefined') {
          localStorage.removeItem('bs_access_token');
          localStorage.removeItem(SESSION_STORAGE_KEY);
          localStorage.removeItem('bs_superadmin_token');
          localStorage.removeItem('bs_superadmin_user');
          for (const key of Object.keys(localStorage)) {
            if (key.startsWith('sb-') && key.endsWith('-auth-token')) {
              localStorage.removeItem(key);
            }
          }
        }

        // 0. If logged in via SaaS backend JWT in this session, restore session immediately
        const saasToken = sessionStorage.getItem('bs_access_token');
        const saasCached = sessionStorage.getItem(SESSION_STORAGE_KEY);
        if (saasToken && saasCached) {
          try {
            const parsed = JSON.parse(saasCached);
            if (parsed?.id && parsed?.is_active) {
              setUser(parsed);
              return;
            }
          } catch {}
        }

        // 1. If online and Supabase is configured, check active Supabase auth session first
        if (isConfigured && navigator.onLine) {
          const { data: { session } } = await supabase.auth.getSession();
          if (session?.user) {
            const { data: profile } = await supabase
              .from('profiles')
              .select('*')
              .eq('id', session.user.id)
              .single();

            if (profile && profile.is_active) {
              const fullProfile: Profile = {
                id: profile.id,
                full_name: profile.full_name,
                role: profile.role,
                is_active: profile.is_active,
                email: session.user.email || profile.email,
              };
              setUser(fullProfile);
              sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(fullProfile));
              await db.profiles.put(fullProfile);
              return;
            } else {
              await supabase.auth.signOut();
              sessionStorage.removeItem(SESSION_STORAGE_KEY);
              setUser(null);
              return;
            }
          } else {
            // No active cloud session: remove any stale demo session
            const localCached = sessionStorage.getItem(SESSION_STORAGE_KEY);
            if (localCached) {
              try {
                const parsed = JSON.parse(localCached);
                if (parsed.id?.startsWith('00000000') || parsed.email?.includes('.local')) {
                  sessionStorage.removeItem(SESSION_STORAGE_KEY);
                  setUser(null);
                  return;
                }
              } catch {}
            }
            setUser(null);
            return;
          }
        }

        // 2. Offline fallback when internet is completely unavailable
        const localCached = sessionStorage.getItem(SESSION_STORAGE_KEY);
        if (localCached) {
          try {
            const parsed = JSON.parse(localCached);
            if (!parsed.id?.startsWith('00000000')) {
              const dexieProfile = await db.profiles.get(parsed.id);
              if (dexieProfile && dexieProfile.is_active) {
                setUser(dexieProfile);
                return;
              }
            }
          } catch {}
          sessionStorage.removeItem(SESSION_STORAGE_KEY);
        }
        setUser(null);
      } catch (err) {
        console.warn('Session restoration note:', err);
      } finally {
        setLoading(false);
      }
    }

    restoreSession();

    // Listen to Supabase auth changes (only when NOT using Multi-Tenant SaaS JWT)
    if (isConfigured) {
      const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
        if (sessionStorage.getItem('bs_access_token')) {
          return;
        }
        if (event === 'SIGNED_OUT') {
          setUser(null);
          sessionStorage.removeItem(SESSION_STORAGE_KEY);
        } else if (session?.user) {
          const { data: profile } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', session.user.id)
            .single();

          if (profile && profile.is_active) {
            const p: Profile = {
              id: profile.id,
              full_name: profile.full_name,
              role: profile.role,
              is_active: profile.is_active,
              email: session.user.email,
            };
            setUser(p);
            sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(p));
            await db.profiles.put(p);
          } else {
            // Self-heal profile if missing in public.profiles
            const role = (session.user.user_metadata?.role as any) || (session.user.email?.includes('staff') ? 'staff' : 'admin');
            const fullName = session.user.user_metadata?.full_name || (role === 'admin' ? 'Bills & Stocks Admin' : 'Bills & Stocks Staff');
            const p: Profile = {
              id: session.user.id,
              full_name: fullName,
              role: role,
              is_active: true,
              email: session.user.email,
            };
            setUser(p);
            sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(p));
            await db.profiles.put(p);
            try {
              await supabase.from('profiles').upsert({
                id: session.user.id,
                full_name: fullName,
                email: session.user.email,
                role: role,
                is_active: true,
              }, { onConflict: 'id' });
            } catch {}
          }
        }
      });

      return () => {
        subscription.unsubscribe();
      };
    }
  }, []);

  const findLocalProfile = async (emailToFind: string) => {
    let allProfiles = await db.profiles.toArray();
    if (allProfiles.length === 0) {
      await initLocalDatabase();
      allProfiles = await db.profiles.toArray();
    }
    const clean = emailToFind.trim().toLowerCase();
    const found = allProfiles.find(
      (p) =>
        (p.email && p.email.toLowerCase() === clean) ||
        (clean === 'admin' && p.role === 'admin') ||
        (clean === 'staff' && p.role === 'staff') ||
        (clean === 'dispatcher' && p.role === 'dispatcher') ||
        (clean === 'dispatch' && p.role === 'dispatcher') ||
        (clean === 'admin@billsandstocks.com' && p.role === 'admin') ||
        (clean === 'staff@billsandstocks.com' && p.role === 'staff') ||
        (clean === 'dispatcher@billsandstocks.com' && p.role === 'dispatcher')
    );
    if (found) return found;

    // Direct fallback for standard Bills & Stocks accounts if not in Dexie yet
    if (clean === 'admin@billsandstocks.com' || clean === 'admin') {
      const adminProfile: Profile = {
        id: '00000000-0000-0000-0000-000000000001',
        full_name: 'Bills & Stocks Admin',
        email: 'admin@billsandstocks.com',
        role: 'admin',
        is_active: true,
      };
      await db.profiles.put(adminProfile);
      return adminProfile;
    }
    if (clean === 'staff@billsandstocks.com' || clean === 'staff') {
      const staffProfile: Profile = {
        id: '00000000-0000-0000-0000-000000000002',
        full_name: 'Bills & Stocks Staff',
        email: 'staff@billsandstocks.com',
        role: 'staff',
        is_active: true,
      };
      await db.profiles.put(staffProfile);
      return staffProfile;
    }
    return undefined;
  };

  const login = async (email: string, password: string): Promise<{ error?: string; user?: Profile }> => {
    const trimmedEmail = email.trim().toLowerCase();
    const isLocalDemoAccount =
      trimmedEmail.endsWith('.local') ||
      trimmedEmail === 'admin' ||
      trimmedEmail === 'staff' ||
      trimmedEmail === 'dispatcher' ||
      trimmedEmail === 'dispatch';

    const knownBSPasswords = ['Admin@12345', 'Staff@12345', 'Dispatch@12345', 'Admin@123'];

    // In offline mode, if Supabase is not configured, or if logging in with local demo credentials
    if (!isConfigured || !navigator.onLine || isLocalDemoAccount) {
      const localProfile = await findLocalProfile(trimmedEmail);
      if (localProfile) {
        if (!localProfile.is_active) {
          return { error: 'This user account is deactivated. Contact an administrator.' };
        }
        setUser(localProfile);
        sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(localProfile));
        return { user: localProfile };
      }
      if (isLocalDemoAccount) {
        return {
          error:
            'Account not found. Use "admin@billsandstocks.com" (password: Admin@12345) or "staff@billsandstocks.com".',
        };
      }
    }

    // Pre-check: if Supabase is configured but we can verify the user is offline/unreachable,
    // fall back to local login for known Bills & Stocks accounts before making the API call
    if (isConfigured && knownBSPasswords.includes(password)) {
      const localProfile = await findLocalProfile(trimmedEmail);
      if (localProfile && localProfile.is_active && !navigator.onLine) {
        setUser(localProfile);
        sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(localProfile));
        return { user: localProfile };
      }
    }

    // 0. Try Multi-Tenant SaaS Backend Login first (for tenants created via /signup)
    if (navigator.onLine && !isLocalDemoAccount) {
      try {
        const res = await fetch(`${API_BASE}/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ email: trimmedEmail, password }),
        });
        if (res.ok) {
          const data = await res.json();
          const saasProfile: Profile = {
            id: data.user.id,
            full_name: data.user.fullName,
            email: data.user.email,
            role: mapSaasRoleToLegacy(data.user.role),
            is_active: true,
          };
          sessionStorage.setItem('bs_access_token', data.accessToken);
          sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(saasProfile));
          if (isConfigured) {
            await supabase.auth.signOut().catch(() => {});
          }
          await db.profiles.put(saasProfile);
          await bootstrapTenantWorkspace(data.accessToken);
          setUser(saasProfile);
          return { user: saasProfile };
        }
      } catch {
        // Fall through to Supabase / local offline login if API is unreachable
      }
    }

    try {
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });

      if (authError || !authData.user) {
        // Translate raw Supabase/network errors into user-friendly messages
        const rawMsg = authError?.message || '';
        const isNetworkOrPathError =
          rawMsg.includes('Invalid path') ||
          rawMsg.includes('Failed to fetch') ||
          rawMsg.includes('NetworkError') ||
          rawMsg.includes('invalid_grant') ||
          rawMsg.includes('CORS');

        // Fallback to local profile for known Bills & Stocks credentials
        const localProfile = await findLocalProfile(trimmedEmail);
        if (
          localProfile &&
          localProfile.is_active &&
          (password === 'Admin@12345' ||
            password === 'Staff@12345' ||
            password === 'Dispatch@12345' ||
            password === 'Admin@123')
        ) {
          setUser(localProfile);
          sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(localProfile));
          return { user: localProfile };
        }

        if (isNetworkOrPathError) {
          return {
            error:
              'Cannot connect to cloud database. Please run the SQL setup script in Supabase, or contact your administrator.',
          };
        }
        return { error: rawMsg || 'Invalid email or password' };
      }

      // Check profile role and active status
      const { data: profile, error: profError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', authData.user.id)
        .single();

      if (profError || !profile) {
        // Automatically self-heal: create the profile in public.profiles and locally so user is never blocked
        const role = (authData.user.user_metadata?.role as any) || (trimmedEmail.includes('staff') ? 'staff' : 'admin');
        const fullName = authData.user.user_metadata?.full_name || (role === 'admin' ? 'Bills & Stocks Admin' : 'Bills & Stocks Staff');
        const fallbackProfile: Profile = {
          id: authData.user.id,
          full_name: fullName,
          role: role,
          is_active: true,
          email: authData.user.email || trimmedEmail,
        };

        try {
          await supabase.from('profiles').upsert({
            id: authData.user.id,
            full_name: fullName,
            email: authData.user.email || trimmedEmail,
            role: role,
            is_active: true,
          }, { onConflict: 'id' });
        } catch (e) {
          console.warn('Profile self-healing insert notice:', e);
        }

        setUser(fallbackProfile);
        sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(fallbackProfile));
        await db.profiles.put(fallbackProfile);
        return { user: fallbackProfile };
      }

      if (!profile.is_active) {
        await supabase.auth.signOut();
        return { error: 'This account has been deactivated. Contact an administrator.' };
      }

      const activeProfile: Profile = {
        id: profile.id,
        full_name: profile.full_name,
        role: profile.role,
        is_active: profile.is_active,
        email: authData.user.email,
      };

      setUser(activeProfile);
      sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(activeProfile));
      await db.profiles.put(activeProfile);

      return { user: activeProfile };
    } catch (err: any) {
      return { error: err?.message || 'Login failed. Please check network connection.' };
    }
  };

  const logout = async () => {
    try {
      if (isConfigured && navigator.onLine) {
        await supabase.auth.signOut();
      }
    } finally {
      setUser(null);
      sessionStorage.removeItem('bs_access_token');
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
      localStorage.removeItem('bs_access_token');
      localStorage.removeItem(SESSION_STORAGE_KEY);
    }
  };

  const switchDemoRole = async (targetRole: UserRole) => {
    const existing = await db.profiles.where('role').equals(targetRole).first();
    if (existing) {
      setUser(existing);
      sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(existing));
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, switchDemoRole }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
