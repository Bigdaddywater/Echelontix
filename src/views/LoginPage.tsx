import React, { useState } from 'react';
import { Mail, Lock, Sparkles, ArrowRight, Building2 } from 'lucide-react';
import { UserProfile } from '../types';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { ApiError, loginUser } from '../services/api';

export interface LoginPageProps {
  initialEmail?: string;
  initialRole?: string;
  onLoginSuccess: (user: UserProfile) => void;
  onNavigate: (route: string) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({
  initialEmail = '',
  initialRole,
  onLoginSuccess,
  onNavigate,
}) => {
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const isOrganizerIntended = initialRole === 'organizer';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setErrorMsg('Please enter both your email address and password.');
      return;
    }

    setIsLoading(true);
    setErrorMsg('');

    try {
      const { user } = await loginUser(email.trim(), password);
      onLoginSuccess(user);
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : 'Invalid credentials or unable to sign in right now. Please try again.';
      setErrorMsg(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="pt-32 pb-24 min-h-[85vh] flex items-center justify-center px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Ambient background glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[550px] h-[350px] bg-[#E5A93C]/10 blur-[150px] pointer-events-none rounded-full" />

      <div className="relative z-10 w-full max-w-md">
        {/* Card Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E5A93C]/15 border border-[#E5A93C]/40 text-[#FDE68A] text-xs font-mono uppercase tracking-widest mb-3">
            <Sparkles className="w-3.5 h-3.5 text-[#E5A93C]" />
            Echelontix Portal
          </div>
          <h1 className="text-3xl font-black font-serif text-white tracking-tight">
            SIGN IN TO <span className="text-gold-metallic">ECHELON</span>
          </h1>
          <p className="text-xs text-zinc-400 mt-1">
            Access your VIP passes, order receipts, and promoter console
          </p>
        </div>

        {/* Login Form Container */}
        <div className="bg-[#0E0E18]/90 backdrop-blur-xl border border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5">
          {isOrganizerIntended && (
            <div className="p-3.5 rounded-2xl bg-[#E5A93C]/15 border border-[#E5A93C]/40 text-[#FDE68A] text-xs flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#E5A93C] flex-shrink-0" />
              <span className="font-semibold">Organizer & Promoter Sign In</span>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Email Address"
              type="email"
              placeholder="you@domain.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              leftIcon={<Mail className="w-4 h-4" />}
              required
            />

            <div>
              <Input
                label="Password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                leftIcon={<Lock className="w-4 h-4" />}
                required
              />
              <div className="text-right mt-1.5">
                <button
                  type="button"
                  onClick={() => onNavigate('forgot-password')}
                  className="text-xs text-[#E5A93C] hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
            </div>

            <Button
              id="login-page-submit-btn"
              size="lg"
              variant="gold"
              type="submit"
              isLoading={isLoading}
              rightIcon={<ArrowRight className="w-4 h-4" />}
              className="w-full font-bold shadow-lg shadow-[#E5A93C]/20"
            >
              Sign In
            </Button>
          </form>

          {/* Bottom Switch */}
          <div className="text-center text-xs text-zinc-400 pt-3 border-t border-white/8">
            Don't have an account?{' '}
            <button
              onClick={() => onNavigate('signup')}
              className="text-[#E5A93C] font-bold hover:underline cursor-pointer"
            >
              Create Account
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
