import { loadStoredData, saveStoredData } from './storage';
import { apiGet, apiPost } from '../services/vpsApi';

export const MEMBER_TYPES_STORAGE_KEY = 'jci_member_types_config';

export const DEFAULT_MEMBER_TYPES = [
  {
    id: 'type-pst',
    name: 'PST (Executive Cabinet)',
    section: 'PST', // 'PST' | 'LO_OFFICERS' | 'MEMBERS'
    baseRole: 'president', // 'president' | 'officer' | 'member'
    portfolios: ['Chapter President', 'Chapter Secretary', 'Chapter Treasurer']
  },
  {
    id: 'type-vp',
    name: 'Vice Presidents',
    section: 'LO_OFFICERS',
    baseRole: 'officer',
    portfolios: [
      'VP - Business',
      'VP - Individual Development',
      'VP - Community',
      'VP - Management',
      'VP - International & Growth'
    ]
  },
  {
    id: 'type-director',
    name: 'Directors & LO Officers',
    section: 'LO_OFFICERS',
    baseRole: 'officer',
    portfolios: [
      'Director - Youth & Sports',
      'Director - Business Network',
      'Director - Training & EPS',
      'Director - Public Relations & Media'
    ]
  },
  {
    id: 'type-member',
    name: 'General Members',
    section: 'MEMBERS',
    baseRole: 'member',
    portfolios: ['Active Member / Entrepreneur', 'Charter Member', 'Lady Jaycee']
  },
  {
    id: 'type-partner-leader',
    name: 'Tirupati Partner LO Leaders',
    section: 'PARTNER_LO',
    baseRole: 'partner_leader',
    portfolios: ['LO President', 'LO Secretary', 'LO Project Chairperson']
  }
];

export function getMemberTypes() {
  const stored = loadStoredData(MEMBER_TYPES_STORAGE_KEY, null);
  if (!Array.isArray(stored) || stored.length === 0) {
    return DEFAULT_MEMBER_TYPES;
  }
  return stored.map((item) => ({
    ...item,
    portfolios: Array.isArray(item.portfolios) ? item.portfolios : []
  }));
}

export async function fetchMemberTypesFromServer() {
  const res = await apiGet('/api/member-types');
  if (res.ok && Array.isArray(res.data?.memberTypes) && res.data.memberTypes.length > 0) {
    saveStoredData(MEMBER_TYPES_STORAGE_KEY, res.data.memberTypes);
    return getMemberTypes();
  }
  return getMemberTypes();
}

export function saveMemberTypes(list) {
  const normalized = Array.isArray(list) && list.length > 0 ? list : DEFAULT_MEMBER_TYPES;
  saveStoredData(MEMBER_TYPES_STORAGE_KEY, normalized);
  apiPost('/api/member-types', { memberTypes: normalized });
  return normalized;
}

export function addMemberType({ name, section = 'LO_OFFICERS', baseRole = 'officer', portfolios = [] }) {
  const cleanName = String(name || '').trim();
  if (!cleanName) return getMemberTypes();
  const current = getMemberTypes();
  const nextType = {
    id: `type-${Date.now()}`,
    name: cleanName,
    section,
    baseRole,
    portfolios: Array.isArray(portfolios)
      ? portfolios.map((p) => String(p).trim()).filter(Boolean)
      : []
  };
  return saveMemberTypes([...current, nextType]);
}

export function deleteMemberType(typeId) {
  const current = getMemberTypes();
  const next = current.filter((t) => t.id !== typeId);
  return saveMemberTypes(next);
}

export function addPortfolioToMemberType(typeId, portfolioName) {
  const cleanPortfolio = String(portfolioName || '').trim();
  if (!cleanPortfolio) return getMemberTypes();
  const current = getMemberTypes();
  const next = current.map((t) => {
    if (t.id !== typeId) return t;
    if (t.portfolios.some((p) => p.toLowerCase() === cleanPortfolio.toLowerCase())) {
      return t;
    }
    return { ...t, portfolios: [...t.portfolios, cleanPortfolio] };
  });
  return saveMemberTypes(next);
}

export function removePortfolioFromMemberType(typeId, portfolioName) {
  const current = getMemberTypes();
  const next = current.map((t) => {
    if (t.id !== typeId) return t;
    return {
      ...t,
      portfolios: t.portfolios.filter((p) => p !== portfolioName)
    };
  });
  return saveMemberTypes(next);
}
