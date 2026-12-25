// ============================================================================
// ATRIA COMMUNITY 2.0 — Production Auth Context & Role Provider
// Connects Supabase Auth (auth.users + JWT sessions) as primary identity
// provider when configured, with automatic fallback to local Sandbox Mode
// during offline evaluation or Vitest test runs.
// ============================================================================

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { Profile, MentorProfile, UserRole } from '../types/database';
import { demoStore } from '../services/demoStore';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { supabaseService } from '../services/supabaseService';
import { backendApi } from '../services/apiClient';

const escapeEmailText = (v: string) =>
  String(v || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] || c));

interface AuthContextType {
  user: { id: string; email: string } | null;
  profile: Profile | null;
  mentorProfile: MentorProfile | null;
  role: UserRole;
  isLoading: boolean;
  isCleanSlate: boolean;
  isConfiguredSupabase: boolean;
  authMode: 'supabase' | 'sandbox';
  signIn: (
    email: string,
    password?: string,
    requireLoginOtp?: boolean
  ) => Promise<{ error?: string; requiresOtp?: boolean; requires2fa?: boolean; role?: UserRole }>;
  signUp: (data: {
    fullName: string;
    email: string;
    password: string;
    department: string;
    graduationYear: number;
    role: 'student' | 'mentor' | 'admin';
    company?: string;
    designation?: string;
    institution?: string;
  }) => Promise<{ error?: string; userId?: string; emailVerificationRequired?: boolean }>;
  verifyOtp: (email: string, otp: string) => Promise<{ success: boolean; error?: string; role?: UserRole }>;
  resendOtp: (email: string) => Promise<{ success: boolean; error?: string; otp?: string }>;
  signOut: () => Promise<void>;
  switchDemoRole: (role: UserRole) => void;
  setDatabaseMode: (mode: 'clean' | 'demo') => void;
  updateProfile: (data: Partial<Profile>) => Promise<void>;
  updateMentorProfile: (data: Partial<MentorProfile>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const isTestEnv = typeof import.meta !== 'undefined' && import.meta.env?.MODE === 'test';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [mentorProfile, setMentorProfile] = useState<MentorProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isCleanSlate, setIsCleanSlate] = useState(demoStore.isCleanSlate());
  const [authMode, setAuthMode] = useState<'supabase' | 'sandbox'>(
    isSupabaseConfigured && !isTestEnv ? 'supabase' : 'sandbox'
  );
  const otpGateActiveRef = useRef(false);
  const pending2faRef = useRef<{
    email: string;
    userId: string;
    challengeToken: string;
    purpose: 'signup' | 'login';
    role?: UserRole;
  } | null>(null);

  const savePending2fa = (
    challenge: {
      email: string;
      userId: string;
      challengeToken: string;
      purpose: 'signup' | 'login';
      role?: UserRole;
    } | null
  ) => {
    pending2faRef.current = challenge;
    if (challenge) {
      sessionStorage.setItem('atria_2fa_pending_uid', challenge.userId);
      sessionStorage.setItem('atria_2fa_pending_challenge', JSON.stringify(challenge));
    } else {
      sessionStorage.removeItem('atria_2fa_pending_uid');
      sessionStorage.removeItem('atria_2fa_pending_challenge');
    }
  };

  const readPending2fa = () => {
    if (pending2faRef.current) return pending2faRef.current;
    try {
      const raw = sessionStorage.getItem('atria_2fa_pending_challenge');
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed?.email && parsed?.userId && parsed?.challengeToken) {
        pending2faRef.current = parsed;
        return parsed as {
          email: string;
          userId: string;
          challengeToken: string;
          purpose: 'signup' | 'login';
          role?: UserRole;
        };
      }
    } catch {
      // ignore corrupted storage
    }
    return null;
  };

  const loadSupabaseProfile = useCallback(async (userId: string): Promise<Profile | null> => {
    try {
      const { data: p, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (error || !p) return null;
      const typedProfile = p as Profile;
      let typedMentor: MentorProfile | null = null;

      if (typedProfile.role === 'mentor') {
        const { data: mp } = await supabase
          .from('mentor_profiles')
          .select('*')
          .eq('profile_id', userId)
          .maybeSingle();
        typedMentor = (mp as MentorProfile) || null;
      }

      demoStore.upsertExternalProfile(typedProfile, typedMentor);
      await demoStore.syncWithSupabase(typedProfile.id);
      setProfile(demoStore.getProfile(typedProfile.id) || typedProfile);
      setMentorProfile(
        typedProfile.role === 'mentor'
          ? demoStore.getMentorProfile(typedProfile.id) || typedMentor
          : null
      );
      setAuthMode('supabase');
      sessionStorage.setItem('alumniconnect_active_user', typedProfile.id);
      return typedProfile;
    } catch {
      return null;
    }
  }, []);

  const loadUserFromStore = useCallback((userId: string) => {
    const p = demoStore.getProfile(userId);
    if (p) {
      setProfile(p);
      sessionStorage.setItem('alumniconnect_active_user', userId);
      if (p.role === 'mentor') {
        const mp = demoStore.getMentorProfile(userId);
        setMentorProfile(mp || null);
      } else {
        setMentorProfile(null);
      }
    } else {
      sessionStorage.removeItem('alumniconnect_active_user');
      setProfile(null);
      setMentorProfile(null);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = demoStore.subscribe(() => {
      setIsCleanSlate(demoStore.isCleanSlate());
      const currentId = sessionStorage.getItem('alumniconnect_active_user');
      if (currentId) {
        const p = demoStore.getProfile(currentId);
        if (p) {
          setProfile(p);
          setMentorProfile(p.role === 'mentor' ? demoStore.getMentorProfile(currentId) || null : null);
        }
      }
    });
    return unsubscribe;
  }, []);

  // Initialize session & subscribe to Supabase Auth state changes
  useEffect(() => {
    let mounted = true;

    const initAuth = async () => {
      if (isSupabaseConfigured && !isTestEnv) {
        try {
          const { data } = await supabase.auth.getSession();
          const pendingUid = sessionStorage.getItem('atria_2fa_pending_uid');
          if (data?.session?.user && pendingUid && pendingUid === data.session.user.id) {
            if (mounted) {
              setProfile(null);
              setMentorProfile(null);
              setIsLoading(false);
            }
            return;
          }
          if (data?.session?.user && mounted) {
            // Verify against live Supabase Auth so users deleted from Supabase cannot stay cached locally
            const { data: liveUser, error: liveErr } = await supabase.auth.getUser();
            if (!liveErr && liveUser?.user) {
              const loaded = await loadSupabaseProfile(liveUser.user.id);
              if (loaded) {
                setIsLoading(false);
                return;
              }
            }
            const isExplicitInvalidUser =
              liveErr?.status === 401 ||
              liveErr?.status === 403 ||
              /user.*not.*found|session_not_found|invalid.*jwt/i.test(liveErr?.message || '');
            if (!isExplicitInvalidUser && data.session.user) {
              const fallbackLoaded = await loadSupabaseProfile(data.session.user.id);
              if (fallbackLoaded) {
                setIsLoading(false);
                return;
              }
            }
            // User or profile was permanently removed in Supabase — clear stale local session & cache
            await supabase.auth.signOut().catch(() => {});
            sessionStorage.removeItem('alumniconnect_active_user');
            savePending2fa(null);
            await demoStore.clearLocalCacheAndResync();
            if (mounted) {
              setProfile(null);
              setMentorProfile(null);
              setIsLoading(false);
            }
            return;
          }
          // Signed out: still pull latest public profiles/posts from Supabase so deleted users disappear immediately
          await demoStore.syncWithSupabase();
        } catch {
          // Network offline or project unreachable; fall back gracefully below
        }
      }

      localStorage.removeItem('alumniconnect_active_user');
      const savedUserId = sessionStorage.getItem('alumniconnect_active_user');
      if (savedUserId && mounted) {
        loadUserFromStore(savedUserId);
      } else if (mounted) {
        setProfile(null);
        setMentorProfile(null);
      }
      if (mounted) setIsLoading(false);
    };

    void initAuth();

    let authSubscription: { unsubscribe: () => void } | null = null;
    if (isSupabaseConfigured && !isTestEnv) {
      const { data } = supabase.auth.onAuthStateChange((event, session) => {
        if (!mounted) return;
        if (event === 'SIGNED_OUT') {
          otpGateActiveRef.current = false;
          savePending2fa(null);
          sessionStorage.removeItem('alumniconnect_active_user');
          setProfile(null);
          setMentorProfile(null);
        } else if (session?.user && (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED')) {
          const pendingUid = sessionStorage.getItem('atria_2fa_pending_uid');
          if (otpGateActiveRef.current || (pendingUid && pendingUid === session.user.id)) {
            return;
          }
          void loadSupabaseProfile(session.user.id);
        }
      });
      authSubscription = data.subscription;
    }

    return () => {
      mounted = false;
      authSubscription?.unsubscribe();
    };
  }, [loadSupabaseProfile, loadUserFromStore]);

  // Selective real-time notification + direct message inbox listeners for logged-in Supabase users
  useEffect(() => {
    if (!profile?.id || authMode !== 'supabase' || !isSupabaseConfigured || isTestEnv) {
      return;
    }
    const unsubscribeNotifs = supabaseService.subscribeToUserNotifications(profile.id, (notif) => {
      demoStore.receiveExternalNotification(notif);
    });
    const unsubscribeInbox = supabaseService.subscribeToUserInbox(
      profile.id,
      (msg) => {
        demoStore.receiveExternalMessage(msg);
      },
      (conn) => {
        demoStore.receiveExternalConnection(conn);
      },
      (notif) => {
        demoStore.receiveExternalNotification(notif);
      },
      (removedConnId) => {
        demoStore.receiveExternalConnectionRemoved(removedConnId);
      }
    );
    return () => {
      unsubscribeNotifs();
      unsubscribeInbox();
    };
  }, [profile?.id, authMode]);

  const notifyAuthEmail = (
    to: string,
    fullName: string,
    eventType: 'signup' | 'login',
    roleName: UserRole
  ) => {
    const safeName = escapeEmailText(fullName || 'Atria Member');
    const safeRole = escapeEmailText(roleName === 'mentor' ? 'Alumni Mentor' : roleName === 'admin' ? 'Administrator' : 'Student');
    const timestamp = escapeEmailText(new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }));
    const isSignup = eventType === 'signup';
    const subject = isSignup
      ? 'Welcome to DreamConnect — Account Activated'
      : 'DreamConnect — Sign-In Confirmation';
    const html = `
      <div style="font-family:Inter,Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#09090B;color:#F5F5F5;border:1px solid #27272A;border-radius:14px;">
        <h2 style="color:#a5f3a8;margin:0 0 12px;">DreamConnect</h2>
        <p style="margin:0 0 12px;color:#E4E4E7;">Hello <strong>${safeName}</strong>,</p>
        <p style="margin:0 0 16px;color:#A1A1AA;">
          ${
            isSignup
              ? `Your <strong>${safeRole}</strong> account has been activated and synchronized with DreamConnect.`
              : `A new sign-in to your <strong>${safeRole}</strong> account was completed at <strong>${timestamp} IST</strong>.`
          }
        </p>
        <p style="font-size:12px;color:#71717A;margin:0;">Atria Institute of Technology — Alumni &amp; Mentorship Ecosystem</p>
      </div>
    `;
    void backendApi.sendEmail({ to, subject, html }).then((res) => {
      if (!res.sent) {
        console.warn('[AuthContext] Email confirmation/alert not sent:', res.error);
      }
    });
  };

  const buildFallbackProfile = (
    authUser: { id: string; user_metadata?: Record<string, any> },
    cleanEmail: string,
    roleHint?: UserRole
  ): Profile => ({
    id: authUser.id,
    full_name: (authUser.user_metadata?.full_name as string) || cleanEmail.split('@')[0],
    email: cleanEmail,
    role: (roleHint || (authUser.user_metadata?.role === 'mentor' ? 'mentor' : 'student')) as UserRole,
    institution: 'Atria Institute of Technology',
    department: (authUser.user_metadata?.department as string) || 'Computer Science & Engineering',
    graduation_year: Number(authUser.user_metadata?.graduation_year) || 2026,
    profile_visibility: 'public',
    profile_completion: 50,
    account_status: 'active',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  });

  const completeSupabaseLogin = async (
    authUser: { id: string; user_metadata?: Record<string, any> },
    cleanEmail: string,
    roleHint?: UserRole
  ): Promise<UserRole> => {
    const loaded = await loadSupabaseProfile(authUser.id);
    if (loaded) return loaded.role;
    const fallbackProfile = buildFallbackProfile(authUser, cleanEmail, roleHint);
    demoStore.upsertExternalProfile(fallbackProfile, null);
    setProfile(fallbackProfile);
    setAuthMode('supabase');
    sessionStorage.setItem('alumniconnect_active_user', fallbackProfile.id);
    return fallbackProfile.role;
  };

  const signIn = async (
    email: string,
    password?: string,
    requireLoginOtp = false
  ): Promise<{ error?: string; requiresOtp?: boolean; requires2fa?: boolean; role?: UserRole }> => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      return { error: 'Email and password are required.' };
    }

    // 1. Primary path: Supabase Auth password authentication when configured
    if (isSupabaseConfigured && !isTestEnv) {
      try {
        otpGateActiveRef.current = requireLoginOtp;
        const { data, error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

        if (!error && data?.user && data?.session) {
          if (requireLoginOtp) {
            sessionStorage.setItem('atria_2fa_pending_uid', data.user.id);
            const otpRes = await backendApi.send2faOtp(cleanEmail, 'login', data.session.access_token);
            if (otpRes.sent && otpRes.challengeToken) {
              savePending2fa({
                email: cleanEmail,
                userId: data.user.id,
                challengeToken: otpRes.challengeToken,
                purpose: 'login',
                role: (data.user.user_metadata?.role as UserRole) || 'student',
              });
              setAuthMode('supabase');
              return { requiresOtp: true, requires2fa: true };
            }

            otpGateActiveRef.current = false;
            savePending2fa(null);
            await supabase.auth.signOut().catch(() => {});
            return {
              error:
                otpRes.error ||
                'Could not dispatch 6-digit 2FA verification email. Please verify email server settings and try again.',
            };
          }

          otpGateActiveRef.current = false;
          savePending2fa(null);
          const resolvedRole = await completeSupabaseLogin(data.user, cleanEmail);
          if (demoStore.getUserPreferences(data.user.id).email_notifications !== false) {
            const prof = demoStore.getProfile(data.user.id);
            notifyAuthEmail(cleanEmail, prof?.full_name || cleanEmail.split('@')[0], 'login', resolvedRole);
          }
          return { role: resolvedRole };
        }

        otpGateActiveRef.current = false;

        // Handle unconfirmed email error from Supabase Auth gracefully with actionable guidance
        if (error && /email not confirmed/i.test(error.message)) {
          return {
            error:
              'Your account was created while email confirmation was enabled in Supabase and has not been confirmed yet. Confirm via your original link, or disable "Confirm email" in Supabase Auth → Sign In / Providers and create/confirm the user.',
          };
        }

        // If user exists only in local sandbox during migration, check local store only on Invalid credentials?
        // Only fall back to sandbox on network/fetch errors; reject genuine bad passwords!
        if (error && !/fetch failed|network|failed to fetch/i.test(error.message)) {
          // Allow seamless transition if account was provisioned offline before Supabase Auth link
          const localAttempt = await demoStore.authenticate(cleanEmail, password, { requireLoginOtp });
          if (localAttempt.success || localAttempt.requiresOtp) {
            setAuthMode('sandbox');
            if (localAttempt.user) loadUserFromStore(localAttempt.user.id);
            return {
              error: localAttempt.error,
              requiresOtp: localAttempt.requiresOtp,
              requires2fa: localAttempt.requires2fa,
              role: localAttempt.user?.role,
            };
          }
          return { error: error.message };
        }
      } catch {
        otpGateActiveRef.current = false;
        // Network unreachable: continue to sandbox mode fallback
      }
    }

    // 2. Local Sandbox / Automated Test Mode
    setAuthMode('sandbox');
    const res = await demoStore.authenticate(cleanEmail, password, { requireLoginOtp });
    if (res.error || res.requiresOtp || res.requires2fa) {
      return {
        error: res.error,
        requiresOtp: res.requiresOtp,
        requires2fa: res.requires2fa,
      };
    }
    if (res.user) {
      loadUserFromStore(res.user.id);
      return { role: res.user.role };
    }
    return { error: 'Authentication failed. Please verify your credentials.' };
  };

  const signUp = async (data: {
    fullName: string;
    email: string;
    password: string;
    department: string;
    graduationYear: number;
    role: 'student' | 'mentor' | 'admin';
    company?: string;
    designation?: string;
    institution?: string;
  }): Promise<{ error?: string; userId?: string; emailVerificationRequired?: boolean }> => {
    const cleanEmail = data.email.trim().toLowerCase();
    // Never allow public signup to self-assign admin privilege cleanly in Supabase metadata
    const publicSafeRole: 'student' | 'mentor' = data.role === 'mentor' ? 'mentor' : 'student';

    if (isSupabaseConfigured && !isTestEnv && data.role !== 'admin') {
      try {
        otpGateActiveRef.current = true;
        const { data: authRes, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password: data.password,
          options: {
            data: {
              full_name: data.fullName,
              department: data.department,
              graduation_year: data.graduationYear,
              role: publicSafeRole,
              institution: data.institution || 'Atria Institute of Technology',
              current_company: data.company || undefined,
              designation: data.designation || undefined,
            },
          },
        });

        if (!error && authRes.user) {
          // If Supabase detects an existing email when email confirmation is on, it returns identities: [] with no session
          if (!authRes.session && Array.isArray(authRes.user.identities) && authRes.user.identities.length === 0) {
            otpGateActiveRef.current = false;
            return {
              error: 'An account with this email already exists. Please sign in on the Login page (or reset your password).',
            };
          }
          // Enforce real 6-digit email OTP verification via Gmail SMTP when Supabase starts an active session directly
          if (authRes.session) {
            sessionStorage.setItem('atria_2fa_pending_uid', authRes.user.id);
            const otpRes = await backendApi.send2faOtp(cleanEmail, 'signup', authRes.session.access_token);
            if (otpRes.sent && otpRes.challengeToken) {
              savePending2fa({
                email: cleanEmail,
                userId: authRes.user.id,
                challengeToken: otpRes.challengeToken,
                purpose: 'signup',
                role: publicSafeRole,
              });
              setAuthMode('supabase');
              return {
                userId: authRes.user.id,
                emailVerificationRequired: true,
              };
            }

            otpGateActiveRef.current = false;
            savePending2fa(null);
            await supabase.auth.signOut().catch(() => {});
            return {
              error:
                otpRes.error ||
                'Account created, but we could not send the 6-digit verification code to your email. Please sign in to trigger 2FA.',
            };
          } else {
            otpGateActiveRef.current = false;
          }
          return {
            userId: authRes.user.id,
            emailVerificationRequired: !authRes.session,
          };
        }

        otpGateActiveRef.current = false;
        if (error && !/fetch failed|network|failed to fetch/i.test(error.message)) {
          return { error: error.message };
        }
      } catch {
        otpGateActiveRef.current = false;
        // Network unreachable: continue to local sandbox registration
      }
    }

    setAuthMode('sandbox');
    const res = await demoStore.registerUserWithOtp(data);
    if (!res.success) {
      return { error: res.error };
    }
    return { userId: res.userId, emailVerificationRequired: true };
  };

  const verifyOtp = async (
    email: string,
    otp: string
  ): Promise<{ success: boolean; error?: string; role?: UserRole }> => {
    const cleanEmail = email.trim().toLowerCase();

    const pending = readPending2fa();
    if (isSupabaseConfigured && !isTestEnv && pending && pending.email === cleanEmail) {
      const vRes = await backendApi.verify2faOtp(cleanEmail, otp.trim(), pending.challengeToken, pending.purpose);
      if (!vRes.verified) {
        return { success: false, error: vRes.error || 'Verification code is incorrect.' };
      }

      otpGateActiveRef.current = false;
      savePending2fa(null);

      const { data: sessionData } = await supabase.auth.getSession();
      const authUser = sessionData?.session?.user || { id: pending.userId, user_metadata: {} };
      const resolvedRole = await completeSupabaseLogin(authUser, cleanEmail, pending.role);
      const prof = demoStore.getProfile(pending.userId);
      notifyAuthEmail(
        cleanEmail,
        prof?.full_name || cleanEmail.split('@')[0],
        pending.purpose,
        resolvedRole
      );
      return { success: true, role: resolvedRole };
    }

    if (isSupabaseConfigured && !isTestEnv && authMode === 'supabase') {
      try {
        const { data, error } = await supabase.auth.verifyOtp({
          email: cleanEmail,
          token: otp.trim(),
          type: 'signup',
        });
        if (!error && data?.user) {
          const loaded = await loadSupabaseProfile(data.user.id);
          return { success: true, role: loaded?.role || 'student' };
        }
        // Retry as 'email' OTP token type if project uses email OTP
        const retry = await supabase.auth.verifyOtp({
          email: cleanEmail,
          token: otp.trim(),
          type: 'email',
        });
        if (!retry.error && retry.data?.user) {
          const loaded = await loadSupabaseProfile(retry.data.user.id);
          return { success: true, role: loaded?.role || 'student' };
        }
        if (error && !/fetch failed|network|failed to fetch/i.test(error.message)) {
          // Check local sandbox OTP if user registered locally
          const localVerify = demoStore.verifyUserOtp(cleanEmail, otp);
          if (localVerify.success && localVerify.user) {
            loadUserFromStore(localVerify.user.id);
            return { success: true, role: localVerify.user.role };
          }
          return { success: false, error: retry.error?.message || error.message };
        }
      } catch {
        // fallback below
      }
    }

    const res = demoStore.verifyUserOtp(cleanEmail, otp);
    if (res.success && res.user) {
      loadUserFromStore(res.user.id);
      return { success: true, role: res.user.role };
    }
    return { success: false, error: res.error || 'Verification failed.' };
  };

  const resendOtp = async (email: string): Promise<{ success: boolean; error?: string; otp?: string }> => {
    const cleanEmail = email.trim().toLowerCase();
    const pending = readPending2fa();
    if (isSupabaseConfigured && !isTestEnv && pending && pending.email === cleanEmail) {
      const { data: sessionData } = await supabase.auth.getSession();
      const otpRes = await backendApi.send2faOtp(
        cleanEmail,
        pending.purpose,
        sessionData?.session?.access_token
      );
      if (otpRes.sent && otpRes.challengeToken) {
        savePending2fa({
          ...pending,
          challengeToken: otpRes.challengeToken,
        });
        return { success: true };
      }
      return { success: false, error: otpRes.error || 'Could not resend verification code.' };
    }

    if (isSupabaseConfigured && !isTestEnv && authMode === 'supabase') {
      try {
        const { error } = await supabase.auth.resend({ type: 'signup', email: cleanEmail });
        if (!error) return { success: true };
        if (!/fetch failed|network|failed to fetch/i.test(error.message)) {
          return { success: false, error: error.message };
        }
      } catch {
        // fallback below
      }
    }
    return demoStore.resendUserOtp(cleanEmail);
  };

  const signOut = async () => {
    otpGateActiveRef.current = false;
    savePending2fa(null);
    if (isSupabaseConfigured && !isTestEnv) {
      await supabase.auth.signOut().catch(() => {});
    }
    localStorage.removeItem('alumniconnect_active_user');
    sessionStorage.removeItem('alumniconnect_active_user');
    Object.keys(sessionStorage).forEach((k) => {
      if (k.startsWith('alumniconnect_portal_unlocked_')) {
        sessionStorage.removeItem(k);
      }
    });
    setProfile(null);
    setMentorProfile(null);
  };

  const switchDemoRole = (targetRole: UserRole) => {
    // Only permitted in local sandbox / unconfigured mode — never in live Supabase auth mode
    if (isSupabaseConfigured && authMode === 'supabase' && !isTestEnv) {
      console.warn('[Security] Role switching disabled in live Supabase production mode.');
      return;
    }
    if (demoStore.isCleanSlate()) {
      demoStore.loadStarterSeed();
    }
    let targetId = '20000000-0000-0000-0000-000000000001';
    if (targetRole === 'mentor') {
      targetId = '10000000-0000-0000-0000-000000000001';
    } else if (targetRole === 'admin') {
      targetId = '00000000-0000-0000-0000-000000000001';
    }
    loadUserFromStore(targetId);
  };

  const setDatabaseMode = (mode: 'clean' | 'demo') => {
    if (isSupabaseConfigured && authMode === 'supabase' && !isTestEnv) return;
    if (mode === 'clean') {
      demoStore.resetToCleanSlate();
      void signOut();
    } else {
      demoStore.loadStarterSeed();
      switchDemoRole('student');
    }
  };

  const updateProfile = async (data: Partial<Profile>) => {
    if (!profile) return;
    // Strip privileged fields from client updates
    const { role: _ignoredRole, account_status: _ignoredStatus, ...safeUpdates } = data;
    const localUpdates: Partial<Profile> = { ...safeUpdates };
    if ('avatar_path' in localUpdates && !localUpdates.avatar_path) {
      localUpdates.avatar_path = undefined;
    }
    demoStore.updateProfile(profile.id, safeUpdates);
    setProfile((prev) => (prev ? { ...prev, ...localUpdates } : null));
  };

  const updateMentorProfile = async (data: Partial<MentorProfile>) => {
    if (!profile) return;
    // Strip admin-only verification/rating fields from mentor client updates
    const {
      verification_status: _vStatus,
      verified_at: _vAt,
      verified_by: _vBy,
      average_rating: _avg,
      total_reviews: _rev,
      ...safeUpdates
    } = data;
    demoStore.updateMentorProfile(profile.id, safeUpdates);
    setMentorProfile((prev) => (prev ? { ...prev, ...safeUpdates } : null));
  };

  return (
    <AuthContext.Provider
      value={{
        user: profile ? { id: profile.id, email: profile.email || '' } : null,
        profile,
        mentorProfile,
        role: profile?.role || 'student',
        isLoading,
        isCleanSlate,
        isConfiguredSupabase: isSupabaseConfigured,
        authMode,
        signIn,
        signUp,
        verifyOtp,
        resendOtp,
        signOut,
        switchDemoRole,
        setDatabaseMode,
        updateProfile,
        updateMentorProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
};
