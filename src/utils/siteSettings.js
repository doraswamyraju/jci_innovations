import { apiGet, apiPost } from '../services/vpsApi';
import { loadStoredData, saveStoredData } from './storage';
import { getPublicChapterMembers, resolveMemberProducts } from './memberData';

export const SITE_SETTINGS_STORAGE_KEY = 'jci_site_settings';

export const LEGACY_MOCK_CONNECT_IDS = new Set(['con-1', 'con-2', 'con-3']);

export const DEFAULT_PAYMENT_QR_CONFIG = {
  qrImageDataUrl: '',
  upiId: 'jcitirupatiinnovations@sbi',
  feeAmountINR: '₹ 5,000',
  payeeName: 'JCI Tirupati Innovations',
  instructions: 'Scan the chapter Payment QR below, pay the JCI membership fee, and upload your payment screenshot / receipt along with the UTR reference.'
};

export const DEFAULT_SITE_SETTINGS = {
  // 'REFERRAL_DESK' (Option 3 default: focuses on verified businesses & referrals without public rupee totals)
  // 'LIVE_METRICS' (Super Admin toggled: displays actual live business counts, connects passed & verified ₹ closed value)
  publicB2BMode: 'REFERRAL_DESK',
  membershipPaymentQR: DEFAULT_PAYMENT_QR_CONFIG,
  publicEvents: [],
  merchantPerks: [],
  updatedAt: null,
  updatedBy: null
};

export function getSiteSettings() {
  const stored = loadStoredData(SITE_SETTINGS_STORAGE_KEY, null);
  if (!stored || typeof stored !== 'object') {
    return {
      ...DEFAULT_SITE_SETTINGS,
      membershipPaymentQR: { ...DEFAULT_PAYMENT_QR_CONFIG }
    };
  }
  return {
    ...DEFAULT_SITE_SETTINGS,
    ...stored,
    publicB2BMode: stored.publicB2BMode === 'LIVE_METRICS' ? 'LIVE_METRICS' : 'REFERRAL_DESK',
    membershipPaymentQR: {
      ...DEFAULT_PAYMENT_QR_CONFIG,
      ...(stored.membershipPaymentQR || {})
    }
  };
}

export async function syncSiteSettingsToCloud(normalizedSettings) {
  const vpsRes = await apiPost('/api/site-settings', normalizedSettings);
  if (vpsRes.ok) {
    return { ok: true, channel: 'vps' };
  }
  return { ok: false, error: vpsRes.error || 'Server sync unavailable' };
}

function hasCustomLocalSiteSettings(stored) {
  if (!stored || typeof stored !== 'object') return false;
  const qr = stored.membershipPaymentQR || {};
  return Boolean(
    qr.qrImageDataUrl ||
    (qr.upiId && qr.upiId !== DEFAULT_PAYMENT_QR_CONFIG.upiId) ||
    (qr.feeAmountINR && qr.feeAmountINR !== DEFAULT_PAYMENT_QR_CONFIG.feeAmountINR) ||
    (stored.publicB2BMode && stored.publicB2BMode !== 'REFERRAL_DESK') ||
    (Array.isArray(stored.publicEvents) && stored.publicEvents.length > 0) ||
    (Array.isArray(stored.merchantPerks) && stored.merchantPerks.length > 0)
  );
}

export async function seedSiteSettingsToVpsIfMissing(localSettings = null) {
  const stored = loadStoredData(SITE_SETTINGS_STORAGE_KEY, null);
  if (!hasCustomLocalSiteSettings(stored)) {
    return { ok: false, skipped: true };
  }
  const vpsRes = await apiGet('/api/site-settings');
  if (!vpsRes.ok || vpsRes.data?.siteSettings !== null) {
    return { ok: false, alreadySeeded: Boolean(vpsRes.data?.siteSettings) };
  }
  const source = localSettings || getSiteSettings();
  const normalized = {
    ...DEFAULT_SITE_SETTINGS,
    ...source,
    publicB2BMode: source.publicB2BMode === 'LIVE_METRICS' ? 'LIVE_METRICS' : 'REFERRAL_DESK',
    membershipPaymentQR: {
      ...DEFAULT_PAYMENT_QR_CONFIG,
      ...(source.membershipPaymentQR || {})
    },
    updatedAt: source.updatedAt || new Date().toISOString()
  };
  const syncRes = await syncSiteSettingsToCloud(normalized);
  return { ...syncRes, seeded: syncRes.ok, settings: normalized };
}

export async function fetchSiteSettingsFromCloud() {
  const vpsRes = await apiGet('/api/site-settings');
  if (vpsRes.ok && vpsRes.data?.siteSettings) {
    const cloudData = vpsRes.data.siteSettings;
    const localCurrent = getSiteSettings();
    const merged = {
      ...DEFAULT_SITE_SETTINGS,
      ...localCurrent,
      ...cloudData,
      publicB2BMode: cloudData.publicB2BMode === 'LIVE_METRICS' ? 'LIVE_METRICS' : 'REFERRAL_DESK',
      membershipPaymentQR: {
        ...DEFAULT_PAYMENT_QR_CONFIG,
        ...(cloudData.membershipPaymentQR || {})
      }
    };
    saveStoredData(SITE_SETTINGS_STORAGE_KEY, merged);
    return merged;
  }

  // If VPS does not yet have siteSettings stored, auto-seed existing custom Admin settings from this browser
  if (vpsRes.ok && vpsRes.data?.siteSettings === null) {
    const stored = loadStoredData(SITE_SETTINGS_STORAGE_KEY, null);
    if (hasCustomLocalSiteSettings(stored)) {
      const normalized = getSiteSettings();
      await syncSiteSettingsToCloud(normalized);
      return normalized;
    }
  }

  return getSiteSettings();
}

export function saveSiteSettings(nextSettings) {
  const current = getSiteSettings();
  const normalized = {
    ...current,
    ...nextSettings,
    publicB2BMode:
      (nextSettings?.publicB2BMode || current.publicB2BMode) === 'LIVE_METRICS'
        ? 'LIVE_METRICS'
        : 'REFERRAL_DESK',
    membershipPaymentQR: {
      ...DEFAULT_PAYMENT_QR_CONFIG,
      ...(current.membershipPaymentQR || {}),
      ...(nextSettings?.membershipPaymentQR || {})
    },
    updatedAt: new Date().toISOString()
  };
  saveStoredData(SITE_SETTINGS_STORAGE_KEY, normalized);
  syncSiteSettingsToCloud(normalized);
  return normalized;
}

/**
 * Compresses an uploaded image file cleanly into a lightweight DataURL
 * (with white background fill by default, or alpha-preserving PNG when preserveAlpha is true).
 */
export function readAndCompressImageFile(file, maxDim = 640, preserveAlpha = false) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('No file selected'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Unable to read image file'));
    reader.onload = (ev) => {
      const rawDataUrl = ev.target?.result;
      if (typeof rawDataUrl !== 'string') {
        reject(new Error('Invalid file data'));
        return;
      }
      const keepPng =
        preserveAlpha &&
        /png|webp|svg/i.test(file.type || '');
      if (preserveAlpha && /svg/i.test(file.type || '')) {
        resolve(rawDataUrl);
        return;
      }
      const img = new Image();
      img.onerror = () => resolve(rawDataUrl);
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        const width = Math.max(1, Math.round((img.width || maxDim) * scale));
        const height = Math.max(1, Math.round((img.height || maxDim) * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawDataUrl);
          return;
        }
        if (!keepPng) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', 0.8));
        } else {
          ctx.clearRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/png'));
        }
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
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
