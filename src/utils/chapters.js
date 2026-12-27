import { loadStoredData, saveStoredData } from './storage';
import { apiGet } from '../services/vpsApi';

export const DEFAULT_CHAPTER_ID = 'jci-tirupati-innovations';
export const CHAPTERS_STORAGE_KEY = 'jci_chapters';

export const DEFAULT_CHAPTERS = [
  {
    id: 'jci-tirupati-innovations',
    name: 'JCI Tirupati Innovations',
    shortName: 'Innovations',
    zone: 'Zone XXVI (26)',
    city: 'Tirupati',
    isHost: true,
    status: 'APPROVED',
    tagline: 'Flagship Digital Business & Community Chapter',
    contactPhone: '7997991101',
    contactEmail: 'jcitirupatiinnovations@gmail.com',
    logoUrl: '',
    paymentQR: null
  },
  {
    id: 'jci-tirupati',
    name: 'JCI Tirupati',
    shortName: 'Tirupati',
    zone: 'Zone XXVI (26)',
    city: 'Tirupati',
    isHost: false,
    status: 'APPROVED',
    tagline: 'Tirupati Local Organization',
    contactPhone: '',
    contactEmail: '',
    logoUrl: '',
    paymentQR: null
  },
  {
    id: 'jci-tirupati-odyssey',
    name: 'JCI Tirupati Odyssey',
    shortName: 'Odyssey',
    zone: 'Zone XXVI (26)',
    city: 'Tirupati',
    isHost: false,
    status: 'APPROVED',
    tagline: 'Tirupati Local Organization',
    contactPhone: '',
    contactEmail: '',
    logoUrl: '',
    paymentQR: null
  },
  {
    id: 'jci-tirupati-power',
    name: 'JCI Tirupati Power',
    shortName: 'Power',
    zone: 'Zone XXVI (26)',
    city: 'Tirupati',
    isHost: false,
    status: 'APPROVED',
    tagline: 'Tirupati Local Organization',
    contactPhone: '',
    contactEmail: '',
    logoUrl: '',
    paymentQR: null
  },
  {
    id: 'jci-tirupati-smart-city',
    name: 'JCI Tirupati Smart City',
    shortName: 'Smart City',
    zone: 'Zone XXVI (26)',
    city: 'Tirupati',
    isHost: false,
    status: 'APPROVED',
    tagline: 'Tirupati Local Organization',
    contactPhone: '',
    contactEmail: '',
    logoUrl: '',
    paymentQR: null
  }
];

export const VISIBILITY_SCOPES = [
  {
    id: 'MY_LO',
    label: 'My LO Members Only',
    shortLabel: 'LO Only',
    desc: 'Visible only inside your chapter workspace & notified only to your LO members.'
  },
  {
    id: 'ALL_TIRUPATI_LOS',
    label: 'All Tirupati LOs',
    shortLabel: 'All Tirupati LOs',
    desc: 'Shared across every approved Tirupati JCI chapter & public Tirupati calendar.'
  },
  {
    id: 'SELECTED_LOS',
    label: 'Selected Tirupati LOs',
    shortLabel: 'Selected LOs',
    desc: 'Shared only with your LO and the specific partner chapters you check below.'
  }
];

export function slugifyChapterId(name = '') {
  const clean = String(name || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return clean || DEFAULT_CHAPTER_ID;
}

export function normalizeChapterName(name = '') {
  const trimmed = String(name || '').trim();
  return trimmed || 'JCI Tirupati Innovations';
}

export function resolveChapterId(record) {
  if (!record || typeof record !== 'object') return DEFAULT_CHAPTER_ID;
  if (record.chapterId && String(record.chapterId).trim()) {
    return slugifyChapterId(record.chapterId);
  }
  if (record.hostChapterId && String(record.hostChapterId).trim()) {
    return slugifyChapterId(record.hostChapterId);
  }
  const chName = record.homeChapter || record.chapter || '';
  if (chName && String(chName).trim()) {
    const slug = slugifyChapterId(chName);
    if (slug.startsWith('jci-')) return slug;
    return slug;
  }
  return DEFAULT_CHAPTER_ID;
}

export function getChapterNameById(chapterId, chaptersList = DEFAULT_CHAPTERS) {
  const id = slugifyChapterId(chapterId || DEFAULT_CHAPTER_ID);
  const found = (Array.isArray(chaptersList) ? chaptersList : DEFAULT_CHAPTERS).find((c) => c && c.id === id);
  if (found?.name) return found.name;
  const fallback = DEFAULT_CHAPTERS.find((c) => c.id === id);
  if (fallback?.name) return fallback.name;
  return id
    .split('-')
    .map((w) => (w.toLowerCase() === 'jci' ? 'JCI' : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(' ');
}

export function getStoredChapters() {
  const cached = loadStoredData(CHAPTERS_STORAGE_KEY, null);
  if (Array.isArray(cached) && cached.length > 0) return cached;
  return DEFAULT_CHAPTERS;
}

export async function fetchChaptersFromServer(viewer = null) {
  const params = new URLSearchParams();
  if (viewer?.id) params.set('viewerId', viewer.id);
  if (viewer?.role) params.set('viewerRole', viewer.role);
  const qs = params.toString();
  const res = await apiGet(`/api/chapters${qs ? `?${qs}` : ''}`);
  if (res?.ok && Array.isArray(res.data?.chapters)) {
    saveStoredData(CHAPTERS_STORAGE_KEY, res.data.chapters);
    return res.data.chapters;
  }
  return getStoredChapters();
}

export function isItemVisibleToChapter(item, viewerChapterId = DEFAULT_CHAPTER_ID, isSuperAdmin = false) {
  if (isSuperAdmin) return true;
  if (!item || typeof item !== 'object') return false;
  const scope = String(item.visibilityScope || 'ALL_TIRUPATI_LOS').toUpperCase();
  const hostId = resolveChapterId({ chapterId: item.hostChapterId || item.chapterId, chapter: item.chapter });
  const targetId = slugifyChapterId(viewerChapterId || DEFAULT_CHAPTER_ID);

  if (hostId === targetId) return true;
  if (scope === 'ALL_TIRUPATI_LOS') return true;
  if (scope === 'SELECTED_LOS') {
    const targets = Array.isArray(item.targetChapterIds)
      ? item.targetChapterIds.map((id) => slugifyChapterId(id))
      : [];
    return targets.includes(targetId);
  }
  return false;
}

export function getVisibilityScopeBadge(item) {
  const scope = String(item?.visibilityScope || 'ALL_TIRUPATI_LOS').toUpperCase();
  if (scope === 'MY_LO') {
    return { id: 'MY_LO', label: 'LO Only', bg: '#fef3c7', color: '#92400e', border: '#fcd34d' };
  }
  if (scope === 'SELECTED_LOS') {
    const count = Array.isArray(item?.targetChapterIds) ? item.targetChapterIds.length : 0;
    return {
      id: 'SELECTED_LOS',
      label: count > 0 ? `Shared (${count + 1} LOs)` : 'Selected LOs',
      bg: '#ede9fe',
      color: '#5b21b6',
      border: '#c4b5fd'
    };
  }
  return { id: 'ALL_TIRUPATI_LOS', label: 'All Tirupati LOs', bg: '#dcfce7', color: '#166534', border: '#86efac' };
}
