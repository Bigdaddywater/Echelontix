import React, { useState } from 'react';
import {
  Mail,
  Lock,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { ApiError, confirmPasswordReset, requestPasswordReset } from '../services/api';

export interface ForgotPasswordPageProps {
  onNavigate: (route: string) => void;
}

export const ForgotPasswordPage: React.FC<ForgotPasswordPageProps> = ({
  onNavigate,
}) => {
  const [step, setStep] = useState<'request' | 'verify' | 'done'>('request');
  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [code, setCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleRequestCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!email.trim() || !newPassword) {
      setErrorMsg('Please enter your email and new password.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg('Passwords do not match. Please try again.');
      return;
    }

    setIsLoading(true);
    try {
      await requestPasswordReset(email.trim(), newPassword);
      setStep('verify');
    } catch (err) {
      setErrorMsg(
        err instanceof ApiError
          ? err.message
          : 'Failed to send reset code. Please try again.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (code.trim().length < 5) {
      setErrorMsg('Please enter the verification code sent to your email.');
      return;
    }

    setIsLoading(true);
    try {
      await confirmPasswordReset(email.trim(), code.trim(), newPassword);
      setStep('done');
    } catch (err) {
      setErrorMsg(
        err instanceof ApiError
          ? err.message
          : 'Invalid verification code. Please try again.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="pt-32 pb-24 min-h-[85vh] flex items-center justify-center px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Ambient background glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[300px] bg-[#E5A93C]/10 blur-[150px] pointer-events-none rounded-full" />

      <div className="relative z-10 w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E5A93C]/15 border border-[#E5A93C]/40 text-[#FDE68A] text-xs font-mono uppercase tracking-widest mb-3">
            <Sparkles className="w-3.5 h-3.5 text-[#E5A93C]" />
            Security & Recovery
          </div>
          <h1 className="text-3xl font-black font-serif text-white tracking-tight">
            RECOVER <span className="text-gold-metallic">PASSWORD</span>
          </h1>
          <p className="text-xs text-zinc-400 mt-1">
            {step === 'verify'
              ? `Enter the 6-digit verification code sent to ${email}`
              : 'Enter your email and new password to begin the reset process'}
          </p>
        </div>

        <div className="bg-[#0E0E18]/90 backdrop-blur-xl border border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs">
              {errorMsg}
            </div>
          )}

          {step === 'done' && (
            <div className="text-center space-y-4 py-4">
              <div className="w-14 h-14 rounded-full bg-emerald-500/20 border border-emerald-500 text-emerald-400 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <h3 className="text-lg font-bold text-white font-serif">Password Reset Successfully</h3>
              <p className="text-xs text-zinc-300 leading-relaxed">
                Your password for <span className="text-white font-semibold">{email}</span> has been updated.
              </p>
              <Button
                size="md"
                variant="gold"
                onClick={() => onNavigate('login')}
                className="w-full font-bold mt-2"
              >
                Sign In With New Password
              </Button>
            </div>
          )}

          {step === 'request' && (
            <form onSubmit={handleRequestCode} className="space-y-4">
              <Input
                label="Registered Email Address"
                type="email"
                placeholder="you@domain.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                leftIcon={<Mail className="w-4 h-4" />}
                required
              />

              <Input
                label="New Password"
                type="password"
                placeholder="••••••••"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                leftIcon={<Lock className="w-4 h-4" />}
                required
              />

              <Input
                label="Confirm New Password"
                type="password"
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                leftIcon={<Lock className="w-4 h-4" />}
                required
              />

              <Button
                id="forgot-password-submit-btn"
                size="lg"
                variant="gold"
                type="submit"
                isLoading={isLoading}
                rightIcon={<ArrowRight className="w-4 h-4" />}
                className="w-full font-bold shadow-lg shadow-[#E5A93C]/20"
              >
                Send Reset Code
              </Button>
            </form>
          )}

          {step === 'verify' && (
            <form onSubmit={handleConfirmReset} className="space-y-5">
              <div>
                <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400 block mb-2">
                  6-Digit Verification Code
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="------"
                  className="w-full text-center text-3xl tracking-[0.5em] font-mono p-4 rounded-2xl bg-[#141422] border border-[#E5A93C]/40 text-white focus:border-[#E5A93C] focus:outline-none"
                  required
                />
              </div>

              <Button
                size="lg"
                variant="gold"
                type="submit"
                isLoading={isLoading}
                leftIcon={<ShieldCheck className="w-4 h-4" />}
                className="w-full font-bold shadow-lg shadow-[#E5A93C]/20"
              >
                Verify & Reset Password
              </Button>

              <button
                type="button"
                onClick={() => {
                  setErrorMsg('');
                  setStep('request');
                }}
                className="w-full text-xs text-zinc-400 hover:text-white cursor-pointer"
              >
                Use a different email
              </button>
            </form>
          )}

          <div className="text-center pt-2 border-t border-white/8">
            <button
              onClick={() => onNavigate('login')}
              className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Login</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
