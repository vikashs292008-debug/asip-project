import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { GraduationCap, Mail, ArrowLeft, CheckCircle2, Lock, RotateCcw } from 'lucide-react';
import { OtpInput } from '../../components/auth/OtpInput';
import { demoStore } from '../../services/demoStore';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { useToast } from '../../context/ToastContext';

const isTestEnv = typeof import.meta !== 'undefined' && import.meta.env?.MODE === 'test';

export const ForgotPasswordPage: React.FC = () => {
  const toast = useToast();

  const [step, setStep] = useState<'request' | 'verify' | 'recovery_password' | 'success'>('request');
  const [email, setEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [timer, setTimer] = useState(60);

  // Detect Supabase password recovery redirect links (#access_token=...&type=recovery)
  useEffect(() => {
    if (!isSupabaseConfigured || isTestEnv) return;
    if (window.location.hash.includes('type=recovery')) {
      setStep('recovery_password');
    }
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setStep('recovery_password');
      }
    });
    return () => {
      data.subscription.unsubscribe();
    };
  }, []);

  // Timer countdown
  useEffect(() => {
    let interval: any;
    if (step === 'verify' && timer > 0) {
      interval = setInterval(() => {
        setTimer((t) => t - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [step, timer]);

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    setIsLoading(true);
    setErrorMsg('');

    if (isSupabaseConfigured && !isTestEnv) {
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: `${window.location.origin}/forgot-password`,
      });
      setIsLoading(false);
      if (error) {
        setErrorMsg(error.message);
        return;
      }
      setStep('verify');
      setTimer(60);
      toast.success(
        `Password reset email sent to ${cleanEmail}. Check your inbox or Spam folder.`,
        'Reset Email Dispatched'
      );
      return;
    }

    const res = demoStore.requestPasswordResetOtp(cleanEmail);
    setIsLoading(false);

    if (res.error) {
      setErrorMsg(res.error);
    } else {
      setStep('verify');
      setTimer(60);
      toast.success(
        `A 6-digit password reset code has been sent to ${cleanEmail}. Check your inbox or spam folder.`,
        'Password Reset Code Sent'
      );
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 'verify' && otpCode.length !== 6) {
      setErrorMsg('Please enter all 6 digits of the verification code, or click the reset link in your email.');
      return;
    }
    if (newPassword.length < 6) {
      setErrorMsg('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setIsLoading(true);
    setErrorMsg('');

    if (isSupabaseConfigured && !isTestEnv) {
      try {
        if (step === 'verify') {
          const { error: otpError } = await supabase.auth.verifyOtp({
            email: email.trim().toLowerCase(),
            token: otpCode.trim(),
            type: 'recovery',
          });
          if (otpError) {
            setIsLoading(false);
            setErrorMsg(otpError.message);
            return;
          }
        }
        const { error: updateErr } = await supabase.auth.updateUser({ password: newPassword });
        setIsLoading(false);
        if (updateErr) {
          setErrorMsg(updateErr.message);
          return;
        }
        setStep('success');
        toast.celebrate('Password updated in Supabase Auth! You can now log in.');
        return;
      } catch (err: any) {
        setIsLoading(false);
        setErrorMsg(err?.message || 'Unable to update password.');
        return;
      }
    }

    const res = await demoStore.resetPasswordWithOtp(email, otpCode, newPassword);
    setIsLoading(false);

    if (res.error) {
      setErrorMsg(res.error);
    } else {
      setStep('success');
      toast.celebrate('Password reset successfully! You can now log in.');
    }
  };

  const handleResendOtp = async () => {
    if (timer > 0) return;
    const cleanEmail = email.trim().toLowerCase();
    if (isSupabaseConfigured && !isTestEnv) {
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: `${window.location.origin}/forgot-password`,
      });
      if (error) {
        setErrorMsg(error.message);
        return;
      }
      setTimer(60);
      toast.success(`Reset email re-sent to ${cleanEmail}. Check your inbox or Spam folder.`, 'Email Re-sent');
      return;
    }

    const res = demoStore.requestPasswordResetOtp(cleanEmail);
    if (res.success) {
      setTimer(60);
      toast.success(
        `A fresh password reset code was dispatched to ${cleanEmail}. Please check your inbox.`,
        'New Code Sent'
      );
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-[#F5F5F5] bg-tech-grid flex flex-col justify-center py-8 sm:px-6 lg:px-8 selection:bg-[#C7FF4A] selection:text-[#050505] font-mono">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link to="/" className="inline-flex items-center gap-2 mb-3">
          <div className="w-10 h-10 rounded-xl bg-[#141414] border border-[#262626] flex items-center justify-center text-[#C7FF4A] shadow-md">
            <GraduationCap className="w-6 h-6" />
          </div>
          <span className="text-2xl font-extrabold text-white tracking-tight">DreamConnect</span>
        </Link>
        <h2 className="text-xl font-bold text-white tracking-tight">Reset your password</h2>
        <p className="text-xs text-[#A1A1AA] mt-1 font-sans">
          {step === 'verify'
            ? `Enter the 6-digit code sent to ${email}`
            : 'Enter your institutional email to receive a secure OTP code.'}
        </p>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md px-4">
        <div className="bg-[#0C0C0C] py-7 px-6 sm:px-8 shadow-2xl rounded-2xl border border-[#262626] relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[#C7FF4A]/40 to-transparent" />

          {errorMsg && (
            <div className="mb-4 p-3 bg-red-950/40 border border-red-800 text-red-300 rounded-xl text-xs flex items-center gap-2 font-sans">
              <span className="w-1.5 h-1.5 rounded-full bg-red-500 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {step === 'request' && (
            <form onSubmit={handleRequestOtp} className="space-y-4">
              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mb-1">
                  Institutional Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3.5 top-3.5 text-[#A1A1AA]" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@atria.edu"
                    className="w-full pl-10 pr-3 py-2.5 text-sm border border-[#262626] rounded-xl focus:outline-none focus:border-[#C7FF4A] text-white bg-[#141414] font-sans placeholder-[#52525B]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 rounded-xl bg-[#C7FF4A] hover:bg-[#b8f53a] text-[#050505] font-bold text-sm transition-all shadow-md cursor-pointer"
              >
                {isLoading ? 'Sending...' : 'Send 6-Digit Reset Code'}
              </button>

              <div className="text-center pt-2">
                <Link to="/login" className="text-xs text-[#A1A1AA] hover:text-[#C7FF4A] inline-flex items-center gap-1 font-mono">
                  <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
                </Link>
              </div>
            </form>
          )}

          {(step === 'verify' || step === 'recovery_password') && (
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div className="p-3.5 bg-[#141414] border border-[#262626] rounded-xl text-left space-y-1.5 mb-2 font-sans">
                <p className="text-xs font-bold text-[#C7FF4A] flex items-center gap-1.5 font-mono">
                  <span>{step === 'recovery_password' ? '🔐' : '📨'}</span>{' '}
                  {step === 'recovery_password' ? 'Recovery Session Verified' : 'Reset Email Dispatched'}
                </p>
                {step === 'verify' ? (
                  <>
                    <p className="text-xs text-[#A1A1AA] leading-relaxed">
                      A password reset email was requested for <strong className="text-white">{email}</strong>. Enter the 6-digit code below, OR click the Reset Password link in the email.
                    </p>
                    <p className="text-[11px] text-[#71717A]">
                      Please check your inbox (including your <strong>Spam / Junk</strong> folder).
                    </p>
                  </>
                ) : (
                  <p className="text-xs text-[#A1A1AA] leading-relaxed">
                    Your email reset link has been verified. Choose your new password below.
                  </p>
                )}
              </div>

              {step === 'verify' && (
                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-[#A1A1AA] text-center mb-2">
                    6-Digit Verification Code
                  </label>
                  <OtpInput value={otpCode} onChange={setOtpCode} disabled={isLoading} />
                </div>
              )}

              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mb-1">
                  New Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3.5 top-3.5 text-[#A1A1AA]" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full pl-10 pr-3 py-2 text-sm border border-[#262626] rounded-xl focus:outline-none focus:border-[#C7FF4A] text-white bg-[#141414] font-sans placeholder-[#52525B]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mb-1">
                  Confirm New Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3.5 top-3.5 text-[#A1A1AA]" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm new password"
                    className="w-full pl-10 pr-3 py-2 text-sm border border-[#262626] rounded-xl focus:outline-none focus:border-[#C7FF4A] text-white bg-[#141414] font-sans placeholder-[#52525B]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 rounded-xl bg-[#C7FF4A] hover:bg-[#b8f53a] text-[#050505] font-bold text-sm transition-all shadow-md cursor-pointer"
              >
                {isLoading ? 'Updating...' : 'Update Password & Continue'}
              </button>

              <div className="flex items-center justify-between text-xs pt-3 border-t border-[#262626] font-mono">
                <button
                  type="button"
                  onClick={() => setStep('request')}
                  className="text-[#A1A1AA] hover:text-white"
                >
                  ← Change Email
                </button>

                <button
                  type="button"
                  disabled={timer > 0}
                  onClick={handleResendOtp}
                  className={`font-semibold flex items-center gap-1 ${
                    timer > 0 ? 'text-[#52525B] cursor-not-allowed' : 'text-[#C7FF4A] hover:underline'
                  }`}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{timer > 0 ? `Resend in ${timer}s` : 'Resend Code'}</span>
                </button>
              </div>
            </form>
          )}

          {step === 'success' && (
            <div className="text-center py-6 space-y-4 font-mono">
              <div className="w-12 h-12 rounded-full bg-[#141414] border border-[#22C55E]/40 text-[#22C55E] mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <h3 className="text-base font-bold text-white">Password Reset Completed!</h3>
              <p className="text-xs text-[#A1A1AA] leading-relaxed font-sans">
                Your credentials have been securely updated in the database. You can now log in with your new password.
              </p>
              <div className="pt-2">
                <Link to="/login">
                  <button
                    type="button"
                    className="w-full py-2.5 rounded-xl bg-[#C7FF4A] text-[#050505] font-bold text-xs"
                  >
                    Proceed to Login
                  </button>
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
