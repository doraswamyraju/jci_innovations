import { DEMO_USERS, BUSINESSES } from '../data/mockData';
import { loadStoredData, saveStoredData } from './storage';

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

/**
 * Loads ALL member records (including pending & super_admin) from storage,
 * overlaid cleanly onto DEMO_USERS defaults so admin edits, Google signups,
 * product updates, and JCI journey edits are preserved.
 */
export function getAllMembersRaw() {
  const stored = loadStoredData('jci_users', null);
  const baseList = Array.isArray(stored) && stored.length > 0 ? stored : [];

  const mergedMap = new Map();

  for (const demo of DEMO_USERS) {
    mergedMap.set(demo.id, {
      ...demo,
      approvalStatus: demo.approvalStatus || 'APPROVED',
      accountStatus: demo.accountStatus || 'ACTIVE'
    });
  }

  for (const user of baseList) {
    if (!user || !user.id) continue;
    const demoFallback =
      mergedMap.get(user.id) ||
      DEMO_USERS.find(
        (d) => d.email && user.email && d.email.toLowerCase() === user.email.toLowerCase()
      );

    mergedMap.set(user.id, {
      ...(demoFallback || {}),
      ...user,
      approvalStatus: user.approvalStatus || demoFallback?.approvalStatus || 'APPROVED',
      accountStatus: user.accountStatus || demoFallback?.accountStatus || 'ACTIVE',
      jciJourney: user.jciJourney || demoFallback?.jciJourney || buildDefaultJourney(user),
      products:
        Array.isArray(user.products) && user.products.length > 0
          ? user.products
          : demoFallback?.products || []
    });
  }

  return Array.from(mergedMap.values());
}

/**
 * Upserts a member into localStorage 'jci_users' and returns the updated array.
 */
export function upsertStoredMember(memberRecord) {
  const all = getAllMembersRaw();
  const emailLower = memberRecord.email?.toLowerCase();
  const existingIdx = all.findIndex(
    (u) => u.id === memberRecord.id || (emailLower && u.email?.toLowerCase() === emailLower)
  );

  let nextList;
  if (existingIdx >= 0) {
    nextList = all.map((u, i) => (i === existingIdx ? { ...u, ...memberRecord } : u));
  } else {
    nextList = [memberRecord, ...all];
  }
  saveStoredData('jci_users', nextList);
  return nextList;
}

/**
 * Finds any registered user by email (case-insensitive).
 */
export function findMemberByEmail(email) {
  if (!email) return null;
  const emailLower = email.trim().toLowerCase();
  return getAllMembersRaw().find((u) => u.email?.toLowerCase() === emailLower) || null;
}

/**
 * Returns ONLY approved, non-suspended, non-super-admin chapter members
 * for the public "Our Members" directory.
 */
export function getPublicChapterMembers() {
  return getAllMembersRaw().filter(
    (u) =>
      u.role !== 'super_admin' &&
      u.status !== 'Suspended' &&
      u.approvalStatus === 'APPROVED'
  );
}

/**
 * Classifies approved public members into PST (President, Secretary, Treasurer),
 * LO Officers, and Chapter Members.
 */
export function getCategorizedMembers() {
  const members = getPublicChapterMembers();

  const isPresident = (u) =>
    u.role === 'president' ||
    (/\bpresident\b/i.test(u.designation || '') &&
      !/vice\s*president|past\s*president/i.test(u.designation || ''));
  const isSecretary = (u) =>
    /\bsecretary\b/i.test(u.designation || '') || /\bsecretary\b/i.test(u.roleTitle || '');
  const isTreasurer = (u) =>
    /\btreasurer\b/i.test(u.designation || '') || /\btreasurer\b/i.test(u.roleTitle || '');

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

  pst.sort((a, b) => {
    const rank = (u) => (isPresident(u) ? 1 : isSecretary(u) ? 2 : 3);
    return rank(a) - rank(b);
  });

  return { pst, loOfficers, generalMembers, allPublic: members };
}

/**
 * Resolves a member profile for public viewing (or owner/admin preview if pending).
 */
export function resolveProfileForViewer(memberId, viewerUser) {
  if (!memberId) return { member: null, status: 'not_found' };
  const all = getAllMembersRaw();
  const target = all.find(
    (m) => m.id === memberId || m.membershipId === memberId
  );

  if (!target || target.role === 'super_admin') {
    return { member: null, status: 'not_found' };
  }

  if (target.status === 'Suspended') {
    return { member: null, status: 'suspended' };
  }

  if (target.approvalStatus === 'APPROVED') {
    return { member: target, status: 'approved' };
  }

  const isOwner =
    viewerUser &&
    (viewerUser.id === target.id ||
      (viewerUser.email && target.email && viewerUser.email.toLowerCase() === target.email.toLowerCase()));
  const isAdminViewer = viewerUser && (viewerUser.role === 'president' || viewerUser.role === 'super_admin');

  if (isOwner || isAdminViewer) {
    return { member: target, status: 'pending_preview' };
  }

  return { member: null, status: 'pending_hidden' };
}

/**
 * Legacy helper kept for compatibility (only returns publicly approved members).
 */
export function findMemberById(memberId) {
  if (!memberId) return null;
  const all = getPublicChapterMembers();
  return all.find((m) => m.id === memberId || m.membershipId === memberId) || null;
}

/**
 * Finds matching business showcase record if present in BUSINESSES mock list.
 */
export function findMatchingBusiness(member) {
  if (!member) return null;
  return (
    BUSINESSES.find(
      (b) =>
        (member.businessName && b.name.toLowerCase() === member.businessName.toLowerCase()) ||
        (member.fullName && b.ownerName.toLowerCase() === member.fullName.toLowerCase())
    ) || null
  );
}
