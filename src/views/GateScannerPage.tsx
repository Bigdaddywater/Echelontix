import React, { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Camera,
  ArrowLeft,
  ShieldCheck,
  Loader2,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { ApiError, isApiConfigured, verifyTicketToken } from '../services/api';

export interface GateScannerPageProps {
  onBack: () => void;
}

function extractTokenFromCode(rawInput: string): string {
  const trimmed = rawInput.trim();
  if (!trimmed) return '';

  // Support JSON QR payload
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as Record<string, unknown>;
      if (typeof parsed.ticketId === 'string' && parsed.ticketId) {
        return parsed.ticketId;
      }
      if (typeof parsed.token === 'string' && parsed.token) {
        return parsed.token;
      }
    } catch {
      // Fall back to raw string
    }
  }

  // Support verification URL query parameter
  if (trimmed.includes('ticket=')) {
    try {
      const url = new URL(trimmed);
      const param = url.searchParams.get('ticket');
      if (param) return param;
    } catch {
      // Fall back to raw string
    }
  }

  return trimmed;
}

export const GateScannerPage: React.FC<GateScannerPageProps> = ({ onBack }) => {
  const [ticketCodeInput, setTicketCodeInput] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [scanResult, setScanResult] = useState<{
    status: 'success' | 'duplicate' | 'invalid' | null;
    holderName?: string;
    tier?: string;
    event?: string;
    timeCheckedIn?: string;
    message?: string;
  }>({ status: null });

  const handleVerifyToken = async (codeToTest?: string) => {
    const rawCode = codeToTest ?? ticketCodeInput;
    const token = extractTokenFromCode(rawCode);
    if (!token || isVerifying) return;

    setIsVerifying(true);
    setScanResult({ status: null });

    try {
      if (!isApiConfigured()) {
        setScanResult({
          status: 'invalid',
          message: 'Backend API URL (NEXT_PUBLIC_API_URL) is not configured for live ticket verification.',
        });
        return;
      }

      const res = await verifyTicketToken(token);
      const ticketData = res.ticket || {};
      const eventData = res.event || {};
      const userData = res.user || {};

      setScanResult({
        status: 'success',
        holderName: String(
          userData.name || ticketData.email || ticketData.holderName || 'Authenticated Attendee'
        ),
        tier: String(ticketData.ticketType || ticketData.ticket_type || 'Verified Pass'),
        event: String(eventData.event_name || 'Echelontix Event'),
        timeCheckedIn: String(
          ticketData.verified_at || new Date().toLocaleTimeString()
        ),
        message: res.message || 'VERIFIED ACCESS GRANTED',
      });
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Invalid ticket code or verification failed.';
      const lower = msg.toLowerCase();
      const isDuplicate =
        (err instanceof ApiError && err.status === 409) ||
        lower.includes('already') ||
        lower.includes('used') ||
        lower.includes('scanned');

      setScanResult({
        status: isDuplicate ? 'duplicate' : 'invalid',
        message: msg,
        timeCheckedIn: isDuplicate ? msg : undefined,
      });
    } finally {
      setIsVerifying(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void handleVerifyToken();
  };

  return (
    <div className="pt-28 pb-24 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Back button */}
      <button
        onClick={onBack}
        className="inline-flex items-center gap-2 text-xs font-mono font-bold text-zinc-400 hover:text-white transition-colors cursor-pointer mb-6"
      >
        <ArrowLeft className="w-4 h-4 text-[#E5A93C]" />
        <span>BACK TO CONSOLE</span>
      </button>

      <div className="bg-[#0E0E18] rounded-3xl border border-white/10 p-6 sm:p-10 shadow-2xl space-y-6 text-center">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E5A93C]/15 border border-[#E5A93C]/40 text-[#FDE68A] text-xs font-mono uppercase tracking-widest mb-2">
            <ShieldCheck className="w-3.5 h-3.5 text-[#E5A93C]" />
            Door Marshal & Gate Security
          </div>
          <h1 className="text-2xl sm:text-3xl font-black font-serif text-white tracking-tight">
            SUB-SECOND <span className="text-gold-metallic">GATE SCANNER</span>
          </h1>
          <p className="text-xs text-zinc-400 mt-1">
            Real-time cryptographic ticket verification via Echelontix backend
          </p>
        </div>

        {/* Viewfinder box */}
        <div className="relative h-64 rounded-3xl overflow-hidden bg-black border-2 border-[#E5A93C]/40 flex items-center justify-center max-w-lg mx-auto">
          <div
            className="absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-[#E5A93C] to-transparent shadow-[0_0_15px_#E5A93C] animate-bounce"
            style={{ animationDuration: '2s' }}
          />

          <div className="w-48 h-48 border-2 border-white/30 rounded-2xl relative flex items-center justify-center">
            <div className="absolute -top-1 -left-1 w-7 h-7 border-t-4 border-l-4 border-[#E5A93C] rounded-tl-lg" />
            <div className="absolute -top-1 -right-1 w-7 h-7 border-t-4 border-r-4 border-[#E5A93C] rounded-tr-lg" />
            <div className="absolute -bottom-1 -left-1 w-7 h-7 border-b-4 border-l-4 border-[#E5A93C] rounded-bl-lg" />
            <div className="absolute -bottom-1 -right-1 w-7 h-7 border-b-4 border-r-4 border-[#E5A93C] rounded-br-lg" />

            <div className="text-center p-4">
              {isVerifying ? (
                <Loader2 className="w-10 h-10 text-[#E5A93C] mx-auto mb-2 animate-spin" />
              ) : (
                <Camera className="w-10 h-10 text-[#E5A93C] mx-auto mb-2 opacity-80" />
              )}
              <span className="text-xs font-mono text-zinc-300 block">
                {isVerifying
                  ? 'Verifying token...'
                  : 'Enter or scan attendee ticket token below'}
              </span>
            </div>
          </div>

          <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-[10px] text-zinc-400 font-mono">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              LIVE TOKEN VERIFIER
            </span>
            <span>ECHELONTIX GATE API</span>
          </div>
        </div>

        {/* Results Banner */}
        {scanResult.status === 'success' && (
          <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-left max-w-lg mx-auto">
            <div className="flex items-center gap-2 mb-1">
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
              <span className="font-bold text-sm font-serif text-white">
                {scanResult.message || 'ACCESS GRANTED'}
              </span>
            </div>
            <p className="text-sm text-white font-semibold">{scanResult.holderName}</p>
            <p className="text-xs text-emerald-400 font-mono">
              {scanResult.tier} • {scanResult.event}
            </p>
            {scanResult.timeCheckedIn && (
              <span className="text-[10px] text-zinc-400 block mt-1">
                Verified at {scanResult.timeCheckedIn}
              </span>
            )}
          </div>
        )}

        {scanResult.status === 'duplicate' && (
          <div className="p-4 rounded-2xl bg-amber-500/15 border border-amber-500/40 text-amber-300 text-left max-w-lg mx-auto">
            <div className="flex items-center gap-2 mb-1">
              <XCircle className="w-5 h-5 text-amber-400" />
              <span className="font-bold text-sm font-serif text-white">ALREADY SCANNED / USED</span>
            </div>
            <p className="text-xs text-amber-300">{scanResult.message}</p>
          </div>
        )}

        {scanResult.status === 'invalid' && (
          <div className="p-4 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-left max-w-lg mx-auto">
            <div className="flex items-center gap-2 mb-1">
              <XCircle className="w-5 h-5 text-rose-400" />
              <span className="font-bold text-sm font-serif text-white">INVALID / UNRECOGNIZED PASS</span>
            </div>
            <p className="text-xs">{scanResult.message || 'Ticket token could not be verified.'}</p>
          </div>
        )}

        {/* Manual / Hardware Scanner Lookup */}
        <form onSubmit={handleSubmit} className="pt-4 border-t border-white/8 max-w-lg mx-auto">
          <label className="text-[11px] font-mono uppercase text-zinc-400 block mb-1.5 text-left">
            Ticket Token or QR Payload
          </label>
          <div className="flex gap-2">
            <Input
              placeholder="e.g. ETX-849201 or scanned token"
              value={ticketCodeInput}
              onChange={(e) => setTicketCodeInput(e.target.value)}
              className="font-mono"
              required
            />
            <Button
              type="submit"
              size="md"
              variant="gold"
              isLoading={isVerifying}
              disabled={!ticketCodeInput.trim()}
            >
              Verify Pass
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
