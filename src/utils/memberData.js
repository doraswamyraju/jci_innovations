import { DEMO_USERS, BUSINESSES } from '../data/mockData';
import { loadStoredData, saveStoredData } from './storage';

const CATEGORY_DEFAULT_IMAGES = {
  'Technology & Software': 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&auto=format&fit=crop&q=80',
  'Construction & Real Estate': 'https://images.unsplash.com/photo-1503387762-592deb58ef4e?w=800&auto=format&fit=crop&q=80',
  'Healthcare & Clinics': 'https://images.unsplash.com/photo-1579684385127-1ef15d508118?w=800&auto=format&fit=crop&q=80',
  'Legal & Financial Services': 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=800&auto=format&fit=crop&q=80',
  'Hospitality & Events': 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?w=800&auto=format&fit=crop&q=80',
  'Manufacturing & Fabrication': 'https://images.unsplash.com/photo-1509391365360-2e959784a276?w=800&auto=format&fit=crop&q=80'
};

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

export function slugifyProductName(name = '', index = 0) {
  const clean = String(name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return clean || `offering-${index + 1}`;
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
    if (member.memberTypeSection === 'PST' || isPresident(member) || isSecretary(member) || isTreasurer(member)) {
      pst.push(member);
    } else if (member.memberTypeSection === 'LO_OFFICERS' || member.role === 'officer') {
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

/**
 * Resolves a BUSINESSES directory card into its owner's member record
 * so clicking any business opens their dedicated /#profile/<id> website.
 */
export function resolveBusinessToMember(biz) {
  if (!biz) return null;
  const publicMembers = getPublicChapterMembers();
  const match = publicMembers.find(
    (m) =>
      (biz.name && m.businessName?.toLowerCase() === biz.name.toLowerCase()) ||
      (biz.ownerName && m.fullName?.toLowerCase() === biz.ownerName.toLowerCase()) ||
      (biz.email && m.email?.toLowerCase() === biz.email.toLowerCase())
  );
  if (match) return match;

  // Fallback synthetic member wrapper linked to biz.id
  return {
    id: biz.id,
    role: 'member',
    roleTitle: 'Verified Business Member',
    fullName: biz.ownerName,
    membershipId: `JCI-TI-${biz.id.toUpperCase()}`,
    designation: biz.ownerDesignation || 'Jaycee Entrepreneur',
    chapter: biz.chapter || 'JCI Tirupati Innovations',
    phone: biz.phone,
    whatsapp: biz.whatsapp,
    email: biz.email,
    avatar: biz.logo,
    website: biz.website,
    businessName: biz.name,
    businessCategory: biz.category,
    businessTagline: biz.tagline,
    businessAddress: biz.address,
    memberDiscount: biz.memberOffer,
    approvalStatus: 'APPROVED',
    products: (biz.productsAndServices || []).map((p) => ({
      name: p.name,
      desc: p.desc,
      displayMode: 'ENQUIRY',
      featured: true
    }))
  };
}

/**
 * Normalizes a member's complete list of products/services with slug, displayMode ('PRICE' | 'ENQUIRY'),
 * featured flag, image fallback, and highlights.
 */
export function resolveMemberProducts(member) {
  if (!member) return [];
  const matchedBiz = findMatchingBusiness(member);
  const rawList =
    Array.isArray(member.products) && member.products.length > 0
      ? member.products
      : matchedBiz?.productsAndServices || [];

  const fallbackImg =
    matchedBiz?.coverImage ||
    CATEGORY_DEFAULT_IMAGES[member.businessCategory] ||
    'https://images.unsplash.com/photo-1497366216548-37526070297c?w=800&auto=format&fit=crop&q=80';

  const usedSlugs = new Set();

  return rawList.map((item, idx) => {
    let baseSlug = item.slug || slugifyProductName(item.name, idx);
    let slug = baseSlug;
    let counter = 2;
    while (usedSlugs.has(slug)) {
      slug = `${baseSlug}-${counter++}`;
    }
    usedSlugs.add(slug);

    const hasPrice = Boolean(item.price && String(item.price).trim().length > 0);
    const displayMode = item.displayMode
      ? item.displayMode.toUpperCase() === 'ENQUIRY'
        ? 'ENQUIRY'
        : 'PRICE'
      : hasPrice
      ? 'PRICE'
      : 'ENQUIRY';

    return {
      ...item,
      slug,
      index: idx,
      category: item.category || member.businessCategory || 'Products & Services',
      displayMode: displayMode === 'PRICE' && !hasPrice ? 'ENQUIRY' : displayMode,
      price: item.price || '',
      featured: item.featured !== false,
      image: item.image || fallbackImg,
      desc: item.desc || 'Verified offering provided by JCI Tirupati Innovations member enterprise.',
      fullDesc:
        item.fullDesc ||
        `${item.desc || ''} Delivered with trusted Jaycee accountability by ${member.businessName || member.fullName} in ${member.businessAddress || 'Tirupati'}.`.trim(),
      highlights:
        Array.isArray(item.highlights) && item.highlights.length > 0
          ? item.highlights
          : [
              'JCI Verified Member Quality Assurance',
              member.memberDiscount ? `Member Privilege: ${member.memberDiscount}` : 'Dedicated Customer Support in Tirupati',
              'Direct Owner Consultation via Call or WhatsApp'
            ]
    };
  });
}

export function findMemberProduct(member, productSlug) {
  const products = resolveMemberProducts(member);
  return products.find((p) => p.slug === productSlug) || null;
}
