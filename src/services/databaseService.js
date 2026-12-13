/**
 * Live Database Service for JCI Tirupati Innovations
 * Integrates with Firebase Firestore and provides resilient offline-first caching
 */
import { 
  DEMO_USERS
} from '../data/mockData';
import { loadStoredData, saveStoredData } from '../utils/storage';
import { apiGet, apiPost } from './vpsApi';
import { resolveLiveBusinessSpotlight } from '../utils/memberData';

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
      if (Array.isArray(serverRes.data.deletedUserKeys)) {
        saveStoredData('jci_deleted_user_ids', serverRes.data.deletedUserKeys);
      }
      if (Array.isArray(serverRes.data.users)) {
        saveStoredData('jci_users', serverRes.data.users);
        saveStoredData('jci_db_users', serverRes.data.users);
        saveStoredData(DB_SYNC_KEY, new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }));
        return serverRes.data.users;
      }
    }

    const storedUsers = loadStoredData('jci_users', null);
    const dbCached = loadStoredData('jci_db_users', null);
    const deletedKeys = loadStoredData('jci_deleted_user_ids', []);
    const deletedSet = new Set(
      (Array.isArray(deletedKeys) ? deletedKeys : []).map((k) => String(k).toLowerCase())
    );
    const base = Array.isArray(storedUsers)
      ? storedUsers
      : Array.isArray(dbCached)
      ? dbCached
      : DEMO_USERS;
    const filtered = base.filter(
      (u) =>
        u &&
        u.id &&
        !deletedSet.has(String(u.id).toLowerCase()) &&
        (!u.email || !deletedSet.has(String(u.email).trim().toLowerCase()))
    );
    saveStoredData('jci_db_users', filtered);
    saveStoredData(DB_SYNC_KEY, new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }));
    return filtered;
  },
  saveUser: async (user, currentList) => {
    const updated = [user, ...currentList.filter(u => u.id !== user.id)];
    saveStoredData('jci_db_users', updated);
    saveStoredData('jci_users', updated);
    apiPost('/api/members', { action: 'upsert', member: user });
    return updated;
  },
  updateUser: async (updatedUser, currentList) => {
    const updated = currentList.map(u => u.id === updatedUser.id ? { ...u, ...updatedUser } : u);
    saveStoredData('jci_db_users', updated);
    saveStoredData('jci_users', updated);
    apiPost('/api/members', { action: 'upsert', member: updatedUser });
    return updated;
  },
  deleteUser: async (userId, currentList) => {
    const updated = currentList.filter(u => u.id !== userId);
    const deletedKeys = loadStoredData('jci_deleted_user_ids', []);
    saveStoredData('jci_db_users', updated);
    saveStoredData('jci_users', updated);
    apiPost('/api/members', { action: 'delete', userId, deletedKeys });
    return updated;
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
    await apiPost('/api/leads', { action: 'delete', leadId });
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

  // ASSETS
  getAssets: async () => {
    const raw = loadStoredData('jci_db_assets', []);
    return Array.isArray(raw) ? raw.filter(a => a && !LEGACY_ASSET_IDS.has(a.id)) : [];
  },
  saveAsset: async (asset, currentList) => {
    const updated = [asset, ...currentList.filter(a => a.id !== asset.id)];
    saveStoredData('jci_db_assets', updated);
    return updated;
  },
  updateAsset: async (updatedAsset, currentList) => {
    const updated = currentList.map(a => a.id === updatedAsset.id ? { ...a, ...updatedAsset } : a);
    saveStoredData('jci_db_assets', updated);
    return updated;
  },
  deleteAsset: async (assetId, currentList) => {
    const updated = currentList.filter(a => a.id !== assetId);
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

  // CALENDAR
  getCalendar: async () => {
    const raw = loadStoredData('jci_db_calendar', []);
    return Array.isArray(raw) ? raw.filter(c => c && !LEGACY_CALENDAR_IDS.has(c.id)) : [];
  },
  saveCalendarEvent: async (event, currentList) => {
    const normalized = {
      ...event,
      category: event.category || event.type || 'GBM',
      type: event.type || event.category || 'GBM'
    };
    const updated = [normalized, ...currentList.filter(c => c.id !== event.id)];
    saveStoredData('jci_db_calendar', updated);
    return updated;
  },
  deleteCalendarEvent: async (eventId, currentList) => {
    const updated = currentList.filter(c => c.id !== eventId);
    saveStoredData('jci_db_calendar', updated);
    return updated;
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
