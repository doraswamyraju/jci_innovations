import { DEMO_USERS, BUSINESSES } from '../data/mockData';
import { loadStoredData, saveStoredData } from './storage';
import { apiGet, apiPost } from '../services/vpsApi';

export const DELETED_USERS_STORAGE_KEY = 'jci_deleted_user_ids';
export const DEMO_USER_IDS = new Set(
  DEMO_USERS.filter((u) => u.role !== 'super_admin').map((u) => u.id)
);

// Authoritative in-memory member list so large base64 documents/images never get lost
// or reverted to stale localStorage data if browser 5MB localStorage quota fills up.
let liveMembersMemoryCache = null;

function stripLargeBase64FromMemberForStorage(member) {
  if (!member || typeof member !== 'object') return member;
  const slimVal = (val) =>
    typeof val === 'string' && val.startsWith('data:') && val.length > 8000 ? '' : val;

  return {
    ...member,
    aadhaarProof: member.aadhaarProof
      ? { ...member.aadhaarProof, image: slimVal(member.aadhaarProof.image) }
      : member.aadhaarProof,
    paymentProof: member.paymentProof
      ? { ...member.paymentProof, receiptImage: slimVal(member.paymentProof.receiptImage) }
      : member.paymentProof,
    jciIdProof: member.jciIdProof
      ? { ...member.jciIdProof, image: slimVal(member.jciIdProof.image) }
      : member.jciIdProof,
    businessBanner: slimVal(member.businessBanner),
    spouseAvatar: slimVal(member.spouseAvatar),
    documents: Array.isArray(member.documents)
      ? member.documents.map((d) => (d ? { ...d, dataUrl: slimVal(d.dataUrl), image: slimVal(d.image) } : d))
      : member.documents,
    products: Array.isArray(member.products)
      ? member.products.map((p) => (p ? { ...p, image: slimVal(p.image) } : p))
      : member.products
  };
}

export function persistUsersSafeCache(usersList) {
  if (!Array.isArray(usersList)) return;
  liveMembersMemoryCache = usersList;
  if (typeof window === 'undefined') return;
  try {
    // Remove legacy duplicate key that doubled localStorage consumption
    localStorage.removeItem('jci_db_users');
  } catch {
    // ignore
  }
  try {
    localStorage.setItem('jci_users', JSON.stringify(usersList));
  } catch {
    // Browser localStorage (~5MB) exceeded: keep full high-res objects in memory & persist slim copy to localStorage
    try {
      const slim = usersList.map(stripLargeBase64FromMemberForStorage);
      localStorage.setItem('jci_users', JSON.stringify(slim));
    } catch {
      try {
        const superSlim = usersList.map((u) => ({
          ...stripLargeBase64FromMemberForStorage(u),
          avatar:
            typeof u.avatar === 'string' && u.avatar.startsWith('data:') && u.avatar.length > 4000
              ? ''
              : u.avatar,
          businessLogo:
            typeof u.businessLogo === 'string' && u.businessLogo.startsWith('data:') && u.businessLogo.length > 4000
              ? ''
              : u.businessLogo
        }));
        localStorage.setItem('jci_users', JSON.stringify(superSlim));
      } catch (err) {
        console.warn('[StorageEngine] Unable to cache members locally:', err);
      }
    }
  }
}

export function isMemberSuspended(user) {
  if (!user) return false;
  return (
    String(user.status || '').trim().toLowerCase() === 'suspended' ||
    String(user.accountStatus || '').trim().toUpperCase() === 'SUSPENDED'
  );
}

export function normalizeMembersList(rawUsers, deletedKeys = getDeletedUserKeys()) {
  if (!Array.isArray(rawUsers)) return [];
  const deletedSet = new Set(deletedKeys.map((v) => String(v).toLowerCase()));
  const isDeleted = (u) =>
    !u ||
    !u.id ||
    deletedSet.has(String(u.id).toLowerCase()) ||
    (u.email && deletedSet.has(String(u.email).trim().toLowerCase()));

  const mergedMap = new Map();
  for (const user of rawUsers) {
    if (isDeleted(user)) continue;
    const demoFallback = DEMO_USERS.find(
      (d) =>
        d.id === user.id ||
        (d.email && user.email && d.email.toLowerCase() === user.email.toLowerCase())
    );
    const suspended = isMemberSuspended(user);

    mergedMap.set(user.id, {
      ...(demoFallback || {}),
      ...user,
      status: suspended ? 'Suspended' : (user.status || demoFallback?.status || 'Active'),
      approvalStatus: user.approvalStatus || demoFallback?.approvalStatus || 'APPROVED',
      accountStatus: suspended
        ? 'SUSPENDED'
        : (user.accountStatus || demoFallback?.accountStatus || 'ACTIVE'),
      jciJourney: user.jciJourney || demoFallback?.jciJourney || buildDefaultJourney(user),
      products: Array.isArray(user.products) ? user.products : demoFallback?.products || []
    });
  }

  return Array.from(mergedMap.values());
}

export function getDeletedUserKeys() {
  const raw = loadStoredData(DELETED_USERS_STORAGE_KEY, []);
  return Array.isArray(raw) ? raw : [];
}

export function markUsersDeleted(usersOrIds = []) {
  const existing = new Set(getDeletedUserKeys().map((v) => String(v).toLowerCase()));
  for (const item of usersOrIds) {
    if (!item) continue;
    if (typeof item === 'string') {
      existing.add(item.toLowerCase());
    } else {
      if (item.id) existing.add(String(item.id).toLowerCase());
      if (item.email) existing.add(String(item.email).trim().toLowerCase());
    }
  }
  const next = Array.from(existing);
  saveStoredData(DELETED_USERS_STORAGE_KEY, next);
  return next;
}

export function clearDeletedUserMark(idOrEmail) {
  if (!idOrEmail) return;
  const target = String(idOrEmail).trim().toLowerCase();
  const next = getDeletedUserKeys().filter((k) => String(k).toLowerCase() !== target);
  saveStoredData(DELETED_USERS_STORAGE_KEY, next);
}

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
    awards: ['Verified JCI Tirupati Innovations Member']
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
 * Loads ALL member records (including pending & super_admin) from storage.
 * Once 'jci_users' is initialized, respects deletions permanently and never
 * re-injects deleted demo/dummy members back into the roster.
 */
export function getAllMembersRaw() {
  const deletedKeys = getDeletedUserKeys();
  if (Array.isArray(liveMembersMemoryCache)) {
    return normalizeMembersList(liveMembersMemoryCache, deletedKeys);
  }

  const stored = loadStoredData('jci_users', null);
  const deletedSet = new Set(deletedKeys.map((v) => String(v).toLowerCase()));
  const isDeleted = (u) =>
    !u ||
    !u.id ||
    deletedSet.has(String(u.id).toLowerCase()) ||
    (u.email && deletedSet.has(String(u.email).trim().toLowerCase()));

  if (!Array.isArray(stored)) {
    const initial = DEMO_USERS.filter((d) => !isDeleted(d)).map((demo) => ({
      ...demo,
      approvalStatus: demo.approvalStatus || 'APPROVED',
      accountStatus: demo.accountStatus || 'ACTIVE'
    }));
    persistUsersSafeCache(initial);
    return initial;
  }

  const normalized = normalizeMembersList(stored, deletedKeys);
  liveMembersMemoryCache = normalized;
  return normalized;
}

export async function fetchMembersFromServer() {
  const res = await apiGet('/api/members');
  if (!res.ok || !res.data) return null;

  const deletedKeys = Array.isArray(res.data.deletedUserKeys)
    ? res.data.deletedUserKeys
    : getDeletedUserKeys();

  if (Array.isArray(res.data.deletedUserKeys)) {
    saveStoredData(DELETED_USERS_STORAGE_KEY, res.data.deletedUserKeys);
  }
  if (Array.isArray(res.data.users)) {
    const normalized = normalizeMembersList(res.data.users, deletedKeys);
    persistUsersSafeCache(normalized);
    return normalized;
  }
  return null;
}

export function syncMemberUpsertToServer(memberRecord) {
  if (!memberRecord) return Promise.resolve({ ok: false });
  return apiPost('/api/members', { action: 'upsert', member: memberRecord });
}

export function syncMembersReplaceToServer(usersList, deletedKeys = getDeletedUserKeys()) {
  return apiPost('/api/members', {
    action: 'replace',
    users: usersList,
    deletedUserKeys: deletedKeys
  });
}

/**
 * Upserts a member into localStorage 'jci_users' and syncs to VPS API.
 */
export function upsertStoredMember(memberRecord, options = {}) {
  clearDeletedUserMark(memberRecord?.id);
  clearDeletedUserMark(memberRecord?.email);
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
  persistUsersSafeCache(nextList);
  if (!options.skipServerSync) {
    syncMemberUpsertToServer(memberRecord);
  }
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
      !isMemberSuspended(u) &&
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
  const partnerLoMembers = [];

  for (const member of members) {
    if (member.affiliationType === 'OTHER_LO') {
      partnerLoMembers.push(member);
    } else if (member.memberTypeSection === 'PST' || isPresident(member) || isSecretary(member) || isTreasurer(member)) {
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

  return {
    pst,
    loOfficers,
    generalMembers,
    partnerLoMembers,
    allPublic: members,
    hostLoTotal: pst.length + loOfficers.length + generalMembers.length
  };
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

  if (isMemberSuspended(target)) {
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
 * Backward-compatible product approval status helper.
 * Legacy items created before moderation existed default to 'APPROVED'.
 */
export function getProductApprovalStatus(product) {
  const status = String(product?.approvalStatus || '').toUpperCase();
  if (status === 'PENDING_APPROVAL' || status === 'PENDING') return 'PENDING_APPROVAL';
  if (status === 'REJECTED') return 'REJECTED';
  return 'APPROVED';
}

export function isProductPubliclyApproved(product) {
  return getProductApprovalStatus(product) === 'APPROVED';
}

/**
 * Membership Fee Payment Status helper.
 * Existing approved members without an explicit status default to 'PAID'
 * so reminders appear only when Admin marks a member 'UNPAID' (or pending review).
 */
export function getFeePaymentStatus(member) {
  const raw = String(member?.feePaymentStatus || '').toUpperCase();
  if (raw === 'UNPAID' || raw === 'DUE') return 'UNPAID';
  if (raw === 'PENDING_VERIFICATION' || raw === 'PENDING') return 'PENDING_VERIFICATION';
  if (raw === 'EXEMPT' || raw === 'WAIVED') return 'EXEMPT';
  if (raw === 'PAID') return 'PAID';
  return member?.affiliationType === 'OTHER_LO' ? 'EXEMPT' : 'PAID';
}

/**
 * Computes profile completeness percentage and missing items list
 * for Admin reminders and member completion banners.
 */
export function computeProfileCompletion(member = {}) {
  const hasRealAvatar = Boolean(
    member?.avatar &&
    typeof member.avatar === 'string' &&
    !member.avatar.includes('photo-1534528741775-53994a69daeb')
  );
  const hasSocial = Boolean(
    member?.socialLinks &&
    Object.values(member.socialLinks).some((v) => String(v || '').trim().length > 0)
  );
  const checks = [
    { key: 'avatar', label: 'Profile Photo', done: hasRealAvatar },
    { key: 'businessName', label: 'Business Name', done: Boolean(member?.businessName && String(member.businessName).trim()) },
    { key: 'businessLogo', label: 'Business Logo', done: Boolean(member?.businessLogo) },
    { key: 'businessBanner', label: 'Cover Banner', done: Boolean(member?.businessBanner) },
    { key: 'birthday', label: 'Birthday', done: Boolean(member?.birthday && String(member.birthday).trim()) },
    { key: 'aadhaar', label: 'Aadhaar KYC', done: Boolean(member?.aadhaarProof?.image) },
    { key: 'social', label: 'Social Links', done: hasSocial },
    { key: 'products', label: 'Products / Services', done: Array.isArray(member?.products) && member.products.length > 0 }
  ];
  const completedCount = checks.filter((c) => c.done).length;
  const missing = checks.filter((c) => !c.done).map((c) => c.label);
  return {
    percent: Math.round((completedCount / checks.length) * 100),
    completedCount,
    totalCount: checks.length,
    missing
  };
}

/**
 * Flattens product/service submissions across all non-super-admin members
 * for the Admin Panel Product Approvals queue.
 */
export function getProductSubmissionsList(usersList = [], statusFilter = 'ALL') {
  if (!Array.isArray(usersList)) return [];
  const items = [];
  for (const member of usersList) {
    if (!member || member.role === 'super_admin' || !Array.isArray(member.products)) continue;
    member.products.forEach((product, productIndex) => {
      if (!product || !product.name) return;
      const approvalStatus = getProductApprovalStatus(product);
      if (statusFilter !== 'ALL' && approvalStatus !== statusFilter) return;
      items.push({
        key: `${member.id}::${product.id || product.slug || productIndex}`,
        member,
        product: { ...product, approvalStatus },
        productIndex,
        approvalStatus
      });
    });
  }
  return items.sort((a, b) => {
    const rank = (s) => (s === 'PENDING_APPROVAL' ? 0 : s === 'REJECTED' ? 1 : 2);
    const diff = rank(a.approvalStatus) - rank(b.approvalStatus);
    if (diff !== 0) return diff;
    const aTs = Date.parse(a.product.submittedAt || a.product.reviewedAt || '') || 0;
    const bTs = Date.parse(b.product.submittedAt || b.product.reviewedAt || '') || 0;
    return bTs - aTs;
  });
}

/**
 * Normalizes a member's complete list of products/services with slug, displayMode ('PRICE' | 'ENQUIRY'),
 * featured flag, approvalStatus, image fallback, and highlights.
 * By default returns ONLY Admin-approved products for public pages.
 * Pass `{ includeUnapproved: true }` for owner/admin management & review views.
 */
export function resolveMemberProducts(member, options = {}) {
  if (!member) return [];
  const includeUnapproved = Boolean(options?.includeUnapproved);
  const matchedBiz = findMatchingBusiness(member);
  const hasExplicitProducts = Array.isArray(member.products) && member.products.length > 0;
  const sourceList = hasExplicitProducts
    ? member.products
    : matchedBiz?.productsAndServices || [];

  const rawList = includeUnapproved
    ? sourceList
    : sourceList.filter((item) => isProductPubliclyApproved(item));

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
      approvalStatus: getProductApprovalStatus(item),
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

export function findMemberProduct(member, productSlug, options = {}) {
  const products = resolveMemberProducts(member, options);
  return products.find((p) => p.slug === productSlug) || null;
}

export const SOCIAL_PLATFORM_BASES = {
  instagram: 'https://www.instagram.com/',
  facebook: 'https://www.facebook.com/',
  linkedin: 'https://www.linkedin.com/in/',
  youtube: 'https://www.youtube.com/@',
  x: 'https://x.com/'
};

export function normalizeSocialUrl(value, platform = 'instagram') {
  const trimmed = String(value || '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^(www\.)?(instagram\.com|facebook\.com|fb\.com|linkedin\.com|youtube\.com|youtu\.be|x\.com|twitter\.com)\//i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  const handle = trimmed.replace(/^@+/, '');
  const base = SOCIAL_PLATFORM_BASES[platform] || 'https://';
  return `${base}${handle}`;
}

export function normalizeSocialLinks(rawLinks = {}) {
  const src = rawLinks && typeof rawLinks === 'object' ? rawLinks : {};
  return {
    instagram: String(src.instagram || '').trim(),
    facebook: String(src.facebook || '').trim(),
    linkedin: String(src.linkedin || '').trim(),
    youtube: String(src.youtube || '').trim(),
    x: String(src.x || '').trim()
  };
}

export const MOCK_BUSINESS_IDS = new Set(['biz-1', 'biz-2', 'biz-3', 'biz-4', 'biz-5', 'biz-6']);

export function getIstDateKey(offsetDays = 0) {
  const istMs = Date.now() + offsetDays * 86400000 + 330 * 60 * 1000;
  return new Date(istMs).toISOString().slice(0, 10);
}

export function getOrderedSpotlightBusinesses() {
  return getPublicChapterMembers()
    .filter((m) => m.businessName && String(m.businessName).trim().length > 0)
    .sort((a, b) => {
      const aTs = Date.parse(a.createdAt || a.updatedAt || '') || 0;
      const bTs = Date.parse(b.createdAt || b.updatedAt || '') || 0;
      if (aTs !== bTs) return aTs - bTs;
      return String(a.id || '').localeCompare(String(b.id || ''));
    });
}

function formatMemberAsSpotlight(member) {
  if (!member) return null;
  return {
    id: member.id,
    name: member.businessName,
    ownerName: member.fullName,
    ownerAvatar: member.avatar,
    ownerDesignation: member.designation || 'Verified Jaycee Member',
    chapter: member.homeChapter || member.chapter || 'JCI Tirupati Innovations',
    category: member.businessCategory || 'Member Enterprise',
    logo: member.businessLogo || member.avatar || '',
    hasCustomBusinessLogo: Boolean(member.businessLogo),
    banner: member.businessBanner || '',
    tagline: member.businessTagline || '',
    description:
      member.jciJourney?.bio ||
      member.businessTagline ||
      'Verified Jaycee-owned business listed on JCI Tirupati Innovations.',
    memberOffer:
      member.memberDiscount ||
      'Direct priority support and member B2B collaboration for fellow Jaycees.',
    whatsapp: member.whatsapp || (member.phone || '').replace(/[^0-9]/g, ''),
    phone: member.phone || '',
    socialLinks: member.socialLinks || {}
  };
}

export function getAutoSpotlightForOffset(offsetDays = 0) {
  const ordered = getOrderedSpotlightBusinesses();
  if (ordered.length === 0) return null;
  const dayNumber = Math.floor((Date.now() + offsetDays * 86400000 + 330 * 60 * 1000) / 86400000);
  const index = ((dayNumber % ordered.length) + ordered.length) % ordered.length;
  const formatted = formatMemberAsSpotlight(ordered[index]);
  return {
    ...formatted,
    rotationIndex: index + 1,
    totalCount: ordered.length,
    dateKey: getIstDateKey(offsetDays)
  };
}

export function resolveLiveBusinessSpotlight(customSpotlight = null) {
  const todayKey = getIstDateKey(0);
  const storedSiteSettings = loadStoredData('jci_site_settings', null);
  const cloudOverride = storedSiteSettings?.dailySpotlightOverride || null;
  const activePin =
    (customSpotlight && customSpotlight.pinnedDate === todayKey ? customSpotlight : null) ||
    (cloudOverride && cloudOverride.pinnedDate === todayKey ? cloudOverride : null);

  if (activePin && activePin.name && !MOCK_BUSINESS_IDS.has(activePin.id)) {
    const matched = getPublicChapterMembers().find(
      (m) => m.id === activePin.id || (m.businessName && m.businessName === activePin.name)
    );
    const hasCustomBusinessLogo = Boolean(matched?.businessLogo || activePin.businessLogo);
    return {
      ...activePin,
      isManualOverride: true,
      ownerAvatar: activePin.ownerAvatar || matched?.avatar || activePin.logo,
      logo: matched?.businessLogo || activePin.businessLogo || activePin.logo || matched?.avatar || '',
      hasCustomBusinessLogo,
      banner: matched?.businessBanner || activePin.businessBanner || activePin.banner || '',
      socialLinks: matched?.socialLinks || activePin.socialLinks || {}
    };
  }

  // Automatic 24-hour sequential rotation across all approved member businesses
  return getAutoSpotlightForOffset(0);
}

function matchesMonthDay(dateStr, targetMmDd) {
  if (!dateStr) return false;
  const s = String(dateStr).trim();
  // Match YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    return s.slice(5, 10) === targetMmDd;
  }
  return false;
}

export function getTodayMilestonesFromMembers() {
  const now = new Date();
  const targetMmDd = `${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const publicMembers = getPublicChapterMembers();

  const birthdaysToday = publicMembers
    .filter((m) => matchesMonthDay(m.birthday, targetMmDd))
    .map((m) => ({
      id: m.id,
      name: m.fullName,
      role: m.designation || 'Active Member',
      chapter: m.homeChapter || m.chapter || 'JCI Tirupati Innovations',
      avatar: m.avatar
    }));

  const anniversariesToday = publicMembers
    .filter((m) => m.maritalStatus === 'MARRIED' && matchesMonthDay(m.anniversary, targetMmDd))
    .map((m) => ({
      id: m.id,
      names: m.spouseName ? `${m.fullName} & ${m.spouseName}` : m.fullName,
      years: 'Wedding Anniversary',
      chapter: m.homeChapter || m.chapter || 'JCI Tirupati Innovations',
      avatar: m.spouseAvatar || m.avatar
    }));

  return { birthdaysToday, anniversariesToday };
}
