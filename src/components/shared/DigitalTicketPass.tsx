import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Calendar, Clock, MapPin, QrCode, ShieldCheck, Sparkles } from 'lucide-react';
import { PurchasedTicket } from '../../types';
import { formatDate, formatNaira } from '../../utils/formatters';
import { deriveSecurityCode, resolveTicketTierTheme } from '../../utils/ticketThemes';

export interface DigitalTicketPassProps {
  ticket: PurchasedTicket;
  allTierPrices?: number[];
  className?: string;
}

export const DigitalTicketPass: React.FC<DigitalTicketPassProps> = ({
  ticket,
  allTierPrices,
  className = '',
}) => {
  const [qrCodeUrl, setQrCodeUrl] = useState<string>('');
  const theme = resolveTicketTierTheme(ticket.tierName, ticket.pricePaid, allTierPrices);
  const securityCode = deriveSecurityCode(ticket.ticketId);
  const qrValue = ticket.qrCodeValue || ticket.ticketId;

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(qrValue, {
      width: 280,
      margin: 1,
      color: {
        dark: '#080808',
        light: '#FFFFFF',
      },
      errorCorrectionLevel: 'M',
    })
      .then((url) => {
        if (active) setQrCodeUrl(url);
      })
      .catch(() => {
        if (active) {
          setQrCodeUrl(
            `https://api.qrserver.com/v1/create-qr-code/?size=280x280&data=${encodeURIComponent(qrValue)}`
          );
        }
      });

    return () => {
      active = false;
    };
  }, [qrValue]);

  const admitLabel =
    ticket.quantity > 1
      ? `ADMIT ${ticket.quantity} • ${formatNaira(ticket.pricePaid)}`
      : `ADMIT ONE • ${formatNaira(ticket.pricePaid)}`;

  return (
    <div
      className={`relative w-full max-w-[390px] mx-auto rounded-2xl overflow-hidden border text-[#F5F3EE] select-none transition-all duration-300 ${className}`}
      style={{
        background: `linear-gradient(180deg, ${theme.bgStart} 0%, ${theme.bgMid} 52%, ${theme.bgEnd} 100%)`,
        borderColor: theme.border,
        boxShadow: `0 24px 60px rgba(0, 0, 0, 0.92), 0 0 36px ${theme.glow}, inset 0 0 0 1px ${theme.innerBorder}`,
      }}
    >
      {/* Background Geometric Material Pattern */}
      <div className="absolute inset-0 pointer-events-none opacity-15 overflow-hidden">
        {theme.patternType === 'grid' && (
          <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
            <defs>
              <pattern id="etx-pass-grid" width="10" height="10" patternUnits="userSpaceOnUse">
                <path
                  d="M 10 0 L 0 0 0 10"
                  fill="none"
                  stroke={theme.accent}
                  strokeWidth="0.22"
                  opacity="0.5"
                />
              </pattern>
            </defs>
            <rect width="100" height="100" fill="url(#etx-pass-grid)" />
          </svg>
        )}
        {theme.patternType === 'concentric' && (
          <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
            <circle cx="50" cy="30" r="60" stroke={theme.accent} strokeWidth="0.22" fill="none" />
            <circle cx="50" cy="30" r="45" stroke={theme.accent} strokeWidth="0.16" fill="none" />
            <circle cx="50" cy="30" r="30" stroke={theme.accent} strokeWidth="0.12" fill="none" />
          </svg>
        )}
        {theme.patternType === 'crystal' && (
          <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
            <path
              d="M0,0 L100,100 M100,0 L0,100 M50,0 L50,100 M0,50 L100,50"
              stroke={theme.accent}
              strokeWidth="0.18"
              fill="none"
            />
            <circle cx="50" cy="50" r="35" stroke={theme.accent} strokeWidth="0.22" fill="none" />
            <circle
              cx="50"
              cy="50"
              r="24"
              stroke={theme.accent}
              strokeWidth="0.16"
              strokeDasharray="1 1"
              fill="none"
            />
          </svg>
        )}
        {theme.patternType === 'club' && (
          <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
            <rect x="5" y="5" width="90" height="90" stroke={theme.accent} strokeWidth="0.25" fill="none" />
            <rect x="11" y="11" width="78" height="78" stroke={theme.highlight} strokeWidth="0.15" fill="none" />
          </svg>
        )}
      </div>

      {/* Corner Accent Brackets */}
      <div
        className="absolute top-2.5 left-2.5 w-2.5 h-2.5 border-t border-l pointer-events-none z-20"
        style={{ borderColor: theme.accent }}
      />
      <div
        className="absolute top-2.5 right-2.5 w-2.5 h-2.5 border-t border-r pointer-events-none z-20"
        style={{ borderColor: theme.accent }}
      />
      <div
        className="absolute bottom-2.5 left-2.5 w-2.5 h-2.5 border-b border-l pointer-events-none z-20"
        style={{ borderColor: theme.accent }}
      />
      <div
        className="absolute bottom-2.5 right-2.5 w-2.5 h-2.5 border-b border-r pointer-events-none z-20"
        style={{ borderColor: theme.accent }}
      />

      {/* Top Header Strip */}
      <div className="relative px-5 pt-4 pb-3 border-b border-white/10 flex items-center justify-between gap-3 z-10 bg-black/55 backdrop-blur-md">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-[10px]" style={{ color: theme.accent }}>
              ✦
            </span>
            <span className="font-bold tracking-[0.28em] text-xs text-[#F5F3EE] font-serif uppercase">
              ECHELONTIX
            </span>
          </div>
          <div className="text-[8.5px] text-zinc-400 mt-0.5 tracking-[0.24em] font-mono uppercase">
            DIGITAL ACCESS PASS
          </div>
        </div>

        {/* Tier Badge Pill */}
        <div
          className="inline-flex items-center justify-center gap-1.5 px-3 py-1 rounded-lg font-mono font-bold text-[10px] tracking-[0.18em] uppercase whitespace-nowrap shrink-0 border"
          style={{
            background: `linear-gradient(135deg, ${theme.badgeBgStart} 0%, ${theme.badgeBgEnd} 100%)`,
            borderColor: theme.accent,
            color: theme.highlight,
            boxShadow: `0 2px 12px ${theme.glow}`,
          }}
        >
          <span className="text-[9px] leading-none">✦</span>
          <span className="leading-none">{theme.badgeLabel}</span>
        </div>
      </div>

      {/* Hero Artwork + Authentication Seal */}
      <div className="relative w-full h-56 overflow-hidden bg-[#08080A]">
        <img
          src={ticket.eventImage}
          alt={ticket.eventTitle}
          className="w-full h-full object-cover object-center brightness-95"
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: `linear-gradient(180deg, rgba(8,8,10,0.35) 0%, rgba(8,8,10,0.22) 45%, ${theme.bgStart} 100%)`,
          }}
        />
        <div
          className="absolute top-0 inset-x-0 h-[1px] pointer-events-none"
          style={{
            background: `linear-gradient(90deg, transparent, ${theme.highlight}, transparent)`,
          }}
        />

        {/* Circular Authentication Seal */}
        <div
          className="absolute top-3.5 right-3.5 w-[78px] h-[78px] rounded-full flex items-center justify-center p-1 border bg-[#08080A]/90 backdrop-blur-md z-10"
          style={{
            borderColor: theme.accent,
            boxShadow: `0 6px 18px rgba(0,0,0,0.85), inset 0 0 12px ${theme.glow}`,
          }}
        >
          <div
            className="w-full h-full rounded-full border border-dashed flex flex-col items-center justify-center text-center px-1"
            style={{ borderColor: theme.mutedAccent }}
          >
            <span className="text-[6px] tracking-[0.22em] font-semibold text-zinc-400 uppercase leading-none">
              ECHELONTIX
            </span>
            <span
              className="my-0.5 font-bold tracking-[0.12em] uppercase text-[9.5px] font-serif leading-tight truncate max-w-[60px]"
              style={{ color: theme.highlight }}
            >
              {theme.badgeLabel}
            </span>
            <span
              className="text-[5.5px] tracking-[0.18em] font-semibold uppercase leading-none"
              style={{ color: theme.accent }}
            >
              VERIFIED PASS
            </span>
            <span className="mt-0.5 text-[7px] leading-none" style={{ color: theme.accent }}>
              ✦
            </span>
          </div>
        </div>

        {/* Event Title Overlay */}
        <div className="absolute bottom-3.5 left-5 right-5 z-10 text-left">
          <div
            className="text-[9.5px] mb-1 tracking-[0.22em] font-mono uppercase flex items-center gap-1.5"
            style={{ color: theme.highlight }}
          >
            <Sparkles className="w-3 h-3 shrink-0" style={{ color: theme.accent }} />
            <span>✦ EXCLUSIVE EVENT</span>
          </div>
          <h3 className="text-xl sm:text-2xl font-bold font-serif text-white tracking-wide leading-tight drop-shadow-lg line-clamp-2">
            {ticket.eventTitle}
          </h3>
          <p
            className="text-[11px] font-mono font-semibold tracking-wider uppercase mt-1"
            style={{ color: theme.accent }}
          >
            {admitLabel}
          </p>
        </div>
      </div>

      {/* Main Content Body */}
      <div className="relative px-4 sm:px-5 py-4 space-y-3.5 z-10 text-left">
        {/* 3-Column Date / Time / Venue Box */}
        <div
          className="relative grid grid-cols-3 gap-1.5 bg-black/55 p-3.5 rounded-xl border text-center backdrop-blur-md overflow-hidden"
          style={{
            borderColor: theme.border,
            boxShadow: `0 4px 18px ${theme.glow}`,
          }}
        >
          <div
            className="absolute top-0 left-4 right-4 h-[1px] pointer-events-none"
            style={{
              background: `linear-gradient(90deg, transparent, ${theme.highlight}, transparent)`,
            }}
          />

          <div
            className="flex flex-col items-center justify-start px-1.5 border-r min-w-0"
            style={{ borderColor: theme.innerBorder }}
          >
            <div
              className="p-1.5 rounded-full border mb-1.5"
              style={{
                borderColor: theme.innerBorder,
                backgroundColor: theme.glow,
              }}
            >
              <Calendar className="w-3.5 h-3.5" style={{ color: theme.highlight }} />
            </div>
            <span className="text-[8px] text-zinc-400 tracking-[0.18em] font-mono uppercase font-semibold">
              DATE
            </span>
            <span className="text-[11px] font-bold text-white mt-0.5 font-serif leading-tight break-words">
              {formatDate(ticket.eventDate)}
            </span>
          </div>

          <div
            className="flex flex-col items-center justify-start px-1.5 border-r min-w-0"
            style={{ borderColor: theme.innerBorder }}
          >
            <div
              className="p-1.5 rounded-full border mb-1.5"
              style={{
                borderColor: theme.innerBorder,
                backgroundColor: theme.glow,
              }}
            >
              <Clock className="w-3.5 h-3.5" style={{ color: theme.highlight }} />
            </div>
            <span className="text-[8px] text-zinc-400 tracking-[0.18em] font-mono uppercase font-semibold">
              TIME
            </span>
            <span className="text-[11px] font-bold text-white mt-0.5 font-serif leading-tight break-words">
              {ticket.eventTime || '08:00 PM'}
            </span>
          </div>

          <div className="flex flex-col items-center justify-start px-1.5 min-w-0">
            <div
              className="p-1.5 rounded-full border mb-1.5"
              style={{
                borderColor: theme.innerBorder,
                backgroundColor: theme.glow,
              }}
            >
              <MapPin className="w-3.5 h-3.5" style={{ color: theme.highlight }} />
            </div>
            <span className="text-[8px] text-zinc-400 tracking-[0.18em] font-mono uppercase font-semibold">
              VENUE
            </span>
            <span className="text-[11px] font-bold text-white mt-0.5 font-serif leading-tight line-clamp-2 break-words">
              {ticket.venue}
            </span>
          </div>
        </div>

        {/* Attendee & Credential Card */}
        <div
          className="p-3.5 sm:p-4 rounded-xl bg-black/45 border space-y-3"
          style={{ borderColor: theme.innerBorder }}
        >
          <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-2.5">
            <div className="min-w-0">
              <span className="text-[8.5px] text-zinc-400 tracking-widest font-mono uppercase block">
                ATTENDEE
              </span>
              <span className="text-sm sm:text-base font-bold text-white tracking-wide font-serif mt-0.5 block truncate">
                {ticket.holderName}
              </span>
            </div>
            <div className="text-right shrink-0">
              <span className="text-[8.5px] text-zinc-400 tracking-widest font-mono uppercase block">
                ACCESS TIER
              </span>
              <span
                className="text-xs font-semibold font-mono mt-0.5 block"
                style={{ color: theme.highlight }}
              >
                {ticket.seatNumber ? `${ticket.seatNumber} • ${theme.badgeLabel}` : theme.badgeLabel}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs pt-0.5">
            <div className="min-w-0">
              <span className="text-[8.5px] text-zinc-400 tracking-widest font-mono uppercase block">
                TICKET ID
              </span>
              <span
                className="font-mono font-bold tracking-wider text-xs block break-all mt-0.5"
                style={{ color: theme.accent }}
              >
                {ticket.ticketId}
              </span>
            </div>
            <div className="text-right min-w-0">
              <span className="text-[8.5px] text-zinc-400 tracking-widest font-mono uppercase block">
                SECURITY CODE
              </span>
              <span
                className="font-mono font-bold tracking-wider text-xs block mt-0.5"
                style={{ color: theme.highlight }}
              >
                {securityCode}
              </span>
            </div>
          </div>
        </div>

        {/* Entry QR Box */}
        <div
          className="bg-[#F8F7F4] text-black rounded-xl p-3.5 flex flex-col items-center justify-center text-center shadow-xl border"
          style={{ borderColor: theme.accent }}
        >
          <div className="flex items-center gap-1.5 text-[#080808] mb-1.5">
            <QrCode className="w-3.5 h-3.5 text-[#080808]" />
            <span className="text-[10px] font-bold tracking-[0.22em] text-[#080808] uppercase font-mono">
              YOUR ENTRY PASS
            </span>
          </div>

          <div className="p-2 bg-white rounded-xl border border-gray-200 shadow-inner my-1">
            {qrCodeUrl ? (
              <img
                src={qrCodeUrl}
                alt={`Entry QR Code for ${ticket.ticketId}`}
                className="w-32 h-32 sm:w-36 sm:h-36 object-contain block mx-auto"
              />
            ) : (
              <div className="w-32 h-32 sm:w-36 sm:h-36 bg-gray-100 flex items-center justify-center text-xs text-gray-500 font-mono">
                Generating Pass...
              </div>
            )}
          </div>

          <span className="text-[9px] font-semibold text-gray-600 tracking-wider uppercase mt-1 font-mono">
            SCAN AT ENTRANCE FOR VERIFIED ACCESS
          </span>

          <div className="mt-1.5 px-3 py-0.5 bg-gray-200/90 rounded-full text-[10px] font-mono font-bold text-gray-900 tracking-widest">
            ETX • {securityCode}
          </div>
        </div>

        {/* Verified Footer */}
        <div className="pt-2 text-center border-t border-white/10 space-y-1">
          <div
            className="flex items-center justify-center gap-1.5 text-[10px] font-semibold tracking-[0.18em] uppercase"
            style={{ color: theme.accent }}
          >
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" style={{ color: theme.accent }} />
            <span>VERIFIED DIGITAL CREDENTIAL</span>
          </div>
          <p className="text-[8.5px] text-zinc-400 tracking-[0.18em] font-mono uppercase">
            THIS TICKET IS UNIQUE & NON-TRANSFERABLE
          </p>
          <div className="text-[8px] text-zinc-500 tracking-[0.22em] font-mono uppercase">
            ECHELONTIX • WWW.ECHELONTIX.COM
          </div>
        </div>
      </div>
    </div>
  );
};
