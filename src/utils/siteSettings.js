import { loadStoredData, saveStoredData } from './storage';
import { getPublicChapterMembers, resolveMemberProducts } from './memberData';

export const SITE_SETTINGS_STORAGE_KEY = 'jci_site_settings';

export const LEGACY_MOCK_CONNECT_IDS = new Set(['con-1', 'con-2', 'con-3']);

export const DEFAULT_SITE_SETTINGS = {
  // 'REFERRAL_DESK' (Option 3 default: focuses on verified businesses & referrals without public rupee totals)
  // 'LIVE_METRICS' (Super Admin toggled: displays actual live business counts, connects passed & verified ₹ closed value)
  publicB2BMode: 'REFERRAL_DESK',
  updatedAt: null,
  updatedBy: null
};

export function getSiteSettings() {
  const stored = loadStoredData(SITE_SETTINGS_STORAGE_KEY, null);
  if (!stored || typeof stored !== 'object') {
    return { ...DEFAULT_SITE_SETTINGS };
  }
  return {
    ...DEFAULT_SITE_SETTINGS,
    ...stored,
    publicB2BMode: stored.publicB2BMode === 'LIVE_METRICS' ? 'LIVE_METRICS' : 'REFERRAL_DESK'
  };
}

export function saveSiteSettings(nextSettings) {
  const normalized = {
    ...DEFAULT_SITE_SETTINGS,
    ...nextSettings,
    publicB2BMode: nextSettings?.publicB2BMode === 'LIVE_METRICS' ? 'LIVE_METRICS' : 'REFERRAL_DESK',
    updatedAt: new Date().toISOString()
  };
  saveStoredData(SITE_SETTINGS_STORAGE_KEY, normalized);
  return normalized;
}

export function filterRealConnects(connectFeed = []) {
  if (!Array.isArray(connectFeed)) return [];
  return connectFeed.filter((item) => item && !LEGACY_MOCK_CONNECT_IDS.has(item.id));
}

export function parseConnectValueINR(connect) {
  if (!connect) return 0;
  if (typeof connect.numericValueINR === 'number' && !Number.isNaN(connect.numericValueINR)) {
    return connect.numericValueINR;
  }
  if (connect.status !== 'CLOSED_WON') return 0;
  const raw = String(connect.valueINR || '').replace(/[^0-9.]/g, '');
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function formatCompactINR(amount) {
  const value = Number(amount || 0);
  if (!Number.isFinite(value) || value <= 0) return '₹ 0';
  if (value >= 10000000) return `₹ ${(value / 10000000).toFixed(2)} Cr`;
  if (value >= 100000) return `₹ ${(value / 100000).toFixed(2)} L`;
  return `₹ ${value.toLocaleString('en-IN')}`;
}

export function formatFullINR(amount) {
  const value = Number(amount || 0);
  if (!Number.isFinite(value) || value <= 0) return '₹ 0';
  return `₹ ${value.toLocaleString('en-IN')}`;
}

export function computeActualChapterMetrics(connectFeed = []) {
  const approvedMembers = getPublicChapterMembers();
  const businessOwners = approvedMembers.filter((m) => m.businessName && String(m.businessName).trim().length > 0);
  const offeringsCount = approvedMembers.reduce(
    (sum, member) => sum + resolveMemberProducts(member).length,
    0
  );

  const realConnects = filterRealConnects(connectFeed);
  const closedDeals = realConnects.filter(
    (c) => c.status === 'CLOSED_WON' || parseConnectValueINR(c) > 0
  );
  const totalTradeValueINR = closedDeals.reduce(
    (sum, deal) => sum + parseConnectValueINR(deal),
    0
  );

  return {
    approvedMembersCount: approvedMembers.length,
    businessesCount: businessOwners.length,
    offeringsCount,
    realConnects,
    connectsCount: realConnects.length,
    closedDealsCount: closedDeals.length,
    totalTradeValueINR,
    formattedFullINR: formatFullINR(totalTradeValueINR),
    formattedCompactINR: formatCompactINR(totalTradeValueINR)
  };
}
