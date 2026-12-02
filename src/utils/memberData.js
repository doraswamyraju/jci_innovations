import { DEMO_USERS, BUSINESSES } from '../data/mockData';
import { loadStoredData } from './storage';

/**
 * Loads live member profiles from storage, merging missing JCI journey defaults
 * and preserving any user-edited products, roles, or profile updates.
 */
export function getAllMembersMerged() {
  const stored = loadStoredData('jci_users', null);
  const baseList = Array.isArray(stored) && stored.length > 0 ? stored : [];

  const mergedMap = new Map();

  // First seed defaults from DEMO_USERS
  for (const demo of DEMO_USERS) {
    mergedMap.set(demo.id, { ...demo });
  }

  // Overlay stored live edits (and newly registered Google/created members)
  for (const user of baseList) {
    if (!user || !user.id) continue;
    const demoFallback = mergedMap.get(user.id) || DEMO_USERS.find(
      d => d.email && user.email && d.email.toLowerCase() === user.email.toLowerCase()
    );

    mergedMap.set(user.id, {
      ...(demoFallback || {}),
      ...user,
      jciJourney: user.jciJourney || demoFallback?.jciJourney || buildDefaultJourney(user),
      products: Array.isArray(user.products) && user.products.length > 0
        ? user.products
        : (demoFallback?.products || [])
    });
  }

  return Array.from(mergedMap.values());
}

/**
 * Returns chapter members visible publicly (strictly excluding super_admin).
 */
export function getPublicChapterMembers() {
  return getAllMembersMerged().filter(u => u.role !== 'super_admin' && u.status !== 'Suspended');
}

/**
 * Classifies public members into PST (President, Secretary, Treasurer),
 * LO Officers, and Chapter Members.
 */
export function getCategorizedMembers() {
  const members = getPublicChapterMembers();

  const isPresident = (u) => u.role === 'president' || /\bpresident\b/i.test(u.designation || '') && !/vice\s*president|past\s*president/i.test(u.designation || '');
  const isSecretary = (u) => /\bsecretary\b/i.test(u.designation || '') || /\bsecretary\b/i.test(u.roleTitle || '');
  const isTreasurer = (u) => /\btreasurer\b/i.test(u.designation || '') || /\btreasurer\b/i.test(u.roleTitle || '');

  const pst = [];
  const loOfficers = [];
  const generalMembers = [];

  for (const member of members) {
    if (isPresident(member) || isSecretary(member) || isTreasurer(member)) {
      pst.push(member);
    } else if (member.role === 'officer') {
      loOfficers.push(member);
    } else {
      generalMembers.push(member);
    }
  }

  // Sort PST consistently: President -> Secretary -> Treasurer
  pst.sort((a, b) => {
    const rank = (u) => (isPresident(u) ? 1 : isSecretary(u) ? 2 : 3);
    return rank(a) - rank(b);
  });

  return { pst, loOfficers, generalMembers, allPublic: members };
}

/**
 * Resolves a member profile by id (for /#profile/:id digital card URLs).
 */
export function findMemberById(memberId) {
  if (!memberId) return null;
  const all = getPublicChapterMembers();
  const direct = all.find(m => m.id === memberId);
  if (direct) return direct;

  // Fallback match by membershipId
  return all.find(m => m.membershipId === memberId) || null;
}

/**
 * Finds matching business showcase record if present in BUSINESSES mock list.
 */
export function findMatchingBusiness(member) {
  if (!member) return null;
  return BUSINESSES.find(
    b =>
      (member.businessName && b.name.toLowerCase() === member.businessName.toLowerCase()) ||
      (member.fullName && b.ownerName.toLowerCase() === member.fullName.toLowerCase())
  ) || null;
}

function buildDefaultJourney(user) {
  return {
    memberSince: '2026',
    bio: `${user.fullName || 'Jaycee Member'} is an active entrepreneur & community builder affiliated with JCI Tirupati Innovations (Zone XXVI (26)).`,
    milestones: [
      {
        year: '2026',
        role: user.designation || 'Active Member / Entrepreneur',
        highlight: 'Inducted into JCI Tirupati Innovations • Zone XXVI (26)'
      }
    ],
    awards: ['Verified JCI Innovations Member']
  };
}
