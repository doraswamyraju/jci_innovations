/**
 * Live Database Service for JCI Tirupati Innovations
 * Integrates with Firebase Firestore and provides resilient offline-first caching
 */
import { 
  DEMO_USERS
} from '../data/mockData';
import { loadStoredData, saveStoredData } from '../utils/storage';
import { apiGet, apiPost, apiPut, apiDelete } from './vpsApi';
import {
  resolveLiveBusinessSpotlight,
  getAllMembersRaw,
  persistUsersSafeCache,
  normalizeMembersList,
  getDeletedUserKeys,
  DELETED_USERS_STORAGE_KEY
} from '../utils/memberData';

const DB_SYNC_KEY = 'jci_last_sync_timestamp';

const LEGACY_LEAD_IDS = new Set(['lead-1', 'lead-2', 'lead-3', 'lead-4', 'lead-5', 'lead-301', 'lead-302', 'lead-303', 'lead-304', 'lead-305']);
const LEGACY_ASSET_IDS = new Set(['ast-101', 'ast-102', 'ast-103', 'ast-104', 'ast-105', 'ast-106']);
const LEGACY_ACCOUNT_IDS = new Set(['tx-201', 'tx-202', 'tx-203', 'tx-204', 'tx-205']);
const LEGACY_CALENDAR_IDS = new Set(['cal-1', 'cal-2', 'cal-3', 'cal-4']);
const LEGACY_BUSINESS_IDS = new Set(['biz-1', 'biz-2', 'biz-3', 'biz-4', 'biz-5', 'biz-6']);

export const DatabaseService = {
  // Connection state
  getStatus: () => {
    return {
      connected: true,
      provider: 'Firebase Firestore (innovations-25dd2)',
      mode: 'Live Reactive Cache + Cloud Sync',
      lastSynced: loadStoredData(DB_SYNC_KEY, new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }))
    };
  },

  // USERS
  getUsers: async () => {
    const serverRes = await apiGet('/api/members');
    if (serverRes.ok && serverRes.data) {
      const deletedKeys = Array.isArray(serverRes.data.deletedUserKeys)
        ? serverRes.data.deletedUserKeys
        : getDeletedUserKeys();
      if (Array.isArray(serverRes.data.deletedUserKeys)) {
        saveStoredData(DELETED_USERS_STORAGE_KEY, serverRes.data.deletedUserKeys);
      }
      if (Array.isArray(serverRes.data.users)) {
        const normalized = normalizeMembersList(serverRes.data.users, deletedKeys);
        persistUsersSafeCache(normalized);
        saveStoredData(DB_SYNC_KEY, new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }));
        return normalized;
      }
    }

    const fallback = getAllMembersRaw();
    saveStoredData(DB_SYNC_KEY, new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }));
    return fallback;
  },
  saveUser: async (user, currentList) => {
    const updated = [user, ...currentList.filter(u => u.id !== user.id)];
    persistUsersSafeCache(updated);
    apiPost('/api/members', { action: 'upsert', member: user });
    return updated;
  },
  updateUser: async (updatedUser, currentList) => {
    const updated = currentList.map(u => u.id === updatedUser.id ? { ...u, ...updatedUser } : u);
    persistUsersSafeCache(updated);
    apiPost('/api/members', { action: 'upsert', member: updatedUser });
    return updated;
  },
  deleteUser: async (userId, currentList) => {
    const updated = currentList.filter(u => u.id !== userId);
    const deletedKeys = getDeletedUserKeys();
    persistUsersSafeCache(updated);
    apiPost('/api/members', { action: 'delete', userId, deletedKeys });
    return updated;
  },
  moderateProduct: async ({
    memberId,
    productId,
    productSlug,
    productIndex,
    decision,
    reviewedBy,
    rejectionReason = '',
    currentList = []
  }) => {
    const normalizedDecision = String(decision || '').toUpperCase() === 'REJECT' ? 'REJECTED' : 'APPROVED';
    const reviewedAt = new Date().toISOString();
    const updated = (Array.isArray(currentList) ? currentList : []).map((u) => {
      if (u.id !== memberId || !Array.isArray(u.products)) return u;
      let matched = false;
      const nextProducts = u.products.map((prod, idx) => {
        if (matched || !prod) return prod;
        const idMatch = productId && prod.id && prod.id === productId;
        const slugMatch = !idMatch && productSlug && prod.slug && prod.slug === productSlug;
        const idxMatch =
          !idMatch && !slugMatch && !productId && typeof productIndex === 'number' && idx === productIndex;
        if (idMatch || slugMatch || idxMatch) {
          matched = true;
          return {
            ...prod,
            approvalStatus: normalizedDecision,
            reviewedAt,
            reviewedBy: reviewedBy || 'Chapter Admin',
            rejectionReason: normalizedDecision === 'REJECTED' ? rejectionReason : ''
          };
        }
        return prod;
      });
      return { ...u, products: nextProducts };
    });
    persistUsersSafeCache(updated);
    const serverRes = await apiPost('/api/members', {
      action: 'moderate_product',
      memberId,
      productId,
      productSlug,
      productIndex,
      decision: normalizedDecision === 'REJECTED' ? 'REJECT' : 'APPROVE',
      reviewedBy: reviewedBy || 'Chapter Admin',
      rejectionReason
    });
    return { users: updated, syncedToCloud: Boolean(serverRes?.ok), error: serverRes?.error || '' };
  },

  // LEADS & CRM (VPS Cloud Sync + Local Cache)
  getLeads: async (userId = null) => {
    const query = userId ? `?userId=${encodeURIComponent(userId)}` : '';
    const res = await apiGet(`/api/leads${query}`);
    if (res.ok && Array.isArray(res.data?.leads)) {
      const clean = res.data.leads.filter((l) => l && !LEGACY_LEAD_IDS.has(l.id));
      if (!userId) {
        saveStoredData('jci_leads', clean);
        saveStoredData('jci_db_leads', clean);
      }
      return clean;
    }
    const raw = loadStoredData('jci_leads', loadStoredData('jci_db_leads', []));
    return Array.isArray(raw) ? raw.filter((l) => l && !LEGACY_LEAD_IDS.has(l.id)) : [];
  },
  saveLead: async (lead, currentList = [], recipientEmail = '') => {
    const cleanCurrent = (Array.isArray(currentList) ? currentList : []).filter((l) => l && !LEGACY_LEAD_IDS.has(l.id));
    const updated = [lead, ...cleanCurrent.filter((l) => l.id !== lead.id)];
    saveStoredData('jci_leads', updated);
    saveStoredData('jci_db_leads', updated);
    await apiPost('/api/leads', { action: 'create', lead, recipientEmail });
    return updated;
  },
  updateLeadStage: async (leadId, newStage, closedValue, currentList = [], extraPatch = {}) => {
    const patch = {
      ...(extraPatch || {}),
      stage: newStage || 'NEW',
      ...(closedValue !== null && closedValue !== undefined
        ? { actualClosedValueINR: Number(closedValue) }
        : {})
    };
    const updated = (Array.isArray(currentList) ? currentList : []).map((l) =>
      l.id === leadId ? { ...l, ...patch } : l
    );
    saveStoredData('jci_leads', updated);
    saveStoredData('jci_db_leads', updated);
    const res = await apiPost('/api/leads', { action: 'update', leadId, patch });
    if (res.ok && Array.isArray(res.data?.connectFeed)) {
      saveStoredData('jci_connect_feed', res.data.connectFeed);
    }
    return updated;
  },
  deleteLead: async (leadId, currentList = []) => {
    const updated = (Array.isArray(currentList) ? currentList : []).filter((l) => l.id !== leadId);
    saveStoredData('jci_leads', updated);
    saveStoredData('jci_db_leads', updated);
    const res = await apiPost('/api/leads', { action: 'delete', leadId });
    if (res?.ok && Array.isArray(res.data?.leads)) {
      const clean = res.data.leads.filter((l) => l && !LEGACY_LEAD_IDS.has(l.id));
      saveStoredData('jci_leads', clean);
      saveStoredData('jci_db_leads', clean);
      return clean;
    }
    return updated;
  },
  sendReferralThankYou: async (leadId, senderName, message, currentList = []) => {
    const updated = (Array.isArray(currentList) ? currentList : []).map((l) =>
      l.id === leadId
        ? { ...l, thankYouSent: true, thankYouAt: new Date().toISOString(), thankYouNote: message }
        : l
    );
    saveStoredData('jci_leads', updated);
    saveStoredData('jci_db_leads', updated);
    await apiPost('/api/leads', { action: 'thank_you', leadId, senderName, message });
    return updated;
  },

  // Unified Incoming Lead / Storefront Enquiry / Pass-a-Connect Submission
  submitIncomingLead: async ({
    targetMember,
    title,
    clientName,
    clientPhone,
    clientEmail = '',
    source = 'Website Public Storefront',
    referrerName = '',
    referrerUserId = '',
    temperature = 'Warm — Mention My Name',
    notes = '',
    estimatedValueINR = 0,
    actualClosedValueINR = 0,
    stage = 'NEW',
    connectId = null
  }) => {
    const todayStr = new Date().toISOString().slice(0, 10);
    const newLead = {
      id: `lead-${Date.now()}-${Math.floor(Math.random() * 100)}`,
      connectId: connectId || null,
      title: String(title || 'Business Enquiry').trim(),
      clientName: String(clientName || 'Prospect').trim(),
      clientPhone: String(clientPhone || '').trim(),
      clientEmail: String(clientEmail || '').trim(),
      source,
      temperature,
      assignedToId: targetMember?.id || '',
      assignedToName: targetMember
        ? `${targetMember.fullName}${targetMember.businessName ? ` (${targetMember.businessName})` : ''}`
        : 'Chapter Member',
      referrerName: referrerName || source,
      referredByUserId: referrerUserId || '',
      stage,
      estimatedValueINR: Number(estimatedValueINR) || 0,
      actualClosedValueINR: Number(actualClosedValueINR) || 0,
      notes: String(notes || '').trim(),
      nextFollowUpDate: todayStr,
      createdAt: todayStr
    };

    const existing = loadStoredData('jci_leads', []);
    const cleanExisting = Array.isArray(existing) ? existing.filter((l) => l && !LEGACY_LEAD_IDS.has(l.id)) : [];
    const nextLeads = [newLead, ...cleanExisting];
    saveStoredData('jci_leads', nextLeads);
    saveStoredData('jci_db_leads', nextLeads);

    const apiRes = await apiPost('/api/leads', {
      action: 'create',
      lead: newLead,
      recipientEmail: targetMember?.email || ''
    });

    return { ok: true, lead: newLead, syncedToCloud: Boolean(apiRes?.ok) };
  },

  // NOTIFICATIONS (Dashboard Bell + Android/iOS Push Feed)
  getNotifications: async (userId) => {
    if (!userId) return [];
    const res = await apiGet(`/api/notifications?userId=${encodeURIComponent(userId)}`);
    if (res.ok && Array.isArray(res.data?.notifications)) {
      return res.data.notifications;
    }
    return [];
  },
  markNotificationRead: async (notificationId, userId) => {
    return apiPost('/api/notifications', { action: 'mark_read', notificationId, userId });
  },
  markAllNotificationsRead: async (userId) => {
    return apiPost('/api/notifications', { action: 'mark_all_read', userId });
  },

  // MULTI-LO CHAPTERS REGISTRY & LO PRESIDENT SIGNUP
  getChapters: async (viewer = null) => {
    const params = new URLSearchParams();
    if (viewer?.id) params.set('viewerId', viewer.id);
    if (viewer?.role) params.set('viewerRole', viewer.role);
    const qs = params.toString();
    return apiGet(`/api/chapters${qs ? `?${qs}` : ''}`);
  },
  registerLoPresident: async (payload) => {
    return apiPost('/api/chapters', { action: 'register_lo', ...payload });
  },
  manageChapter: async (payload, viewer = null) => {
    return apiPost('/api/chapters', {
      viewerId: viewer?.id || '',
      viewerRole: viewer?.role || '',
      viewerChapterId: viewer?.chapterId || '',
      ...payload
    });
  },

  // ASSETS (Encrypted Digital Vault + Tangible Holding & Service History synced to VPS)
  getAssets: async (viewer = null, chapterId = '') => {
    const params = new URLSearchParams();
    if (viewer?.id) params.set('viewerId', viewer.id);
    if (viewer?.role) params.set('viewerRole', viewer.role);
    if (chapterId) params.set('chapterId', chapterId);
    const qs = params.toString();
    const res = await apiGet(`/api/assets${qs ? `?${qs}` : ''}`);
    if (res.ok && Array.isArray(res.data?.assets)) {
      const clean = res.data.assets.filter(a => a && !LEGACY_ASSET_IDS.has(a.id));
      saveStoredData('jci_assets', clean);
      saveStoredData('jci_db_assets', clean);
      return clean;
    }
    const raw = loadStoredData('jci_assets', loadStoredData('jci_db_assets', []));
    return Array.isArray(raw) ? raw.filter(a => a && !LEGACY_ASSET_IDS.has(a.id)) : [];
  },
  assetAction: async (payload, viewer = null) => {
    const res = await apiPost('/api/assets', {
      viewerId: viewer?.id || '',
      viewerRole: viewer?.role || '',
      viewerName: viewer?.fullName || 'Officer',
      viewerChapterId: viewer?.chapterId || '',
      ...payload
    });
    if (res.ok && Array.isArray(res.data?.assets)) {
      saveStoredData('jci_assets', res.data.assets);
      saveStoredData('jci_db_assets', res.data.assets);
    }
    return res;
  },
  saveAsset: async (asset, currentList, viewer = null) => {
    const res = await apiPost('/api/assets', {
      action: 'save',
      asset,
      viewerId: viewer?.id || '',
      viewerRole: viewer?.role || '',
      viewerName: viewer?.fullName || 'Officer',
      viewerChapterId: viewer?.chapterId || ''
    });
    if (res.ok && Array.isArray(res.data?.assets)) {
      saveStoredData('jci_assets', res.data.assets);
      saveStoredData('jci_db_assets', res.data.assets);
      return res.data.assets;
    }
    const updated = [asset, ...(Array.isArray(currentList) ? currentList : []).filter(a => a.id !== asset.id)];
    saveStoredData('jci_db_assets', updated);
    return updated;
  },
  updateAsset: async (updatedAsset, currentList, viewer = null) => {
    return DatabaseService.saveAsset(updatedAsset, currentList, viewer);
  },
  deleteAsset: async (assetId, currentList, viewer = null) => {
    const res = await apiPost('/api/assets', {
      action: 'delete',
      assetId,
      viewerId: viewer?.id || '',
      viewerRole: viewer?.role || '',
      viewerName: viewer?.fullName || 'Officer',
      viewerChapterId: viewer?.chapterId || ''
    });
    if (res.ok && Array.isArray(res.data?.assets)) {
      saveStoredData('jci_assets', res.data.assets);
      saveStoredData('jci_db_assets', res.data.assets);
      return res.data.assets;
    }
    const updated = (Array.isArray(currentList) ? currentList : []).filter(a => a.id !== assetId);
    saveStoredData('jci_db_assets', updated);
    return updated;
  },

  // TREASURY / ACCOUNTS
  getAccounts: async () => {
    const raw = loadStoredData('jci_db_accounts', []);
    return Array.isArray(raw) ? raw.filter(a => a && !LEGACY_ACCOUNT_IDS.has(a.id)) : [];
  },
  saveAccount: async (account, currentList) => {
    const updated = [account, ...currentList.filter(a => a.id !== account.id)];
    saveStoredData('jci_db_accounts', updated);
    return updated;
  },
  approveVoucher: async (voucherId, approverName, currentList) => {
    const updated = currentList.map(a => {
      if (a.id === voucherId) {
        return {
          ...a,
          status: 'APPROVED',
          approvedBy: approverName
        };
      }
      return a;
    });
    saveStoredData('jci_db_accounts', updated);
    return updated;
  },
  rejectVoucher: async (voucherId, currentList) => {
    const updated = currentList.filter(a => a.id !== voucherId);
    saveStoredData('jci_db_accounts', updated);
    return updated;
  },

  // CALENDAR (VPS Cloud Sync + Push & Email Dispatch)
  getCalendar: async (viewer = null, chapterId = '') => {
    const params = new URLSearchParams();
    if (chapterId) params.set('chapterId', chapterId);
    if (viewer?.role) params.set('viewerRole', viewer.role);
    const qs = params.toString();
    const res = await apiGet(`/api/calendar${qs ? `?${qs}` : ''}`);
    if (res.ok && Array.isArray(res.data?.events)) {
      const clean = res.data.events.filter(c => c && !LEGACY_CALENDAR_IDS.has(c.id));
      saveStoredData('jci_calendar', clean);
      saveStoredData('jci_db_calendar', clean);
      return clean;
    }
    const raw = loadStoredData('jci_calendar', loadStoredData('jci_db_calendar', []));
    return Array.isArray(raw) ? raw.filter(c => c && !LEGACY_CALENDAR_IDS.has(c.id)) : [];
  },
  saveCalendarEvent: async (event, currentList = [], options = {}) => {
    const normalized = {
      ...event,
      category: event.category || event.type || 'GBM',
      type: event.type || event.category || 'GBM',
      chapter: event.chapter || 'JCI Tirupati Innovations',
      rsvpStatus: event.rsvpStatus || 'RSVP OPEN',
      publishToPublic: event.publishToPublic !== false
    };
    const exists = (Array.isArray(currentList) ? currentList : []).some(c => c.id === normalized.id);
    const localUpdated = exists
      ? currentList.map(c => (c.id === normalized.id ? normalized : c))
      : [normalized, ...(Array.isArray(currentList) ? currentList : [])];
    saveStoredData('jci_calendar', localUpdated);
    saveStoredData('jci_db_calendar', localUpdated);

    const res = await apiPost('/api/calendar', {
      action: exists ? 'update' : 'create',
      event: normalized,
      notifyUserIds: options.notifyUserIds ?? [],
      sendPush: Boolean(options.sendPush),
      sendEmail: Boolean(options.sendEmail)
    });

    if (res.ok && Array.isArray(res.data?.events)) {
      const clean = res.data.events.filter(c => c && !LEGACY_CALENDAR_IDS.has(c.id));
      saveStoredData('jci_calendar', clean);
      saveStoredData('jci_db_calendar', clean);
      return {
        ok: true,
        events: clean,
        event: res.data.event || normalized,
        pushCount: res.data.pushCount || 0,
        emailSummary: res.data.emailSummary || null
      };
    }
    return {
      ok: false,
      events: localUpdated,
      event: normalized,
      pushCount: 0,
      emailSummary: null,
      error: res.error || 'Could not reach calendar API'
    };
  },
  notifyCalendarEvent: async (eventId, { notifyUserIds = 'ALL', sendPush = true, sendEmail = true } = {}) => {
    const res = await apiPost('/api/calendar', {
      action: 'notify',
      eventId,
      notifyUserIds,
      sendPush,
      sendEmail
    });
    if (res.ok && Array.isArray(res.data?.events)) {
      saveStoredData('jci_calendar', res.data.events);
      saveStoredData('jci_db_calendar', res.data.events);
    }
    return res;
  },
  deleteCalendarEvent: async (eventId, currentList = []) => {
    const updated = (Array.isArray(currentList) ? currentList : []).filter(c => c.id !== eventId);
    saveStoredData('jci_calendar', updated);
    saveStoredData('jci_db_calendar', updated);
    const res = await apiPost('/api/calendar', { action: 'delete', eventId });
    if (res.ok && Array.isArray(res.data?.events)) {
      saveStoredData('jci_calendar', res.data.events);
      saveStoredData('jci_db_calendar', res.data.events);
      return res.data.events;
    }
    return updated;
  },

  // TIRUPATI CHAPTER PROJECTS & PARTNER LO PROMOTIONS
  getProjects: async (viewer = null, chapterId = '') => {
    const params = new URLSearchParams();
    if (chapterId) params.set('chapterId', chapterId);
    if (viewer?.role) params.set('viewerRole', viewer.role);
    const qs = params.toString();
    const res = await apiGet(`/api/projects${qs ? `?${qs}` : ''}`);
    if (res.ok && Array.isArray(res.data?.projects)) {
      saveStoredData('jci_projects', res.data.projects);
      return res.data.projects;
    }
    const raw = loadStoredData('jci_projects', []);
    return Array.isArray(raw) ? raw : [];
  },
  saveProject: async (project, currentList = [], options = {}) => {
    const exists = (Array.isArray(currentList) ? currentList : []).some(p => p.id === project.id);
    const localUpdated = exists
      ? currentList.map(p => (p.id === project.id ? project : p))
      : [project, ...(Array.isArray(currentList) ? currentList : [])];
    saveStoredData('jci_projects', localUpdated);

    const res = await apiPost('/api/projects', {
      action: exists ? 'update' : 'create',
      project,
      notifyUserIds: options.notifyUserIds ?? [],
      sendPush: Boolean(options.sendPush),
      sendEmail: Boolean(options.sendEmail)
    });
    if (res.ok && Array.isArray(res.data?.projects)) {
      saveStoredData('jci_projects', res.data.projects);
      if (Array.isArray(res.data?.events)) {
        saveStoredData('jci_calendar', res.data.events);
      }
      return {
        ok: true,
        projects: res.data.projects,
        project: res.data.project || project,
        events: res.data.events || null,
        pushCount: res.data.pushCount || 0,
        emailSummary: res.data.emailSummary || null
      };
    }
    return {
      ok: false,
      projects: localUpdated,
      project,
      error: res.error || 'Could not sync project to server'
    };
  },
  deleteProject: async (projectId, currentList = []) => {
    const updated = (Array.isArray(currentList) ? currentList : []).filter(p => p.id !== projectId);
    saveStoredData('jci_projects', updated);
    const res = await apiPost('/api/projects', { action: 'delete', projectId });
    if (res.ok && Array.isArray(res.data?.projects)) {
      saveStoredData('jci_projects', res.data.projects);
      return { projects: res.data.projects, events: res.data.events || null };
    }
    return { projects: updated, events: null };
  },

  // SMTP MAIL STATUS, CONFIGURATION & TEST
  getMailStatus: async () => apiGet('/api/mail/status'),
  saveMailConfig: async (config) => apiPost('/api/mail/config', config),
  sendTestMail: async (toEmail) => apiPost('/api/mail/test', { toEmail }),

  // BULK / SINGLE INVITES, PROFILE REMINDERS, PAYMENT REMINDERS & FEE STATUS
  memberNotifyAction: async (payload) => {
    return apiPost('/api/members/notify-action', {
      originUrl: typeof window !== 'undefined' ? window.location.origin : 'https://jcitirupatiinnovations.com',
      ...payload
    });
  },

  // DP FRAME STUDIO (Public DP creator + Super Admin frame manager)
  getDpFrames: async (viewer = null) => {
    const params = new URLSearchParams();
    if (viewer?.role) params.set('viewerRole', viewer.role);
    const qs = params.toString();
    return apiGet(`/api/dp-frames${qs ? `?${qs}` : ''}`);
  },
  manageDpFrame: async (payload, viewer = null) => {
    return apiPost('/api/dp-frames', {
      viewerId: viewer?.id || '',
      viewerRole: viewer?.role || '',
      ...payload
    });
  },
  trackDpFrameDownload: async (frameId) => {
    return apiPost('/api/dp-frames', { action: 'track_download', frameId });
  },

  // DOG FEEDERS FOR TIRUPATI — PERMANENT COMMUNITY PROJECT
  getDogFeeders: async (viewer = null) => {
    const params = new URLSearchParams();
    if (viewer?.id) params.set('viewerId', viewer.id);
    if (viewer?.role) params.set('viewerRole', viewer.role);
    const qs = params.toString();
    return apiGet(`/api/dog-feeders${qs ? `?${qs}` : ''}`);
  },
  submitDogFeederRequest: async (payload) => {
    return apiPost('/api/dog-feeders/public-submit', payload);
  },
  manageDogFeeders: async (payload, viewer = null) => {
    return apiPost('/api/dog-feeders/manage', {
      viewerId: viewer?.id || '',
      viewerRole: viewer?.role || '',
      ...payload
    });
  },

  // BUSINESS CARD SCANNER & RECIPROCAL CONTACT EXCHANGE ROLODEX
  getContacts: async (userId = '', scope = '') => {
    const params = new URLSearchParams();
    if (userId) params.set('userId', userId);
    if (scope) params.set('scope', scope);
    const qs = params.toString();
    const res = await apiGet(`/api/contacts${qs ? `?${qs}` : ''}`);
    if (res.ok && Array.isArray(res.data?.contacts)) {
      if (scope === 'all' || !userId) {
        saveStoredData('jci_contacts', res.data.contacts);
      }
      return { ok: true, contacts: res.data.contacts };
    }
    const cached = loadStoredData('jci_contacts', []);
    const list = Array.isArray(cached) ? cached : [];
    return {
      ok: false,
      contacts: scope === 'all' || !userId ? list : list.filter((c) => c && c.userId === userId)
    };
  },
  saveContact: async (contact) => {
    const res = await apiPost('/api/contacts', { action: 'save', contact });
    if (res.ok && Array.isArray(res.data?.contacts)) {
      saveStoredData('jci_contacts', res.data.contacts);
    }
    return res;
  },
  updateContact: async (contactId, patch) => {
    const res = await apiPut(`/api/contacts/${encodeURIComponent(contactId)}`, patch);
    if (res.ok && Array.isArray(res.data?.contacts)) {
      saveStoredData('jci_contacts', res.data.contacts);
    }
    return res;
  },
  deleteContact: async (contactId) => {
    const res = await apiDelete(`/api/contacts/${encodeURIComponent(contactId)}`);
    if (res.ok && Array.isArray(res.data?.contacts)) {
      saveStoredData('jci_contacts', res.data.contacts);
    }
    return res;
  },
  getPublicExchangeProfile: async (memberId) => {
    return apiGet(`/api/card/profile/${encodeURIComponent(memberId)}`);
  },
  submitContactExchange: async (payload) => {
    return apiPost('/api/card/exchange', payload);
  },

  // SHOWCASE & SPOTLIGHT
  getSchedule: async () => {
    const raw = loadStoredData('jci_db_schedule', []);
    return Array.isArray(raw) ? raw.filter(s => s && !LEGACY_BUSINESS_IDS.has(s.businessId)) : [];
  },
  getSpotlight: async () => {
    const stored = loadStoredData('jci_db_spotlight', null);
    if (stored && !LEGACY_BUSINESS_IDS.has(stored.id)) return stored;
    return resolveLiveBusinessSpotlight(null);
  },
  setSpotlight: async (biz) => {
    saveStoredData('jci_db_spotlight', biz);
    return biz;
  }
};
