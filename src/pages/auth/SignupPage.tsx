import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  GraduationCap,
  Lock,
  Mail,
  User,
  Building2,
  CheckCircle2,
  ShieldCheck,
  ArrowRight,
  RotateCcw,
  Sparkles,
  KeyRound,
  Eye,
  EyeOff,
} from 'lucide-react';
import { Button } from '../../components/common/Button';
import { OtpInput } from '../../components/auth/OtpInput';
import { ThemeToggle } from '../../components/common/ThemeToggle';
import { GetStartedButton } from '../../components/ui/GetStartedButton';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { backendApi } from '../../services/apiClient';

export const SignupPage: React.FC = () => {
  const { signUp, verifyOtp, resendOtp, isCleanSlate } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  // Registration step: 'form' | 'otp' | 'success'
  const [step, setStep] = useState<'form' | 'otp' | 'success'>('form');

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'student' | 'mentor' | 'admin'>('student');
  const [adminKey, setAdminKey] = useState('');
  const [mentorKey, setMentorKey] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showAdminKey, setShowAdminKey] = useState(false);
  const [showMentorKey, setShowMentorKey] = useState(false);
  const [department, setDepartment] = useState('Computer Science & Engineering');
  const [graduationYear, setGraduationYear] = useState(2026);
  const [company, setCompany] = useState('');
  const [designation, setDesignation] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // OTP state
  const [otpCode, setOtpCode] = useState('');
  const [timer, setTimer] = useState(60);
  const [isVerifying, setIsVerifying] = useState(false);
  const verifyLockRef = React.useRef(false);

  // Timer countdown for resend
  useEffect(() => {
    let interval: any;
    if (step === 'otp' && timer > 0) {
      interval = setInterval(() => {
        setTimer((t) => t - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [step, timer]);

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg('');

    if (role === 'admin' || role === 'mentor') {
      const suppliedKey = role === 'admin' ? adminKey : mentorKey;
      if (!suppliedKey.trim()) {
        setIsLoading(false);
        setErrorMsg(`An institutional ${role === 'admin' ? 'Administrator' : 'Alumni Mentor'} passkey is required.`);
        return;
      }
      const keyCheck = await backendApi.verifyPortalPasskey(role, suppliedKey);
      if (!keyCheck.verified) {
        setIsLoading(false);
        setErrorMsg(
          keyCheck.error ||
            `Invalid ${role === 'admin' ? 'Administrator' : 'Alumni Mentor'} Passkey. Please contact Atria Administration.`
        );
        return;
      }
    }

    const res = await signUp({
      fullName,
      email,
      password,
      role,
      department,
      graduationYear: Number(graduationYear),
      company: role === 'mentor' ? company : undefined,
      designation: role === 'mentor' ? designation : undefined,
    });

    setIsLoading(false);
    if (res.error) {
      setErrorMsg(res.error);
    } else if (res.emailVerificationRequired === false) {
      setStep('success');
      toast.celebrate(`Welcome to Atria Community, ${fullName}! Your account is active.`);
      setTimeout(() => {
        navigate(
          role === 'admin'
            ? '/admin/dashboard'
            : role === 'mentor'
              ? '/mentor/dashboard'
              : '/student/dashboard'
        );
      }, 900);
    } else {
      setStep('otp');
      setTimer(60);
      toast.success(
        `Verification email sent to ${email}. Check your inbox or Spam folder.`,
        'Check Your Email'
      );
    }
  };

  const handleVerifyCode = async (codeToVerify?: string) => {
    if (verifyLockRef.current || isVerifying) return;
    const cleanCode = (codeToVerify ?? otpCode).replace(/\D/g, '');
    if (cleanCode.length !== 6) {
      setErrorMsg('Please enter all 6 digits of your verification code.');
      return;
    }

    verifyLockRef.current = true;
    setIsVerifying(true);
    setErrorMsg('');

    try {
      const res = await verifyOtp(email, cleanCode);
      if (res.success) {
        setStep('success');
        toast.celebrate('Email verified successfully! Welcome to AlumniConnect.');
        setTimeout(() => {
          if (role === 'admin') navigate('/admin/dashboard');
          else if (role === 'mentor') navigate('/mentor/dashboard');
          else navigate('/student/dashboard');
        }, 1400);
      } else {
        setErrorMsg(res.error || 'Verification code incorrect.');
      }
    } finally {
      verifyLockRef.current = false;
      setIsVerifying(false);
    }
  };

  const handleResendOtp = async () => {
    if (timer > 0) return;
    setErrorMsg('');
    setOtpCode('');
    const res = await resendOtp(email);
    if (res.success) {
      setTimer(60);
      toast.success(
        `A fresh 6-digit verification code was sent to ${email}. Please check your inbox.`,
        'New OTP Sent'
      );
    } else {
      setErrorMsg(res.error || 'Failed to resend code.');
    }
  };

  return (
    <div className="min-h-screen bg-[#09090B] text-[#FAFAFA] bg-tech-grid flex flex-col justify-center py-8 sm:px-6 lg:px-8 selection:bg-[#C7FF4A] selection:text-[#09090B]">
      <div className="sm:mx-auto sm:w-full sm:max-w-lg px-4 mb-3 flex justify-end">
        <ThemeToggle variant="segmented" />
      </div>
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link to="/" className="inline-flex items-center gap-2.5 mb-3">
          <div className="w-8 h-8 rounded-lg bg-[#C7FF4A] flex items-center justify-center text-[#09090B] shadow-[0_1px_10px_rgba(199,255,74,0.2)]">
            <GraduationCap className="w-4 h-4" />
          </div>
          <span className="text-xl font-extrabold text-white tracking-tight font-display">AlumniConnect</span>
        </Link>
        <h2 className="text-xl font-bold text-white tracking-tight font-display">
          {step === 'otp' ? 'Verify Your Email Address' : 'Create Your Account'}
        </h2>
        <p className="text-xs text-[#A1A1AA] mt-1">
          {step === 'otp'
            ? `Security code sent to ${email}`
            : 'Join the Atria Institute of Technology network'}
        </p>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-lg px-4">
        <div className="surface-panel py-7 px-6 sm:px-8 rounded-xl relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[#C7FF4A]/40 to-transparent" />

          {errorMsg && (
            <div className="mb-4 p-3 bg-red-950/40 border border-red-800 text-red-300 rounded-xl text-xs flex items-center gap-2 font-sans">
              <span className="w-1.5 h-1.5 rounded-full bg-red-500 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* STEP 1: Registration Form */}
          {step === 'form' && (
            <form onSubmit={handleSubmitForm} className="space-y-4">
              {/* Role Selection Tabs */}
              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mb-1.5">
                  Registering as *
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setRole('student')}
                    className={`py-2 px-2.5 rounded-xl border text-xs font-bold transition-all text-center ${
                      role === 'student'
                        ? 'bg-[#C7FF4A] text-[#050505] border-[#C7FF4A] shadow-xs'
                        : 'bg-[#141414] border-[#262626] text-[#A1A1AA] hover:text-white'
                    }`}
                  >
                    Student
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('mentor')}
                    className={`py-2 px-2.5 rounded-xl border text-xs font-bold transition-all text-center ${
                      role === 'mentor'
                        ? 'bg-[#C7FF4A] text-[#050505] border-[#C7FF4A] shadow-xs'
                        : 'bg-[#141414] border-[#262626] text-[#A1A1AA] hover:text-white'
                    }`}
                  >
                    Alumni Mentor
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('admin')}
                    className={`py-2 px-2.5 rounded-xl border text-xs font-bold transition-all text-center ${
                      role === 'admin'
                        ? 'bg-[#C7FF4A] text-[#050505] border-[#C7FF4A] shadow-xs'
                        : 'bg-[#141414] border-[#262626] text-[#A1A1AA] hover:text-white'
                    }`}
                  >
                    Admin
                  </button>
                </div>
              </div>

              {role === 'admin' && (
                <div className="p-3 bg-[#141414] border border-[#22D3EE]/30 rounded-xl space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#22D3EE]">
                    <KeyRound className="w-4 h-4 text-[#22D3EE]" />
                    <span>Administrator Verification Passkey *</span>
                  </div>
                  <div className="relative">
                    <input
                      type={showAdminKey ? 'text' : 'password'}
                      required
                      value={adminKey}
                      onChange={(e) => setAdminKey(e.target.value)}
                      placeholder="Enter confidential Administrator passkey"
                      className="w-full pl-3 pr-9 py-2 text-xs bg-[#0C0C0C] border border-[#262626] text-white rounded-lg focus:outline-none focus:border-[#22D3EE] font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => setShowAdminKey((prev) => !prev)}
                      aria-label={showAdminKey ? 'Hide admin passkey' : 'Show admin passkey'}
                      className="absolute right-2.5 top-2 text-[#A1A1AA] hover:text-white transition-colors"
                    >
                      {showAdminKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <p className="text-[10px] text-[#A1A1AA] font-sans">
                    Restricted to authorized Atria Institute Administrators.
                  </p>
                </div>
              )}

              {role === 'mentor' && (
                <div className="p-3 bg-[#141414] border border-[#8B5CF6]/40 rounded-xl space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#C4B5FD]">
                    <KeyRound className="w-4 h-4 text-[#C4B5FD]" />
                    <span>Alumni Mentor Access Passkey *</span>
                  </div>
                  <div className="relative">
                    <input
                      type={showMentorKey ? 'text' : 'password'}
                      required
                      value={mentorKey}
                      onChange={(e) => setMentorKey(e.target.value)}
                      placeholder="Enter Alumni Mentor passkey"
                      className="w-full pl-3 pr-9 py-2 text-xs bg-[#0C0C0C] border border-[#262626] text-white rounded-lg focus:outline-none focus:border-[#8B5CF6] font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => setShowMentorKey((prev) => !prev)}
                      aria-label={showMentorKey ? 'Hide mentor passkey' : 'Show mentor passkey'}
                      className="absolute right-2.5 top-2 text-[#A1A1AA] hover:text-white transition-colors"
                    >
                      {showMentorKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <p className="text-[10px] text-[#A1A1AA] font-sans">
                    Required to prevent unauthorized student creation of Alumni Mentor accounts.
                  </p>
                </div>
              )}

              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mb-1">
                  Full Name *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 absolute left-3 top-3 text-[#A1A1AA]" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Maya Patel"
                    className="w-full pl-9 pr-3 py-2 text-sm border border-[#262626] rounded-xl focus:outline-none focus:border-[#C7FF4A] text-white bg-[#141414] font-sans placeholder-[#52525B]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mb-1">
                  Institutional Email *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3 top-3 text-[#A1A1AA]" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="your.name@atria.edu"
                    className="w-full pl-9 pr-3 py-2 text-sm border border-[#262626] rounded-xl focus:outline-none focus:border-[#C7FF4A] text-white bg-[#141414] font-sans placeholder-[#52525B]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mb-1">
                  Password *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3 top-3 text-[#A1A1AA]" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full pl-9 pr-10 py-2 text-sm border border-[#262626] rounded-xl focus:outline-none focus:border-[#C7FF4A] text-white bg-[#141414] font-sans placeholder-[#52525B]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-2.5 text-[#A1A1AA] hover:text-white transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mb-1">
                    Department *
                  </label>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs border border-[#262626] rounded-xl focus:outline-none focus:border-[#C7FF4A] bg-[#141414] text-white"
                  >
                    <option value="Computer Science & Engineering">Computer Science &amp; Eng</option>
                    <option value="Data Science & Artificial Intelligence">Data Science &amp; AI</option>
                    <option value="Information Systems">Information Systems</option>
                    <option value="Cybersecurity & Networks">Cybersecurity &amp; Networks</option>
                    <option value="Mechanical & Mechatronics">Mechanical &amp; Mechatronics</option>
                    <option value="Mathematics & Computing">Mathematics &amp; Computing</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-[#A1A1AA] mb-1">
                    {role === 'mentor' ? 'Graduation Year *' : 'Expected Year *'}
                  </label>
                  <input
                    type="number"
                    min={1970}
                    max={2030}
                    required
                    value={graduationYear}
                    onChange={(e) => setGraduationYear(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm border border-[#262626] rounded-xl focus:outline-none focus:border-[#C7FF4A] bg-[#141414] text-white"
                  />
                </div>
              </div>

              {role === 'mentor' && (
                <div className="grid grid-cols-2 gap-3 p-3 bg-[#141414] rounded-xl border border-[#262626]">
                  <div>
                    <label className="block text-[11px] font-mono text-[#A1A1AA] mb-1">Company *</label>
                    <input
                      type="text"
                      required
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder="e.g. Google / Microsoft"
                      className="w-full px-3 py-1.5 text-xs bg-[#0C0C0C] border border-[#262626] text-white rounded-lg focus:outline-none focus:border-[#C7FF4A] font-sans"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-mono text-[#A1A1AA] mb-1">Designation *</label>
                    <input
                      type="text"
                      required
                      value={designation}
                      onChange={(e) => setDesignation(e.target.value)}
                      placeholder="e.g. Staff Engineer"
                      className="w-full px-3 py-1.5 text-xs bg-[#0C0C0C] border border-[#262626] text-white rounded-lg focus:outline-none focus:border-[#C7FF4A] font-sans"
                    />
                  </div>
                </div>
              )}

              <GetStartedButton
                type="submit"
                fullWidth
                disabled={isLoading}
                label={isLoading ? 'Creating Account...' : 'Continue to Email Verification'}
              />
            </form>
          )}

          {/* STEP 2: OTP Verification Screen */}
          {step === 'otp' && (
            <div className="space-y-5">
              <div className="text-center space-y-2">
                <div className="w-12 h-12 rounded-xl bg-[#141414] border border-[#262626] text-[#C7FF4A] mx-auto flex items-center justify-center mb-1">
                  <Mail className="w-6 h-6" />
                </div>
                <p className="text-xs text-[#A1A1AA] font-sans">
                  Enter the 6-digit verification code sent to <strong className="text-white">{email}</strong>
                </p>
                <div className="p-3.5 bg-[#141414] border border-[#262626] rounded-xl text-left space-y-1.5 font-sans">
                  <p className="text-xs font-bold text-[#C7FF4A] flex items-center gap-1.5 font-mono">
                    <span>📨</span> Verification Email Dispatched
                  </p>
                  <p className="text-xs text-[#A1A1AA] leading-relaxed">
                    We requested verification for <strong className="text-white">{email}</strong>. Enter the <strong>6-digit code</strong> below, OR if your email has a <strong>Confirm Email link</strong>, click that link and then sign in.
                  </p>
                  <p className="text-[11px] text-[#71717A]">
                    Please check your inbox as well as your <strong>Spam / Junk</strong> folder.
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-[#A1A1AA] text-center mb-3">
                  6-Digit Security Code
                </label>
                <OtpInput
                  value={otpCode}
                  onChange={setOtpCode}
                  onComplete={(code) => handleVerifyCode(code)}
                  disabled={isVerifying}
                />
              </div>

              <GetStartedButton
                type="button"
                fullWidth
                disabled={isVerifying}
                onClick={() => handleVerifyCode()}
                label={isVerifying ? 'Verifying...' : 'Verify & Activate Account'}
              />

              <div className="flex items-center justify-between text-xs pt-3 border-t border-[#262626] font-mono">
                <button
                  type="button"
                  onClick={() => {
                    setStep('form');
                    setOtpCode('');
                    setErrorMsg('');
                  }}
                  className="text-[#A1A1AA] hover:text-white cursor-pointer"
                >
                  ← Edit Information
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
                  <span>{timer > 0 ? `Resend code in ${timer}s` : 'Resend Code'}</span>
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: Success Screen */}
          {step === 'success' && (
            <div className="text-center py-8 space-y-4 font-mono">
              <div className="w-14 h-14 rounded-full bg-[#141414] border border-[#22C55E]/40 text-[#22C55E] mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold text-white">Email Verified &amp; Account Activated!</h3>
              <p className="text-xs text-[#A1A1AA] max-w-sm mx-auto leading-relaxed font-sans">
                Welcome to AlumniConnect. Initializing your custom ASIP profile and redirecting you now...
              </p>
            </div>
          )}

          {step === 'form' && (
            <div className="mt-6 pt-4 border-t border-[#262626] text-center text-xs text-[#A1A1AA] font-mono">
              Already have an account?{' '}
              <Link to="/login" className="text-[#C7FF4A] font-bold hover:underline">
                Sign in
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
