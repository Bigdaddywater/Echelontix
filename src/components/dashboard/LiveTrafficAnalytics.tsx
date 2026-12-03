import React from 'react';
import {
  Users,
  TrendingUp,
  Ticket,
  MapPin,
  CreditCard,
  Activity,
} from 'lucide-react';
import { EventItem } from '../../types';
import { formatDate, formatNaira, formatUSD } from '../../utils/formatters';

interface LiveTrafficAnalyticsProps {
  event: EventItem;
  currency: 'NGN' | 'USD';
}

export const LiveTrafficAnalytics: React.FC<LiveTrafficAnalyticsProps> = ({
  event,
  currency,
}) => {
  const ticketsSold = event.attendeesCount || 0;
  const maxCapacity = Math.max(1, event.maxCapacity || 100);
  const sellThroughPercent = Math.min(100, Math.round((ticketsSold / maxCapacity) * 100));
  const grossRevenue =
    event.revenue ?? event.startingPrice * ticketsSold;
  const tierCount = event.ticketTiers.length;

  return (
    <div className="space-y-6">
      {/* Event Telemetry Summary Banner */}
      <div className="p-6 rounded-3xl bg-linear-to-r from-[#121222] via-[#0E0E18] to-[#141420] border border-[#E5A93C]/30 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-[#E5A93C]/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
              <span className="text-xs font-mono uppercase font-bold text-emerald-400 tracking-wider">
                LIVE EVENT TELEMETRY
              </span>
            </div>
            <div className="flex items-baseline gap-3">
              <span className="text-3xl sm:text-4xl font-black font-mono text-white tracking-tight">
                {ticketsSold.toLocaleString()} / {maxCapacity.toLocaleString()}
              </span>
              <span className="text-sm font-medium text-zinc-300">
                passes issued for <span className="text-[#FDE68A] font-bold">"{event.title}"</span>
              </span>
            </div>
            <p className="text-xs text-zinc-400 mt-2 font-mono">
              {formatDate(event.date)} • {event.time} • {event.location.venue}
            </p>
          </div>

          <div className="bg-black/40 border border-white/10 p-4 rounded-2xl flex flex-col items-end gap-1.5 shrink-0">
            <span className="text-[10px] font-mono uppercase text-zinc-400">Capacity Sell-Through</span>
            <span className="text-2xl font-mono font-black text-[#E5A93C]">
              {sellThroughPercent}%
            </span>
          </div>
        </div>
      </div>

      {/* 4 Core Real Event Metric Tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-[#0E0E16] border border-white/8">
          <div className="flex items-center justify-between text-xs text-zinc-400 font-mono mb-1">
            <span>GROSS REVENUE</span>
            <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <span className="text-xl sm:text-2xl font-mono font-black text-white block">
            {currency === 'NGN' ? formatNaira(grossRevenue) : formatUSD(grossRevenue)}
          </span>
          <span className="text-[10px] text-zinc-400 font-mono">Backend dashboard total</span>
        </div>

        <div className="p-4 rounded-2xl bg-[#0E0E16] border border-white/8">
          <div className="flex items-center justify-between text-xs text-zinc-400 font-mono mb-1">
            <span>TICKETS ISSUED</span>
            <Users className="w-3.5 h-3.5 text-indigo-400" />
          </div>
          <span className="text-xl sm:text-2xl font-mono font-black text-white block">
            {ticketsSold.toLocaleString()}
          </span>
          <span className="text-[10px] text-zinc-400 font-mono">Confirmed attendees</span>
        </div>

        <div className="p-4 rounded-2xl bg-[#0E0E16] border border-white/8">
          <div className="flex items-center justify-between text-xs text-zinc-400 font-mono mb-1">
            <span>TICKET TIERS</span>
            <Ticket className="w-3.5 h-3.5 text-[#FDE68A]" />
          </div>
          <span className="text-xl sm:text-2xl font-mono font-black text-white block">
            {tierCount}
          </span>
          <span className="text-[10px] text-zinc-400 font-mono">
            From {currency === 'NGN' ? formatNaira(event.startingPrice) : formatUSD(event.startingPrice)}
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-[#0E0E16] border border-white/8">
          <div className="flex items-center justify-between text-xs text-zinc-400 font-mono mb-1">
            <span>SELL-THROUGH</span>
            <Activity className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <span className="text-xl sm:text-2xl font-mono font-black text-white block">
            {sellThroughPercent}%
          </span>
          <span className="text-[10px] text-zinc-400 font-mono">{maxCapacity - ticketsSold} remaining</span>
        </div>
      </div>

      {/* Tier Breakdown & Venue / Payout Metadata */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 p-6 rounded-3xl bg-[#0E0E16] border border-white/10 shadow-xl space-y-4">
          <div className="pb-3 border-b border-white/8">
            <h3 className="text-base font-bold text-white font-serif">Ticket Tier Inventory</h3>
            <p className="text-xs text-zinc-400">Configured pricing and capacity for {event.title}</p>
          </div>

          <div className="space-y-3">
            {event.ticketTiers.map((tier) => {
              const sold = Math.max(0, tier.total - tier.available);
              const pct = tier.total > 0 ? Math.min(100, Math.round((sold / tier.total) * 100)) : 0;
              return (
                <div key={tier.id} className="p-3.5 rounded-2xl bg-[#12121D] border border-white/8 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-white">{tier.name}</span>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-[#FDE68A] font-bold">
                        {currency === 'NGN' ? formatNaira(tier.price) : formatUSD(tier.price)}
                      </span>
                      <span className="text-[10px] font-mono text-zinc-400">
                        {tier.available} / {tier.total} available
                      </span>
                    </div>
                  </div>
                  <div className="w-full bg-black/40 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-[#E5A93C] h-full rounded-full transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 p-6 rounded-3xl bg-[#0E0E16] border border-white/10 shadow-xl space-y-4">
          <div className="pb-3 border-b border-white/8">
            <h3 className="text-base font-bold text-white font-serif">Event Venue & Payout</h3>
            <p className="text-xs text-zinc-400">Live configuration synced with backend</p>
          </div>

          <div className="p-4 rounded-2xl bg-[#12121E] border border-white/6 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold text-white">
              <MapPin className="w-4 h-4 text-[#E5A93C]" />
              <span>{event.location.venue}</span>
            </div>
            <p className="text-xs text-zinc-400 pl-6">{event.location.address}</p>
            <p className="text-[11px] font-mono text-zinc-500 pl-6">{event.location.city}, {event.location.country}</p>
          </div>

          <div className="p-4 rounded-2xl bg-[#12121E] border border-white/6 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold text-white">
              <CreditCard className="w-4 h-4 text-emerald-400" />
              <span>Settlement Account</span>
            </div>
            {event.payout?.bank ? (
              <div className="pl-6 text-xs text-zinc-300 space-y-0.5">
                <p>{event.payout.bank}</p>
                <p className="font-mono text-[#FDE68A]">{event.payout.accountNumber}</p>
                <p className="text-[11px] text-zinc-400">{event.payout.accountName}</p>
              </div>
            ) : (
              <p className="text-xs text-zinc-400 pl-6">
                No bank payout details linked (free event or pending setup).
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
