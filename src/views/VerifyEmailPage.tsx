import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, ShieldCheck, ArrowRight, ArrowLeft, RefreshCw } from 'lucide-react';
import { PendingSignupData, UserProfile } from '../types';
import { Button } from '../components/ui/Button';
import { ApiError, resendVerificationCode, verifyEmailAndCreateProfile } from '../services/api';

const RESEND_COOLDOWN_SECONDS = 45;

export interface VerifyEmailPageProps {
  pendingSignup: PendingSignupData | null;
  onVerificationSuccess: (user: UserProfile) => void;
  onClearPendingSignup?: () => void;
  onNavigate: (route: string) => void;
}

export const VerifyEmailPage: React.FC<VerifyEmailPageProps> = ({
  pendingSignup,
  onVerificationSuccess,
  onClearPendingSignup,
  onNavigate,
}) => {
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [isCodeExpired, setIsCodeExpired] = useState(false);
  const [cooldownSeconds, setCooldownSeconds] = useState(RESEND_COOLDOWN_SECONDS);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const redirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (cooldownSeconds <= 0) return;

    const timer = setInterval(() => {
      setCooldownSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [cooldownSeconds]);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  const handleDigitChange = (idx: number, val: string) => {
    const cleaned = val.replace(/\s+/g, '');
    if (cleaned.length > 1) {
      // Handle paste of full 6-digit code
      const chars = cleaned.slice(0, 6).split('');
      const nextOtp = ['', '', '', '', '', ''];
      chars.forEach((c, i) => {
        nextOtp[i] = c;
      });
      setOtp(nextOtp);
      const focusIdx = Math.min(chars.length, 5);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    const nextOtp = [...otp];
    nextOtp[idx] = cleaned;
    setOtp(nextOtp);

    if (cleaned && idx < 5) {
      inputRefs.current[idx + 1]?.focus();
    }
  };

  const handleKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otp[idx] && idx > 0) {
      inputRefs.current[idx - 1]?.focus();
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    setIsCodeExpired(false);

    if (!pendingSignup) {
      setErrorMsg('No pending registration found. Please create an account first.');
      return;
    }

    const code = otp.join('').trim();
    if (code.length < 6) {
      setErrorMsg('Please enter the 6-digit verification code sent to your email.');
      return;
    }

    setIsVerifying(true);

    try {
      const { user } = await verifyEmailAndCreateProfile(pendingSignup, code);
      setIsSuccess(true);
      redirectTimerRef.current = setTimeout(() => {
        onVerificationSuccess(user);
      }, 1000);
    } catch (err) {
      if (
        err instanceof ApiError &&
        err.status === 400 &&
        err.message.toLowerCase().includes('expired')
      ) {
        setIsCodeExpired(true);
        setCooldownSeconds(0);
        setErrorMsg(`${err.message} Click "Resend Code" below to receive a new one.`);
        return;
      }

      const message =
        err instanceof ApiError
          ? err.message
          : 'Verification or profile creation failed. Please check the code and try again.';
      setErrorMsg(message);
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResendCode = async () => {
    if (!pendingSignup || isResending || cooldownSeconds > 0) return;

    setErrorMsg('');
    setInfoMsg('');
    setIsResending(true);

    try {
      const res = await resendVerificationCode({
        email: pendingSignup.email,
        username: pendingSignup.name,
        password: pendingSignup.password,
      });

      setOtp(['', '', '', '', '', '']);
      setIsCodeExpired(false);
      setInfoMsg(res.message);
      setCooldownSeconds(RESEND_COOLDOWN_SECONDS);
      inputRefs.current[0]?.focus();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setErrorMsg('');
        setInfoMsg('Account already verified. Redirecting to login...');
        redirectTimerRef.current = setTimeout(() => {
          onClearPendingSignup?.();
          onNavigate('login');
        }, 1500);
        return;
      }

      if (err instanceof ApiError && err.status === 404) {
        setInfoMsg('');
        setErrorMsg('Session expired, please sign up again.');
        redirectTimerRef.current = setTimeout(() => {
          onClearPendingSignup?.();
          onNavigate('signup');
        }, 1800);
        return;
      }

      const message =
        err instanceof ApiError
          ? err.message
          : 'Failed to resend verification code. Please try again.';
      setErrorMsg(message);
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="pt-32 pb-24 min-h-[85vh] flex items-center justify-center px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Ambient background glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[300px] bg-[#E5A93C]/10 blur-[150px] pointer-events-none rounded-full" />

      <div className="relative z-10 w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E5A93C]/15 border border-[#E5A93C]/40 text-[#FDE68A] text-xs font-mono uppercase tracking-widest mb-3">
            <ShieldCheck className="w-3.5 h-3.5 text-[#E5A93C]" />
            Security & Identity
          </div>
          <h1 className="text-3xl font-black font-serif text-white tracking-tight">
            VERIFY YOUR <span className="text-gold-metallic">ACCOUNT</span>
          </h1>
          <p className="text-xs text-zinc-400 mt-1">
            {pendingSignup?.email
              ? `Enter the 6-digit verification code sent to ${pendingSignup.email}.`
              : 'Enter the 6-digit verification code sent to your email.'}
          </p>
        </div>

        <div className="bg-[#0E0E18]/90 backdrop-blur-xl border border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6 text-center">
          {isSuccess ? (
            <div className="space-y-4 py-4">
              <div className="w-16 h-16 rounded-full bg-emerald-500/20 border-2 border-emerald-500 text-emerald-400 flex items-center justify-center mx-auto animate-bounce">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold text-white font-serif">Account & Profile Verified!</h3>
              <p className="text-xs text-zinc-300">
                Redirecting to your dashboard...
              </p>
            </div>
          ) : (
            <form onSubmit={handleVerify} className="space-y-6">
              {errorMsg && (
                <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs text-left">
                  {errorMsg}
                </div>
              )}

              {infoMsg && (
                <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs text-left">
                  {infoMsg}
                </div>
              )}

              <div className="flex justify-center gap-2 sm:gap-2.5">
                {otp.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={(el) => {
                      inputRefs.current[idx] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={digit}
                    onChange={(e) => handleDigitChange(idx, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(idx, e)}
                    className="w-11 h-14 sm:w-12 sm:h-16 text-center text-xl font-mono font-bold bg-[#141422] text-white rounded-2xl border border-[#E5A93C]/40 focus:border-[#E5A93C] focus:ring-2 focus:ring-[#E5A93C]/20 shadow-inner"
                  />
                ))}
              </div>

              <Button
                id="verify-email-submit-btn"
                size="lg"
                variant="gold"
                type="submit"
                isLoading={isVerifying}
                rightIcon={<ArrowRight className="w-4 h-4" />}
                className="w-full font-bold shadow-lg shadow-[#E5A93C]/20"
              >
                Verify & Complete Profile
              </Button>

              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-center gap-2 text-xs text-zinc-400">
                  <span>{isCodeExpired ? 'Code expired?' : "Didn't receive the code?"}</span>
                  <button
                    id="resend-verification-code-btn"
                    type="button"
                    onClick={handleResendCode}
                    disabled={isResending || cooldownSeconds > 0 || !pendingSignup}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl font-semibold transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                      isCodeExpired
                        ? 'bg-[#E5A93C]/20 border border-[#E5A93C] text-[#FDE68A] animate-pulse hover:bg-[#E5A93C]/30'
                        : 'bg-white/5 border border-white/10 text-[#E5A93C] hover:bg-white/10 hover:text-[#FDE68A]'
                    }`}
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isResending ? 'animate-spin' : ''}`} />
                    <span>
                      {isResending
                        ? 'Sending...'
                        : cooldownSeconds > 0
                        ? `Resend code in ${cooldownSeconds}s`
                        : 'Resend Code'}
                    </span>
                  </button>
                </div>
                <p className="text-[11px] text-zinc-500">
                  Verification codes are valid for 5 minutes.
                </p>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('signup')}
                className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Sign Up</span>
              </button>
            </form>
          )}

          <div className="text-center text-xs text-zinc-500 font-mono pt-2 border-t border-white/8">
            🔒 Bank-grade OTP session verification
          </div>
        </div>
      </div>
    </div>
  );
};
