import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BrowserMultiFormatReader,
  ChecksumException,
  FormatException,
  NotFoundException,
} from '@zxing/library';
import {
  CheckCircle2,
  XCircle,
  Camera,
  CameraOff,
  SwitchCamera,
  RotateCcw,
  Ticket,
  User,
  Calendar,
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

export function extractTokenFromCode(rawInput: string): string {
  const trimmed = rawInput.trim();
  if (!trimmed) return '';

  // Support JSON QR payload
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as Record<string, unknown>;
      const candidates = [
        parsed.token,
        parsed.ticketId,
        parsed.id,
        parsed.code,
        parsed.ticket_code,
      ];
      for (const candidate of candidates) {
        if (typeof candidate === 'string' && candidate.trim()) {
          return candidate.trim();
        }
        if (typeof candidate === 'number') {
          return String(candidate);
        }
      }
    } catch {
      // Fall back to URL or raw string
    }
  }

  // Support verification URL query parameter (?ticket=... or ?token=...)
  if (trimmed.includes('ticket=') || trimmed.includes('token=')) {
    try {
      const url = new URL(trimmed);
      const param = url.searchParams.get('ticket') || url.searchParams.get('token');
      if (param && param.trim()) return param.trim();
    } catch {
      const match = trimmed.match(/[?&](?:ticket|token)=([^&#]+)/i);
      if (match && match[1]) {
        try {
          return decodeURIComponent(match[1]).trim();
        } catch {
          return match[1].trim();
        }
      }
    }
  }

  return trimmed;
}

export const GateScannerPage: React.FC<GateScannerPageProps> = ({ onBack }) => {
  const [ticketCodeInput, setTicketCodeInput] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [isInitializingCamera, setIsInitializingCamera] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [scanResult, setScanResult] = useState<{
    status: 'success' | 'duplicate' | 'invalid' | null;
    holderName?: string;
    tier?: string;
    event?: string;
    eventDate?: string;
    timeCheckedIn?: string;
    message?: string;
  }>({ status: null });

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const codeReaderRef = useRef<BrowserMultiFormatReader | null>(null);
  const isVerifyingRef = useRef(false);
  const isMountedRef = useRef(true);
  const cameraSessionRef = useRef(0);

  const stopCamera = useCallback(() => {
    cameraSessionRef.current += 1;
    try {
      codeReaderRef.current?.reset();
    } catch {
      // Ignore reset errors
    }

    const videoEl = videoRef.current;
    if (videoEl && videoEl.srcObject) {
      const stream = videoEl.srcObject as MediaStream;
      stream.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // Ignore track stop errors
        }
      });
      videoEl.srcObject = null;
    }

    setIsCameraActive(false);
    setIsInitializingCamera(false);
  }, []);

  const handleVerifyToken = useCallback(async (codeToTest?: string) => {
    const rawCode = codeToTest ?? ticketCodeInput;
    const token = extractTokenFromCode(rawCode);
    if (!token || isVerifyingRef.current) return;

    isVerifyingRef.current = true;
    setIsVerifying(true);
    setScanResult({ status: null });

    try {
      if (!isApiConfigured()) {
        setScanResult({
          status: 'invalid',
          message: 'Ticket verification service is temporarily unavailable. Please try again shortly.',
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
        eventDate: eventData.date ? String(eventData.date) : undefined,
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
      isVerifyingRef.current = false;
      setIsVerifying(false);
    }
  }, [ticketCodeInput]);

  const startCamera = useCallback(
    async (preferredFacing?: 'environment' | 'user') => {
      if (typeof window === 'undefined') return;

      const videoEl = videoRef.current;
      if (!videoEl) return;

      if (!window.isSecureContext) {
        setCameraError(
          'Camera access requires a secure HTTPS connection. Please enter the ticket code manually below.'
        );
        return;
      }

      if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
        setCameraError(
          'Camera is unavailable on this browser or device. Please enter the ticket code manually below.'
        );
        return;
      }

      const targetFacing = preferredFacing ?? facingMode;
      stopCamera();

      const sessionId = ++cameraSessionRef.current;
      setCameraError(null);
      setIsCameraActive(true);
      setIsInitializingCamera(true);

      if (!codeReaderRef.current) {
        codeReaderRef.current = new BrowserMultiFormatReader();
      }
      const reader = codeReaderRef.current;

      const decodeCallback = (
        result: { getText: () => string } | undefined,
        err: unknown
      ) => {
        if (!isMountedRef.current || cameraSessionRef.current !== sessionId) return;

        if (result && !isVerifyingRef.current) {
          const scannedText = result.getText().trim();
          if (scannedText) {
            stopCamera();
            setTicketCodeInput(scannedText);
            void handleVerifyToken(scannedText);
          }
          return;
        }

        if (
          err &&
          !(err instanceof NotFoundException) &&
          !(err instanceof ChecksumException) &&
          !(err instanceof FormatException)
        ) {
          // Non-fatal frame decode noise; ignore unless fatal stream error occurs on promise rejection
        }
      };

      try {
        await reader.decodeFromConstraints(
          { video: { facingMode: { ideal: targetFacing } } },
          videoEl,
          decodeCallback
        );
        if (!isMountedRef.current || cameraSessionRef.current !== sessionId) {
          stopCamera();
          return;
        }
        setIsInitializingCamera(false);
      } catch (primaryErr: any) {
        if (!isMountedRef.current || cameraSessionRef.current !== sessionId) return;

        const errName = String(primaryErr?.name || '');
        if (errName === 'OverconstrainedError' || errName === 'ConstraintNotSatisfiedError') {
          try {
            await reader.decodeFromConstraints({ video: true }, videoEl, decodeCallback);
            if (!isMountedRef.current || cameraSessionRef.current !== sessionId) {
              stopCamera();
              return;
            }
            setIsInitializingCamera(false);
            return;
          } catch (fallbackErr: any) {
            primaryErr = fallbackErr;
          }
        }

        stopCamera();
        const finalErrName = String(primaryErr?.name || '');
        if (finalErrName === 'NotAllowedError' || finalErrName === 'PermissionDeniedError') {
          setCameraError(
            'Camera permission denied. Allow camera access in your browser settings and tap "Start Camera", or enter the ticket code manually.'
          );
        } else if (finalErrName === 'NotFoundError' || finalErrName === 'DevicesNotFoundError') {
          setCameraError(
            'No camera device was detected. Connect a camera or enter the ticket code manually below.'
          );
        } else {
          setCameraError(
            'Could not initialize camera stream. Please check browser permissions or enter the ticket code manually.'
          );
        }
      }
    },
    [facingMode, handleVerifyToken, stopCamera]
  );

  // Auto-initialize camera when the scanner page opens and clean up on unmount
  useEffect(() => {
    isMountedRef.current = true;
    const timer = setTimeout(() => {
      if (isMountedRef.current) {
        void startCamera('environment');
      }
    }, 100);

    return () => {
      isMountedRef.current = false;
      clearTimeout(timer);
      stopCamera();
    };
    // Run only on mount/unmount so camera restarts aren't triggered by callback identity updates
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleToggleCamera = () => {
    if (isCameraActive) {
      stopCamera();
    } else {
      void startCamera(facingMode);
    }
  };

  const handleFlipCamera = () => {
    const nextFacing = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextFacing);
    void startCamera(nextFacing);
  };

  const handleScanNext = () => {
    setTicketCodeInput('');
    setScanResult({ status: null });
    void startCamera(facingMode);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void handleVerifyToken();
  };

  return (
    <div className="pt-24 sm:pt-28 pb-28 sm:pb-24 max-w-3xl mx-auto px-3.5 sm:px-6 lg:px-8">
      {/* Back button */}
      <button
        type="button"
        onClick={() => {
          stopCamera();
          onBack();
        }}
        className="inline-flex items-center gap-2 text-xs font-mono font-bold text-zinc-400 hover:text-white transition-colors cursor-pointer mb-6"
      >
        <ArrowLeft className="w-4 h-4 text-[#E5A93C]" />
        <span>BACK TO CONSOLE</span>
      </button>

      <div className="bg-[#0E0E18] rounded-3xl border border-white/10 p-5 sm:p-10 shadow-2xl space-y-6 text-center">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E5A93C]/15 border border-[#E5A93C]/40 text-[#FDE68A] text-xs font-mono uppercase tracking-widest mb-2">
            <ShieldCheck className="w-3.5 h-3.5 text-[#E5A93C]" />
            Door Marshal & Gate Security
          </div>
          <h1 className="text-2xl sm:text-3xl font-black font-serif text-white tracking-tight">
            SUB-SECOND <span className="text-gold-metallic">GATE SCANNER</span>
          </h1>
          <p className="text-xs text-zinc-400 mt-1">
            Point camera at attendee QR pass or enter ticket code below
          </p>
        </div>

        {/* Live Camera Viewfinder Box */}
        <div className="max-w-lg mx-auto space-y-3">
          <div className="relative h-72 sm:h-80 rounded-3xl overflow-hidden bg-black border-2 border-[#E5A93C]/40 flex items-center justify-center">
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              onPlaying={() => setIsInitializingCamera(false)}
              className={`absolute inset-0 w-full h-full object-cover ${
                isCameraActive ? 'block' : 'hidden'
              }`}
            />

            {isCameraActive && (
              <div className="absolute inset-0 bg-black/20 pointer-events-none" />
            )}

            {/* Animated Scan Line */}
            {(isCameraActive || isVerifying) && (
              <div
                className="absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-[#E5A93C] to-transparent shadow-[0_0_15px_#E5A93C] animate-bounce pointer-events-none z-10"
                style={{ animationDuration: '2s' }}
              />
            )}

            {/* Reticle Frame */}
            <div className="w-48 h-48 border-2 border-white/30 rounded-2xl relative flex items-center justify-center z-10 pointer-events-none">
              <div className="absolute -top-1 -left-1 w-7 h-7 border-t-4 border-l-4 border-[#E5A93C] rounded-tl-lg" />
              <div className="absolute -top-1 -right-1 w-7 h-7 border-t-4 border-r-4 border-[#E5A93C] rounded-tr-lg" />
              <div className="absolute -bottom-1 -left-1 w-7 h-7 border-b-4 border-l-4 border-[#E5A93C] rounded-bl-lg" />
              <div className="absolute -bottom-1 -right-1 w-7 h-7 border-b-4 border-r-4 border-[#E5A93C] rounded-br-lg" />

              {(!isCameraActive || isInitializingCamera || isVerifying) && (
                <div className="text-center px-3.5 py-2.5 bg-black/70 backdrop-blur-sm rounded-xl whitespace-nowrap">
                  {isVerifying || isInitializingCamera ? (
                    <Loader2 className="w-8 h-8 text-[#E5A93C] mx-auto mb-1.5 animate-spin" />
                  ) : (
                    <Camera className="w-8 h-8 text-[#E5A93C] mx-auto mb-1.5 opacity-80" />
                  )}
                  <span className="text-[11px] font-mono text-zinc-200 block whitespace-nowrap">
                    {isVerifying
                      ? 'Verifying ticket...'
                      : isInitializingCamera
                      ? 'Starting camera...'
                      : 'Tap Start Camera'}
                  </span>
                </div>
              )}
            </div>

            <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between gap-2 text-[10px] text-zinc-300 font-mono z-10 pointer-events-none bg-black/50 backdrop-blur-xs px-2.5 py-1 rounded-full border border-white/10">
              <span className="flex items-center gap-1.5 whitespace-nowrap">
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    isCameraActive ? 'bg-emerald-400 animate-ping' : 'bg-zinc-500'
                  }`}
                />
                <span>{isCameraActive ? 'CAMERA SCANNING' : 'SCANNER STANDBY'}</span>
              </span>
              <span className="whitespace-nowrap">LIVE CHECK-IN</span>
            </div>
          </div>

          {/* Camera Controls */}
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <Button
              type="button"
              size="sm"
              variant={isCameraActive ? 'glass' : 'gold'}
              onClick={handleToggleCamera}
              leftIcon={
                isCameraActive ? (
                  <CameraOff className="w-4 h-4 text-rose-400" />
                ) : (
                  <Camera className="w-4 h-4" />
                )
              }
              className="font-bold cursor-pointer whitespace-nowrap"
            >
              {isCameraActive ? 'Stop Camera' : 'Start Camera'}
            </Button>

            {isCameraActive && (
              <Button
                type="button"
                size="sm"
                variant="glass"
                onClick={handleFlipCamera}
                leftIcon={<SwitchCamera className="w-4 h-4 text-[#E5A93C]" />}
                className="cursor-pointer whitespace-nowrap"
              >
                Flip Camera
              </Button>
            )}
          </div>

          {cameraError && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs text-left">
              {cameraError}
            </div>
          )}
        </div>

        {/* Results Banner */}
        {scanResult.status === 'success' && (
          <div className="p-4 sm:p-5 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-left max-w-lg mx-auto space-y-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
              <span className="font-bold text-sm font-serif text-white">
                {scanResult.message || 'VERIFIED ACCESS GRANTED'}
              </span>
            </div>

            <div className="space-y-1.5 text-xs bg-black/30 rounded-xl p-3 border border-white/10">
              <p className="flex items-center gap-2 text-white">
                <User className="w-3.5 h-3.5 text-[#E5A93C] shrink-0" />
                <span>
                  Attendee: <strong>{scanResult.holderName}</strong>
                </span>
              </p>
              <p className="flex items-center gap-2 text-emerald-300 font-mono">
                <Ticket className="w-3.5 h-3.5 text-[#E5A93C] shrink-0" />
                <span>
                  {scanResult.tier} • {scanResult.event}
                </span>
              </p>
              {scanResult.eventDate && (
                <p className="flex items-center gap-2 text-zinc-300 font-mono">
                  <Calendar className="w-3.5 h-3.5 text-[#E5A93C] shrink-0" />
                  <span>{scanResult.eventDate}</span>
                </p>
              )}
              {scanResult.timeCheckedIn && (
                <span className="text-[10px] text-zinc-400 block pt-1">
                  Verified at {scanResult.timeCheckedIn}
                </span>
              )}
            </div>

            <Button
              type="button"
              size="sm"
              variant="gold"
              onClick={handleScanNext}
              leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
              className="w-full font-bold cursor-pointer"
            >
              Scan Next Ticket
            </Button>
          </div>
        )}

        {scanResult.status === 'duplicate' && (
          <div className="p-4 sm:p-5 rounded-2xl bg-amber-500/15 border border-amber-500/40 text-amber-300 text-left max-w-lg mx-auto space-y-3">
            <div className="flex items-center gap-2">
              <XCircle className="w-5 h-5 text-amber-400 shrink-0" />
              <span className="font-bold text-sm font-serif text-white">ALREADY SCANNED / USED</span>
            </div>
            <p className="text-xs text-amber-200">{scanResult.message}</p>
            <Button
              type="button"
              size="sm"
              variant="glass"
              onClick={handleScanNext}
              leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
              className="w-full cursor-pointer"
            >
              Scan Next Ticket
            </Button>
          </div>
        )}

        {scanResult.status === 'invalid' && (
          <div className="p-4 sm:p-5 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-left max-w-lg mx-auto space-y-3">
            <div className="flex items-center gap-2">
              <XCircle className="w-5 h-5 text-rose-400 shrink-0" />
              <span className="font-bold text-sm font-serif text-white">INVALID / UNRECOGNIZED PASS</span>
            </div>
            <p className="text-xs">{scanResult.message || 'Ticket token could not be verified.'}</p>
            <Button
              type="button"
              size="sm"
              variant="glass"
              onClick={handleScanNext}
              leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
              className="w-full cursor-pointer"
            >
              Scan Next Ticket
            </Button>
          </div>
        )}

        {/* Manual / Hardware Scanner Lookup */}
        <form onSubmit={handleSubmit} className="pt-4 border-t border-white/8 max-w-lg mx-auto">
          <label className="text-[11px] font-mono uppercase text-zinc-400 block mb-1.5 text-left">
            Ticket Code or QR Scan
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
              className="whitespace-nowrap shrink-0"
            >
              Verify Pass
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
