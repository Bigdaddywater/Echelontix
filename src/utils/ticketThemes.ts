export type TicketTierRank = 'REGULAR' | 'VIP' | 'VVIP' | 'TABLE';

export interface LuxuryTicketTheme {
  rank: TicketTierRank;
  badgeLabel: string;
  bgStart: string;
  bgMid: string;
  bgEnd: string;
  accent: string;
  highlight: string;
  mutedAccent: string;
  border: string;
  innerBorder: string;
  glow: string;
  badgeBgStart: string;
  badgeBgEnd: string;
  patternType: 'grid' | 'concentric' | 'crystal' | 'club';
}

const RANK_THEMES: Record<TicketTierRank, Omit<LuxuryTicketTheme, 'badgeLabel'>> = {
  REGULAR: {
    rank: 'REGULAR',
    bgStart: '#16161A',
    bgMid: '#1E1E24',
    bgEnd: '#0B0B0E',
    accent: '#D4D4DC',
    highlight: '#F4F4F8',
    mutedAccent: '#9CA3AF',
    border: 'rgba(212, 212, 220, 0.35)',
    innerBorder: 'rgba(212, 212, 220, 0.2)',
    glow: 'rgba(212, 212, 220, 0.14)',
    badgeBgStart: '#2A2A32',
    badgeBgEnd: '#141418',
    patternType: 'grid',
  },
  VIP: {
    rank: 'VIP',
    bgStart: '#15110B',
    bgMid: '#1E180E',
    bgEnd: '#0A0805',
    accent: '#E5A93C',
    highlight: '#FDE68A',
    mutedAccent: '#C8A96B',
    border: 'rgba(229, 169, 60, 0.45)',
    innerBorder: 'rgba(229, 169, 60, 0.25)',
    glow: 'rgba(229, 169, 60, 0.2)',
    badgeBgStart: '#2E2312',
    badgeBgEnd: '#140E06',
    patternType: 'concentric',
  },
  VVIP: {
    rank: 'VVIP',
    bgStart: '#130D1E',
    bgMid: '#1C1230',
    bgEnd: '#08050E',
    accent: '#C084FC',
    highlight: '#E9D5FF',
    mutedAccent: '#A855F7',
    border: 'rgba(192, 132, 252, 0.5)',
    innerBorder: 'rgba(192, 132, 252, 0.28)',
    glow: 'rgba(168, 85, 247, 0.24)',
    badgeBgStart: '#2C184A',
    badgeBgEnd: '#120A21',
    patternType: 'crystal',
  },
  TABLE: {
    rank: 'TABLE',
    bgStart: '#1A0C12',
    bgMid: '#261119',
    bgEnd: '#090407',
    accent: '#FB7185',
    highlight: '#FDE68A',
    mutedAccent: '#F43F5E',
    border: 'rgba(251, 113, 133, 0.55)',
    innerBorder: 'rgba(253, 230, 138, 0.3)',
    glow: 'rgba(244, 63, 94, 0.26)',
    badgeBgStart: '#3D1322',
    badgeBgEnd: '#18070E',
    patternType: 'club',
  },
};

function inferRankFromName(tierName: string): TicketTierRank | null {
  const normalized = tierName.trim().toLowerCase();
  if (!normalized) return null;

  if (/\b(vvvip|table|cabana|suite|diamond|presidential|executive|royal|crown)\b/i.test(normalized)) {
    return 'TABLE';
  }
  if (/\b(vvip|platinum|backstage|ultra)\b/i.test(normalized) || /all.?access/i.test(normalized)) {
    return 'VVIP';
  }
  if (/\b(vip|gold|premium|priority|lounge|front)\b/i.test(normalized)) {
    return 'VIP';
  }
  if (/\b(regular|free|general|standard|early|silver|student|campus)\b/i.test(normalized)) {
    return 'REGULAR';
  }
  return null;
}

function inferRankFromPrice(pricePaid?: number, allTierPrices?: number[]): TicketTierRank {
  if (typeof pricePaid !== 'number' || Number.isNaN(pricePaid)) {
    return 'REGULAR';
  }

  if (Array.isArray(allTierPrices) && allTierPrices.length > 0) {
    const uniqueSorted = Array.from(
      new Set(allTierPrices.filter((p) => typeof p === 'number' && !Number.isNaN(p)))
    ).sort((a, b) => a - b);

    if (uniqueSorted.length > 1) {
      const idx = uniqueSorted.findIndex((p) => p >= pricePaid);
      const rankIndex = idx === -1 ? uniqueSorted.length - 1 : idx;
      if (uniqueSorted.length === 2) {
        return rankIndex === 0 ? 'REGULAR' : 'VIP';
      }
      if (uniqueSorted.length === 3) {
        return rankIndex === 0 ? 'REGULAR' : rankIndex === 1 ? 'VIP' : 'VVIP';
      }
      const ratio = rankIndex / (uniqueSorted.length - 1);
      if (ratio === 0) return 'REGULAR';
      if (ratio <= 0.45) return 'VIP';
      if (ratio <= 0.8) return 'VVIP';
      return 'TABLE';
    }
  }

  if (pricePaid <= 0 || pricePaid < 20000) return 'REGULAR';
  if (pricePaid < 75000) return 'VIP';
  if (pricePaid < 250000) return 'VVIP';
  return 'TABLE';
}

export function resolveTicketTierTheme(
  tierName: string,
  pricePaid?: number,
  allTierPrices?: number[]
): LuxuryTicketTheme {
  const rank = inferRankFromName(tierName) ?? inferRankFromPrice(pricePaid, allTierPrices);
  const cleanLabel = (tierName || rank).trim().toUpperCase();
  const badgeLabel = cleanLabel.length > 14 ? `${cleanLabel.slice(0, 12)}…` : cleanLabel;

  return {
    ...RANK_THEMES[rank],
    badgeLabel,
  };
}

export function deriveSecurityCode(ticketId: string): string {
  const cleaned = (ticketId || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  const suffix = (cleaned.slice(-4) || 'ETX1').padStart(4, 'X');
  return `${suffix}-SEC`;
}
