import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  GraduationCap,
  Lock,
  Mail,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  Eye,
  EyeOff,
} from 'lucide-react';
import { OtpInput } from '../../components/auth/OtpInput';
import { ThemeToggle } from '../../components/common/ThemeToggle';
import { GlassAiButton } from '../../components/ui/GetStartedButton';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { demoStore } from '../../services/demoStore';

export const LoginPage: React.FC = () => {
  const { signIn, verifyOtp, resendOtp, signOut, user, profile, role } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const storeState = demoStore.getState();
  const liveAlumniCount = storeState.mentorProfiles.filter((m) => m.verification_status === 'approved').length;
  const liveMembersCount = storeState.profiles.length;

  const currentDashboardPath =
    role === 'admin'
      ? '/admin/dashboard'
      : role === 'mentor'
        ? '/mentor/dashboard'
        : '/student/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // OTP Challenge state (for unverified email or 2FA)
  const [step, setStep] = useState<'login' | 'otp'>('login');
  const [otpCode, setOtpCode] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [timer, setTimer] = useState(60);
  const verifyLockRef = React.useRef(false);

  useEffect(() => {
    let interval: any;
    if (step === 'otp' && timer > 0) {
      interval = setInterval(() => {
        setTimer((t) => t - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [step, timer]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg('');
    setOtpCode('');

    const res = await signIn(email, password, true);
    setIsLoading(false);

    if (res.requiresOtp || res.requires2fa) {
      setStep('otp');
      setTimer(60);
      if (res.error) setErrorMsg(res.error);
      toast.info(
        `A 6-digit verification code has been sent to ${email}. Check your inbox or spam folder.`,
        res.requires2fa ? '2FA Verification Sent' : 'Email Verification Sent'
      );
      return;
    }

    if (res.error) {
      setErrorMsg(res.error);
    } else {
      toast.success('Signed in successfully.', 'Welcome to Atria AlumniConnect');
      const fallbackByRole =
        res.role === 'admin'
          ? '/admin/dashboard'
          : res.role === 'mentor'
            ? '/mentor/dashboard'
            : '/student/dashboard';
      const dest = (location.state as any)?.from?.pathname || fallbackByRole;
      navigate(dest);
    }
  };

  const handleVerifyOtp = async (codeToVerify?: string) => {
    if (verifyLockRef.current || isVerifying) return;
    const cleanCode = (codeToVerify ?? otpCode).replace(/\D/g, '');
    if (cleanCode.length !== 6) {
      setErrorMsg('Please enter all 6 digits of the code.');
      return;
    }

    verifyLockRef.current = true;
    setIsVerifying(true);
    setErrorMsg('');

    try {
      const res = await verifyOtp(email, cleanCode);
      if (res.success) {
        toast.celebrate('Security code verified! Redirecting to workspace...');
        const fallbackByRole =
          res.role === 'admin'
            ? '/admin/dashboard'
            : res.role === 'mentor'
              ? '/mentor/dashboard'
              : '/student/dashboard';
        const dest = (location.state as any)?.from?.pathname || fallbackByRole;
        navigate(dest);
      } else {
        setErrorMsg(res.error || 'Verification code is incorrect.');
      }
    } finally {
      verifyLockRef.current = false;
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    if (timer > 0) return;
    setErrorMsg('');
    setOtpCode('');
    const res = await resendOtp(email);
    if (res.success) {
      setTimer(60);
      toast.info(
        `A fresh 6-digit verification code was sent to ${email}. Check your Gmail/email inbox.`,
        'New Code Sent'
      );
    } else {
      setErrorMsg(res.error || 'Could not resend 6-digit verification code.');
    }
  };

  return (
    <div className="min-h-screen bg-[#09090B] text-[#FAFAFA] bg-tech-grid relative flex flex-col justify-between overflow-x-hidden selection:bg-[#C7FF4A] selection:text-[#09090B]">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-[1000px] h-[520px] bg-radial-spotlight pointer-events-none overflow-hidden" />

      {/* Top Bar with Institutional Branding */}
      <header className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 py-4 sm:py-5 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#C7FF4A] flex items-center justify-center text-[#09090B] shadow-[0_1px_10px_rgba(199,255,74,0.2)] shrink-0">
            <GraduationCap className="w-4 h-4" />
          </div>
          <div>
            <span className="font-bold text-sm tracking-tight text-white block leading-none font-display">
              AlumniConnect
            </span>
            <span className="text-[10px] font-medium text-[#71717A]">
              Atria Institute of Technology
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-2.5 text-xs">
          <ThemeToggle variant="segmented" />
          <div className="hidden lg:flex items-center gap-2 px-3 py-1 rounded-md bg-[#111114] border border-white/[0.08] text-[#A1A1AA] font-mono">
            <ShieldCheck className="w-3.5 h-3.5 text-[#C7FF4A]" />
            <span>OTP + Passkey Protected</span>
          </div>
          <Link
            to="/signup"
            className="hidden sm:inline-flex px-3.5 py-1.5 rounded-lg border border-white/[0.1] bg-[#111114] hover:border-white/[0.2] text-white transition-colors font-medium text-xs"
          >
            Create Account
          </Link>
        </div>
      </header>

      {/* Main Hero & Auth Split Experience */}
      <main className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 py-4 sm:py-6 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Left Column: Clean Institutional Typography */}
        <div className="lg:col-span-7 space-y-5 lg:space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-[#111114] border border-white/[0.08] text-xs font-medium text-[#D4D4D8]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#C7FF4A]" />
            <span>Atria Mentorship &amp; Placement Portal</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight leading-[1.06] text-white font-display">
            Direct mentorship from{' '}
            <span className="text-[#C7FF4A]">Atria alumni</span> who know the path.
          </h1>

          <p className="text-sm sm:text-base text-[#A1A1AA] max-w-xl leading-relaxed">
            Book 1:1 sessions, receive referrals, review resumes with live AI scoring, and coordinate placements across Student, Mentor, and Faculty workspaces.
          </p>

          {/* Live Platform Metrics (0 baseline until members register) */}
          <div className="pt-5 grid grid-cols-3 gap-4 sm:gap-6 max-w-lg border-t border-white/[0.08]">
            <div>
              <div className="text-xl sm:text-2xl font-bold text-white tabular-nums font-display">{liveAlumniCount}</div>
              <div className="text-[11px] text-[#71717A] font-medium mt-0.5">Verified Mentors</div>
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-bold text-[#C7FF4A] tabular-nums font-display">{liveMembersCount}</div>
              <div className="text-[11px] text-[#71717A] font-medium mt-0.5">Network Members</div>
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-bold text-white font-display">2FA</div>
              <div className="text-[11px] text-[#71717A] font-medium mt-0.5">Email + Passkey</div>
            </div>
          </div>
        </div>

        {/* Right Column: Studio Auth Card */}
        <div className="lg:col-span-5 w-full">
          <div className="surface-panel rounded-xl p-6 sm:p-8 relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[#C7FF4A]/40 to-transparent" />

            <div className="mb-6">
              <span className="text-[10px] font-mono uppercase tracking-widest text-[#C7FF4A] block mb-1">
                Member Authentication
              </span>
              <h2 className="text-xl font-bold text-white tracking-tight">
                {step === 'otp' ? 'Two-Factor Verification' : 'Sign in to AlumniConnect'}
              </h2>
              <p className="text-xs text-[#A1A1AA] mt-1">
                {step === 'otp'
                  ? `Enter the 6-digit security code sent to ${email}`
                  : 'Use your institutional email and password to access your workspace.'}
              </p>
            </div>

            {user && step === 'login' ? (
              <div className="mb-4 p-4 bg-[#141414] border border-[#C7FF4A]/40 rounded-xl space-y-3">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-wider text-[#C7FF4A] block">
                    Signed-In Session Active (No Re-Verification Needed)
                  </span>
                  <p className="text-sm font-bold text-white mt-0.5">
                    {profile?.full_name || user.email}{' '}
                    <span className="text-[#A1A1AA] font-mono font-normal text-xs">({role})</span>
                  </p>
                  <p className="text-xs text-[#A1A1AA] mt-1">
                    You remain signed in safely. OTP / email verification is only required again after signing out.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <GlassAiButton
                    label={`Open ${role === 'admin' ? 'Admin' : role === 'mentor' ? 'Mentor' : 'Student'} Workspace`}
                    onClick={() => navigate(currentDashboardPath)}
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      await signOut();
                      toast.info('Signed out. Signing back in will now require 2FA email verification.');
                    }}
                    className="px-3.5 py-2 rounded-full bg-[#0C0C0C] border border-[#262626] hover:border-rose-500/40 text-xs font-semibold text-rose-400 cursor-pointer"
                  >
                    Sign Out
                  </button>
                </div>
              </div>
            ) : (
              <>
                {errorMsg && (
                  <div className="mb-4 p-3 bg-red-950/40 border border-red-800 text-red-300 rounded-xl text-xs flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-500 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                {step === 'login' && (
                  <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mb-1.5">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 absolute left-3.5 top-3.5 text-[#A1A1AA]" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@atria.edu or gmail.com"
                      className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#141414] border border-[#262626] rounded-xl focus:outline-none focus:border-[#C7FF4A] text-white placeholder-[#52525B] transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-mono uppercase tracking-wider text-[#A1A1AA]">
                      Password
                    </label>
                    <Link
                      to="/forgot-password"
                      className="text-xs text-[#C7FF4A] hover:underline font-mono"
                    >
                      Forgot password?
                    </Link>
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 absolute left-3.5 top-3.5 text-[#A1A1AA]" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="w-full pl-10 pr-10 py-2.5 text-sm bg-[#141414] border border-[#262626] rounded-xl focus:outline-none focus:border-[#C7FF4A] text-white placeholder-[#52525B] transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-3.5 text-[#A1A1AA] hover:text-white"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <GlassAiButton
                  type="submit"
                  fullWidth
                  disabled={isLoading}
                  label={isLoading ? 'Authenticating...' : 'Sign In to Workspace'}
                  className="mt-2"
                />
              </form>
            )}

            {/* OTP Challenge Screen */}
            {step === 'otp' && (
              <div className="space-y-4 font-mono">
                <div className="p-3 bg-[#141414] border border-[#262626] rounded-xl text-xs text-[#A1A1AA] font-sans">
                  A 6-digit verification code was sent to <strong className="text-white">{email}</strong> via Gmail SMTP. Please check your inbox or spam folder.
                </div>

                <OtpInput
                  value={otpCode}
                  onChange={setOtpCode}
                  onComplete={(code) => handleVerifyOtp(code)}
                  disabled={isVerifying}
                />

                <GlassAiButton
                  type="button"
                  fullWidth
                  onClick={() => handleVerifyOtp()}
                  disabled={isVerifying}
                  label={isVerifying ? 'Verifying...' : 'Verify & Enter Workspace'}
                />

                <div className="flex items-center justify-between text-xs text-[#A1A1AA] pt-2 border-t border-[#262626]">
                  <button
                    type="button"
                    onClick={() => {
                      setStep('login');
                      setOtpCode('');
                      setErrorMsg('');
                    }}
                    className="hover:text-white cursor-pointer"
                  >
                    ← Back to Sign In
                  </button>
                  <button
                    type="button"
                    disabled={timer > 0}
                    onClick={handleResend}
                    className={timer > 0 ? 'text-[#52525B]' : 'text-[#C7FF4A] hover:underline'}
                  >
                    {timer > 0 ? `Resend in ${timer}s` : 'Resend Code'}
                  </button>
                </div>
              </div>
            )}
              </>
            )}

            <div className="mt-6 pt-4 border-t border-[#262626] text-center text-xs text-[#A1A1AA] font-mono">
              New to Atria AlumniConnect?{' '}
              <Link to="/signup" className="text-[#C7FF4A] font-bold hover:underline">
                Create an account
              </Link>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 py-4 sm:py-5 border-t border-[#262626] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-mono text-[#71717A]">
        <div>© 2026 Atria Institute of Technology • Developed by Team TECH VORTEX</div>
        <div className="text-[#C7FF4A]">AlumniConnect Platform</div>
      </footer>
    </div>
  );
};
