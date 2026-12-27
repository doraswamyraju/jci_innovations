import React, { useState, useEffect, useRef } from 'react';
import { 
  Building2, 
  TrendingUp, 
  Calendar, 
  Gift, 
  Cake, 
  ShieldCheck, 
  Check, 
  PlusCircle, 
  Search, 
  Filter, 
  Clock, 
  Coins, 
  CheckCircle2, 
  AlertCircle, 
  Edit3, 
  Trash2, 
  Download,
  QrCode,
  Sparkles,
  Phone,
  Mail,
  Share2,
  Package,
  Layers,
  Award,
  ChevronRight,
  ArrowRight,
  Briefcase,
  Users,
  Repeat,
  FileText,
  Menu,
  X,
  ExternalLink,
  Copy,
  Zap,
  Globe,
  Heart,
  LayoutDashboard,
  LogOut,
  Bell,
  CheckSquare,
  MapPin,
  MessageCircle,
  FileSpreadsheet,
  ChevronDown,
  Upload,
  Eye,
  UserCheck,
  ScanLine
} from 'lucide-react';
import confetti from 'canvas-confetti';
import JciLogo from './JciLogo';
import CardScannerTab from './CardScannerTab';
import ExchangeQrModal from './ExchangeQrModal';
import MemberFeePaymentModal from './MemberFeePaymentModal';
import ChapterAssetsTab from './ChapterAssetsTab';
import DogFeedersAdminTab from './DogFeedersAdminTab';
import SuperAdminChaptersTab from './SuperAdminChaptersTab';
import {
  DEFAULT_CHAPTER_ID,
  DEFAULT_CHAPTERS,
  resolveChapterId,
  getChapterNameById,
  getStoredChapters,
  fetchChaptersFromServer,
  isItemVisibleToChapter
} from '../utils/chapters';
import { loadStoredData, saveStoredData, exportToCSV, formatINR } from '../utils/storage';
import { DatabaseService } from '../services/databaseService';
import {
  getAllMembersRaw,
  slugifyProductName,
  markUsersDeleted,
  clearDeletedUserMark,
  getDeletedUserKeys,
  fetchMembersFromServer,
  syncMembersReplaceToServer,
  syncMemberUpsertToServer,
  persistUsersSafeCache,
  normalizeMembersList,
  isMemberSuspended,
  DEMO_USER_IDS,
  normalizeSocialLinks,
  getPublicChapterMembers,
  resolveLiveBusinessSpotlight,
  getAutoSpotlightForOffset,
  getIstDateKey,
  getProductApprovalStatus,
  getProductSubmissionsList,
  getFeePaymentStatus,
  computeProfileCompletion
} from '../utils/memberData';
import { MEMBER_SOCIAL_PLATFORMS, MemberSocialLinks } from './SocialLinksRow';
import {
  getSiteSettings,
  saveSiteSettings,
  fetchSiteSettingsFromCloud,
  syncSiteSettingsToCloud,
  seedSiteSettingsToVpsIfMissing,
  computeActualChapterMetrics,
  readAndCompressImageFile
} from '../utils/siteSettings';
import {
  getMemberTypes,
  fetchMemberTypesFromServer,
  addMemberType,
  deleteMemberType,
  addPortfolioToMemberType,
  removePortfolioFromMemberType
} from '../utils/memberHierarchy';
import { generateInviteToken, buildAccountSetupUrl, sendMemberSetupInviteEmail } from '../utils/inviteService';
import AdminProductsCatalogPanel from './AdminProductsCatalogPanel';
import MonthlyCalendarView from './MonthlyCalendarView';
import ProjectsPromotionsTab from './ProjectsPromotionsTab';
import ProgramEventModal from './ProgramEventModal';
import SmtpSettingsCard from './SmtpSettingsCard';

import { 
  DEMO_USERS, 
  BUSINESS_CATEGORIES
} from '../data/mockData';

const CARD_THEMES = [
  {
    id: 'royal-blue',
    name: 'JCI Royal Blue & Gold',
    bg: 'linear-gradient(135deg, #003e6d 0%, #005696 50%, #0284c7 100%)',
    accent: '#f59e0b',
    border: '#0369a1',
    textPrimary: '#ffffff',
    textSecondary: '#bae6fd',
    badgeBg: 'rgba(245, 158, 11, 0.25)',
    badgeColor: '#fef08a'
  },
  {
    id: 'executive-gold',
    name: 'Obsidian & Champagne Gold',
    bg: 'linear-gradient(135deg, #18181b 0%, #27272a 50%, #3f3f46 100%)',
    accent: '#fbbf24',
    border: '#52525b',
    textPrimary: '#ffffff',
    textSecondary: '#e4e4e7',
    badgeBg: 'rgba(251, 191, 36, 0.2)',
    badgeColor: '#fef08a'
  },
  {
    id: 'minimal-slate',
    name: 'Executive Clean White',
    bg: 'linear-gradient(135deg, #ffffff 0%, #f8fafc 50%, #f1f5f9 100%)',
    accent: '#005696',
    border: '#cbd5e1',
    textPrimary: '#0f172a',
    textSecondary: '#475569',
    badgeBg: 'rgba(0, 86, 150, 0.1)',
    badgeColor: '#005696'
  }
];

export default function JayceeDashboard({ 
  authenticatedUser,
  initialTab = 'leads',
  onTabChange,
  siteSettings: initialSiteSettings,
  connectFeed = [],
  onConnectFeedSync,
  onUpdateSiteSettings,
  onUpdateCurrentUser,
  onExitToWebsite, 
  onLogout,
  onSetBusinessOfTheDay,
  onPublishCelebrationToWebsite 
}) {
  // Current user persona & Logged-in session
  const [currentUser, setCurrentUser] = useState(() => {
    return authenticatedUser || loadStoredData('jci_auth_user', null) || DEMO_USERS[0];
  });
  const [localSiteSettings, setLocalSiteSettings] = useState(() => initialSiteSettings || getSiteSettings());
  const [paymentQrForm, setPaymentQrForm] = useState(() => (initialSiteSettings || getSiteSettings()).membershipPaymentQR || {});
  const [inspectionApplicant, setInspectionApplicant] = useState(null);
  const [activeTab, setActiveTab] = useState(() => initialTab || 'leads');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const suspensionLogoutHandledRef = useRef(false);

  const profileDirtyRef = React.useRef(false);
  const [productApprovalFilter, setProductApprovalFilter] = useState('PENDING_APPROVAL');
  const [productApprovalSearch, setProductApprovalSearch] = useState('');
  const [rejectingProductKey, setRejectingProductKey] = useState(null);
  const [rejectionReasonDraft, setRejectionReasonDraft] = useState('');
  const [adminApproveDirectly, setAdminApproveDirectly] = useState(true);
  const [isProductImageProcessing, setIsProductImageProcessing] = useState(false);

  useEffect(() => {
    if (initialTab && initialTab !== activeTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  useEffect(() => {
    if (onTabChange && activeTab) {
      onTabChange(activeTab);
    }
  }, [activeTab]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [dbStatus, setDbStatus] = useState(() => DatabaseService.getStatus());

  // Topbar dropdown states
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [readNotifIds, setReadNotifIds] = useState([]);
  const [serverNotifications, setServerNotifications] = useState([]);

  // Super Admin configurable Member Types & Inner Portfolios
  const [memberTypes, setMemberTypes] = useState(() => getMemberTypes());
  const [newMemberTypeForm, setNewMemberTypeForm] = useState({
    name: '',
    section: 'LO_OFFICERS',
    baseRole: 'officer',
    initialPortfolios: ''
  });
  const [portfolioDrafts, setPortfolioDrafts] = useState({});

  const LEGACY_DUMMY_LEAD_IDS = new Set(['lead-1', 'lead-2', 'lead-3', 'lead-4', 'lead-5', 'lead-301', 'lead-302', 'lead-303', 'lead-304', 'lead-305']);
  const LEGACY_DUMMY_ASSET_IDS = new Set(['ast-101', 'ast-102', 'ast-103', 'ast-104', 'ast-105', 'ast-106']);
  const LEGACY_DUMMY_ACCOUNT_IDS = new Set(['tx-201', 'tx-202', 'tx-203', 'tx-204', 'tx-205']);
  const LEGACY_DUMMY_CALENDAR_IDS = new Set(['cal-1', 'cal-2', 'cal-3', 'cal-4']);
  const LEGACY_DUMMY_BUSINESS_IDS = new Set(['biz-1', 'biz-2', 'biz-3', 'biz-4', 'biz-5', 'biz-6']);
  const LEGACY_DUMMY_TENURE_PRESIDENTS = new Set(['Jc. T. Venkatesh Chowdary', 'Jc. Er. P. Ramachandra Raju', 'Jc. R. Dinesh Kumar (President-Elect)']);

  const [contactsList, setContactsList] = useState(() => {
    const raw = loadStoredData('jci_contacts', []);
    return Array.isArray(raw) ? raw : [];
  });
  const [showExchangeQrModal, setShowExchangeQrModal] = useState(false);
  const [selectedMemberIds, setSelectedMemberIds] = useState([]);
  const [showMemberFeeModal, setShowMemberFeeModal] = useState(false);
  const [bulkActionModal, setBulkActionModal] = useState(null); // null | { action, targetIds, note, dueAmount, dueDate, sendEmail }
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkResultSummary, setBulkResultSummary] = useState(null);
  const [dogFeedersData, setDogFeedersData] = useState(null);
  const [chaptersList, setChaptersList] = useState(() => getStoredChapters());
  const [superAdminChapterScope, setSuperAdminChapterScope] = useState('ALL');

  // Dynamic state with LocalStorage & Cloud DB sync (no hardcoded dummy data)
  const [leadsList, setLeadsList] = useState(() => {
    const raw = loadStoredData('jci_leads', []);
    return Array.isArray(raw)
      ? raw
          .filter(l => l && !LEGACY_DUMMY_LEAD_IDS.has(l.id))
          .map(l => ({ ...l, stage: l.stage || 'NEW' }))
      : [];
  });
  const [assetsList, setAssetsList] = useState(() => {
    const raw = loadStoredData('jci_assets', []);
    return Array.isArray(raw) ? raw.filter(a => a && !LEGACY_DUMMY_ASSET_IDS.has(a.id)) : [];
  });
  const [accountsList, setAccountsList] = useState(() => {
    const raw = loadStoredData('jci_accounts', []);
    return Array.isArray(raw) ? raw.filter(a => a && !LEGACY_DUMMY_ACCOUNT_IDS.has(a.id)) : [];
  });
  const [tenuresList, setTenuresList] = useState(() => {
    const raw = loadStoredData('jci_tenures', []);
    return Array.isArray(raw) ? raw.filter(t => t && !LEGACY_DUMMY_TENURE_PRESIDENTS.has(t.presidentName)) : [];
  });
  const [calendarList, setCalendarList] = useState(() => {
    const raw = loadStoredData('jci_calendar', []);
    return Array.isArray(raw)
      ? raw
          .filter(c => c && !LEGACY_DUMMY_CALENDAR_IDS.has(c.id))
          .map(c => ({
            ...c,
            category: c.category || c.type || 'GBM',
            type: c.type || c.category || 'GBM',
            rsvpStatus: c.rsvpStatus || 'RSVP OPEN'
          }))
      : [];
  });
  const [scheduleList, setScheduleList] = useState(() => {
    const raw = loadStoredData('jci_showcase', []);
    return Array.isArray(raw) ? raw.filter(s => s && !LEGACY_DUMMY_BUSINESS_IDS.has(s.businessId)) : [];
  });
  const [projectsList, setProjectsList] = useState(() => {
    const raw = loadStoredData('jci_projects', []);
    return Array.isArray(raw) ? raw : [];
  });
  const [catalogViewMode, setCatalogViewMode] = useState('mine'); // 'mine' | 'all'
  const [productTargetMemberId, setProductTargetMemberId] = useState(null);
  const [programModalState, setProgramModalState] = useState(null); // { mode: 'create'|'edit'|'notify', event, prefillDate }
  const [userProducts, setUserProducts] = useState(currentUser.products || []);
  const [usersList, setUsersList] = useState(() => {
    let list = getAllMembersRaw();

    const sessionUser = authenticatedUser || loadStoredData('jci_auth_user', null);
    if (sessionUser && sessionUser.email) {
      const emailLower = sessionUser.email.toLowerCase();
      const existing = list.find(u => (u.email && u.email.toLowerCase() === emailLower) || u.id === sessionUser.id);
      
      const normalizedSessionUser = {
        ...sessionUser,
        role: existing?.role || sessionUser.role || 'member',
        roleTitle: existing?.roleTitle || sessionUser.roleTitle || 'Member - Entrepreneur',
        designation: existing?.designation || sessionUser.designation || 'Active Member / Entrepreneur',
        approvalStatus: existing?.approvalStatus || sessionUser.approvalStatus || 'APPROVED',
        status: existing?.status || sessionUser.status || 'Active',
        accountStatus: existing?.accountStatus || sessionUser.accountStatus || 'ACTIVE'
      };

      const idx = list.findIndex(u => (u.email && u.email.toLowerCase() === emailLower) || u.id === sessionUser.id);
      if (idx >= 0) {
        list[idx] = { ...list[idx], ...normalizedSessionUser };
      } else {
        list = [normalizedSessionUser, ...list];
      }
      saveStoredData('jci_auth_user', normalizedSessionUser);
      persistUsersSafeCache(list);
    }
    return list;
  });

  // Chapter Roster excludes platform Super Admin and scopes strictly by LO
  const isViewerSuperAdmin = currentUser?.role === 'super_admin';
  const effectiveChapterScope = isViewerSuperAdmin
    ? superAdminChapterScope
    : resolveChapterId(currentUser);
  const activeChapterName =
    effectiveChapterScope === 'ALL'
      ? 'All Tirupati LOs'
      : getChapterNameById(effectiveChapterScope, chaptersList);

  const chapterMembersList = usersList.filter((user) => {
    if (!user || user.role === 'super_admin') return false;
    if (effectiveChapterScope === 'ALL') return true;
    return resolveChapterId(user) === effectiveChapterScope;
  });
  const pendingApprovalMembers = chapterMembersList.filter(user => user.approvalStatus === 'PENDING_APPROVAL');
  const allProductSubmissions = getProductSubmissionsList(
    effectiveChapterScope === 'ALL' ? usersList : chapterMembersList,
    'ALL'
  );
  const pendingProductSubmissions = allProductSubmissions.filter(item => item.approvalStatus === 'PENDING_APPROVAL');
  const [inviteBanner, setInviteBanner] = useState(null); // { fullName, email, setupUrl, message, delivered }

  // Sync state changes to quota-safe local cache
  useEffect(() => { saveStoredData('jci_leads', leadsList); }, [leadsList]);
  useEffect(() => { saveStoredData('jci_assets', assetsList); }, [assetsList]);
  useEffect(() => { saveStoredData('jci_accounts', accountsList); }, [accountsList]);
  useEffect(() => { saveStoredData('jci_tenures', tenuresList); }, [tenuresList]);
  useEffect(() => { saveStoredData('jci_calendar', calendarList); }, [calendarList]);
  useEffect(() => { saveStoredData('jci_showcase', scheduleList); }, [scheduleList]);
  useEffect(() => { persistUsersSafeCache(usersList); }, [usersList]);

  // Synchronize authenticatedUser prop into currentUser and usersList
  useEffect(() => {
    if (authenticatedUser) {
      // Ensure Google users register as member unless an officer position was allotted
      const existingInList = usersList.find(u => 
        (u.email && authenticatedUser.email && u.email.toLowerCase() === authenticatedUser.email.toLowerCase()) || 
        u.id === authenticatedUser.id
      );

      const resolvedUser = {
        ...authenticatedUser,
        role: existingInList?.role || authenticatedUser.role || 'member',
        roleTitle: existingInList?.roleTitle || authenticatedUser.roleTitle || 'Member - Entrepreneur',
        designation: existingInList?.designation || authenticatedUser.designation || 'Active Member / Entrepreneur',
        approvalStatus: existingInList?.approvalStatus || authenticatedUser.approvalStatus || 'APPROVED',
        status: existingInList?.status || authenticatedUser.status || 'Active',
        accountStatus: existingInList?.accountStatus || authenticatedUser.accountStatus || 'ACTIVE'
      };

      // Keep Super Admin role intact when synced from server/profile
      // (Legacy google-/rajugariventures downgrade removed so real Super Admins never lose access)

      setCurrentUser(resolvedUser);
      setUserProducts(resolvedUser.products || []);
      setCardThemeId(resolvedUser.cardTheme || 'royal-blue');
      setTenantActive(resolvedUser.tenantEnabled || false);
      setFlyerMemberName(resolvedUser.fullName || 'Jc. Member');
      setFlyerDesignation(resolvedUser.designation || 'Active Member');

      setUsersList(prev => {
        const emailLower = resolvedUser.email?.toLowerCase();
        const exists = prev.some(u => 
          (emailLower && u.email?.toLowerCase() === emailLower) || u.id === resolvedUser.id
        );
        let updated;
        if (exists) {
          updated = prev.map(u => 
            ((emailLower && u.email?.toLowerCase() === emailLower) || u.id === resolvedUser.id)
              ? { ...u, ...resolvedUser }
              : u
          );
        } else {
          updated = [resolvedUser, ...prev];
        }
        persistUsersSafeCache(updated);
        return updated;
      });
    }
  }, [authenticatedUser]);

  const handleEnforceSelfSuspension = (freshSelf) => {
    if (!isMemberSuspended(freshSelf)) return false;
    if (typeof window !== 'undefined') {
      localStorage.removeItem('jci_auth_user');
      if (!suspensionLogoutHandledRef.current) {
        suspensionLogoutHandledRef.current = true;
        window.alert('Your chapter account has been suspended. Please contact the Chapter President.');
      }
    }
    if (onLogout) onLogout();
    return true;
  };

  const applyServerMembersToState = (serverMembers) => {
    if (!Array.isArray(serverMembers)) return;
    setUsersList(serverMembers);
    const activeEmail = currentUser?.email?.toLowerCase();
    const freshSelf = serverMembers.find(
      (u) => u.id === currentUser?.id || (activeEmail && u.email?.toLowerCase() === activeEmail)
    );
    if (freshSelf) {
      if (handleEnforceSelfSuspension(freshSelf)) return;
      setCurrentUser(freshSelf);
      setUserProducts(freshSelf.products || []);
      saveStoredData('jci_auth_user', freshSelf);
    }
  };

  // Sync latest Payment QR, site settings, member types, and roster from VPS cloud on dashboard open
  useEffect(() => {
    const initSiteSettings = async () => {
      if (['super_admin', 'admin', 'officer'].includes(currentUser?.role)) {
        await seedSiteSettingsToVpsIfMissing(getSiteSettings());
      }
      const cloud = await fetchSiteSettingsFromCloud();
      if (cloud) {
        setLocalSiteSettings(cloud);
        setPaymentQrForm(cloud.membershipPaymentQR || {});
      }
    };
    initSiteSettings();
    fetchMemberTypesFromServer().then((types) => {
      if (Array.isArray(types)) setMemberTypes(types);
    });
    fetchMembersFromServer().then((serverMembers) => {
      if (Array.isArray(serverMembers)) {
        applyServerMembersToState(serverMembers);
      } else {
        // First time VPS backend sees an initialized roster: seed current clean roster
        syncMembersReplaceToServer(getAllMembersRaw(), getDeletedUserKeys());
      }
    });
    DatabaseService.getLeads().then((serverLeads) => {
      if (Array.isArray(serverLeads)) {
        setLeadsList(serverLeads);
      }
    });
    DatabaseService.getCalendar().then((serverEvents) => {
      if (Array.isArray(serverEvents)) {
        setCalendarList(serverEvents);
      }
    });
    DatabaseService.getProjects().then((serverProjects) => {
      if (Array.isArray(serverProjects)) {
        setProjectsList(serverProjects);
      }
    });
    DatabaseService.getContacts(currentUser?.id || '', 'all').then((res) => {
      if (Array.isArray(res?.contacts)) {
        setContactsList(res.contacts);
      }
    });
    DatabaseService.getAssets(currentUser, effectiveChapterScope).then((serverAssets) => {
      if (Array.isArray(serverAssets)) {
        setAssetsList(serverAssets.filter(a => a && !LEGACY_DUMMY_ASSET_IDS.has(a.id)));
      }
    });
    DatabaseService.getDogFeeders(currentUser).then((res) => {
      if (res?.ok) setDogFeedersData(res.data);
    });
    fetchChaptersFromServer(currentUser).then((list) => {
      if (Array.isArray(list) && list.length > 0) setChaptersList(list);
    });
    if (currentUser?.id) {
      DatabaseService.getNotifications(currentUser.id).then((notifs) => {
        if (Array.isArray(notifs)) setServerNotifications(notifs);
      });
    }
  }, []);

  // Re-sync live member roster, leads & notifications on tab focus/switch
  useEffect(() => {
    const syncLatestMembers = () => {
      fetchMembersFromServer().then((serverMembers) => {
        if (Array.isArray(serverMembers)) {
          applyServerMembersToState(serverMembers);
        }
      });
    };
    const syncLatestLeadsAndNotifs = () => {
      DatabaseService.getLeads().then((serverLeads) => {
        if (Array.isArray(serverLeads)) setLeadsList(serverLeads);
      });
      if (currentUser?.id) {
        DatabaseService.getNotifications(currentUser.id).then((notifs) => {
          if (Array.isArray(notifs)) setServerNotifications(notifs);
        });
      }
    };

    if (activeTab === 'users' || activeTab === 'documents' || activeTab === 'product-approvals') {
      syncLatestMembers();
    }
    if (activeTab === 'leads') {
      syncLatestLeadsAndNotifs();
    }

    const handleWindowFocus = () => {
      syncLatestLeadsAndNotifs();
      syncLatestMembers();
    };

    window.addEventListener('focus', handleWindowFocus);
    const intervalId = setInterval(() => {
      syncLatestLeadsAndNotifs();
      if (['super_admin', 'president'].includes(currentUser?.role)) {
        syncLatestMembers();
      }
    }, 15000);

    let eventSource = null;
    if (typeof window !== 'undefined' && typeof window.EventSource !== 'undefined') {
      try {
        eventSource = new window.EventSource('/api/leads/stream');
        eventSource.addEventListener('lead_created', (ev) => {
          syncLatestLeadsAndNotifs();
          try {
            const parsed = JSON.parse(ev.data || '{}');
            const newLead = parsed?.lead;
            if (
              newLead &&
              (['super_admin', 'president'].includes(currentUser?.role) || newLead.assignedToId === currentUser?.id)
            ) {
              showToast(`🔔 New Lead: ${newLead.title} (${newLead.clientName})`);
            }
          } catch {
            // ignore parse error
          }
        });
        eventSource.addEventListener('lead_updated', (ev) => {
          syncLatestLeadsAndNotifs();
          try {
            const parsed = JSON.parse(ev.data || '{}');
            const updatedLead = parsed?.lead;
            if (Array.isArray(parsed?.connectFeed) && onConnectFeedSync) {
              onConnectFeedSync(parsed.connectFeed);
            }
            if (updatedLead && ['super_admin', 'president'].includes(currentUser?.role)) {
              showToast(`🔄 Live Lead Update: ${updatedLead.title} → ${String(updatedLead.stage || '').replace(/_/g, ' ')}`);
            }
          } catch {
            // ignore parse error
          }
        });
        eventSource.addEventListener('lead_deleted', () => {
          syncLatestLeadsAndNotifs();
        });
        eventSource.addEventListener('member_updated', (ev) => {
          syncLatestMembers();
          syncLatestLeadsAndNotifs();
          try {
            const parsed = JSON.parse(ev.data || '{}');
            if (
              parsed?.approvalStatus === 'PENDING_APPROVAL' &&
              parsed?.action === 'upsert' &&
              ['super_admin', 'president', 'admin'].includes(currentUser?.role) &&
              !(parsed?.pendingProductsCount > 0)
            ) {
              showToast(`🔔 New Member Signup Awaiting Approval: ${parsed.fullName || 'Applicant'}`);
            }
            if (
              parsed?.action === 'upsert' &&
              parsed?.pendingProductsCount > 0 &&
              ['super_admin', 'president', 'admin'].includes(currentUser?.role)
            ) {
              const names = Array.isArray(parsed.pendingProductNames) && parsed.pendingProductNames.length > 0
                ? parsed.pendingProductNames.slice(0, 2).join(', ')
                : `${parsed.pendingProductsCount} item(s)`;
              showToast(`📦 Product Approval Needed: ${parsed.fullName || 'Member'} submitted ${names}`);
            }
            if (parsed?.action === 'moderate_product' && parsed?.memberId === currentUser?.id) {
              showToast(
                parsed.decision === 'APPROVED'
                  ? `✓ Your product "${parsed.productName || 'Offering'}" is now LIVE!`
                  : `⚠ Changes requested on "${parsed.productName || 'Offering'}". Check Products & Services.`
              );
            }
            if (parsed?.action === 'profile_reminder' && Array.isArray(parsed.memberIds) && parsed.memberIds.includes(currentUser?.id)) {
              showToast('📋 Admin requested you to complete your profile in My Profile & Business.');
            }
            if (parsed?.action === 'payment_reminder' && Array.isArray(parsed.memberIds) && parsed.memberIds.includes(currentUser?.id)) {
              showToast('💳 Membership fee payment reminder received. Tap the banner to pay & upload proof.');
            }
            if (parsed?.action === 'payment_proof_submitted' && ['super_admin', 'president', 'admin'].includes(currentUser?.role)) {
              showToast(`💳 Payment proof uploaded by ${parsed.fullName || 'a member'} — review in Officers & Members.`);
            }
          } catch {
            // ignore parse error
          }
        });
        eventSource.addEventListener('calendar_event', (ev) => {
          DatabaseService.getCalendar().then((serverEvents) => {
            if (Array.isArray(serverEvents)) setCalendarList(serverEvents);
          });
          syncLatestLeadsAndNotifs();
          try {
            const parsed = JSON.parse(ev.data || '{}');
            const calEv = parsed?.event;
            const targeted =
              Array.isArray(parsed?.recipientUserIds) &&
              currentUser?.id &&
              parsed.recipientUserIds.includes(currentUser.id);
            if (calEv && parsed?.sendPush && targeted) {
              const title = `📅 ${calEv.title}`;
              const body = `${calEv.date || ''}${calEv.time ? ` • ${calEv.time}` : ''}${calEv.venue ? ` • ${calEv.venue}` : ''}`;
              showToast(`${title} (${calEv.chapter || 'JCI Tirupati Innovations'})`);
              if (typeof window !== 'undefined' && 'Notification' in window && window.Notification.permission === 'granted') {
                new window.Notification(title, { body });
              }
            }
          } catch {
            // ignore parse error
          }
        });
        eventSource.addEventListener('project_updated', () => {
          DatabaseService.getProjects().then((serverProjects) => {
            if (Array.isArray(serverProjects)) setProjectsList(serverProjects);
          });
          DatabaseService.getCalendar().then((serverEvents) => {
            if (Array.isArray(serverEvents)) setCalendarList(serverEvents);
          });
          syncLatestLeadsAndNotifs();
        });
        eventSource.addEventListener('contact_updated', (ev) => {
          DatabaseService.getContacts(currentUser?.id || '', 'all').then((res) => {
            if (Array.isArray(res?.contacts)) setContactsList(res.contacts);
          });
          syncLatestLeadsAndNotifs();
          try {
            const parsed = JSON.parse(ev.data || '{}');
            if (parsed?.action === 'exchange' && parsed?.userId === currentUser?.id && parsed?.contact) {
              showToast(`📇 New Contact Exchanged: ${parsed.contact.name}${parsed.eventTag ? ` (${parsed.eventTag})` : ''}`);
            }
          } catch {
            // ignore parse error
          }
        });
        eventSource.addEventListener('assets_updated', () => {
          DatabaseService.getAssets(currentUser, effectiveChapterScope).then((serverAssets) => {
            if (Array.isArray(serverAssets)) {
              setAssetsList(serverAssets.filter(a => a && !LEGACY_DUMMY_ASSET_IDS.has(a.id)));
            }
          });
        });
        eventSource.addEventListener('dog_feeders_updated', () => {
          DatabaseService.getDogFeeders(currentUser).then((res) => {
            if (res?.ok) setDogFeedersData(res.data);
          });
        });
        eventSource.addEventListener('chapters_updated', () => {
          fetchChaptersFromServer(currentUser).then((list) => {
            if (Array.isArray(list) && list.length > 0) setChaptersList(list);
          });
        });
      } catch {
        // Fallback 15s polling remains active
      }
    }

    return () => {
      window.removeEventListener('focus', handleWindowFocus);
      clearInterval(intervalId);
      if (eventSource) eventSource.close();
    };
  }, [activeTab, currentUser?.role, currentUser?.id]);

  // Close topbar dropdowns when clicking outside
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (!e.target.closest('.topbar-interactive-zone')) {
        setShowNotifications(false);
        setShowProfileMenu(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // Live Cloud Database Sync Action
  const handleSyncDatabase = async () => {
    setIsSyncing(true);
    try {
      const [users, leads, assets, accounts, cal, sched, projs] = await Promise.all([
        DatabaseService.getUsers(),
        DatabaseService.getLeads(),
        DatabaseService.getAssets(currentUser, effectiveChapterScope),
        DatabaseService.getAccounts(),
        DatabaseService.getCalendar(),
        DatabaseService.getSchedule(),
        DatabaseService.getProjects()
      ]);
      setUsersList(users);
      const activeEmail = currentUser?.email?.toLowerCase();
      const freshSelf = Array.isArray(users)
        ? users.find((u) => u.id === currentUser?.id || (activeEmail && u.email?.toLowerCase() === activeEmail))
        : null;
      if (freshSelf) {
        if (handleEnforceSelfSuspension(freshSelf)) return;
        setCurrentUser(freshSelf);
        setUserProducts(freshSelf.products || []);
        saveStoredData('jci_auth_user', freshSelf);
      }
      setLeadsList(Array.isArray(leads) ? leads.filter(l => l && !LEGACY_DUMMY_LEAD_IDS.has(l.id)) : []);
      setAssetsList(Array.isArray(assets) ? assets.filter(a => a && !LEGACY_DUMMY_ASSET_IDS.has(a.id)) : []);
      setAccountsList(Array.isArray(accounts) ? accounts.filter(a => a && !LEGACY_DUMMY_ACCOUNT_IDS.has(a.id)) : []);
      setCalendarList(Array.isArray(cal) ? cal.filter(c => c && !LEGACY_DUMMY_CALENDAR_IDS.has(c.id)) : []);
      setScheduleList(Array.isArray(sched) ? sched.filter(s => s && !LEGACY_DUMMY_BUSINESS_IDS.has(s.businessId)) : []);
      if (Array.isArray(projs)) setProjectsList(projs);
      setDbStatus(DatabaseService.getStatus());
      showToast('🟢 Live Database: Data synchronized from cloud successfully!');
    } catch (err) {
      showToast('✓ Local database active and up-to-date.');
    } finally {
      setIsSyncing(false);
    }
  };

  // Users management state
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('ALL');
  const [showCreateUserModal, setShowCreateUserModal] = useState(false);
  const [newUserForm, setNewUserForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    role: 'member',
    memberTypeId: 'type-member',
    memberTypeName: 'General Members',
    memberTypeSection: 'MEMBERS',
    designation: 'Active Member / Entrepreneur',
    affiliationType: 'HOST_LO',
    homeChapter: 'JCI Tirupati Innovations',
    customChapter: '',
    password: 'Password@2027',
    businessName: '',
    businessCategory: 'Technology & Software',
    bloodGroup: 'B+ve',
    businessAddress: 'Tirupati, AP, India'
  });

  // Edit User Modal State
  const [showEditUserModal, setShowEditUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);

  // Admin Member Documents Vault State
  const [docSearchQuery, setDocSearchQuery] = useState('');
  const [docCategoryFilter, setDocCategoryFilter] = useState('ALL');
  const [previewDocument, setPreviewDocument] = useState(null);

  // UI state
  const [toastMessage, setToastMessage] = useState('');
  const [cardThemeId, setCardThemeId] = useState(currentUser.cardTheme || 'royal-blue');
  const [tenantActive, setTenantActive] = useState(currentUser.tenantEnabled || false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Calendar filter and event modals
  const [calendarFilter, setCalendarFilter] = useState('ALL');
  const [showAddCalendarModal, setShowAddCalendarModal] = useState(false);
  const [newCalendarForm, setNewCalendarForm] = useState({
    title: '',
    category: 'GBM',
    date: '2026-10-25',
    time: '06:30 PM - 08:30 PM',
    venue: 'Hotel Bliss / Minerva Grand, Tirupati',
    description: '',
    dressCode: 'Jaycee Formal (with Lapel Pin)',
    rsvpStatus: 'RSVP OPEN'
  });

  // WhatsApp Broadcast Modal State
  const [showBroadcastModal, setShowBroadcastModal] = useState(false);
  const [broadcastEvent, setBroadcastEvent] = useState(null);

  // Assets Modals
  const [showAddAssetModal, setShowAddAssetModal] = useState(false);
  const [newAssetForm, setNewAssetForm] = useState({
    name: '',
    category: 'Regalia & Badges',
    custodian: '',
    condition: 'Excellent',
    valuationINR: 15000,
    location: 'Chapter Secretariat, Tirupati',
    notes: 'Official inventory item'
  });

  const [showTransferAssetModal, setShowTransferAssetModal] = useState(false);
  const [transferAssetTarget, setTransferAssetTarget] = useState(null);
  const [transferCustodian, setTransferCustodian] = useState('');

  // Accounts & Treasury Modal
  const [showAddAccountModal, setShowAddAccountModal] = useState(false);
  const [newAccountForm, setNewAccountForm] = useState({
    category: 'Membership Dues',
    type: 'INCOME',
    amountINR: '',
    receiptVoucherNo: `VCH-${Math.floor(100 + Math.random() * 900)}`,
    description: '',
    date: new Date().toISOString().slice(0, 10)
  });

  // Forms modals
  const [showAddLeadModal, setShowAddLeadModal] = useState(false);
  const [leadFilter, setLeadFilter] = useState('ALL');
  const [leadMemberFilter, setLeadMemberFilter] = useState('ALL');
  const [leadViewMode, setLeadViewMode] = useState('pipeline');
  const [closingLeadModal, setClosingLeadModal] = useState(null);
  const [editFollowUpModal, setEditFollowUpModal] = useState(null);
  const [newLeadForm, setNewLeadForm] = useState({
    title: '',
    clientName: '',
    clientPhone: '',
    source: 'Direct Inbound / Chapter Referral',
    estimatedValueINR: '',
    notes: '',
    nextFollowUpDate: ''
  });

  const EMPTY_PRODUCT_FORM = {
    name: '',
    category: '',
    displayMode: 'PRICE',
    price: '',
    featured: true,
    image: '',
    desc: '',
    highlightsText: ''
  };
  const [showAddProductModal, setShowAddProductModal] = useState(false);
  const [editingProductIndex, setEditingProductIndex] = useState(null);
  const [newProductForm, setNewProductForm] = useState(EMPTY_PRODUCT_FORM);

  // Flyer Studio state (defaults to logged-in member instead of dummy member)
  const [flyerType, setFlyerType] = useState('BIRTHDAY');
  const [flyerMemberName, setFlyerMemberName] = useState(currentUser.fullName || 'Jc. Member');
  const [flyerDesignation, setFlyerDesignation] = useState(currentUser.designation || 'Active Member');
  const [flyerCustomWish, setFlyerCustomWish] = useState('May this year bring immense leadership, prosperity, happiness, and greater heights in all your entrepreneurial endeavors!');

  const handleAddMemberTypeSubmit = (e) => {
    e.preventDefault();
    if (!newMemberTypeForm.name.trim()) return;
    const portfolios = newMemberTypeForm.initialPortfolios
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);
    const updated = addMemberType({
      name: newMemberTypeForm.name,
      section: newMemberTypeForm.section,
      baseRole: newMemberTypeForm.baseRole,
      portfolios
    });
    setMemberTypes(updated);
    setNewMemberTypeForm({ name: '', section: 'LO_OFFICERS', baseRole: 'officer', initialPortfolios: '' });
    showToast('✓ Member Type & Inner Portfolios created!');
  };

  const handleDeleteMemberType = (typeId) => {
    if (window.confirm('Remove this member type? Existing users keep their designations.')) {
      const updated = deleteMemberType(typeId);
      setMemberTypes(updated);
      showToast('Member type removed.');
    }
  };

  const handleAddPortfolioToType = (typeId) => {
    const draft = portfolioDrafts[typeId] || '';
    if (!draft.trim()) return;
    const updated = addPortfolioToMemberType(typeId, draft);
    setMemberTypes(updated);
    setPortfolioDrafts(prev => ({ ...prev, [typeId]: '' }));
    showToast('✓ Inner portfolio added!');
  };

  const handleRemovePortfolioFromType = (typeId, portfolioName) => {
    const updated = removePortfolioFromMemberType(typeId, portfolioName);
    setMemberTypes(updated);
    showToast('Portfolio removed from type.');
  };

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  const buildProfileDraft = (u = {}) => ({
    fullName: u.fullName || '',
    phone: u.phone || '',
    whatsapp: u.whatsapp || u.phone || '',
    bloodGroup: u.bloodGroup || 'O+ve',
    birthday: u.birthday || '',
    maritalStatus: u.maritalStatus === 'MARRIED' ? 'MARRIED' : 'UNMARRIED',
    anniversary: u.anniversary || '',
    spouseName: u.spouseName || '',
    spouseAvatar: u.spouseAvatar || '',
    avatar: u.avatar || '',
    bio: u.jciJourney?.bio || '',
    awardsText: Array.isArray(u.jciJourney?.awards) ? u.jciJourney.awards.join(', ') : '',
    aadhaarImage: u.aadhaarProof?.image || '',
    aadhaarFileName: u.aadhaarProof?.fileName || '',
    aadhaarNumber: u.aadhaarProof?.aadhaarNumber || '',
    businessName: u.businessName || '',
    businessCategory: u.businessCategory || 'Technology & Software',
    businessTagline: u.businessTagline || '',
    businessAddress: u.businessAddress || '',
    website: u.website || '',
    memberDiscount: u.memberDiscount || '',
    businessLogo: u.businessLogo || '',
    businessBanner: u.businessBanner || '',
    socialLinks: normalizeSocialLinks(u.socialLinks),
    documents: Array.isArray(u.documents) ? u.documents : []
  });

  const [profileForm, setProfileForm] = useState(() => buildProfileDraft(currentUser));
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [newResourceDoc, setNewResourceDoc] = useState({ title: '', category: 'Business Brochure / Profile' });

  const updateProfileForm = (updater) => {
    profileDirtyRef.current = true;
    setProfileForm(updater);
  };

  useEffect(() => {
    profileDirtyRef.current = false;
    setProfileForm(buildProfileDraft(currentUser));
  }, [currentUser?.id, currentUser?.email]);

  // Keep profile form synced when server returns full images/docs (unless user is actively editing)
  useEffect(() => {
    if (!profileDirtyRef.current) {
      setProfileForm(buildProfileDraft(currentUser));
    }
  }, [
    currentUser?.avatar,
    currentUser?.businessLogo,
    currentUser?.businessBanner,
    currentUser?.spouseAvatar,
    currentUser?.aadhaarProof?.image,
    currentUser?.documents?.length
  ]);

  const handleProfileImageUpload = async (e, targetField, maxDim = 600) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await readAndCompressImageFile(file, maxDim, targetField === 'businessLogo');
      updateProfileForm((prev) => ({
        ...prev,
        [targetField]: dataUrl,
        ...(targetField === 'aadhaarImage' ? { aadhaarFileName: file.name } : {})
      }));
      showToast('✓ Image attached — click "Save Profile & Business Details" to publish.');
    } catch (err) {
      showToast(err.message || 'Could not process image file.');
    }
  };

  const handleUploadProfileResourceDoc = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await readAndCompressImageFile(file, 1000);
      const docTitle = newResourceDoc.title.trim() || file.name.replace(/\.[^/.]+$/, '');
      const docItem = {
        id: `doc-${Date.now()}`,
        title: docTitle,
        category: newResourceDoc.category || 'Business Resource',
        image: dataUrl,
        fileName: file.name,
        uploadedAt: new Date().toISOString()
      };
      updateProfileForm((prev) => ({
        ...prev,
        documents: [...(prev.documents || []), docItem]
      }));
      setNewResourceDoc({ title: '', category: 'Business Brochure / Profile' });
      showToast('✓ Resource added — click "Save Profile & Business Details" to sync.');
    } catch (err) {
      showToast(err.message || 'Unable to process document image.');
    }
  };

  const handleSaveMyProfileAndBusiness = async (e) => {
    e.preventDefault();
    if (!profileForm.fullName.trim()) {
      showToast('Please enter your Full Name.');
      return;
    }
    setIsSavingProfile(true);
    try {
      const awardsList = (profileForm.awardsText || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      // Preserve the latest products array (so profile saves never overwrite concurrent Admin product approvals)
      const latestMemberRecord = usersList.find(
        (u) => u.id === currentUser.id || (currentUser.email && u.email?.toLowerCase() === currentUser.email.toLowerCase())
      );
      const latestProducts = Array.isArray(latestMemberRecord?.products)
        ? latestMemberRecord.products
        : Array.isArray(currentUser.products)
        ? currentUser.products
        : userProducts;

      const updatedUser = {
        ...currentUser,
        fullName: profileForm.fullName.trim(),
        phone: profileForm.phone.trim(),
        whatsapp: (profileForm.whatsapp || profileForm.phone || '').replace(/[^0-9]/g, ''),
        bloodGroup: profileForm.bloodGroup || 'O+ve',
        birthday: profileForm.birthday.trim(),
        maritalStatus: profileForm.maritalStatus,
        anniversary: profileForm.maritalStatus === 'MARRIED' ? profileForm.anniversary.trim() : '',
        spouseName: profileForm.maritalStatus === 'MARRIED' ? profileForm.spouseName.trim() : '',
        spouseAvatar: profileForm.maritalStatus === 'MARRIED' ? profileForm.spouseAvatar : '',
        avatar: profileForm.avatar || currentUser.avatar,
        businessName: profileForm.businessName.trim(),
        businessCategory: profileForm.businessCategory,
        businessTagline: profileForm.businessTagline.trim(),
        businessAddress: profileForm.businessAddress.trim(),
        website: profileForm.website.trim(),
        memberDiscount: profileForm.memberDiscount.trim(),
        businessLogo: profileForm.businessLogo || '',
        businessBanner: profileForm.businessBanner || '',
        socialLinks: normalizeSocialLinks(profileForm.socialLinks),
        documents: Array.isArray(profileForm.documents) ? profileForm.documents : [],
        products: latestProducts,
        aadhaarProof: profileForm.aadhaarImage
          ? {
              ...(currentUser.aadhaarProof || {}),
              image: profileForm.aadhaarImage,
              fileName: profileForm.aadhaarFileName || currentUser.aadhaarProof?.fileName || 'aadhaar.jpg',
              aadhaarNumber: profileForm.aadhaarNumber.trim(),
              uploadedAt: currentUser.aadhaarProof?.uploadedAt || new Date().toISOString()
            }
          : currentUser.aadhaarProof,
        jciJourney: {
          ...(currentUser.jciJourney || {}),
          memberSince: currentUser.jciJourney?.memberSince || '2026',
          bio: profileForm.bio.trim(),
          awards: awardsList.length > 0 ? awardsList : (currentUser.jciJourney?.awards || ['JCI Tirupati Innovations Member']),
          milestones: currentUser.jciJourney?.milestones || []
        }
      };

      profileDirtyRef.current = false;
      setCurrentUser(updatedUser);
      setFlyerMemberName(updatedUser.fullName);
      saveStoredData('jci_auth_user', updatedUser);
      if (onUpdateCurrentUser) onUpdateCurrentUser(updatedUser);

      setUsersList((prev) => {
        const emailLower = updatedUser.email?.toLowerCase();
        const exists = prev.some(
          (u) => u.id === updatedUser.id || (emailLower && u.email?.toLowerCase() === emailLower)
        );
        const nextList = exists
          ? prev.map((u) =>
              u.id === updatedUser.id || (emailLower && u.email?.toLowerCase() === emailLower)
                ? { ...u, ...updatedUser }
                : u
            )
          : [updatedUser, ...prev];
        persistUsersSafeCache(nextList);
        return nextList;
      });

      const res = await syncMemberUpsertToServer(updatedUser);
      showToast(
        res?.ok
          ? '✓ Personal & Business profile updated and synced to server!'
          : '✓ Saved locally (server will sync once reachable).'
      );
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleTogglePublicB2BMode = async (nextMode) => {
    const updated = onUpdateSiteSettings
      ? onUpdateSiteSettings({ publicB2BMode: nextMode })
      : saveSiteSettings({
          ...localSiteSettings,
          publicB2BMode: nextMode,
          updatedBy: currentUser.fullName
        });
    setLocalSiteSettings(updated);
    await syncSiteSettingsToCloud(updated);
    showToast(
      nextMode === 'LIVE_METRICS'
        ? '✓ Website switched to Actual Live Business & Connects Mode!'
        : '✓ Website switched to Referral Desk Launch Mode (₹ trade totals hidden publicly).'
    );
  };

  const handleUploadChapterQr = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await readAndCompressImageFile(file, 520);
      const nextQr = { ...paymentQrForm, qrImageDataUrl: compressed };
      setPaymentQrForm(nextQr);
      const updated = onUpdateSiteSettings
        ? onUpdateSiteSettings({ membershipPaymentQR: nextQr })
        : saveSiteSettings({ ...localSiteSettings, membershipPaymentQR: nextQr });
      setLocalSiteSettings(updated);
      const cloudRes = await syncSiteSettingsToCloud(updated);
      showToast(
        cloudRes.ok
          ? '✓ Membership Payment QR uploaded & synced to VPS Server!'
          : `✓ QR saved locally (Server note: ${cloudRes.error})`
      );
    } catch (err) {
      showToast(err.message || 'Unable to process Payment QR image.');
    }
  };

  const handleSavePaymentQrConfig = async (e) => {
    e.preventDefault();
    const updated = onUpdateSiteSettings
      ? onUpdateSiteSettings({ membershipPaymentQR: paymentQrForm })
      : saveSiteSettings({ ...localSiteSettings, membershipPaymentQR: paymentQrForm });
    setLocalSiteSettings(updated);
    const cloudRes = await syncSiteSettingsToCloud(updated);
    showToast(
      cloudRes.ok
        ? '✓ Payment QR, Fee & UPI settings saved & synced to VPS Server!'
        : `✓ Saved locally (Server note: ${cloudRes.error})`
    );
  };

  // User Management Handlers (Admin & Super Admin)
  const handleCreateUser = async (e) => {
    e.preventDefault();
    if (!newUserForm.fullName || !newUserForm.email) return;

    clearDeletedUserMark(newUserForm.email);
    const inviteToken = generateInviteToken();
    const setupUrl = buildAccountSetupUrl(newUserForm.email, inviteToken);

    const selectedType = memberTypes.find(t => t.id === newUserForm.memberTypeId);
    const isPartnerRole = newUserForm.role === 'partner_leader' || newUserForm.affiliationType === 'OTHER_LO';
    const resolvedChapter = isPartnerRole
      ? (newUserForm.homeChapter === 'Other' ? (newUserForm.customChapter || 'Partner JCI LO, Tirupati').trim() : (newUserForm.homeChapter || 'JCI Tirupati'))
      : 'JCI Tirupati Innovations';
    const createdUser = {
      id: `user-${Date.now()}`,
      role: newUserForm.role,
      affiliationType: isPartnerRole ? 'OTHER_LO' : 'HOST_LO',
      homeChapter: resolvedChapter,
      memberTypeId: selectedType?.id || newUserForm.memberTypeId || '',
      memberTypeName: selectedType?.name || newUserForm.memberTypeName || '',
      memberTypeSection: isPartnerRole ? 'PARTNER_LO' : (selectedType?.section || newUserForm.memberTypeSection || ''),
      roleTitle: newUserForm.role === 'president' 
        ? 'Admin - Current Year President' 
        : newUserForm.role === 'partner_leader'
        ? `Partner LO Leader • ${resolvedChapter}`
        : newUserForm.role === 'officer' 
        ? (selectedType?.name || 'Chapter Officer')
        : newUserForm.role === 'super_admin' 
        ? 'Super Admin' 
        : 'Member - Entrepreneur',
      fullName: newUserForm.fullName.startsWith('Jc. ') ? newUserForm.fullName : `Jc. ${newUserForm.fullName}`,
      membershipId: isPartnerRole
        ? `JCI-TPT-${Math.floor(1000 + Math.random() * 9000)}`
        : `JCI-TI-${Math.floor(1000 + Math.random() * 9000)}`,
      designation: newUserForm.designation || (isPartnerRole ? 'LO President' : 'Active Member / Entrepreneur'),
      chapter: resolvedChapter,
      phone: newUserForm.phone || '+91 98490 00000',
      email: newUserForm.email,
      password: newUserForm.password || 'Innovations@2027',
      whatsapp: newUserForm.phone?.replace(/[^0-9]/g, '') || '919849000000',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80',
      bloodGroup: 'O+ve',
      businessName: newUserForm.businessName || '',
      businessCategory: newUserForm.businessCategory || 'Technology & Software',
      businessTagline: '',
      businessAddress: 'Tirupati, AP, India',
      website: '',
      memberDiscount: '',
      tenantEnabled: false,
      cardTheme: 'royal-blue',
      status: 'Active',
      approvalStatus: 'APPROVED',
      accountStatus: 'INVITED',
      inviteToken,
      source: 'Admin Created',
      products: []
    };

    const nextUsers = [createdUser, ...usersList];
    setUsersList(nextUsers);
    persistUsersSafeCache(nextUsers);
    DatabaseService.saveUser(createdUser, usersList);

    setShowCreateUserModal(false);
    setNewUserForm({
      fullName: '',
      email: '',
      phone: '',
      role: 'member',
      memberTypeId: 'type-member',
      memberTypeName: 'General Members',
      memberTypeSection: 'MEMBERS',
      designation: 'Active Member / Entrepreneur',
      affiliationType: 'HOST_LO',
      homeChapter: 'JCI Tirupati Innovations',
      customChapter: '',
      password: 'Password@2027',
      businessName: '',
      businessCategory: 'Technology & Software'
    });

    const inviteRes = await sendMemberSetupInviteEmail({
      toEmail: createdUser.email,
      fullName: createdUser.fullName,
      designation: createdUser.designation,
      membershipId: createdUser.membershipId,
      setupUrl,
      type: 'INVITE'
    });

    setInviteBanner({
      fullName: createdUser.fullName,
      email: createdUser.email,
      setupUrl: inviteRes.setupUrl,
      delivered: inviteRes.delivered,
      message: inviteRes.message
    });
    showToast(`✓ Added ${createdUser.fullName} & generated account setup invite!`);
  };

  const handleSendMemberInvite = async (user, type = 'INVITE') => {
    const res = await DatabaseService.memberNotifyAction({
      action: 'invite',
      memberIds: [user.id],
      sendEmail: true
    });
    if (res?.ok && Array.isArray(res.data?.users)) {
      const normalized = normalizeMembersList(res.data.users, getDeletedUserKeys());
      setUsersList(normalized);
      persistUsersSafeCache(normalized);
      const urlInfo = (res.data.setupUrls || [])[0];
      const sentOk = (res.data.emailsSent || 0) > 0;
      const errNote = (res.data.emailErrors || [])[0]?.error;
      setInviteBanner({
        fullName: user.fullName,
        email: user.email,
        setupUrl: urlInfo?.setupUrl || buildAccountSetupUrl(user.email, user.inviteToken || generateInviteToken()),
        delivered: sentOk,
        message: sentOk
          ? `Invitation email (with Continue with Google + Password option) sent to ${user.email}!`
          : !res.data.smtpConfigured
          ? 'SMTP not configured yet — copy the link below or send via WhatsApp (configure Gmail/Hostinger SMTP above to send emails).'
          : (errNote ? `Email failed: ${errNote}` : 'Invite prepared — use link or WhatsApp below.')
      });
      showToast(sentOk ? `✉ Invite email sent to ${user.email}` : `✓ Invite link generated for ${user.fullName}`);
      return;
    }
    const inviteToken = user.inviteToken || generateInviteToken();
    const setupUrl = buildAccountSetupUrl(user.email, inviteToken);
    const updatedUsers = usersList.map((u) =>
      u.id === user.id
        ? {
            ...u,
            inviteToken,
            accountStatus:
              u.accountStatus === 'ACTIVE' || isMemberSuspended(u)
                ? u.accountStatus
                : 'INVITED'
          }
        : u
    );
    setUsersList(updatedUsers);
    persistUsersSafeCache(updatedUsers);
    const inviteRes = await sendMemberSetupInviteEmail({
      toEmail: user.email,
      fullName: user.fullName,
      designation: user.designation,
      membershipId: user.membershipId,
      setupUrl,
      type
    });
    setInviteBanner({
      fullName: user.fullName,
      email: user.email,
      setupUrl: inviteRes.setupUrl,
      delivered: inviteRes.delivered,
      message: inviteRes.message
    });
    showToast(inviteRes.delivered ? `✉ Setup email sent to ${user.email}` : `✓ Setup link generated for ${user.fullName}`);
  };

  const openBulkAction = (action, targetIds) => {
    const cleanIds = (targetIds || []).filter(Boolean);
    if (cleanIds.length === 0) {
      showToast('Select at least one member first.');
      return;
    }
    setBulkActionModal({
      action,
      targetIds: cleanIds,
      sendEmail: true,
      note:
        action === 'profile_reminder'
          ? 'Please take 2 minutes to upload your photo, business logo, and complete your profile details so your member website shines!'
          : action === 'payment_reminder'
          ? 'Friendly reminder to complete your JCI Tirupati Innovations membership fee payment and upload your screenshot / UTR.'
          : '',
      dueAmount: localSiteSettings?.membershipPaymentQR?.feeAmountINR || '₹ 6,500',
      dueDate: ''
    });
  };

  const handleConfirmBulkAction = async (e) => {
    e.preventDefault();
    if (!bulkActionModal) return;
    setBulkBusy(true);
    try {
      const missingByMemberId = {};
      bulkActionModal.targetIds.forEach((id) => {
        const m = usersList.find((u) => u.id === id);
        if (m) missingByMemberId[id] = computeProfileCompletion(m).missing;
      });
      const res = await DatabaseService.memberNotifyAction({
        action: bulkActionModal.action,
        memberIds: bulkActionModal.targetIds,
        sendEmail: bulkActionModal.sendEmail,
        customNote: bulkActionModal.note,
        feeDueAmount: bulkActionModal.dueAmount,
        feeDueDate: bulkActionModal.dueDate,
        missingByMemberId
      });
      if (res?.ok && Array.isArray(res.data?.users)) {
        const normalized = normalizeMembersList(res.data.users, getDeletedUserKeys());
        setUsersList(normalized);
        persistUsersSafeCache(normalized);
        const selfFresh = normalized.find((u) => u.id === currentUser?.id);
        if (selfFresh) {
          setCurrentUser(selfFresh);
          saveStoredData('jci_auth_user', selfFresh);
          if (onUpdateCurrentUser) onUpdateCurrentUser(selfFresh);
        }
        setBulkResultSummary({
          action: bulkActionModal.action,
          processedCount: res.data.processedCount || bulkActionModal.targetIds.length,
          emailsSent: res.data.emailsSent || 0,
          smtpConfigured: Boolean(res.data.smtpConfigured),
          emailErrors: Array.isArray(res.data.emailErrors) ? res.data.emailErrors : []
        });
        showToast(
          `✓ Processed ${res.data.processedCount} member(s)` +
            (bulkActionModal.sendEmail ? ` • ${res.data.emailsSent || 0} email(s) sent` : ' • In-app notifications sent')
        );
        setBulkActionModal(null);
      } else {
        showToast(res?.error || 'Could not complete bulk action.');
      }
    } finally {
      setBulkBusy(false);
    }
  };

  const handleQuickFeeStatusChange = async (member, nextStatus) => {
    const res = await DatabaseService.memberNotifyAction({
      action: 'update_payment_status',
      memberIds: [member.id],
      feePaymentStatus: nextStatus,
      feeDueAmount: member.feeDueAmount || localSiteSettings?.membershipPaymentQR?.feeAmountINR || '₹ 6,500',
      sendEmail: false
    });
    if (res?.ok && Array.isArray(res.data?.users)) {
      const normalized = normalizeMembersList(res.data.users, getDeletedUserKeys());
      setUsersList(normalized);
      persistUsersSafeCache(normalized);
      if (member.id === currentUser?.id) {
        const selfFresh = normalized.find((u) => u.id === member.id);
        if (selfFresh) {
          setCurrentUser(selfFresh);
          saveStoredData('jci_auth_user', selfFresh);
          if (onUpdateCurrentUser) onUpdateCurrentUser(selfFresh);
        }
      }
      showToast(`✓ Fee status for ${member.fullName} updated to ${nextStatus.replace(/_/g, ' ')}.`);
    } else {
      showToast(res?.error || 'Could not update fee status.');
    }
  };

  const handleApprovePendingMember = async (userId) => {
    const target = usersList.find((u) => u.id === userId);
    if (!target) return;

    const approvedMember = {
      ...target,
      approvalStatus: 'APPROVED',
      status: 'Active',
      accountStatus: target.accountStatus === 'SUSPENDED' ? 'ACTIVE' : (target.accountStatus || 'ACTIVE'),
      membershipId: target.membershipId?.includes('PEND')
        ? `JCI-TI-2026-M${Math.floor(100 + Math.random() * 899)}`
        : target.membershipId
    };

    const nextUsers = usersList.map((u) => (u.id === userId ? approvedMember : u));
    setUsersList(nextUsers);
    persistUsersSafeCache(nextUsers);
    DatabaseService.updateUser(approvedMember, usersList);

    if (currentUser.id === userId || (currentUser.email && approvedMember.email?.toLowerCase() === currentUser.email.toLowerCase())) {
      setCurrentUser(approvedMember);
      saveStoredData('jci_auth_user', approvedMember);
      if (onUpdateCurrentUser) onUpdateCurrentUser(approvedMember);
    }

    confetti({ particleCount: 55, spread: 60, origin: { y: 0.6 } });
    showToast(`✓ Approved! ${approvedMember.fullName} is now LIVE on Our Members & Digital Card URL.`);

    if (approvedMember.email) {
      const profileLink = `${window.location.origin}/#profile/${encodeURIComponent(approvedMember.id)}`;
      await sendMemberSetupInviteEmail({
        toEmail: approvedMember.email,
        fullName: approvedMember.fullName,
        designation: approvedMember.designation,
        membershipId: approvedMember.membershipId,
        setupUrl: profileLink,
        type: 'APPROVED'
      });
    }
  };

  const handleRejectPendingMember = (userId) => {
    const target = usersList.find((u) => u.id === userId);
    if (window.confirm('Decline and remove this pending signup request?')) {
      markUsersDeleted([target || userId]);
      const nextUsers = usersList.filter((u) => u.id !== userId);
      setUsersList(nextUsers);
      persistUsersSafeCache(nextUsers);
      DatabaseService.deleteUser(userId, usersList);
      showToast('Pending member request removed.');
    }
  };

  const handleUpdateUserRole = (userId, newRole, newDesignation) => {
    setUsersList(prev => {
      const updated = prev.map(u => {
        if (u.id === userId) {
          const updatedUser = {
            ...u,
            role: newRole,
            designation: newDesignation || u.designation,
            roleTitle: newRole === 'super_admin'
              ? 'Super Admin — All LOs'
              : newRole === 'president'
              ? 'Admin - Current Year President'
              : newRole === 'partner_leader'
              ? `Partner LO Leader • ${u.homeChapter || u.chapter || 'Tirupati LO'}`
              : newRole === 'officer'
              ? 'Chapter Officer'
              : 'Member - Entrepreneur'
          };
          if (currentUser.id === userId) {
            setCurrentUser(updatedUser);
            saveStoredData('jci_auth_user', updatedUser);
            if (onUpdateCurrentUser) onUpdateCurrentUser(updatedUser);
          }
          return updatedUser;
        }
        return u;
      });
      persistUsersSafeCache(updated);
      const changed = updated.find(u => u.id === userId);
      if (changed) DatabaseService.saveUser(changed, prev);
      return updated;
    });
    showToast(
      newRole === 'super_admin'
        ? '✓ Promoted to Super Admin (All LOs Controller)!'
        : '✓ Role & portfolio updated successfully!'
    );
  };

  const handleToggleUserStatus = async (userId) => {
    const target = usersList.find(u => u.id === userId);
    if (!target) return;

    const isSelf =
      target.id === currentUser.id ||
      (currentUser.email && target.email && currentUser.email.toLowerCase() === target.email.toLowerCase());
    if (isSelf || target.role === 'super_admin') {
      showToast('Cannot suspend the currently logged-in account or Super Admin.');
      return;
    }

    const currentlySuspended = isMemberSuspended(target);
    const nextStatus = currentlySuspended ? 'Active' : 'Suspended';
    const nextAccountStatus = currentlySuspended ? 'ACTIVE' : 'SUSPENDED';
    const updatedUser = {
      ...target,
      status: nextStatus,
      accountStatus: nextAccountStatus,
      suspendedAt: nextStatus === 'Suspended' ? new Date().toISOString() : null
    };

    const previousUsers = usersList;
    const nextUsers = usersList.map(u => (u.id === userId ? updatedUser : u));
    setUsersList(nextUsers);
    persistUsersSafeCache(nextUsers);

    const res = await syncMemberUpsertToServer(updatedUser);
    if (res?.ok) {
      if (Array.isArray(res.data?.users)) {
        const normalized = normalizeMembersList(
          res.data.users,
          res.data.deletedUserKeys || getDeletedUserKeys()
        );
        setUsersList(normalized);
        persistUsersSafeCache(normalized);
      }
      showToast(
        nextStatus === 'Suspended'
          ? `⛔ ${target.fullName} has been suspended.`
          : `✓ ${target.fullName} has been reactivated.`
      );
    } else {
      setUsersList(previousUsers);
      persistUsersSafeCache(previousUsers);
      showToast(`Could not update ${target.fullName} on server (${res?.error || 'network error'}). Please try again.`);
    }
  };

  const handleSwitchUser = (user) => {
    setCurrentUser(user);
    setUserProducts(user.products || []);
    setCardThemeId(user.cardTheme || 'royal-blue');
    setTenantActive(user.tenantEnabled || false);
    showToast(`Switched active view to: ${user.fullName} (${user.roleTitle})`);
  };

  // Permissions
  const isSuperAdmin = currentUser.role === 'super_admin';
  const isPresident = currentUser.role === 'president';
  const isOfficer = currentUser.role === 'officer';
  const isSecretary = isOfficer && /secretary/i.test(`${currentUser.designation || ''} ${currentUser.roleTitle || ''}`);
  const isPartnerLeader =
    currentUser.role === 'partner_leader' ||
    (currentUser.affiliationType === 'OTHER_LO' &&
      /president|secretary/i.test(`${currentUser.designation || ''} ${currentUser.roleTitle || ''}`));
  const canManageChapter = isSuperAdmin || isPresident;
  const canAssignSuperAdmin = isSuperAdmin || (isPresident && resolveChapterId(currentUser) === DEFAULT_CHAPTER_ID);
  const canManagePrograms = isSuperAdmin || isPresident || isSecretary;
  const canCreateCalendarEvent = canManagePrograms || isPartnerLeader;
  const canCreateProject = canManagePrograms || isPartnerLeader;
  const canManageAccounts = isSuperAdmin || isPresident || (isOfficer && currentUser.designation?.includes('Treasurer'));
  const canManageAssets = isSuperAdmin || isPresident || (isOfficer && (currentUser.designation?.includes('Secretary') || currentUser.designation?.includes('Treasurer')));
  const totalChapterProductsCount = chapterMembersList.reduce(
    (sum, m) => sum + (Array.isArray(m.products) ? m.products.length : 0),
    0
  );

  // Scoped Leads for current user (Super Admin sees active scope; President sees own LO; Members see only their own real leads)
  const scopedLeadsByChapter =
    effectiveChapterScope === 'ALL'
      ? leadsList
      : leadsList.filter((l) => resolveChapterId(l) === effectiveChapterScope);
  const visibleLeads = (isSuperAdmin || isPresident)
    ? scopedLeadsByChapter
    : scopedLeadsByChapter.filter(l => l.assignedToId === currentUser.id);

  // Scoped Projects, Calendar Events & Assets by LO
  const visibleProjectsList = (Array.isArray(projectsList) ? projectsList : []).filter((p) =>
    effectiveChapterScope === 'ALL'
      ? true
      : isItemVisibleToChapter(p, effectiveChapterScope, false)
  );
  const visibleCalendarList = (Array.isArray(calendarList) ? calendarList : []).filter((e) =>
    effectiveChapterScope === 'ALL'
      ? true
      : isItemVisibleToChapter(e, effectiveChapterScope, false)
  );
  const visibleAssetsList = (Array.isArray(assetsList) ? assetsList : []).filter((a) =>
    effectiveChapterScope === 'ALL'
      ? true
      : resolveChapterId(a) === effectiveChapterScope
  );
  const pendingChaptersCount = chaptersList.filter((c) => c && c.status === 'PENDING_APPROVAL').length;

  // Dynamic real notifications computed from actual app state (no dummy hardcoded alerts)
  const rawNotifications = [];
  if (currentUser.approvalStatus === 'PENDING_APPROVAL') {
    rawNotifications.push({
      id: 'notif-pending-self',
      title: 'Profile Awaiting Chapter Admin Approval',
      desc: 'Add your business offerings now. Your page will go live once approved.',
      time: 'Account Status',
      targetTab: 'catalog'
    });
  }
  if (canManageChapter && pendingApprovalMembers.length > 0) {
    rawNotifications.push({
      id: `notif-pending-queue-${pendingApprovalMembers.length}`,
      title: `${pendingApprovalMembers.length} Member(s) Awaiting Acceptance`,
      desc: 'Review pending signups in Officers & Members to publish their profiles.',
      time: 'Action Required',
      targetTab: 'users'
    });
  }
  if (canManageChapter && pendingProductSubmissions.length > 0) {
    rawNotifications.push({
      id: `notif-pending-products-${pendingProductSubmissions.length}`,
      title: `${pendingProductSubmissions.length} Product/Service(s) Awaiting Approval`,
      desc: 'Review member offerings in Product Approvals before they go live.',
      time: 'Action Required',
      targetTab: 'product-approvals'
    });
  }
  serverNotifications.slice(0, 12).forEach((sn) => {
    rawNotifications.push({
      id: sn.id,
      title: sn.title,
      desc: sn.desc,
      time: sn.createdAt ? new Date(sn.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) : 'Live',
      targetTab: sn.targetTab || 'leads',
      serverRead: Boolean(sn.read)
    });
  });
  if (serverNotifications.length === 0 && visibleLeads.length > 0) {
    rawNotifications.push({
      id: `notif-lead-${visibleLeads[0].id}`,
      title: `Latest Lead: ${visibleLeads[0].title}`,
      desc: `Client: ${visibleLeads[0].clientName}`,
      time: visibleLeads[0].createdAt || 'Recent',
      targetTab: 'leads'
    });
  }
  const notificationsList = rawNotifications.map(n => ({
    ...n,
    unread: !n.serverRead && !readNotifIds.includes(n.id)
  }));

  const isLeadOverdueSLA = (lead) => {
    if (!lead || lead.stage !== 'NEW') return false;
    const ts = Date.parse(lead.createdAt || '');
    if (!Number.isFinite(ts)) return false;
    return Date.now() - ts > 48 * 3600 * 1000;
  };

  const isLeadFollowUpDue = (lead) => {
    if (!lead || lead.stage === 'CLOSED_WON' || lead.stage === 'CLOSED_LOST') return false;
    const due = String(lead.nextFollowUpDate || '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(due)) return false;
    const today = new Date().toISOString().slice(0, 10);
    return due <= today;
  };

  // Actions
  const handleUpdateLeadStage = async (leadId, newStage, closedValue = null, extraPatch = {}) => {
    const targetLead = leadsList.find((l) => l.id === leadId);
    const resolvedClosedValue =
      newStage === 'CLOSED_WON'
        ? (closedValue !== null && closedValue !== undefined ? Number(closedValue) : Number(targetLead?.actualClosedValueINR || targetLead?.estimatedValueINR || 0))
        : null;

    if (newStage === 'CLOSED_WON') {
      confetti({ particleCount: 70, spread: 70, origin: { y: 0.6 } });
      showToast(`🎉 Deal Won! ₹${(resolvedClosedValue || 0).toLocaleString()} logged into Chapter Connect Tracker!`);
    } else {
      showToast(`Lead stage updated to ${String(newStage || '').replace(/_/g, ' ')}`);
    }

    const updatedLeads = await DatabaseService.updateLeadStage(
      leadId,
      newStage,
      resolvedClosedValue,
      leadsList,
      extraPatch
    );
    setLeadsList(updatedLeads);
    if (onConnectFeedSync) {
      const updatedFeed = loadStoredData('jci_connect_feed', []);
      if (Array.isArray(updatedFeed)) onConnectFeedSync(updatedFeed);
    }
    return updatedLeads;
  };

  const handleStageSelectChange = (lead, nextStage) => {
    if (nextStage === 'CLOSED_WON') {
      setClosingLeadModal({
        lead,
        closedValueINR: String(lead.actualClosedValueINR || lead.estimatedValueINR || ''),
        notes: lead.notes || '',
        sendThankYou: Boolean(lead.referredByUserId)
      });
      return;
    }
    handleUpdateLeadStage(lead.id, nextStage);
  };

  const handleConfirmCloseWon = async (e) => {
    e.preventDefault();
    if (!closingLeadModal?.lead) return;
    const { lead, closedValueINR, notes, sendThankYou } = closingLeadModal;
    const finalAmt = Number(closedValueINR || 0);
    const updated = await handleUpdateLeadStage(lead.id, 'CLOSED_WON', finalAmt, {
      notes: notes.trim() || lead.notes
    });
    if (sendThankYou && lead.referredByUserId) {
      const thanked = await DatabaseService.sendReferralThankYou(
        lead.id,
        currentUser.fullName,
        `Thank you for passing this warm Jaycee referral (${lead.title})!`,
        updated
      );
      setLeadsList(thanked);
      showToast('✓ Deal closed & Thank You alert sent to the referring Jaycee!');
    }
    setClosingLeadModal(null);
  };

  const handleSaveFollowUpUpdate = async (e) => {
    e.preventDefault();
    if (!editFollowUpModal?.id) return;
    const updatedLeads = await DatabaseService.updateLeadStage(
      editFollowUpModal.id,
      editFollowUpModal.stage,
      null,
      leadsList,
      {
        nextFollowUpDate: editFollowUpModal.nextFollowUpDate,
        estimatedValueINR: Number(editFollowUpModal.estimatedValueINR || 0),
        notes: editFollowUpModal.notes.trim()
      }
    );
    setLeadsList(updatedLeads);
    setEditFollowUpModal(null);
    showToast('✓ Follow-up schedule & notes updated!');
  };

  const handleSendThankYouDirect = async (lead) => {
    const updated = await DatabaseService.sendReferralThankYou(
      lead.id,
      currentUser.fullName,
      `Thank you for referring ${lead.clientName} (${lead.title})!`,
      leadsList
    );
    setLeadsList(updated);
    showToast(`✓ Thank You sent to ${lead.referrerName || 'referrer'}!`);
  };

  const handleCreateLead = async (e) => {
    e.preventDefault();
    if (!newLeadForm.title || !newLeadForm.clientName) return;

    const todayStr = new Date().toISOString().slice(0, 10);
    const newLead = {
      id: `lead-${Date.now()}`,
      title: newLeadForm.title,
      clientName: newLeadForm.clientName,
      clientPhone: newLeadForm.clientPhone || '',
      clientEmail: '',
      source: newLeadForm.source,
      temperature: 'Manual Entry',
      assignedToId: currentUser.id,
      assignedToName: `${currentUser.fullName}${currentUser.businessName ? ` (${currentUser.businessName})` : ''}`,
      referrerName: 'Manual Entry / Jaycee Dashboard',
      stage: 'NEW',
      estimatedValueINR: Number(newLeadForm.estimatedValueINR) || 0,
      actualClosedValueINR: 0,
      notes: newLeadForm.notes || 'Newly logged opportunity',
      nextFollowUpDate: newLeadForm.nextFollowUpDate || todayStr,
      createdAt: todayStr
    };

    const nextLeads = await DatabaseService.saveLead(newLead, leadsList, currentUser?.email || '');
    setLeadsList(nextLeads);
    setShowAddLeadModal(false);
    setNewLeadForm({
      title: '',
      clientName: '',
      clientPhone: '',
      source: 'Direct Inbound / Chapter Referral',
      estimatedValueINR: '',
      notes: '',
      nextFollowUpDate: ''
    });
    showToast('✓ New lead added to your CRM pipeline!');
  };

  // Persist any member's product/service catalog changes across usersList, session, and VPS backend
  const syncProductsForMember = async (memberId, nextProducts) => {
    const targetMember =
      usersList.find(
        (u) =>
          u.id === memberId ||
          (memberId === currentUser.id && currentUser.email && u.email?.toLowerCase() === currentUser.email.toLowerCase())
      ) || (memberId === currentUser.id ? currentUser : null);
    if (!targetMember) return false;

    const updatedMember = { ...targetMember, products: nextProducts };
    const isSelf =
      updatedMember.id === currentUser.id ||
      (currentUser.email && updatedMember.email?.toLowerCase() === currentUser.email.toLowerCase());

    if (isSelf) {
      setUserProducts(nextProducts);
      setCurrentUser(updatedMember);
      saveStoredData('jci_auth_user', updatedMember);
      if (onUpdateCurrentUser) onUpdateCurrentUser(updatedMember);
    }

    const nextUsers = usersList.map((u) => (u.id === updatedMember.id ? updatedMember : u));
    setUsersList(nextUsers);
    persistUsersSafeCache(nextUsers);

    const res = await syncMemberUpsertToServer(updatedMember);
    if (res?.ok && Array.isArray(res.data?.users)) {
      const normalized = normalizeMembersList(
        res.data.users,
        res.data.deletedUserKeys || getDeletedUserKeys()
      );
      setUsersList(normalized);
      persistUsersSafeCache(normalized);
      return true;
    }
    return Boolean(res?.ok);
  };

  const syncProductsToDirectory = (nextProducts) => {
    return syncProductsForMember(currentUser.id, nextProducts);
  };

  const openAddProductModal = (ownerMemberId = null) => {
    const targetId = ownerMemberId || currentUser.id;
    const owner = usersList.find((u) => u.id === targetId) || currentUser;
    setProductTargetMemberId(targetId);
    setEditingProductIndex(null);
    setAdminApproveDirectly(true);
    setNewProductForm({
      ...EMPTY_PRODUCT_FORM,
      category: owner.businessCategory || ''
    });
    setShowAddProductModal(true);
  };

  const openEditProductModal = (prod, idx, ownerMemberId = null) => {
    const targetId = ownerMemberId || currentUser.id;
    const owner = usersList.find((u) => u.id === targetId) || currentUser;
    setProductTargetMemberId(targetId);
    setEditingProductIndex(idx);
    setAdminApproveDirectly(getProductApprovalStatus(prod) === 'APPROVED');
    setNewProductForm({
      name: prod.name || '',
      category: prod.category || owner.businessCategory || '',
      displayMode: prod.displayMode || (prod.price ? 'PRICE' : 'ENQUIRY'),
      price: prod.price || '',
      featured: prod.featured !== false,
      image: prod.image || '',
      desc: prod.desc || '',
      highlightsText: Array.isArray(prod.highlights) ? prod.highlights.join('\n') : ''
    });
    setShowAddProductModal(true);
  };

  const handleProductImageUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setIsProductImageProcessing(true);
    try {
      const dataUrl = await readAndCompressImageFile(file, 760, false);
      setNewProductForm((prev) => ({ ...prev, image: dataUrl }));
      showToast('✓ Product image uploaded!');
    } catch (err) {
      showToast(err.message || 'Unable to process image file.');
    } finally {
      setIsProductImageProcessing(false);
    }
  };

  const handleAddProduct = async (e) => {
    e.preventDefault();
    if (!newProductForm.name?.trim()) return;
    const targetId = productTargetMemberId || currentUser.id;
    const owner = usersList.find((u) => u.id === targetId) || currentUser;
    const ownerProducts = Array.isArray(owner.products) ? owner.products : (targetId === currentUser.id ? userProducts : []);
    const targetIdx = editingProductIndex !== null ? editingProductIndex : ownerProducts.length;
    const existingItem = editingProductIndex !== null ? ownerProducts[editingProductIndex] : null;
    const highlights = (newProductForm.highlightsText || '')
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const publishDirectly = canManageChapter && adminApproveDirectly;
    const nowIso = new Date().toISOString();

    const savedOffering = {
      id: existingItem?.id || `prod-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      name: newProductForm.name.trim(),
      slug: existingItem?.slug || slugifyProductName(newProductForm.name, targetIdx),
      category: newProductForm.category?.trim() || owner.businessCategory || 'Offerings',
      displayMode: newProductForm.displayMode === 'ENQUIRY' ? 'ENQUIRY' : 'PRICE',
      price: newProductForm.displayMode === 'ENQUIRY' ? '' : (newProductForm.price || '').trim(),
      featured: newProductForm.featured !== false,
      image: (newProductForm.image || '').trim(),
      desc: (newProductForm.desc || '').trim(),
      highlights,
      updatedAt: nowIso,
      approvalStatus: publishDirectly ? 'APPROVED' : 'PENDING_APPROVAL',
      submittedAt: nowIso,
      reviewedAt: publishDirectly ? nowIso : '',
      reviewedBy: publishDirectly ? currentUser.fullName : '',
      rejectionReason: ''
    };

    const nextProducts =
      editingProductIndex !== null
        ? ownerProducts.map((item, i) => (i === editingProductIndex ? savedOffering : item))
        : [...ownerProducts, savedOffering];

    const synced = await syncProductsForMember(targetId, nextProducts);
    setShowAddProductModal(false);
    setEditingProductIndex(null);
    setProductTargetMemberId(null);
    setNewProductForm(EMPTY_PRODUCT_FORM);
    showToast(
      publishDirectly
        ? editingProductIndex !== null
          ? `✓ Offering updated & published live${synced ? ' & synced to server' : ''}!`
          : `✓ Product / Service added for ${owner.fullName} & published live${synced ? '!' : ' (syncing...)'}`
        : editingProductIndex !== null
        ? `✓ Changes submitted for Admin approval${synced ? '!' : ' (syncing...)'}`
        : `✓ Submitted to Admin Panel for approval before going live${synced ? '!' : ' (syncing...)'}`
    );
  };

  const handleModerateProduct = async (member, product, productIndex, decision, rejectionReason = '') => {
    const result = await DatabaseService.moderateProduct({
      memberId: member.id,
      productId: product.id,
      productSlug: product.slug,
      productIndex,
      decision,
      reviewedBy: currentUser.fullName || 'Chapter Admin',
      rejectionReason,
      currentList: usersList
    });
    setUsersList(result.users);
    const updatedMember = result.users.find((u) => u.id === member.id);
    if (updatedMember) {
      if (inspectionApplicant?.id === member.id) {
        setInspectionApplicant(updatedMember);
      }
      if (
        currentUser.id === member.id ||
        (currentUser.email && updatedMember.email?.toLowerCase() === currentUser.email.toLowerCase())
      ) {
        setCurrentUser(updatedMember);
        setUserProducts(updatedMember.products || []);
        saveStoredData('jci_auth_user', updatedMember);
        if (onUpdateCurrentUser) onUpdateCurrentUser(updatedMember);
      }
    }
    setRejectingProductKey(null);
    setRejectionReasonDraft('');
    if (decision === 'APPROVE') {
      confetti({ particleCount: 40, spread: 50, origin: { y: 0.65 } });
      showToast(`✓ Approved "${product.name}" — now LIVE on ${member.businessName || member.fullName}'s storefront!`);
    } else {
      showToast(`⚠ Rejected "${product.name}" — feedback sent to ${member.fullName}.`);
    }
  };

  const handleDeleteProduct = async (index, ownerMemberId = null, prodName = '') => {
    const targetId = ownerMemberId || currentUser.id;
    const owner = usersList.find((u) => u.id === targetId) || currentUser;
    if (!window.confirm(`Remove "${prodName || 'this offering'}" from ${ownerMemberId ? `${owner.fullName}'s` : 'your'} catalog?`)) {
      return;
    }
    const ownerProducts = Array.isArray(owner.products) ? owner.products : (targetId === currentUser.id ? userProducts : []);
    const nextProducts = ownerProducts.filter((_, i) => i !== index);
    await syncProductsForMember(targetId, nextProducts);
    showToast('Product removed from catalog.');
  };

  const handleToggleFeaturedMemberProduct = async (memberId, productIndex) => {
    const owner = usersList.find((u) => u.id === memberId);
    if (!owner || !Array.isArray(owner.products)) return;
    const nextProducts = owner.products.map((p, i) =>
      i === productIndex ? { ...p, featured: p.featured === false } : p
    );
    await syncProductsForMember(memberId, nextProducts);
    showToast('✓ Featured status updated.');
  };

  // Edit User Handler (Admin full member editor: photos, logos, JCI & business details)
  const handleEditingUserImageUpload = async (e, targetField, maxDim = 600) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await readAndCompressImageFile(file, maxDim, targetField === 'businessLogo');
      setEditingUser((prev) => (prev ? { ...prev, [targetField]: dataUrl } : prev));
      showToast('✓ Image ready — click "Save Member Changes" to publish.');
    } catch (err) {
      showToast(err.message || 'Could not process image file.');
    }
  };

  const handleEditUserSubmit = (e) => {
    e.preventDefault();
    if (!editingUser) return;

    const cleanPhone = String(editingUser.phone || '').trim();
    const { _awardsText, ...restEditingUser } = editingUser;
    const parsedAwards =
      typeof _awardsText === 'string'
        ? _awardsText.split(',').map((s) => s.trim()).filter(Boolean)
        : Array.isArray(editingUser.jciJourney?.awards)
        ? editingUser.jciJourney.awards
        : [];

    const finalizedUser = {
      ...restEditingUser,
      fullName: String(restEditingUser.fullName || '').trim(),
      email: String(restEditingUser.email || '').trim(),
      membershipId: String(restEditingUser.membershipId || '').trim(),
      phone: cleanPhone,
      whatsapp: String(restEditingUser.whatsapp || cleanPhone).replace(/[^0-9]/g, ''),
      chapter:
        restEditingUser.affiliationType === 'OTHER_LO'
          ? (restEditingUser.homeChapter || restEditingUser.chapter || 'Partner JCI LO')
          : 'JCI Tirupati Innovations',
      socialLinks: normalizeSocialLinks(restEditingUser.socialLinks),
      jciJourney: {
        ...(restEditingUser.jciJourney || {}),
        memberSince: restEditingUser.jciJourney?.memberSince || '2026',
        bio: String(restEditingUser.jciJourney?.bio || '').trim(),
        awards: parsedAwards
      }
    };

    setUsersList(prev => {
      const updated = prev.map(u => u.id === finalizedUser.id ? finalizedUser : u);
      persistUsersSafeCache(updated);
      DatabaseService.updateUser(finalizedUser, prev);
      return updated;
    });
    if (currentUser.id === finalizedUser.id || (currentUser.email && finalizedUser.email && currentUser.email.toLowerCase() === finalizedUser.email.toLowerCase())) {
      profileDirtyRef.current = false;
      setCurrentUser(finalizedUser);
      setProfileForm(buildProfileDraft(finalizedUser));
      saveStoredData('jci_auth_user', finalizedUser);
      if (onUpdateCurrentUser) onUpdateCurrentUser(finalizedUser);
    }
    setShowEditUserModal(false);
    showToast(`✓ Updated photos, logo & full profile for ${finalizedUser.fullName}`);
  };

  const handleDeleteUser = (userId) => {
    const target = usersList.find(u => u.id === userId);
    if (target && (target.id === currentUser.id || target.role === 'super_admin')) {
      showToast('Cannot remove the currently logged-in account or Super Admin.');
      return;
    }
    if (window.confirm(`Are you sure you want to permanently remove ${target?.fullName || 'this user'} from the chapter directory?`)) {
      markUsersDeleted([target || userId]);
      const nextUsers = usersList.filter(u => u.id !== userId);
      setUsersList(nextUsers);
      persistUsersSafeCache(nextUsers);
      DatabaseService.deleteUser(userId, usersList);
      showToast('✓ User permanently removed from chapter register.');
    }
  };

  const handleClearDemoMembers = () => {
    const demoTargets = chapterMembersList.filter(
      u => DEMO_USER_IDS.has(u.id) && u.id !== currentUser.id
    );
    if (demoTargets.length === 0) {
      showToast('No demo/dummy members remaining.');
      return;
    }
    if (window.confirm(`Permanently remove all ${demoTargets.length} sample demo members from the roster? Your own account and real members will stay intact.`)) {
      markUsersDeleted(demoTargets);
      const demoIds = new Set(demoTargets.map(u => u.id));
      const nextUsers = usersList.filter(u => !demoIds.has(u.id));
      setUsersList(nextUsers);
      persistUsersSafeCache(nextUsers);
      syncMembersReplaceToServer(nextUsers, getDeletedUserKeys());
      showToast(`✓ Removed ${demoTargets.length} demo member(s) permanently.`);
    }
  };

  // Asset Handlers
  const handleAddAssetSubmit = (e) => {
    e.preventDefault();
    if (!newAssetForm.name) return;
    const newAsset = {
      id: `ast-${Date.now()}`,
      name: newAssetForm.name,
      category: newAssetForm.category,
      custodian: newAssetForm.custodian || `${currentUser.fullName} (${currentUser.designation})`,
      condition: newAssetForm.condition,
      valuationINR: Number(newAssetForm.valuationINR) || 10000,
      location: newAssetForm.location || 'Chapter Secretariat, Tirupati',
      lastAudited: 'Today (Newly Registered)',
      notes: newAssetForm.notes || 'Official chapter property'
    };
    setAssetsList([newAsset, ...assetsList]);
    setShowAddAssetModal(false);
    setNewAssetForm({
      name: '',
      category: 'Regalia & Badges',
      custodian: '',
      condition: 'Excellent',
      valuationINR: 15000,
      location: 'Chapter Secretariat, Tirupati',
      notes: 'Official inventory item'
    });
    showToast(`✓ Asset "${newAsset.name}" registered into Chapter Assets Register!`);
  };

  const handleDeleteAsset = (assetId) => {
    if (window.confirm('Delete this asset from chapter inventory?')) {
      setAssetsList(prev => prev.filter(a => a.id !== assetId));
      showToast('Asset removed from inventory.');
    }
  };

  const handleTransferAssetSubmit = (e) => {
    e.preventDefault();
    if (!transferAssetTarget || !transferCustodian) return;
    setAssetsList(prev => prev.map(ast => {
      if (ast.id === transferAssetTarget.id) {
        return {
          ...ast,
          custodian: transferCustodian,
          lastAudited: 'Today (Live Handover by ' + currentUser.fullName.split(' ')[1] + ')'
        };
      }
      return ast;
    }));
    setShowTransferAssetModal(false);
    setTransferAssetTarget(null);
    showToast(`✓ Asset custody transferred to ${transferCustodian}!`);
  };

  // Accounts & Treasury Handlers
  const handleAddAccountSubmit = (e) => {
    e.preventDefault();
    if (!newAccountForm.amountINR || !newAccountForm.description) return;
    const newEntry = {
      id: `acc-${Date.now()}`,
      date: newAccountForm.date || new Date().toISOString().slice(0, 10),
      receiptVoucherNo: newAccountForm.receiptVoucherNo || `VCH-${Math.floor(100 + Math.random() * 900)}`,
      category: newAccountForm.category,
      type: newAccountForm.type,
      amountINR: Number(newAccountForm.amountINR) || 0,
      status: isPresident || isSuperAdmin ? 'APPROVED' : 'PENDING_PRESIDENT_APPROVAL',
      approvedBy: isPresident || isSuperAdmin ? `${currentUser.fullName} (${currentUser.designation})` : null,
      description: newAccountForm.description
    };
    setAccountsList([newEntry, ...accountsList]);
    setShowAddAccountModal(false);
    setNewAccountForm({
      category: 'Membership Dues',
      type: 'INCOME',
      amountINR: '',
      receiptVoucherNo: `VCH-${Math.floor(100 + Math.random() * 900)}`,
      description: '',
      date: new Date().toISOString().slice(0, 10)
    });
    if (newEntry.status === 'APPROVED') {
      showToast(`✓ Transaction ₹${newEntry.amountINR.toLocaleString()} recorded and approved!`);
    } else {
      showToast(`✓ Voucher ₹${newEntry.amountINR.toLocaleString()} submitted for Presidential Dual-Signoff!`);
    }
  };

  const handleRejectVoucher = (voucherId) => {
    if (window.confirm('Reject and cancel this financial voucher?')) {
      setAccountsList(prev => prev.filter(item => item.id !== voucherId));
      showToast('Voucher rejected and cancelled.');
    }
  };

  // Calendar Event & Program Handlers (VPS Sync + Push & Email Dispatch)
  const formatAlertSummaryToast = (prefix, pushCount = 0, emailSummary = null) => {
    const parts = [prefix];
    if (pushCount > 0) parts.push(`🔔 Push: ${pushCount}`);
    if (emailSummary && emailSummary.attempted > 0) {
      if (emailSummary.sent > 0) {
        parts.push(`✉ Email: ${emailSummary.sent}/${emailSummary.attempted}`);
      } else {
        parts.push(`⚠ Email not sent (${emailSummary.error || 'Check SMTP setup'})`);
      }
    }
    return parts.join(' • ');
  };

  const handleProgramModalSubmit = async ({ mode, event, sendPush, sendEmail, notifyUserIds }) => {
    if (mode === 'notify') {
      const res = await DatabaseService.notifyCalendarEvent(event.id, {
        notifyUserIds,
        sendPush,
        sendEmail
      });
      if (res?.ok && Array.isArray(res.data?.events)) {
        setCalendarList(res.data.events);
      }
      setProgramModalState(null);
      showToast(
        formatAlertSummaryToast(
          `✓ Alerts dispatched for "${event.title}"`,
          res?.data?.pushCount || 0,
          res?.data?.emailSummary || null
        )
      );
      return;
    }

    const res = await DatabaseService.saveCalendarEvent(event, calendarList, {
      notifyUserIds,
      sendPush,
      sendEmail
    });
    setCalendarList(res.events);
    const nextPublicEvents = (res.events || []).filter((ev) => ev && ev.publishToPublic !== false);
    const updatedSettings = onUpdateSiteSettings
      ? onUpdateSiteSettings({ publicEvents: nextPublicEvents })
      : saveSiteSettings({ ...localSiteSettings, publicEvents: nextPublicEvents });
    setLocalSiteSettings(updatedSettings);
    setProgramModalState(null);

    showToast(
      formatAlertSummaryToast(
        mode === 'edit' ? `✓ Updated "${event.title}"` : `✓ Published "${event.title}"`,
        res.pushCount || 0,
        res.emailSummary || null
      )
    );
  };

  const handleAddCalendarSubmit = (e) => {
    e.preventDefault();
  };

  const handleDeleteCalendarEvent = async (eventId) => {
    if (window.confirm('Remove this program/event from the Chapter Calendar?')) {
      const nextEvents = await DatabaseService.deleteCalendarEvent(eventId, calendarList);
      setCalendarList(nextEvents);
      const nextPublicEvents = nextEvents.filter((ev) => ev && ev.publishToPublic !== false);
      const updated = onUpdateSiteSettings
        ? onUpdateSiteSettings({ publicEvents: nextPublicEvents })
        : saveSiteSettings({ ...localSiteSettings, publicEvents: nextPublicEvents });
      setLocalSiteSettings(updated);
      showToast('Event removed from calendar & synced.');
    }
  };

  // Tirupati Chapter Projects & Partner LO Promotions Handlers
  const handleSaveProject = async (projectRecord, options = {}) => {
    const res = await DatabaseService.saveProject(projectRecord, projectsList, options);
    setProjectsList(res.projects);
    if (Array.isArray(res.events)) {
      setCalendarList(res.events);
      const nextPublicEvents = res.events.filter((ev) => ev && ev.publishToPublic !== false);
      const updated = onUpdateSiteSettings
        ? onUpdateSiteSettings({ publicEvents: nextPublicEvents })
        : saveSiteSettings({ ...localSiteSettings, publicEvents: nextPublicEvents });
      setLocalSiteSettings(updated);
    }
    showToast(
      formatAlertSummaryToast(
        `✓ Project "${projectRecord.title}" published for ${projectRecord.chapter}`,
        res.pushCount || 0,
        res.emailSummary || null
      )
    );
  };

  const handleDeleteProject = async (projectId) => {
    if (!window.confirm('Remove this project & promotion?')) return;
    const res = await DatabaseService.deleteProject(projectId, projectsList);
    setProjectsList(res.projects);
    if (Array.isArray(res.events)) {
      setCalendarList(res.events);
    }
    showToast('Project removed.');
  };

  const handleCopyBroadcastText = (event) => {
    const text = `🔷 *JCI TIRUPATI INNOVATIONS* 🔷\n` +
      `📅 *Official Chapter Meeting & Event Notice*\n\n` +
      `📌 *Event:* ${event.title}\n` +
      `🏷 *Category:* ${event.category}\n` +
      `📆 *Date:* ${event.date}\n` +
      `⏰ *Time:* ${event.time}\n` +
      `📍 *Venue:* ${event.venue}\n` +
      `👔 *Dress Code:* ${event.dressCode}\n\n` +
      `📝 *Agenda & Notes:* ${event.description || 'All Jaycee members, officers and partners are cordially invited to participate.'}\n\n` +
      `🤝 *Leadership:* \n` +
      `Jc. Er. P. Ramachandra Raju (President 2026)\n` +
      `Jc. Adv. S. Venkat Reddy (Secretary 2026)\n\n` +
      `🔗 *RSVP / Details:* ${typeof window !== 'undefined' ? window.location.origin : 'https://jcitirupatiinnovations.com'}`;
    navigator.clipboard.writeText(text);
    showToast('✓ WhatsApp Broadcast invite copied to clipboard!');
  };

  // CSV Exporters
  const handleExportUsersCSV = () => {
    const headers = [
      { label: 'Name', key: 'fullName' },
      { label: 'Membership ID', key: 'membershipId' },
      { label: 'Role', key: 'role' },
      { label: 'Portfolio / Designation', key: 'designation' },
      { label: 'Email', key: 'email' },
      { label: 'Phone', key: 'phone' },
      { label: 'Business Name', key: 'businessName' },
      { label: 'Business Category', key: 'businessCategory' },
      { label: 'Blood Group', key: 'bloodGroup' },
      { label: 'Status', key: 'status' }
    ];
    exportToCSV('JCI_Innovations_Members_Roster', headers, chapterMembersList);
    showToast('✓ Members Roster exported to CSV!');
  };

  const handleExportLeadsCSV = () => {
    const headers = [
      { label: 'Lead Title', key: 'title' },
      { label: 'Client Name', key: 'clientName' },
      { label: 'Phone', key: 'clientPhone' },
      { label: 'Source', key: 'source' },
      { label: 'Assigned To', key: 'assignedToName' },
      { label: 'Stage', key: 'stage' },
      { label: 'Estimated Value (INR)', key: 'estimatedValueINR' },
      { label: 'Actual Closed Value (INR)', key: 'actualClosedValueINR' },
      { label: 'Follow Up Date', key: 'nextFollowUpDate' },
      { label: 'Notes', key: 'notes' }
    ];
    exportToCSV('JCI_Innovations_Leads_CRM', headers, visibleLeads);
    showToast('✓ Leads & Referrals exported to CSV!');
  };

  const handleExportAccountsCSV = () => {
    const headers = [
      { label: 'Date', key: 'date' },
      { label: 'Voucher No', key: 'receiptVoucherNo' },
      { label: 'Category', key: 'category' },
      { label: 'Type', key: 'type' },
      { label: 'Amount (INR)', key: 'amountINR' },
      { label: 'Approval Status', key: 'status' },
      { label: 'Approved By', key: 'approvedBy' },
      { label: 'Description', key: 'description' }
    ];
    exportToCSV('JCI_Innovations_Treasury_Ledger', headers, accountsList);
    showToast('✓ Treasury Ledger exported to CSV!');
  };

  const handleExportAssetsCSV = () => {
    const headers = [
      { label: 'Asset Name', key: 'name' },
      { label: 'Category', key: 'category' },
      { label: 'Custodian', key: 'custodian' },
      { label: 'Condition', key: 'condition' },
      { label: 'Valuation (INR)', key: 'valuationINR' },
      { label: 'Location', key: 'location' },
      { label: 'Last Audited', key: 'lastAudited' },
      { label: 'Notes', key: 'notes' }
    ];
    exportToCSV('JCI_Innovations_Assets_Register', headers, assetsList);
    showToast('✓ Assets Register exported to CSV!');
  };

  const handleExportCalendarCSV = () => {
    const headers = [
      { label: 'Event Title', key: 'title' },
      { label: 'Category', key: 'category' },
      { label: 'Date', key: 'date' },
      { label: 'Time', key: 'time' },
      { label: 'Venue', key: 'venue' },
      { label: 'Dress Code', key: 'dressCode' },
      { label: 'RSVP Status', key: 'rsvpStatus' },
      { label: 'Description', key: 'description' }
    ];
    exportToCSV('JCI_Innovations_Chapter_Calendar', headers, calendarList);
    showToast('✓ Chapter Calendar exported to CSV!');
  };

  const handleDeleteLead = async (leadId) => {
    if (!window.confirm('Delete this lead from pipeline?')) return;
    const prevLeads = leadsList;
    const optimistic = prevLeads.filter(l => l.id !== leadId);
    setLeadsList(optimistic);
    try {
      const nextLeads = await DatabaseService.deleteLead(leadId, prevLeads);
      setLeadsList(nextLeads);
      showToast('✓ Lead permanently deleted from pipeline & server.');
    } catch (err) {
      setLeadsList(prevLeads);
      showToast(err?.message || 'Could not delete lead right now.');
    }
  };

  const handleUpdateAssetCustodian = (assetId, newCustodian, newCondition) => {
    setAssetsList(prev => prev.map(ast => {
      if (ast.id === assetId) {
        return {
          ...ast,
          custodian: newCustodian,
          condition: newCondition,
          lastAudited: 'Today (Live Handover)'
        };
      }
      return ast;
    }));
    showToast('✓ Asset custodian updated in register!');
  };

  const handleExecutePresidentialHandover = () => {
    setTenuresList(prev => prev.map(t => {
      if (t.year === 2026) return { ...t, status: 'ARCHIVED (IPP)' };
      if (t.year === 2027) return { ...t, status: 'ACTIVE_TENURE' };
      return t;
    }));
    confetti({ particleCount: 100, spread: 80, origin: { y: 0.5 } });
    showToast('🏛 Annual Presidential Handover Completed! 2027 Cabinet is now Active.');
  };

  const handleSetBizOfTheDay = (biz) => {
    const pinnedBiz = { ...biz, pinnedDate: getIstDateKey(0) };
    const entry = { date: getIstDateKey(0), businessId: biz.id, businessName: biz.name, chapter: biz.chapter, status: 'ACTIVE_TODAY' };
    setScheduleList([entry]);
    const updatedSettings = saveSiteSettings({
      ...localSiteSettings,
      dailySpotlightOverride: pinnedBiz
    });
    setLocalSiteSettings(updatedSettings);
    if (onUpdateSiteSettings) onUpdateSiteSettings({ dailySpotlightOverride: pinnedBiz });
    if (onSetBusinessOfTheDay) onSetBusinessOfTheDay(pinnedBiz);
    showToast(`🌟 "${biz.name}" is pinned as Business of the Day for the next 24 hours!`);
  };

  const handleResetAutoSpotlight = () => {
    setScheduleList([]);
    const updatedSettings = saveSiteSettings({
      ...localSiteSettings,
      dailySpotlightOverride: null
    });
    setLocalSiteSettings(updatedSettings);
    if (onUpdateSiteSettings) onUpdateSiteSettings({ dailySpotlightOverride: null });
    if (onSetBusinessOfTheDay) onSetBusinessOfTheDay(null);
    showToast('🔄 Resumed automatic 24-hour Business of the Day rotation!');
  };

  // vCard (.vcf) download
  const handleDownloadVcf = () => {
    const profileUrl = window.location.origin + `/#profile/${currentUser.id || 'jc-member'}`;
    const vcardContent = `BEGIN:VCARD
VERSION:3.0
N:${String(currentUser?.fullName || '').replace('Jc. ', '')};;;;
FN:${currentUser.fullName}
ORG:${currentUser.businessName || 'JCI Tirupati Innovations'}
TITLE:${currentUser.designation || 'Jaycee Member'}
TEL;TYPE=CELL,VOICE:${currentUser.phone || '+91 98490 12345'}
EMAIL;TYPE=PREF,INTERNET:${currentUser.email || 'info@jcitirupati.org'}
URL:${currentUser.website || profileUrl}
ADR;TYPE=WORK:;;${currentUser.businessAddress || 'Tirupati, AP, India'};;;;
NOTE:JCI Tirupati Innovations - Verified Member. Blood Group: ${currentUser.bloodGroup || 'N/A'}
END:VCARD`;

    const blob = new Blob([vcardContent], { type: 'text/vcard;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${String(currentUser?.fullName || 'Jaycee').replace(/[^a-zA-Z0-9]/g, '_')}_Contact.vcf`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCopyProfileLink = () => {
    const profileUrl = window.location.origin + `/#profile/${currentUser.id || 'jc-member'}`;
    navigator.clipboard.writeText(profileUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handlePublishFlyer = () => {
    confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
    if (onPublishCelebrationToWebsite) {
      onPublishCelebrationToWebsite({
        memberName: flyerMemberName,
        designation: flyerDesignation,
        chapter: currentUser.chapter,
        type: flyerType,
        publishedAt: new Date().toLocaleTimeString()
      });
    }
    showToast('🎉 Celebration Flyer published live to Website Home Page Banner!');
  };

  // Calculations
  const totalIncome = accountsList
    .filter(a => a.type === 'INCOME' && a.status === 'APPROVED')
    .reduce((sum, a) => sum + a.amountINR, 0);

  const totalExpense = accountsList
    .filter(a => a.type === 'EXPENSE' && a.status === 'APPROVED')
    .reduce((sum, a) => sum + a.amountINR, 0);

  const netBalance = totalIncome - totalExpense;

  const currentTheme = CARD_THEMES.find(t => t.id === cardThemeId) || CARD_THEMES[0];
  const profileUrl = window.location.origin + `/#profile/${currentUser.id}`;
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(profileUrl)}&color=005696&bgcolor=ffffff&qzone=1`;

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      zIndex: 1000,
      background: '#f1f5f9',
      color: '#0f172a',
      display: 'flex',
      overflow: 'hidden',
      fontFamily: 'Inter, system-ui, -apple-system, sans-serif'
    }}>
      {/* =========================================================================
          1. REDESIGNED EXECUTIVE SIDEBAR (DESKTOP & MOBILE DRAWER)
         ========================================================================= */}
      {/* Mobile Backdrop */}
      {mobileSidebarOpen && (
        <div
          onClick={() => setMobileSidebarOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(6, 18, 44, 0.72)',
            zIndex: 1050,
            backdropFilter: 'blur(4px)'
          }}
        />
      )}

      <aside style={{
        width: '280px',
        background: 'linear-gradient(180deg, #06122c 0%, #0b1f44 58%, #0f2957 100%)',
        borderRight: '1px solid rgba(255, 255, 255, 0.08)',
        display: 'flex',
        flexDirection: 'column',
        zIndex: 1100,
        boxShadow: '6px 0 28px rgba(4, 10, 23, 0.18)',
        transition: 'transform 0.25s ease-in-out',
        position: 'relative',
        color: '#f8fafc'
      }} className={`dashboard-sidebar ${mobileSidebarOpen ? 'open' : ''}`}>

        {/* Sidebar Header: JCI Branding */}
        <div style={{
          padding: '20px 20px 18px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '11px' }}>
            <div style={{
              background: '#ffffff',
              padding: '5px 8px',
              borderRadius: '11px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.2)'
            }}>
              <JciLogo height={32} />
            </div>
            <div>
              <div style={{ fontSize: '0.84rem', fontWeight: '800', color: '#ffffff', letterSpacing: '-0.02em', lineHeight: '1.2' }}>
                JCI Tirupati Innovations
              </div>
              <div style={{ fontSize: '0.68rem', fontWeight: '700', color: '#38bdf8', letterSpacing: '0.04em', textTransform: 'uppercase' }}>
                Zone XXVI (26) • Hub
              </div>
            </div>
          </div>

          <button
            onClick={() => setMobileSidebarOpen(false)}
            className="mobile-close-btn"
            style={{ display: 'none', background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: '8px', padding: '5px', color: '#e2e8f0', cursor: 'pointer' }}
          >
            <X size={18} />
          </button>
        </div>

        {/* User Identity Glass Card */}
        <div style={{
          margin: '14px 14px 6px',
          padding: '13px 14px',
          background: 'rgba(255, 255, 255, 0.06)',
          border: '1px solid rgba(255, 255, 255, 0.12)',
          borderRadius: '14px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          backdropFilter: 'blur(10px)'
        }}>
          <img
            src={currentUser.avatar}
            alt={currentUser.fullName}
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '12px',
              objectFit: 'cover',
              border: '2px solid #38bdf8',
              flexShrink: 0
            }}
          />
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontSize: '0.84rem', fontWeight: '800', color: '#ffffff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {currentUser.fullName}
            </div>
            <div style={{ fontSize: '0.72rem', color: '#7dd3fc', fontWeight: '600', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {currentUser.designation}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '4px' }}>
              <span style={{
                fontSize: '0.62rem',
                fontWeight: '800',
                padding: '2px 7px',
                borderRadius: '999px',
                background: currentUser.approvalStatus === 'PENDING_APPROVAL' ? 'rgba(245, 158, 11, 0.22)' : 'rgba(16, 185, 129, 0.22)',
                color: currentUser.approvalStatus === 'PENDING_APPROVAL' ? '#fbbf24' : '#34d399',
                textTransform: 'uppercase'
              }}>
                {currentUser.approvalStatus === 'PENDING_APPROVAL' ? 'Pending Approval' : (currentUser.role === 'super_admin' ? 'Super Admin' : 'Verified')}
              </span>
              {currentUser.bloodGroup && (
                <span style={{ fontSize: '0.66rem', color: '#94a3b8' }}>• {currentUser.bloodGroup}</span>
              )}
            </div>
          </div>
        </div>

        {/* Navigation Items (Scrollable) */}
        <div style={{
          flex: 1,
          padding: '10px 12px 16px',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '4px'
        }}>
          {/* Section 1: Workspace */}
          <div style={{ fontSize: '0.66rem', fontWeight: '800', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.1em', padding: '10px 12px 4px' }}>
            My Workspace
          </div>

          {[
            { id: 'leads', label: 'Leads & Referrals CRM', icon: TrendingUp, badge: visibleLeads.length },
            { id: 'profile', label: 'My Profile & Business', icon: UserCheck },
            {
              id: 'catalog',
              label: 'Products & Services',
              icon: Package,
              badge: canManageChapter ? totalChapterProductsCount : userProducts.length
            },
            { id: 'vcard', label: 'Digital Card & QR Hub', icon: QrCode },
            {
              id: 'cards',
              label: 'Card Scanner & Rolodex',
              icon: ScanLine,
              badge: contactsList.filter(c => c && c.userId === currentUser?.id).length
            },
            { id: 'flyers', label: 'Flyer Studio', icon: Cake },
            { id: 'projects', label: 'Projects & Promotions', icon: Sparkles, badge: projectsList.length },
            { id: 'calendar', label: 'Chapter Calendar', icon: Calendar, badge: calendarList.length }
          ].map(item => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => { setActiveTab(item.id); setMobileSidebarOpen(false); }}
                className={`sidebar-nav-item ${isActive ? 'active' : ''}`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 13px',
                  borderRadius: '11px',
                  border: isActive ? '1px solid rgba(56, 189, 248, 0.35)' : '1px solid transparent',
                  borderLeft: isActive ? '3px solid #38bdf8' : '3px solid transparent',
                  background: isActive
                    ? 'linear-gradient(90deg, rgba(56, 189, 248, 0.22) 0%, rgba(2, 132, 199, 0.08) 100%)'
                    : 'transparent',
                  color: isActive ? '#ffffff' : '#cbd5e1',
                  fontWeight: isActive ? '700' : '500',
                  fontSize: '0.84rem',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all 0.16s ease'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Icon size={17} color={isActive ? '#38bdf8' : '#94a3b8'} />
                  <span>{item.label}</span>
                </div>
                {typeof item.badge === 'number' && (
                  <span style={{
                    background: isActive ? '#38bdf8' : 'rgba(255, 255, 255, 0.1)',
                    color: isActive ? '#06122c' : '#cbd5e1',
                    fontSize: '0.68rem',
                    fontWeight: '800',
                    padding: '2px 8px',
                    borderRadius: '999px'
                  }}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}

          {/* Section 2: Chapter Governance (Role Restricted) */}
          {(canManageAssets || canManageAccounts || canManageChapter) && (
            <div style={{ fontSize: '0.66rem', fontWeight: '800', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.1em', padding: '18px 12px 4px' }}>
              Chapter Governance
            </div>
          )}

          {(canManageAssets || assetsList.some(a => a?.canViewSecret)) && (
            <button
              onClick={() => { setActiveTab('assets'); setMobileSidebarOpen(false); }}
              className="sidebar-nav-item"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 13px',
                borderRadius: '11px',
                border: activeTab === 'assets' ? '1px solid rgba(251, 191, 36, 0.4)' : '1px solid transparent',
                borderLeft: activeTab === 'assets' ? '3px solid #fbbf24' : '3px solid transparent',
                background: activeTab === 'assets' ? 'rgba(251, 191, 36, 0.16)' : 'transparent',
                color: activeTab === 'assets' ? '#fef08a' : '#cbd5e1',
                fontWeight: activeTab === 'assets' ? '700' : '500',
                fontSize: '0.84rem',
                cursor: 'pointer',
                textAlign: 'left'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <ShieldCheck size={17} color={activeTab === 'assets' ? '#fbbf24' : '#94a3b8'} />
                <span>Chapter Assets</span>
              </div>
              <span style={{
                background: activeTab === 'assets' ? '#fbbf24' : 'rgba(255, 255, 255, 0.1)',
                color: activeTab === 'assets' ? '#06122c' : '#cbd5e1',
                fontSize: '0.68rem',
                fontWeight: '800',
                padding: '2px 8px',
                borderRadius: '999px'
              }}>
                {assetsList.length}
              </span>
            </button>
          )}

          {canManageAccounts && (
            <button
              onClick={() => { setActiveTab('accounts'); setMobileSidebarOpen(false); }}
              className="sidebar-nav-item"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '10px 13px',
                borderRadius: '11px',
                border: activeTab === 'accounts' ? '1px solid rgba(52, 211, 153, 0.4)' : '1px solid transparent',
                borderLeft: activeTab === 'accounts' ? '3px solid #34d399' : '3px solid transparent',
                background: activeTab === 'accounts' ? 'rgba(16, 185, 129, 0.16)' : 'transparent',
                color: activeTab === 'accounts' ? '#a7f3d0' : '#cbd5e1',
                fontWeight: activeTab === 'accounts' ? '700' : '500',
                fontSize: '0.84rem',
                cursor: 'pointer',
                textAlign: 'left'
              }}
            >
              <Coins size={17} color={activeTab === 'accounts' ? '#34d399' : '#94a3b8'} />
              <span>Treasury & Accounts</span>
            </button>
          )}

          {canManageChapter && (
            <button
              onClick={() => { setActiveTab('handover'); setMobileSidebarOpen(false); }}
              className="sidebar-nav-item"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '10px 13px',
                borderRadius: '11px',
                border: activeTab === 'handover' ? '1px solid rgba(167, 139, 250, 0.4)' : '1px solid transparent',
                borderLeft: activeTab === 'handover' ? '3px solid #a78bfa' : '3px solid transparent',
                background: activeTab === 'handover' ? 'rgba(139, 92, 246, 0.18)' : 'transparent',
                color: activeTab === 'handover' ? '#ddd6fe' : '#cbd5e1',
                fontWeight: activeTab === 'handover' ? '700' : '500',
                fontSize: '0.84rem',
                cursor: 'pointer',
                textAlign: 'left'
              }}
            >
              <Repeat size={17} color={activeTab === 'handover' ? '#a78bfa' : '#94a3b8'} />
              <span>Handover & Cabinet</span>
            </button>
          )}

          {canManageChapter && (
            <button
              onClick={() => { setActiveTab('showcase'); setMobileSidebarOpen(false); }}
              className="sidebar-nav-item"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '10px 13px',
                borderRadius: '11px',
                border: activeTab === 'showcase' ? '1px solid rgba(251, 146, 60, 0.4)' : '1px solid transparent',
                borderLeft: activeTab === 'showcase' ? '3px solid #fb923c' : '3px solid transparent',
                background: activeTab === 'showcase' ? 'rgba(249, 115, 22, 0.18)' : 'transparent',
                color: activeTab === 'showcase' ? '#fed7aa' : '#cbd5e1',
                fontWeight: activeTab === 'showcase' ? '700' : '500',
                fontSize: '0.84rem',
                cursor: 'pointer',
                textAlign: 'left'
              }}
            >
              <Sparkles size={17} color={activeTab === 'showcase' ? '#fb923c' : '#94a3b8'} />
              <span>Business of the Day</span>
            </button>
          )}

          {/* Members & Officers Hub (Admin & Super Admin) */}
          {canManageChapter && (
            <button
              onClick={() => { setActiveTab('users'); setMobileSidebarOpen(false); }}
              className="sidebar-nav-item"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 13px',
                borderRadius: '11px',
                border: activeTab === 'users' ? '1px solid rgba(56, 189, 248, 0.4)' : '1px solid transparent',
                borderLeft: activeTab === 'users' ? '3px solid #38bdf8' : '3px solid transparent',
                background: activeTab === 'users' ? 'rgba(56, 189, 248, 0.18)' : 'transparent',
                color: activeTab === 'users' ? '#ffffff' : '#cbd5e1',
                fontWeight: activeTab === 'users' ? '700' : '500',
                fontSize: '0.84rem',
                cursor: 'pointer',
                textAlign: 'left'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Users size={17} color={activeTab === 'users' ? '#38bdf8' : '#94a3b8'} />
                <span>Officers & Members</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                {pendingApprovalMembers.length > 0 && (
                  <span style={{
                    background: '#f59e0b',
                    color: '#06122c',
                    fontSize: '0.66rem',
                    fontWeight: '800',
                    padding: '2px 7px',
                    borderRadius: '999px'
                  }}>
                    {pendingApprovalMembers.length} Pending
                  </span>
                )}
                <span style={{
                  background: activeTab === 'users' ? '#38bdf8' : 'rgba(255, 255, 255, 0.1)',
                  color: activeTab === 'users' ? '#06122c' : '#cbd5e1',
                  fontSize: '0.68rem',
                  fontWeight: '800',
                  padding: '2px 8px',
                  borderRadius: '999px'
                }}>
                  {chapterMembersList.length}
                </span>
              </div>
            </button>
          )}

          {(canManageChapter || dogFeedersData?.canManage) && (
            <button
              onClick={() => { setActiveTab('dog-feeders'); setMobileSidebarOpen(false); }}
              className="sidebar-nav-item"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 13px',
                borderRadius: '11px',
                border: activeTab === 'dog-feeders' ? '1px solid rgba(52, 211, 153, 0.45)' : '1px solid transparent',
                borderLeft: activeTab === 'dog-feeders' ? '3px solid #34d399' : '3px solid transparent',
                background: activeTab === 'dog-feeders' ? 'rgba(16, 185, 129, 0.18)' : 'transparent',
                color: activeTab === 'dog-feeders' ? '#a7f3d0' : '#cbd5e1',
                fontWeight: activeTab === 'dog-feeders' ? '700' : '500',
                fontSize: '0.84rem',
                cursor: 'pointer',
                textAlign: 'left'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Heart size={17} color={activeTab === 'dog-feeders' ? '#34d399' : '#94a3b8'} />
                <span>Dog Feeders Project</span>
              </div>
              {(() => {
                const pendingCnt =
                  ((dogFeedersData?.donors || []).filter(d => d.status === 'PENDING').length) +
                  ((dogFeedersData?.suggestedLocations || []).filter(s => s.status === 'PENDING').length) +
                  ((dogFeedersData?.volunteers || []).filter(v => v.status === 'PENDING').length);
                return pendingCnt > 0 ? (
                  <span style={{ background: '#f59e0b', color: '#06122c', fontSize: '0.66rem', fontWeight: '800', padding: '2px 7px', borderRadius: '999px' }}>
                    {pendingCnt}
                  </span>
                ) : null;
              })()}
            </button>
          )}

          {canManageChapter && (
            <button
              onClick={() => { setActiveTab('product-approvals'); setMobileSidebarOpen(false); }}
              className="sidebar-nav-item"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 13px',
                borderRadius: '11px',
                border: activeTab === 'product-approvals' ? '1px solid rgba(251, 146, 60, 0.45)' : '1px solid transparent',
                borderLeft: activeTab === 'product-approvals' ? '3px solid #fb923c' : '3px solid transparent',
                background: activeTab === 'product-approvals' ? 'rgba(249, 115, 22, 0.18)' : 'transparent',
                color: activeTab === 'product-approvals' ? '#fed7aa' : '#cbd5e1',
                fontWeight: activeTab === 'product-approvals' ? '700' : '500',
                fontSize: '0.84rem',
                cursor: 'pointer',
                textAlign: 'left'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <CheckSquare size={17} color={activeTab === 'product-approvals' ? '#fb923c' : '#94a3b8'} />
                <span>Product Approvals</span>
              </div>
              <span style={{
                background: pendingProductSubmissions.length > 0 ? '#f59e0b' : (activeTab === 'product-approvals' ? '#fb923c' : 'rgba(255, 255, 255, 0.1)'),
                color: pendingProductSubmissions.length > 0 || activeTab === 'product-approvals' ? '#06122c' : '#cbd5e1',
                fontSize: '0.68rem',
                fontWeight: '800',
                padding: '2px 8px',
                borderRadius: '999px'
              }}>
                {pendingProductSubmissions.length > 0 ? `${pendingProductSubmissions.length} Pending` : allProductSubmissions.length}
              </span>
            </button>
          )}

          {canManageChapter && (
            <button
              onClick={() => { setActiveTab('documents'); setMobileSidebarOpen(false); }}
              className="sidebar-nav-item"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 13px',
                borderRadius: '11px',
                border: activeTab === 'documents' ? '1px solid rgba(56, 189, 248, 0.4)' : '1px solid transparent',
                borderLeft: activeTab === 'documents' ? '3px solid #38bdf8' : '3px solid transparent',
                background: activeTab === 'documents' ? 'rgba(56, 189, 248, 0.18)' : 'transparent',
                color: activeTab === 'documents' ? '#ffffff' : '#cbd5e1',
                fontWeight: activeTab === 'documents' ? '700' : '500',
                fontSize: '0.84rem',
                cursor: 'pointer',
                textAlign: 'left'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <FileText size={17} color={activeTab === 'documents' ? '#38bdf8' : '#94a3b8'} />
                <span>Member Documents</span>
              </div>
              <span style={{
                background: activeTab === 'documents' ? '#38bdf8' : 'rgba(255, 255, 255, 0.1)',
                color: activeTab === 'documents' ? '#06122c' : '#cbd5e1',
                fontSize: '0.68rem',
                fontWeight: '800',
                padding: '2px 8px',
                borderRadius: '999px'
              }}>
                {chapterMembersList.reduce((acc, m) => {
                  const extraDocs = Array.isArray(m.documents) ? m.documents.length : 0;
                  const prodImgs = Array.isArray(m.products) ? m.products.filter(p => p?.image).length : 0;
                  return acc + (m.aadhaarProof?.image ? 1 : 0) + (m.paymentProof?.receiptImage ? 1 : 0) + (m.spouseAvatar ? 1 : 0) + (m.avatar ? 1 : 0) + extraDocs + prodImgs;
                }, 0)}
              </span>
            </button>
          )}

          {/* Super Admin Only: Member Types & Portfolios */}
          {isSuperAdmin && (
            <>
              <div style={{ fontSize: '0.66rem', fontWeight: '800', color: '#f59e0b', textTransform: 'uppercase', letterSpacing: '0.1em', padding: '16px 12px 4px' }}>
                Super Admin Setup
              </div>
              <button
                onClick={() => { setActiveTab('chapters'); setMobileSidebarOpen(false); }}
                className="sidebar-nav-item"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 13px',
                  borderRadius: '11px',
                  border: activeTab === 'chapters' ? '1px solid rgba(251, 191, 36, 0.45)' : '1px solid transparent',
                  borderLeft: activeTab === 'chapters' ? '3px solid #fbbf24' : '3px solid transparent',
                  background: activeTab === 'chapters' ? 'rgba(245, 158, 11, 0.18)' : 'transparent',
                  color: activeTab === 'chapters' ? '#fef08a' : '#cbd5e1',
                  fontWeight: activeTab === 'chapters' ? '700' : '500',
                  fontSize: '0.84rem',
                  cursor: 'pointer',
                  textAlign: 'left',
                  marginBottom: '4px'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Building2 size={17} color={activeTab === 'chapters' ? '#fbbf24' : '#94a3b8'} />
                  <span>Tirupati LOs &amp; Presidents</span>
                </div>
                <span style={{
                  background: pendingChaptersCount > 0 ? '#f59e0b' : (activeTab === 'chapters' ? '#fbbf24' : 'rgba(255, 255, 255, 0.1)'),
                  color: pendingChaptersCount > 0 || activeTab === 'chapters' ? '#06122c' : '#cbd5e1',
                  fontSize: '0.68rem',
                  fontWeight: '800',
                  padding: '2px 8px',
                  borderRadius: '999px'
                }}>
                  {pendingChaptersCount > 0 ? `${pendingChaptersCount} New` : chaptersList.length}
                </span>
              </button>
              <button
                onClick={() => { setActiveTab('member-types'); setMobileSidebarOpen(false); }}
                className="sidebar-nav-item"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 13px',
                  borderRadius: '11px',
                  border: activeTab === 'member-types' ? '1px solid rgba(251, 191, 36, 0.45)' : '1px solid transparent',
                  borderLeft: activeTab === 'member-types' ? '3px solid #fbbf24' : '3px solid transparent',
                  background: activeTab === 'member-types' ? 'rgba(245, 158, 11, 0.18)' : 'transparent',
                  color: activeTab === 'member-types' ? '#fef08a' : '#cbd5e1',
                  fontWeight: activeTab === 'member-types' ? '700' : '500',
                  fontSize: '0.84rem',
                  cursor: 'pointer',
                  textAlign: 'left'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Layers size={17} color={activeTab === 'member-types' ? '#fbbf24' : '#94a3b8'} />
                  <span>Member Types &amp; Portfolios</span>
                </div>
                <span style={{
                  background: activeTab === 'member-types' ? '#fbbf24' : 'rgba(255, 255, 255, 0.1)',
                  color: activeTab === 'member-types' ? '#06122c' : '#cbd5e1',
                  fontSize: '0.68rem',
                  fontWeight: '800',
                  padding: '2px 8px',
                  borderRadius: '999px'
                }}>
                  {memberTypes.length}
                </span>
              </button>
            </>
          )}
        </div>

        {/* Sidebar Footer: Exit to Public Website */}
        <div style={{
          padding: '14px 14px 16px',
          borderTop: '1px solid rgba(255, 255, 255, 0.08)',
          background: 'rgba(4, 10, 23, 0.35)'
        }}>
          <button
            onClick={onExitToWebsite}
            style={{
              width: '100%',
              background: 'rgba(255, 255, 255, 0.08)',
              border: '1px solid rgba(255, 255, 255, 0.16)',
              color: '#e2e8f0',
              padding: '10px 12px',
              borderRadius: '10px',
              fontSize: '0.82rem',
              fontWeight: '700',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              transition: 'all 0.2s'
            }}
          >
            <Globe size={15} color="#38bdf8" />
            <span>Return to Public Site</span>
          </button>
        </div>
      </aside>

      {/* =========================================================================
          2. MAIN CONTENT AREA (TOPBAR + VIEWPORT)
         ========================================================================= */}
      <div style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        minWidth: 0,
        overflow: 'hidden'
      }}>
        {/* Topbar */}
        <header className="dashboard-topbar" style={{
          height: '70px',
          background: 'rgba(255, 255, 255, 0.94)',
          backdropFilter: 'blur(12px)',
          borderBottom: '1px solid #e2e8f0',
          padding: '0 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexShrink: 0
        }}>
          {/* Left: Mobile Toggle & Page Title */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <button
              onClick={() => setMobileSidebarOpen(true)}
              className="dashboard-hamburger"
              style={{
                display: 'none',
                background: '#f1f5f9',
                border: '1px solid #e2e8f0',
                borderRadius: '8px',
                color: '#0f172a',
                padding: '6px 8px',
                cursor: 'pointer'
              }}
            >
              <Menu size={20} />
            </button>

            <div>
              <h1 style={{ fontSize: '1.14rem', fontWeight: '800', color: '#0b1f44', margin: 0, letterSpacing: '-0.01em' }}>
                {activeTab === 'leads' && 'Leads & Business Referrals CRM'}
                {activeTab === 'profile' && 'My Personal & Business Profile'}
                {activeTab === 'catalog' && 'My Business & Products Catalog'}
                {activeTab === 'vcard' && 'Digital Visiting Card & Dynamic QR'}
                {activeTab === 'cards' && 'Business Card Scanner & Contact Exchange Rolodex'}
                {activeTab === 'flyers' && 'Automated Celebration Flyer Studio'}
                {activeTab === 'projects' && 'Tirupati Projects & Partner LO Promotions'}
                {activeTab === 'calendar' && 'Chapter Calendar & Scheduled Alerts'}
                {activeTab === 'assets' && 'Chapter Assets & Inventory Register'}
                {activeTab === 'dog-feeders' && 'Dog Feeders for Tirupati — Project Control'}
                {activeTab === 'accounts' && 'Treasury Ledger & Dual-Signoff Accounts'}
                {activeTab === 'handover' && 'Presidential Succession & Cabinet Appointments'}
                {activeTab === 'showcase' && 'Business of the Day Showcase Scheduler'}
                {activeTab === 'users' && 'Chapter Officers & Members Management'}
                {activeTab === 'product-approvals' && 'Product & Service Approvals Queue'}
                {activeTab === 'documents' && 'Member Documents & Resources Vault'}
                {activeTab === 'chapters' && 'Tirupati LOs & Presidents Management'}
                {activeTab === 'member-types' && 'Member Types & Inner Portfolios Setup'}
              </h1>
              <div style={{ fontSize: '0.73rem', color: '#64748b', fontWeight: '500', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span>{activeChapterName} • Zone XXVI (26)</span>
                {isSuperAdmin && (
                  <select
                    value={superAdminChapterScope}
                    onChange={(e) => {
                      const nextCid = e.target.value;
                      setSuperAdminChapterScope(nextCid);
                      showToast(`Switched workspace view: ${nextCid === 'ALL' ? 'All Tirupati LOs' : getChapterNameById(nextCid, chaptersList)}`);
                    }}
                    aria-label="Switch LO workspace"
                    style={{
                      background: '#f0f9ff',
                      color: '#005696',
                      border: '1px solid #bae6fd',
                      borderRadius: '999px',
                      padding: '2px 10px',
                      fontSize: '0.71rem',
                      fontWeight: '800',
                      cursor: 'pointer'
                    }}
                  >
                    <option value="ALL">All Tirupati LOs ({chaptersList.length})</option>
                    {chaptersList.map((ch) => (
                      <option key={ch.id} value={ch.id}>
                        {ch.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>
          </div>

          {/* Right: Live Cloud DB Badge, Notifications & Profile Menu */}
          <div className="topbar-interactive-zone" style={{ display: 'flex', alignItems: 'center', gap: '12px', position: 'relative' }}>
            {/* Live Database Sync Indicator */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '7px',
              background: '#ecfdf5',
              border: '1px solid #a7f3d0',
              padding: '6px 12px',
              borderRadius: '20px',
              fontSize: '0.74rem',
              color: '#065f46',
              fontWeight: '700'
            }}>
              <span style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                background: '#10b981',
                boxShadow: '0 0 0 2px rgba(16, 185, 129, 0.3)',
                display: 'inline-block'
              }}></span>
              <span>Live DB: innovations-25dd2</span>
              <button
                onClick={handleSyncDatabase}
                disabled={isSyncing}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#059669',
                  cursor: 'pointer',
                  padding: 0,
                  display: 'flex',
                  alignItems: 'center'
                }}
                title="Sync data with live database"
              >
                <Repeat size={12} style={{ transform: isSyncing ? 'rotate(180deg)' : 'none', transition: 'transform 0.4s ease' }} />
              </button>
            </div>

            {/* Notification Bell Icon & Dropdown */}
            <div style={{ position: 'relative' }}>
              <button
                onClick={() => {
                  setShowNotifications(!showNotifications);
                  setShowProfileMenu(false);
                }}
                style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '10px',
                  border: '1px solid #e2e8f0',
                  background: showNotifications ? '#e0f2fe' : '#f8fafc',
                  color: showNotifications ? '#005696' : '#475569',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  position: 'relative',
                  transition: 'all 0.15s ease'
                }}
                title="Chapter Alerts & Notifications"
              >
                <Bell size={18} />
                {notificationsList.filter(n => n.unread).length > 0 && (
                  <span style={{
                    position: 'absolute',
                    top: '-4px',
                    right: '-4px',
                    width: '18px',
                    height: '18px',
                    borderRadius: '50%',
                    background: '#ef4444',
                    color: '#ffffff',
                    fontSize: '0.66rem',
                    fontWeight: '800',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 2px 4px rgba(239, 68, 68, 0.4)'
                  }}>
                    {notificationsList.filter(n => n.unread).length}
                  </span>
                )}
              </button>

              {/* Notifications Popover Dropdown */}
              {showNotifications && (
                <div style={{
                  position: 'absolute',
                  top: '46px',
                  right: 0,
                  width: '340px',
                  maxWidth: 'calc(100vw - 24px)',
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '14px',
                  boxShadow: '0 12px 30px rgba(0, 0, 0, 0.12)',
                  zIndex: 1200,
                  overflow: 'hidden'
                }}>
                  <div style={{
                    padding: '12px 16px',
                    borderBottom: '1px solid #f1f5f9',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    background: '#f8fafc'
                  }}>
                    <div style={{ fontWeight: '800', fontSize: '0.84rem', color: '#0f172a' }}>
                      Chapter Notifications
                    </div>
                    {notificationsList.filter(n => n.unread).length > 0 && (
                      <button
                        onClick={() => {
                          setReadNotifIds(notificationsList.map(n => n.id));
                          setServerNotifications(prev => prev.map(n => ({ ...n, read: true })));
                          if (currentUser?.id) {
                            DatabaseService.markAllNotificationsRead(currentUser.id);
                          }
                        }}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: '#0284c7',
                          fontSize: '0.72rem',
                          fontWeight: '700',
                          cursor: 'pointer'
                        }}
                      >
                        Mark all read
                      </button>
                    )}
                  </div>

                  <div style={{ maxHeight: '280px', overflowY: 'auto' }}>
                    {notificationsList.length === 0 ? (
                      <div style={{ padding: '24px 16px', textAlign: 'center', fontSize: '0.8rem', color: '#64748b' }}>
                        You're all caught up — no unread alerts right now.
                      </div>
                    ) : (
                      notificationsList.map(notif => (
                        <div
                          key={notif.id}
                          onClick={() => {
                            if (notif.targetTab) setActiveTab(notif.targetTab);
                            setReadNotifIds(prev => (prev.includes(notif.id) ? prev : [...prev, notif.id]));
                            setShowNotifications(false);
                          }}
                          style={{
                            padding: '12px 16px',
                            borderBottom: '1px solid #f1f5f9',
                            background: notif.unread ? 'rgba(2, 132, 199, 0.04)' : '#ffffff',
                            cursor: 'pointer',
                            transition: 'background 0.15s ease'
                          }}
                          onMouseEnter={(e) => e.currentTarget.style.background = '#f8fafc'}
                          onMouseLeave={(e) => e.currentTarget.style.background = notif.unread ? 'rgba(2, 132, 199, 0.04)' : '#ffffff'}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '3px' }}>
                          <span style={{ fontSize: '0.78rem', fontWeight: notif.unread ? '700' : '600', color: '#0f172a' }}>
                            {notif.title}
                          </span>
                          <span style={{ fontSize: '0.66rem', color: '#94a3b8' }}>
                            {notif.time}
                          </span>
                        </div>
                        <p style={{ margin: 0, fontSize: '0.72rem', color: '#64748b', lineHeight: '1.4' }}>
                          {notif.desc}
                        </p>
                      </div>
                      ))
                    )}
                  </div>

                  <div style={{
                    padding: '8px 16px',
                    background: '#f8fafc',
                    borderTop: '1px solid #f1f5f9',
                    textAlign: 'center'
                  }}>
                    <span style={{ fontSize: '0.68rem', color: '#94a3b8', fontWeight: '600' }}>
                      JCI Tirupati Innovations Notification Stream
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Profile Pill & Account Dropdown */}
            <div style={{ position: 'relative' }}>
              <button
                onClick={() => {
                  setShowProfileMenu(!showProfileMenu);
                  setShowNotifications(false);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '9px',
                  padding: '5px 12px 5px 6px',
                  background: showProfileMenu ? '#f1f5f9' : '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '99px',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
                title="Current Logged-in Profile"
              >
                <div style={{ position: 'relative' }}>
                  <img
                    src={currentUser.avatar}
                    alt={currentUser.fullName}
                    style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '50%',
                      objectFit: 'cover',
                      border: '1.5px solid #005696'
                    }}
                  />
                  <span style={{
                    position: 'absolute',
                    bottom: '0',
                    right: '0',
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    background: '#10b981',
                    border: '1.5px solid #ffffff'
                  }}></span>
                </div>
                <div style={{ textAlign: 'left', lineHeight: '1.2' }}>
                  <div style={{ fontSize: '0.78rem', fontWeight: '800', color: '#0f172a', maxWidth: '140px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {currentUser.fullName}
                  </div>
                  <div style={{ fontSize: '0.67rem', color: '#0284c7', fontWeight: '700' }}>
                    {currentUser.roleTitle || (currentUser.role === 'super_admin' ? 'Super Admin' : 'Active Member')}
                  </div>
                </div>
                <ChevronDown size={14} color="#64748b" style={{ transform: showProfileMenu ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
              </button>

              {/* Profile Dropdown Card */}
              {showProfileMenu && (
                <div style={{
                  position: 'absolute',
                  top: '46px',
                  right: 0,
                  width: '280px',
                  maxWidth: 'calc(100vw - 24px)',
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '14px',
                  boxShadow: '0 12px 30px rgba(0, 0, 0, 0.12)',
                  zIndex: 1200,
                  overflow: 'hidden'
                }}>
                  {/* User Profile Header */}
                  <div style={{
                    padding: '16px',
                    background: 'linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)',
                    borderBottom: '1px solid #e2e8f0',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px'
                  }}>
                    <img
                      src={currentUser.avatar}
                      alt={currentUser.fullName}
                      style={{
                        width: '44px',
                        height: '44px',
                        borderRadius: '50%',
                        objectFit: 'cover',
                        border: '2px solid #005696'
                      }}
                    />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: '800', fontSize: '0.85rem', color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {currentUser.fullName}
                      </div>
                      <div style={{ fontSize: '0.72rem', color: '#0284c7', fontWeight: '700' }}>
                        {currentUser.designation}
                      </div>
                      <div style={{ fontSize: '0.68rem', color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {currentUser.email}
                      </div>
                    </div>
                  </div>

                  {/* Quick Profile Nav Items */}
                  <div style={{ padding: '8px' }}>
                    <button
                      onClick={() => { setActiveTab('profile'); setShowProfileMenu(false); }}
                      style={{
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        padding: '9px 12px',
                        background: 'transparent',
                        border: 'none',
                        borderRadius: '8px',
                        fontSize: '0.8rem',
                        fontWeight: '600',
                        color: '#334155',
                        cursor: 'pointer',
                        textAlign: 'left'
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.background = '#f1f5f9'}
                      onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                    >
                      <UserCheck size={16} color="#0284c7" />
                      <span>Edit My Profile &amp; Business</span>
                    </button>

                    <button
                      onClick={() => { setActiveTab('vcard'); setShowProfileMenu(false); }}
                      style={{
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        padding: '9px 12px',
                        background: 'transparent',
                        border: 'none',
                        borderRadius: '8px',
                        fontSize: '0.8rem',
                        fontWeight: '600',
                        color: '#334155',
                        cursor: 'pointer',
                        textAlign: 'left'
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.background = '#f1f5f9'}
                      onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                    >
                      <QrCode size={16} color="#0284c7" />
                      <span>My Digital Visiting Card</span>
                    </button>

                    <button
                      onClick={() => { setActiveTab('catalog'); setShowProfileMenu(false); }}
                      style={{
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        padding: '9px 12px',
                        background: 'transparent',
                        border: 'none',
                        borderRadius: '8px',
                        fontSize: '0.8rem',
                        fontWeight: '600',
                        color: '#334155',
                        cursor: 'pointer',
                        textAlign: 'left'
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.background = '#f1f5f9'}
                      onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                    >
                      <Package size={16} color="#059669" />
                      <span>My Products & Services</span>
                    </button>

                    <button
                      onClick={() => { setActiveTab('users'); setShowProfileMenu(false); }}
                      style={{
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        padding: '9px 12px',
                        background: 'transparent',
                        border: 'none',
                        borderRadius: '8px',
                        fontSize: '0.8rem',
                        fontWeight: '600',
                        color: '#334155',
                        cursor: 'pointer',
                        textAlign: 'left'
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.background = '#f1f5f9'}
                      onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                    >
                      <Users size={16} color="#7c3aed" />
                      <span>Chapter Officers & Members</span>
                    </button>
                  </div>

                  <div style={{ borderTop: '1px solid #f1f5f9', padding: '8px' }}>
                    {onLogout && (
                      <button
                        onClick={() => { setShowProfileMenu(false); onLogout(); }}
                        style={{
                          width: '100%',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '10px',
                          padding: '9px 12px',
                          background: '#fee2e2',
                          border: 'none',
                          borderRadius: '8px',
                          fontSize: '0.8rem',
                          fontWeight: '700',
                          color: '#b91c1c',
                          cursor: 'pointer',
                          textAlign: 'left'
                        }}
                      >
                        <LogOut size={16} color="#b91c1c" />
                        <span>Sign Out / Logout</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Quick Logout Button */}
            {onLogout && (
              <button
                onClick={onLogout}
                style={{
                  background: '#fee2e2',
                  color: '#b91c1c',
                  border: '1px solid #fecaca',
                  padding: '8px 12px',
                  borderRadius: '8px',
                  fontSize: '0.78rem',
                  fontWeight: '700',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px'
                }}
                title="Sign out from session"
              >
                <LogOut size={14} />
                <span>Logout</span>
              </button>
            )}
          </div>
        </header>

        {/* Toast Strip */}
        {toastMessage && (
          <div style={{
            background: '#0284c7',
            color: '#ffffff',
            padding: '8px 24px',
            fontSize: '0.84rem',
            fontWeight: '600',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}>
            <span>{toastMessage}</span>
            <button onClick={() => setToastMessage('')} style={{ background: 'none', border: 'none', color: '#ffffff', cursor: 'pointer' }}>✕</button>
          </div>
        )}

        {/* Viewport Content */}
        <main style={{
          flex: 1,
          padding: '24px',
          overflowY: 'auto',
          background: '#f8fafc'
        }} className="dashboard-main">
          {/* Member Payment Reminder Banner */}
          {getFeePaymentStatus(currentUser) === 'UNPAID' && (
            <div style={{
              background: 'linear-gradient(90deg, #fef2f2 0%, #fffbeb 100%)',
              border: '1.5px solid #f87171',
              borderRadius: '14px',
              padding: '14px 18px',
              marginBottom: '16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#991b1b', fontSize: '0.84rem', fontWeight: '600' }}>
                <AlertCircle size={19} color="#dc2626" style={{ flexShrink: 0 }} />
                <span>
                  <strong>Membership Fee Payment Due ({currentUser.feeDueAmount || localSiteSettings?.membershipPaymentQR?.feeAmountINR || '₹ 6,500'}):</strong>{' '}
                  {currentUser.feeDueDate ? `Due by ${currentUser.feeDueDate}. ` : ''}
                  {currentUser.feeReminderNote || 'Please scan the chapter Payment QR and upload your receipt / UTR.'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowMemberFeeModal(true)}
                style={{
                  background: '#dc2626',
                  border: 'none',
                  color: '#ffffff',
                  padding: '8px 15px',
                  borderRadius: '9px',
                  fontSize: '0.78rem',
                  fontWeight: '800',
                  cursor: 'pointer'
                }}
              >
                Pay Now &amp; Upload Proof
              </button>
            </div>
          )}

          {getFeePaymentStatus(currentUser) === 'PENDING_VERIFICATION' && (
            <div style={{
              background: '#fffbeb',
              border: '1.5px solid #fbbf24',
              borderRadius: '14px',
              padding: '12px 18px',
              marginBottom: '16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '10px',
              fontSize: '0.82rem',
              color: '#92400e',
              fontWeight: '600'
            }}>
              <span>
                ⏳ <strong>Payment Proof Under Admin Review:</strong> Thank you! Your receipt/UTR has been submitted and will clear automatically once verified.
              </span>
              <button
                type="button"
                onClick={() => setShowMemberFeeModal(true)}
                style={{ background: '#ffffff', border: '1px solid #f59e0b', color: '#92400e', padding: '5px 11px', borderRadius: '8px', fontSize: '0.74rem', fontWeight: '700', cursor: 'pointer' }}
              >
                Update Proof
              </button>
            </div>
          )}

          {/* Member Profile Completion Reminder Banner */}
          {(() => {
            const completion = computeProfileCompletion(currentUser);
            if (!currentUser.profileReminderActive || completion.missing.length === 0 || activeTab === 'profile') return null;
            return (
              <div style={{
                background: 'linear-gradient(90deg, #eff6ff 0%, #e0f2fe 100%)',
                border: '1.5px solid #38bdf8',
                borderRadius: '14px',
                padding: '13px 18px',
                marginBottom: '16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '12px'
              }}>
                <div style={{ color: '#0c4a6e', fontSize: '0.83rem', fontWeight: '600' }}>
                  <strong>Complete Your Profile ({completion.percent}% done):</strong>{' '}
                  Missing {completion.missing.slice(0, 4).join(', ')}{completion.missing.length > 4 ? ` +${completion.missing.length - 4} more` : ''}.
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('profile')}
                  style={{
                    background: '#005696',
                    border: 'none',
                    color: '#ffffff',
                    padding: '8px 14px',
                    borderRadius: '9px',
                    fontSize: '0.78rem',
                    fontWeight: '700',
                    cursor: 'pointer'
                  }}
                >
                  Complete My Profile →
                </button>
              </div>
            );
          })()}

          {currentUser.approvalStatus === 'PENDING_APPROVAL' && (
            <div style={{
              background: 'linear-gradient(90deg, #fffbeb 0%, #fef3c7 100%)',
              border: '1.5px solid #f59e0b',
              borderRadius: '14px',
              padding: '14px 18px',
              marginBottom: '18px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#92400e', fontSize: '0.84rem', fontWeight: '600' }}>
                <Clock size={18} color="#d97706" style={{ flexShrink: 0 }} />
                <span>
                  <strong>Pending Admin Acceptance:</strong> You can update your Business Catalog, Digital Visiting Card, and Profile right now. Your profile will appear live on <strong>Our Members</strong> & your public Digital Card URL once approved by the Chapter Admin.
                </span>
              </div>
              <button
                onClick={() => {
                  window.location.hash = `#profile/${currentUser.id}`;
                  if (onExitToWebsite) onExitToWebsite();
                }}
                style={{
                  background: '#ffffff',
                  border: '1px solid #f59e0b',
                  color: '#b45309',
                  padding: '6px 12px',
                  borderRadius: '8px',
                  fontSize: '0.76rem',
                  fontWeight: '700',
                  cursor: 'pointer'
                }}
              >
                Preview Draft Profile
              </button>
            </div>
          )}

          {canManageChapter && pendingApprovalMembers.length > 0 && activeTab !== 'users' && (
            <div style={{
              background: 'linear-gradient(90deg, #fffbeb 0%, #fef3c7 100%)',
              border: '1.5px solid #f59e0b',
              borderRadius: '14px',
              padding: '13px 18px',
              marginBottom: '18px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#92400e', fontSize: '0.84rem', fontWeight: '600' }}>
                <AlertCircle size={18} color="#d97706" style={{ flexShrink: 0 }} />
                <span>
                  <strong>{pendingApprovalMembers.length} New Member Signup(s) Awaiting Review:</strong>{' '}
                  {pendingApprovalMembers.map(m => m.fullName).join(', ')} submitted onboarding &amp; payment details.
                </span>
              </div>
              <button
                onClick={() => setActiveTab('users')}
                style={{
                  background: '#0b1f44',
                  border: 'none',
                  color: '#ffffff',
                  padding: '8px 14px',
                  borderRadius: '8px',
                  fontSize: '0.78rem',
                  fontWeight: '700',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <Eye size={14} />
                <span>Inspect &amp; Approve Signups</span>
              </button>
            </div>
          )}

          {canManageChapter && pendingProductSubmissions.length > 0 && activeTab !== 'product-approvals' && (
            <div style={{
              background: 'linear-gradient(90deg, #eff6ff 0%, #fff7ed 100%)',
              border: '1.5px solid #fb923c',
              borderRadius: '14px',
              padding: '13px 18px',
              marginBottom: '18px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#9a3412', fontSize: '0.84rem', fontWeight: '600' }}>
                <Package size={18} color="#ea580c" style={{ flexShrink: 0 }} />
                <span>
                  <strong>{pendingProductSubmissions.length} Product/Service Submission(s) Awaiting Approval:</strong>{' '}
                  {pendingProductSubmissions.slice(0, 3).map(s => `${s.product.name} (${s.member.fullName})`).join(', ')}
                  {pendingProductSubmissions.length > 3 ? ` +${pendingProductSubmissions.length - 3} more` : ''}.
                </span>
              </div>
              <button
                onClick={() => setActiveTab('product-approvals')}
                style={{
                  background: '#ea580c',
                  border: 'none',
                  color: '#ffffff',
                  padding: '8px 14px',
                  borderRadius: '8px',
                  fontSize: '0.78rem',
                  fontWeight: '700',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <CheckSquare size={14} />
                <span>Review Product Approvals</span>
              </button>
            </div>
          )}
          
          {/* ===================================================================
              VIEW 1: LEADS & REFERRALS CRM
             =================================================================== */}
          {activeTab === 'leads' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {/* Header card */}
              <div style={{
                background: '#ffffff',
                borderRadius: '16px',
                border: '1px solid #e2e8f0',
                padding: '20px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '14px',
                boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
              }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '4px' }}>
                    <h2 style={{ fontSize: '1.25rem', fontWeight: '800', color: '#0f172a', margin: 0 }}>
                      Leads Pipeline &amp; Conversion Tracker
                    </h2>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', background: '#ecfdf5', border: '1px solid #a7f3d0', color: '#059669', fontSize: '0.7rem', fontWeight: '800', padding: '3px 9px', borderRadius: '999px' }}>
                      <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#10b981' }} />
                      Real-Time Sync Active
                    </span>
                  </div>
                  <p style={{ fontSize: '0.82rem', color: '#64748b', margin: 0 }}>
                    {canManageChapter
                      ? 'Chapter-wide live feed of all member storefront contact enquiries, product requests & P2P referrals.'
                      : 'Inbound opportunities from your storefront contact form, products, social media & Jaycee referrals.'}
                  </p>
                </div>

                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button
                    onClick={handleExportLeadsCSV}
                    style={{
                      background: '#f1f5f9',
                      color: '#0f172a',
                      border: '1px solid #cbd5e1',
                      padding: '9px 14px',
                      borderRadius: '8px',
                      fontSize: '0.82rem',
                      fontWeight: '600',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}
                  >
                    <Download size={15} />
                    <span>Export CSV</span>
                  </button>
                  <button
                    onClick={() => setShowAddLeadModal(true)}
                    style={{
                      background: '#005696',
                      color: '#ffffff',
                      border: 'none',
                      padding: '9px 16px',
                      borderRadius: '8px',
                      fontSize: '0.82rem',
                      fontWeight: '700',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      boxShadow: '0 2px 6px rgba(0, 86, 150, 0.25)'
                    }}
                  >
                    <PlusCircle size={16} />
                    <span>Log New Lead / Pass Referral</span>
                  </button>
                </div>
              </div>

              {/* Executive KPI Stat Cards */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
                <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderTop: '3px solid #0284c7', borderRadius: '16px', padding: '18px', boxShadow: '0 4px 16px rgba(15,23,42,0.03)' }}>
                  <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: '700' }}>TOTAL PIPELINE LEADS</div>
                  <div style={{ fontSize: '1.45rem', fontWeight: '800', color: '#0b1f44', margin: '4px 0' }}>{visibleLeads.length} Opportunities</div>
                  <div style={{ fontSize: '0.72rem', color: '#0284c7', fontWeight: '600' }}>Real-time workspace pipeline</div>
                </div>
                <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderTop: '3px solid #10b981', borderRadius: '16px', padding: '18px', boxShadow: '0 4px 16px rgba(15,23,42,0.03)' }}>
                  <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: '700' }}>CLOSED WON VALUE (INR)</div>
                  <div style={{ fontSize: '1.45rem', fontWeight: '800', color: '#059669', margin: '4px 0' }}>
                    ₹ {visibleLeads.filter(l => l.stage === 'CLOSED_WON').reduce((a, b) => a + (b.actualClosedValueINR || 0), 0).toLocaleString()}
                  </div>
                  <div style={{ fontSize: '0.72rem', color: '#059669', fontWeight: '600' }}>Verified converted deals</div>
                </div>
                <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderTop: '3px solid #f59e0b', borderRadius: '16px', padding: '18px', boxShadow: '0 4px 16px rgba(15,23,42,0.03)' }}>
                  <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: '700' }}>ESTIMATED ACTIVE VALUE</div>
                  <div style={{ fontSize: '1.45rem', fontWeight: '800', color: '#d97706', margin: '4px 0' }}>
                    ₹ {visibleLeads.reduce((a, b) => a + (b.estimatedValueINR || 0), 0).toLocaleString()}
                  </div>
                  <div style={{ fontSize: '0.72rem', color: '#64748b' }}>In Discussion / Proposals</div>
                </div>
                <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderTop: '3px solid #6366f1', borderRadius: '16px', padding: '18px', boxShadow: '0 4px 16px rgba(15,23,42,0.03)' }}>
                  <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: '700' }}>OVERDUE / CONVERSION</div>
                  <div style={{ fontSize: '1.45rem', fontWeight: '800', color: '#4f46e5', margin: '4px 0' }}>
                    {visibleLeads.length > 0
                      ? `${Math.round((visibleLeads.filter(l => l.stage === 'CLOSED_WON').length / visibleLeads.length) * 100)}% Won`
                      : '0% Won'}
                  </div>
                  <div style={{ fontSize: '0.72rem', color: visibleLeads.some((l) => isLeadOverdueSLA(l) || isLeadFollowUpDue(l)) ? '#dc2626' : '#64748b', fontWeight: '600' }}>
                    {visibleLeads.filter((l) => isLeadOverdueSLA(l) || isLeadFollowUpDue(l)).length} due / untouched &gt;48h
                  </div>
                </div>
              </div>

              {/* Pipeline vs Chapter Leaderboard Switcher & Filter Pills */}
              <div style={{
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '14px',
                padding: '12px 16px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '12px'
              }}>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
                  {leadViewMode === 'pipeline' && [
                    { id: 'ALL', label: `All (${visibleLeads.length})` },
                    { id: 'NEW', label: `Action Needed (${visibleLeads.filter(l => l.stage === 'NEW').length})` },
                    { id: 'DUE_OR_OVERDUE', label: `Due / >48h Alert (${visibleLeads.filter(l => isLeadOverdueSLA(l) || isLeadFollowUpDue(l)).length})` },
                    { id: 'ACTIVE_PROGRESS', label: `In Progress (${visibleLeads.filter(l => ['CONTACTED', 'IN_DISCUSSION', 'PROPOSAL_SENT'].includes(l.stage)).length})` },
                    { id: 'CLOSED_WON', label: `Closed Won (${visibleLeads.filter(l => l.stage === 'CLOSED_WON').length})` },
                    { id: 'CLOSED_LOST', label: `Lost (${visibleLeads.filter(l => l.stage === 'CLOSED_LOST').length})` }
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setLeadFilter(tab.id)}
                      style={{
                        background: leadFilter === tab.id ? '#005696' : '#f8fafc',
                        color: leadFilter === tab.id ? '#ffffff' : '#475569',
                        border: `1px solid ${leadFilter === tab.id ? '#005696' : '#e2e8f0'}`,
                        padding: '6px 12px',
                        borderRadius: '999px',
                        fontSize: '0.75rem',
                        fontWeight: '700',
                        cursor: 'pointer'
                      }}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  {canManageChapter && leadViewMode === 'pipeline' && (
                    <select
                      value={leadMemberFilter}
                      onChange={(e) => setLeadMemberFilter(e.target.value)}
                      style={{
                        background: '#f8fafc',
                        border: '1px solid #cbd5e1',
                        borderRadius: '10px',
                        padding: '6px 10px',
                        fontSize: '0.76rem',
                        fontWeight: '700',
                        color: '#0f172a'
                      }}
                    >
                      <option value="ALL">All Chapter Members ({visibleLeads.length})</option>
                      {chapterMembersList
                        .filter((m) => m.approvalStatus === 'APPROVED')
                        .map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.fullName}{m.businessName ? ` — ${m.businessName}` : ''}
                          </option>
                        ))}
                    </select>
                  )}

                  <div style={{ display: 'inline-flex', background: '#f1f5f9', padding: '4px', borderRadius: '10px', gap: '4px' }}>
                  <button
                    type="button"
                    onClick={() => setLeadViewMode('pipeline')}
                    style={{
                      background: leadViewMode === 'pipeline' ? '#ffffff' : 'transparent',
                      color: leadViewMode === 'pipeline' ? '#0b1f44' : '#64748b',
                      border: 'none',
                      padding: '6px 12px',
                      borderRadius: '7px',
                      fontSize: '0.76rem',
                      fontWeight: '800',
                      cursor: 'pointer',
                      boxShadow: leadViewMode === 'pipeline' ? '0 1px 4px rgba(0,0,0,0.08)' : 'none'
                    }}
                  >
                    Pipeline View
                  </button>
                  <button
                    type="button"
                    onClick={() => setLeadViewMode('leaderboard')}
                    style={{
                      background: leadViewMode === 'leaderboard' ? '#ffffff' : 'transparent',
                      color: leadViewMode === 'leaderboard' ? '#0b1f44' : '#64748b',
                      border: 'none',
                      padding: '6px 12px',
                      borderRadius: '7px',
                      fontSize: '0.76rem',
                      fontWeight: '800',
                      cursor: 'pointer',
                      boxShadow: leadViewMode === 'leaderboard' ? '0 1px 4px rgba(0,0,0,0.08)' : 'none'
                    }}
                  >
                    Givers &amp; Closers Leaderboard
                  </button>
                </div>
                </div>
              </div>

              {leadViewMode === 'leaderboard' ? (() => {
                const approvedForBoard = chapterMembersList.filter((m) => m.approvalStatus === 'APPROVED');
                const scorecards = approvedForBoard.map((m) => {
                  const givenViaLeads = leadsList.filter((l) => l.referredByUserId === m.id).length;
                  const givenViaFeed = connectFeed.filter((c) => c.fromMember && m.fullName && c.fromMember.toLowerCase() === m.fullName.toLowerCase()).length;
                  const connectsGiven = Math.max(givenViaLeads, givenViaFeed);
                  const received = leadsList.filter((l) => l.assignedToId === m.id);
                  const wonDeals = received.filter((l) => l.stage === 'CLOSED_WON');
                  const closedRevenueINR = wonDeals.reduce((sum, l) => sum + Number(l.actualClosedValueINR || l.estimatedValueINR || 0), 0);
                  const conversionPct = received.length > 0 ? Math.round((wonDeals.length / received.length) * 100) : 0;
                  return {
                    id: m.id,
                    fullName: m.fullName,
                    businessName: m.businessName || 'Member Enterprise',
                    avatar: m.avatar,
                    connectsGiven,
                    leadsReceived: received.length,
                    dealsWonCount: wonDeals.length,
                    closedRevenueINR,
                    conversionPct
                  };
                });

                const myScore = scorecards.find((s) => s.id === currentUser.id) || {
                  connectsGiven: leadsList.filter((l) => l.referredByUserId === currentUser.id).length,
                  leadsReceived: visibleLeads.length,
                  dealsWonCount: visibleLeads.filter((l) => l.stage === 'CLOSED_WON').length,
                  closedRevenueINR: visibleLeads.filter((l) => l.stage === 'CLOSED_WON').reduce((a, b) => a + Number(b.actualClosedValueINR || b.estimatedValueINR || 0), 0),
                  conversionPct: visibleLeads.length > 0 ? Math.round((visibleLeads.filter((l) => l.stage === 'CLOSED_WON').length / visibleLeads.length) * 100) : 0
                };
                const topGivers = [...scorecards].sort((a, b) => b.connectsGiven - a.connectsGiven || b.closedRevenueINR - a.closedRevenueINR);
                const topClosers = [...scorecards].sort((a, b) => b.closedRevenueINR - a.closedRevenueINR || b.dealsWonCount - a.dealsWonCount);

                return (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                    {/* Personal Reciprocity Scorecard */}
                    <div style={{ background: 'linear-gradient(135deg, #0b1f44 0%, #005696 100%)', borderRadius: '18px', padding: '20px 24px', color: '#ffffff' }}>
                      <div style={{ fontSize: '0.72rem', fontWeight: '800', color: '#fbbf24', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '6px' }}>
                        My Givers Gain &amp; Conversion Scorecard
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '14px', marginTop: '10px' }}>
                        <div>
                          <div style={{ fontSize: '0.74rem', color: '#bae6fd' }}>Connects Passed</div>
                          <div style={{ fontSize: '1.5rem', fontWeight: '900' }}>{myScore.connectsGiven}</div>
                        </div>
                        <div>
                          <div style={{ fontSize: '0.74rem', color: '#bae6fd' }}>Leads Received</div>
                          <div style={{ fontSize: '1.5rem', fontWeight: '900' }}>{myScore.leadsReceived}</div>
                        </div>
                        <div>
                          <div style={{ fontSize: '0.74rem', color: '#bae6fd' }}>Conversion Rate</div>
                          <div style={{ fontSize: '1.5rem', fontWeight: '900', color: '#34d399' }}>{myScore.conversionPct}%</div>
                        </div>
                        <div>
                          <div style={{ fontSize: '0.74rem', color: '#bae6fd' }}>Closed Revenue</div>
                          <div style={{ fontSize: '1.5rem', fontWeight: '900', color: '#fbbf24' }}>₹ {myScore.closedRevenueINR.toLocaleString('en-IN')}</div>
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
                      {/* Top Connect Givers */}
                      <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '20px' }}>
                        <h3 style={{ fontSize: '1.02rem', fontWeight: '800', color: '#0b1f44', margin: '0 0 12px 0' }}>
                          Top Connect Givers (Referrals Passed)
                        </h3>
                        {topGivers.length === 0 ? (
                          <div style={{ color: '#64748b', fontSize: '0.84rem' }}>Approve chapter members to track chapter referrals.</div>
                        ) : (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                            {topGivers.slice(0, 8).map((row, idx) => (
                              <div key={row.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', padding: '10px 12px', background: idx === 0 && row.connectsGiven > 0 ? '#fffbeb' : '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                                  <span style={{ fontWeight: '900', fontSize: '0.85rem', color: idx === 0 ? '#d97706' : '#64748b', width: '20px' }}>#{idx + 1}</span>
                                  {row.avatar && <img src={row.avatar} alt={row.fullName} style={{ width: '34px', height: '34px', borderRadius: '50%', objectFit: 'cover' }} />}
                                  <div style={{ minWidth: 0 }}>
                                    <div style={{ fontWeight: '800', fontSize: '0.84rem', color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{row.fullName}</div>
                                    <div style={{ fontSize: '0.72rem', color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{row.businessName}</div>
                                  </div>
                                </div>
                                <span style={{ background: '#e0f2fe', color: '#0369a1', fontWeight: '800', fontSize: '0.76rem', padding: '4px 10px', borderRadius: '999px', flexShrink: 0 }}>
                                  {row.connectsGiven} Given
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Top Closers */}
                      <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '20px' }}>
                        <h3 style={{ fontSize: '1.02rem', fontWeight: '800', color: '#0b1f44', margin: '0 0 12px 0' }}>
                          Top Converting Enterprises (Closed ₹)
                        </h3>
                        {topClosers.length === 0 ? (
                          <div style={{ color: '#64748b', fontSize: '0.84rem' }}>Approve chapter members to track closed business.</div>
                        ) : (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                            {topClosers.slice(0, 8).map((row, idx) => (
                              <div key={row.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', padding: '10px 12px', background: idx === 0 && row.closedRevenueINR > 0 ? '#ecfdf5' : '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                                  <span style={{ fontWeight: '900', fontSize: '0.85rem', color: idx === 0 ? '#059669' : '#64748b', width: '20px' }}>#{idx + 1}</span>
                                  {row.avatar && <img src={row.avatar} alt={row.fullName} style={{ width: '34px', height: '34px', borderRadius: '50%', objectFit: 'cover' }} />}
                                  <div style={{ minWidth: 0 }}>
                                    <div style={{ fontWeight: '800', fontSize: '0.84rem', color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{row.businessName}</div>
                                    <div style={{ fontSize: '0.72rem', color: '#64748b' }}>{row.dealsWonCount} Won • {row.conversionPct}% Rate</div>
                                  </div>
                                </div>
                                <span style={{ background: '#dcfce7', color: '#065f46', fontWeight: '800', fontSize: '0.76rem', padding: '4px 10px', borderRadius: '999px', flexShrink: 0 }}>
                                  ₹ {row.closedRevenueINR.toLocaleString('en-IN')}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })() : (() => {
                const filteredLeads = visibleLeads.filter((l) => {
                  if (canManageChapter && leadMemberFilter !== 'ALL' && l.assignedToId !== leadMemberFilter) {
                    return false;
                  }
                  if (leadFilter === 'ALL') return true;
                  if (leadFilter === 'NEW') return l.stage === 'NEW';
                  if (leadFilter === 'DUE_OR_OVERDUE') return isLeadOverdueSLA(l) || isLeadFollowUpDue(l);
                  if (leadFilter === 'ACTIVE_PROGRESS') return ['CONTACTED', 'IN_DISCUSSION', 'PROPOSAL_SENT'].includes(l.stage);
                  return l.stage === leadFilter;
                });

                if (filteredLeads.length === 0) {
                  return (
                    <div style={{
                      background: '#ffffff',
                      border: '1.5px dashed #cbd5e1',
                      borderRadius: '18px',
                      padding: '44px 24px',
                      textAlign: 'center'
                    }}>
                      <TrendingUp size={34} color="#0284c7" style={{ margin: '0 auto 12px' }} />
                      <h3 style={{ fontSize: '1.08rem', fontWeight: '800', color: '#0b1f44', margin: '0 0 6px 0' }}>
                        {visibleLeads.length === 0 ? 'No Leads or Referrals Logged Yet' : 'No Leads Match This Filter'}
                      </h3>
                      <p style={{ fontSize: '0.84rem', color: '#64748b', maxWidth: '460px', margin: '0 auto 18px' }}>
                        {visibleLeads.length === 0
                          ? 'Your CRM starts completely clean. Log your first inbound enquiry or pass a member referral to track deals here.'
                          : 'Try switching back to All or logging a new referral.'}
                      </p>
                      <button
                        onClick={() => visibleLeads.length === 0 ? setShowAddLeadModal(true) : setLeadFilter('ALL')}
                        style={{
                          background: '#005696',
                          color: '#ffffff',
                          border: 'none',
                          padding: '10px 18px',
                          borderRadius: '10px',
                          fontSize: '0.84rem',
                          fontWeight: '700',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '7px'
                        }}
                      >
                        <PlusCircle size={16} />
                        <span>{visibleLeads.length === 0 ? 'Log First Lead / Referral' : 'Show All Leads'}</span>
                      </button>
                    </div>
                  );
                }

                return (
                  <div
                    style={{
                      background: '#ffffff',
                      border: '1px solid #e2e8f0',
                      borderRadius: '16px',
                      boxShadow: '0 2px 10px rgba(15, 23, 42, 0.04)',
                      overflowX: 'auto'
                    }}
                  >
                    <table style={{ width: '100%', minWidth: '880px', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.82rem' }}>
                      <thead>
                        <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#64748b', fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                          <th style={{ padding: '12px 14px' }}>Lead / Requirement</th>
                          {canManageChapter && <th style={{ padding: '12px 12px' }}>Assigned Member / Business</th>}
                          <th style={{ padding: '12px 12px' }}>Client &amp; Source</th>
                          <th style={{ padding: '12px 12px' }}>Value (₹)</th>
                          <th style={{ padding: '12px 12px' }}>Follow-Up</th>
                          <th style={{ padding: '12px 12px' }}>Stage</th>
                          <th style={{ padding: '12px 14px', textAlign: 'right' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredLeads.map((lead) => {
                          const isWon = lead.stage === 'CLOSED_WON';
                          const isLost = lead.stage === 'CLOSED_LOST';
                          const overdueSla = isLeadOverdueSLA(lead);
                          const followUpDue = isLeadFollowUpDue(lead);

                          return (
                            <tr
                              key={lead.id}
                              style={{
                                borderBottom: '1px solid #f1f5f9',
                                background: isWon
                                  ? 'rgba(16, 185, 129, 0.03)'
                                  : overdueSla
                                  ? 'rgba(249, 115, 22, 0.04)'
                                  : '#ffffff'
                              }}
                            >
                              {/* Col 1: Lead Title, Alerts & Brief */}
                              <td style={{ padding: '14px', maxWidth: '280px', verticalAlign: 'top' }}>
                                <div style={{ fontWeight: '800', color: '#0b1f44', fontSize: '0.88rem', marginBottom: '4px' }}>
                                  {lead.title}
                                </div>
                                {lead.notes && (
                                  <div
                                    style={{
                                      fontSize: '0.74rem',
                                      color: '#64748b',
                                      marginBottom: '6px',
                                      display: '-webkit-box',
                                      WebkitLineClamp: 2,
                                      WebkitBoxOrient: 'vertical',
                                      overflow: 'hidden',
                                      lineHeight: '1.35'
                                    }}
                                  >
                                    {lead.notes}
                                  </div>
                                )}
                                <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                                  {lead.temperature && (
                                    <span style={{
                                      background: /hot/i.test(lead.temperature) ? '#ffedd5' : '#e0f2fe',
                                      color: /hot/i.test(lead.temperature) ? '#c2410c' : '#0369a1',
                                      fontSize: '0.67rem',
                                      fontWeight: '800',
                                      padding: '2px 7px',
                                      borderRadius: '6px'
                                    }}>
                                      {lead.temperature}
                                    </span>
                                  )}
                                  {overdueSla && (
                                    <span style={{
                                      background: '#fee2e2',
                                      color: '#b91c1c',
                                      fontSize: '0.67rem',
                                      fontWeight: '800',
                                      padding: '2px 7px',
                                      borderRadius: '6px'
                                    }}>
                                      ⚠ Untouched &gt;48h
                                    </span>
                                  )}
                                  {!overdueSla && followUpDue && (
                                    <span style={{
                                      background: '#fef3c7',
                                      color: '#b45309',
                                      fontSize: '0.67rem',
                                      fontWeight: '800',
                                      padding: '2px 7px',
                                      borderRadius: '6px'
                                    }}>
                                      Follow-Up Due
                                    </span>
                                  )}
                                </div>
                              </td>

                              {/* Col 1B (Admin Only): Assigned Member / Business */}
                              {canManageChapter && (
                                <td style={{ padding: '14px 12px', verticalAlign: 'top', maxWidth: '200px' }}>
                                  <div style={{ fontWeight: '700', color: '#0b1f44', fontSize: '0.8rem' }}>
                                    {lead.assignedToName || 'Unassigned Member'}
                                  </div>
                                  <div style={{ fontSize: '0.7rem', color: '#64748b', marginTop: '2px' }}>
                                    {lead.source || 'Storefront Enquiry'}
                                  </div>
                                </td>
                              )}

                              {/* Col 2: Client & Source / Referrer */}
                              <td style={{ padding: '14px 12px', verticalAlign: 'top' }}>
                                <div style={{ fontWeight: '700', color: '#0f172a' }}>{lead.clientName}</div>
                                {lead.clientPhone && (
                                  <div style={{ fontSize: '0.75rem', color: '#475569', marginTop: '2px' }}>{lead.clientPhone}</div>
                                )}
                                <div style={{ fontSize: '0.72rem', color: '#0369a1', fontWeight: '600', marginTop: '4px' }}>
                                  {lead.referrerName || lead.source}
                                </div>
                              </td>

                              {/* Col 3: Deal Value */}
                              <td style={{ padding: '14px 12px', verticalAlign: 'top', whiteSpace: 'nowrap' }}>
                                <div style={{ fontWeight: '800', fontSize: '0.9rem', color: isWon ? '#059669' : '#005696' }}>
                                  ₹ {(isWon ? (lead.actualClosedValueINR || 0) : (lead.estimatedValueINR || 0)).toLocaleString('en-IN')}
                                </div>
                                <div style={{ fontSize: '0.68rem', color: '#64748b' }}>
                                  {isWon ? 'Closed Won' : 'Estimated'}
                                </div>
                              </td>

                              {/* Col 4: Follow-Up Date */}
                              <td style={{ padding: '14px 12px', verticalAlign: 'top', whiteSpace: 'nowrap' }}>
                                <div style={{ fontWeight: '700', color: followUpDue ? '#dc2626' : '#334155', fontSize: '0.8rem' }}>
                                  {lead.nextFollowUpDate || 'Not set'}
                                </div>
                                <div style={{ fontSize: '0.68rem', color: '#94a3b8' }}>
                                  Logged {lead.createdAt || '—'}
                                </div>
                              </td>

                              {/* Col 5: Stage Select */}
                              <td style={{ padding: '14px 12px', verticalAlign: 'top', minWidth: '155px' }}>
                                <select
                                  value={lead.stage}
                                  onChange={(e) => handleStageSelectChange(lead, e.target.value)}
                                  style={{
                                    width: '100%',
                                    background: isWon ? '#ecfdf5' : isLost ? '#fef2f2' : '#ffffff',
                                    color: isWon ? '#065f46' : isLost ? '#991b1b' : '#0f172a',
                                    border: `1px solid ${isWon ? '#6ee7b7' : isLost ? '#fca5a5' : '#cbd5e1'}`,
                                    borderRadius: '8px',
                                    padding: '6px 8px',
                                    fontSize: '0.75rem',
                                    fontWeight: '700',
                                    outline: 'none',
                                    cursor: 'pointer'
                                  }}
                                >
                                  <option value="NEW">New Lead</option>
                                  <option value="CONTACTED">Contacted</option>
                                  <option value="IN_DISCUSSION">In Discussion</option>
                                  <option value="PROPOSAL_SENT">Proposal Sent</option>
                                  <option value="CLOSED_WON">Closed Won (Confirm Value)</option>
                                  <option value="CLOSED_LOST">Closed Lost</option>
                                </select>
                              </td>

                              {/* Col 6: Action Icons */}
                              <td style={{ padding: '14px', verticalAlign: 'top', textAlign: 'right', whiteSpace: 'nowrap' }}>
                                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', justifyContent: 'flex-end' }}>
                                  {lead.clientPhone && (
                                    <a
                                      href={`tel:${lead.clientPhone}`}
                                      title={`Call ${lead.clientPhone}`}
                                      aria-label={`Call ${lead.clientName}`}
                                      style={{
                                        width: '32px',
                                        height: '32px',
                                        borderRadius: '8px',
                                        background: '#eff6ff',
                                        border: '1px solid #bfdbfe',
                                        color: '#005696',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        textDecoration: 'none'
                                      }}
                                    >
                                      <Phone size={14} />
                                    </a>
                                  )}

                                  <button
                                    type="button"
                                    title="Edit Follow-Up & Notes"
                                    aria-label="Edit Follow-Up & Notes"
                                    onClick={() =>
                                      setEditFollowUpModal({
                                        id: lead.id,
                                        stage: lead.stage || 'NEW',
                                        title: lead.title,
                                        nextFollowUpDate: lead.nextFollowUpDate || new Date().toISOString().slice(0, 10),
                                        estimatedValueINR: String(lead.estimatedValueINR || ''),
                                        notes: lead.notes || ''
                                      })
                                    }
                                    style={{
                                      width: '32px',
                                      height: '32px',
                                      borderRadius: '8px',
                                      background: '#f8fafc',
                                      border: '1px solid #cbd5e1',
                                      color: '#334155',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      cursor: 'pointer'
                                    }}
                                  >
                                    <Edit3 size={14} />
                                  </button>

                                  {isWon && lead.referredByUserId && (
                                    lead.thankYouSent ? (
                                      <span
                                        title="Thank You Sent to Referrer"
                                        style={{
                                          width: '32px',
                                          height: '32px',
                                          borderRadius: '8px',
                                          background: '#ecfdf5',
                                          border: '1px solid #a7f3d0',
                                          color: '#059669',
                                          display: 'inline-flex',
                                          alignItems: 'center',
                                          justifyContent: 'center'
                                        }}
                                      >
                                        <CheckCircle2 size={14} />
                                      </span>
                                    ) : (
                                      <button
                                        type="button"
                                        title="Send Thank You Alert to Referrer"
                                        aria-label="Send Thank You Alert to Referrer"
                                        onClick={() => handleSendThankYouDirect(lead)}
                                        style={{
                                          width: '32px',
                                          height: '32px',
                                          borderRadius: '8px',
                                          background: '#fffbeb',
                                          border: '1px solid #fde68a',
                                          color: '#d97706',
                                          display: 'inline-flex',
                                          alignItems: 'center',
                                          justifyContent: 'center',
                                          cursor: 'pointer'
                                        }}
                                      >
                                        <Award size={14} />
                                      </button>
                                    )
                                  )}

                                  <button
                                    type="button"
                                    title="Delete Lead"
                                    aria-label="Delete Lead"
                                    onClick={() => handleDeleteLead(lead.id)}
                                    style={{
                                      width: '32px',
                                      height: '32px',
                                      borderRadius: '8px',
                                      background: '#fee2e2',
                                      border: '1px solid #fecaca',
                                      color: '#dc2626',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      cursor: 'pointer'
                                    }}
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                );
              })()}
            </div>
          )}

          {/* ===================================================================
              VIEW 1B: MY PROFILE & BUSINESS EDITOR
             =================================================================== */}
          {activeTab === 'profile' && (
            <form onSubmit={handleSaveMyProfileAndBusiness} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {/* Top Profile Overview Banner */}
              <div style={{
                background: '#ffffff',
                borderRadius: '16px',
                border: '1px solid #e2e8f0',
                padding: '22px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '16px',
                boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                  <div style={{ position: 'relative' }}>
                    <img
                      src={profileForm.avatar || currentUser.avatar}
                      alt={profileForm.fullName}
                      style={{ width: '74px', height: '74px', borderRadius: '18px', objectFit: 'cover', border: '2px solid #005696' }}
                    />
                    <label
                      style={{
                        position: 'absolute',
                        bottom: '-6px',
                        right: '-6px',
                        background: '#005696',
                        color: '#ffffff',
                        borderRadius: '999px',
                        padding: '5px 8px',
                        fontSize: '0.68rem',
                        fontWeight: '700',
                        cursor: 'pointer',
                        border: '2px solid #ffffff'
                      }}
                      title="Change Profile Photo"
                    >
                      Photo
                      <input type="file" accept="image/*" onChange={(e) => handleProfileImageUpload(e, 'avatar', 480)} style={{ display: 'none' }} />
                    </label>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.72rem', fontWeight: '800', color: '#0284c7', textTransform: 'uppercase' }}>
                      {currentUser.membershipId || 'Member ID'} • {currentUser.designation}
                    </div>
                    <h2 style={{ fontSize: '1.28rem', fontWeight: '800', color: '#0b1f44', margin: '3px 0' }}>
                      {profileForm.fullName || currentUser.fullName}
                    </h2>
                    <div style={{ fontSize: '0.8rem', color: '#64748b' }}>
                      {currentUser.email} • {profileForm.businessName || 'Add your business name below'}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => {
                      window.location.hash = `#profile/${encodeURIComponent(currentUser.id)}`;
                      if (onExitToWebsite) onExitToWebsite();
                    }}
                    style={{
                      background: '#f1f5f9',
                      color: '#005696',
                      border: '1px solid #cbd5e1',
                      padding: '10px 15px',
                      borderRadius: '10px',
                      fontSize: '0.82rem',
                      fontWeight: '700',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}
                  >
                    <ExternalLink size={15} />
                    <span>Preview My Live Page</span>
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingProfile}
                    style={{
                      background: '#005696',
                      color: '#ffffff',
                      border: 'none',
                      padding: '10px 18px',
                      borderRadius: '10px',
                      fontSize: '0.82rem',
                      fontWeight: '700',
                      cursor: isSavingProfile ? 'not-allowed' : 'pointer',
                      opacity: isSavingProfile ? 0.7 : 1,
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}
                  >
                    <Check size={15} />
                    <span>{isSavingProfile ? 'Saving & Syncing...' : 'Save Profile & Business Details'}</span>
                  </button>
                </div>
              </div>

              {/* Section 1: Personal, Family & JCI KYC Details */}
              <div style={{
                background: '#ffffff',
                borderRadius: '16px',
                border: '1px solid #e2e8f0',
                padding: '22px',
                display: 'flex',
                flexDirection: 'column',
                gap: '14px'
              }}>
                <div style={{ fontSize: '0.78rem', fontWeight: '800', color: '#005696', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  1. Personal, Family &amp; JCI Membership Details
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
                  <div>
                    <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '4px' }}>Full Name (with Jc. Prefix) *</label>
                    <input
                      type="text"
                      required
                      value={profileForm.fullName}
                      onChange={(e) => updateProfileForm({ ...profileForm, fullName: e.target.value })}
                      style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.84rem' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '4px' }}>Registered Login Email</label>
                    <input
                      type="email"
                      value={currentUser.email || ''}
                      readOnly
                      style={{ width: '100%', padding: '9px 12px', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '0.84rem', background: '#f8fafc', color: '#64748b' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '4px' }}>Mobile / Call Number</label>
                    <input
                      type="text"
                      value={profileForm.phone}
                      onChange={(e) => updateProfileForm({ ...profileForm, phone: e.target.value })}
                      placeholder="+91 98490 12345"
                      style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.84rem' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '4px' }}>Blood Group</label>
                    <select
                      value={profileForm.bloodGroup}
                      onChange={(e) => updateProfileForm({ ...profileForm, bloodGroup: e.target.value })}
                      style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.84rem' }}
                    >
                      {['O+ve', 'O-ve', 'A+ve', 'A-ve', 'B+ve', 'B-ve', 'AB+ve', 'AB-ve'].map(bg => (
                        <option key={bg} value={bg}>{bg}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '4px' }}>Date of Birth (Birthday)</label>
                    <input
                      type="date"
                      value={profileForm.birthday}
                      onChange={(e) => updateProfileForm({ ...profileForm, birthday: e.target.value })}
                      style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.84rem' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '4px' }}>Marital Status</label>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        type="button"
                        onClick={() => updateProfileForm({ ...profileForm, maritalStatus: 'UNMARRIED', anniversary: '', spouseName: '', spouseAvatar: '' })}
                        style={{
                          flex: 1,
                          padding: '9px',
                          borderRadius: '8px',
                          fontSize: '0.8rem',
                          fontWeight: '700',
                          cursor: 'pointer',
                          border: profileForm.maritalStatus === 'UNMARRIED' ? '1.5px solid #005696' : '1px solid #cbd5e1',
                          background: profileForm.maritalStatus === 'UNMARRIED' ? '#e0f2fe' : '#f8fafc',
                          color: profileForm.maritalStatus === 'UNMARRIED' ? '#005696' : '#475569'
                        }}
                      >
                        Unmarried
                      </button>
                      <button
                        type="button"
                        onClick={() => updateProfileForm({ ...profileForm, maritalStatus: 'MARRIED' })}
                        style={{
                          flex: 1,
                          padding: '9px',
                          borderRadius: '8px',
                          fontSize: '0.8rem',
                          fontWeight: '700',
                          cursor: 'pointer',
                          border: profileForm.maritalStatus === 'MARRIED' ? '1.5px solid #e11d48' : '1px solid #cbd5e1',
                          background: profileForm.maritalStatus === 'MARRIED' ? '#fff1f2' : '#f8fafc',
                          color: profileForm.maritalStatus === 'MARRIED' ? '#be123c' : '#475569'
                        }}
                      >
                        Married
                      </button>
                    </div>
                  </div>
                </div>

                {profileForm.maritalStatus === 'MARRIED' && (
                  <div style={{ background: '#fff1f2', border: '1px solid #fecdd3', borderRadius: '12px', padding: '14px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '12px', alignItems: 'center' }}>
                    <div>
                      <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#9f1239', display: 'block', marginBottom: '4px' }}>Wedding Anniversary Date</label>
                      <input
                        type="date"
                        value={profileForm.anniversary}
                        onChange={(e) => updateProfileForm({ ...profileForm, anniversary: e.target.value })}
                        style={{ width: '100%', padding: '8px 12px', border: '1px solid #fda4af', borderRadius: '8px', fontSize: '0.84rem', background: '#ffffff' }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#9f1239', display: 'block', marginBottom: '4px' }}>Spouse Name</label>
                      <input
                        type="text"
                        placeholder="e.g. Smt. K. Lakshmi"
                        value={profileForm.spouseName}
                        onChange={(e) => updateProfileForm({ ...profileForm, spouseName: e.target.value })}
                        style={{ width: '100%', padding: '8px 12px', border: '1px solid #fda4af', borderRadius: '8px', fontSize: '0.84rem', background: '#ffffff' }}
                      />
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      {profileForm.spouseAvatar && (
                        <img src={profileForm.spouseAvatar} alt="Spouse" style={{ width: '48px', height: '48px', borderRadius: '50%', objectFit: 'cover', border: '2px solid #e11d48' }} />
                      )}
                      <label style={{ background: '#ffffff', border: '1px dashed #fb7185', color: '#be123c', padding: '8px 12px', borderRadius: '8px', fontSize: '0.76rem', fontWeight: '700', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <Upload size={14} />
                        <span>{profileForm.spouseAvatar ? 'Change Spouse Photo' : 'Upload Spouse Photo'}</span>
                        <input type="file" accept="image/*" onChange={(e) => handleProfileImageUpload(e, 'spouseAvatar', 520)} style={{ display: 'none' }} />
                      </label>
                    </div>
                  </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '12px' }}>
                  <div>
                    <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '4px' }}>JCI Bio / Introduction (Shown on Your Public Page)</label>
                    <textarea
                      rows={3}
                      value={profileForm.bio}
                      onChange={(e) => updateProfileForm({ ...profileForm, bio: e.target.value })}
                      placeholder="Brief story about your entrepreneurial journey & JCI role..."
                      style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.84rem', fontFamily: 'inherit' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '4px' }}>JCI Awards &amp; Recognitions (Comma Separated)</label>
                    <input
                      type="text"
                      value={profileForm.awardsText}
                      onChange={(e) => updateProfileForm({ ...profileForm, awardsText: e.target.value })}
                      placeholder="e.g. Best Entrepreneur Award, Outstanding Jaycee 2026"
                      style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.84rem', marginBottom: '8px' }}
                    />
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: '10px', padding: '8px 12px' }}>
                      <ShieldCheck size={16} color="#0369a1" />
                      <span style={{ fontSize: '0.74rem', fontWeight: '700', color: '#0369a1', flex: 1 }}>
                        Aadhaar KYC: {profileForm.aadhaarImage ? 'Uploaded ✓' : 'Not uploaded'}
                      </span>
                      <label style={{ background: '#ffffff', border: '1px solid #38bdf8', color: '#0369a1', padding: '5px 10px', borderRadius: '6px', fontSize: '0.72rem', fontWeight: '700', cursor: 'pointer' }}>
                        {profileForm.aadhaarImage ? 'Update Aadhaar' : 'Upload Aadhaar'}
                        <input type="file" accept="image/*" onChange={(e) => handleProfileImageUpload(e, 'aadhaarImage', 960)} style={{ display: 'none' }} />
                      </label>
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 2: Business Profile Details */}
              <div style={{
                background: '#ffffff',
                borderRadius: '16px',
                border: '1px solid #e2e8f0',
                padding: '22px',
                display: 'flex',
                flexDirection: 'column',
                gap: '14px'
              }}>
                <div style={{ fontSize: '0.78rem', fontWeight: '800', color: '#005696', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  2. Business Profile &amp; Public Digital Card Info
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
                  <div>
                    <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '4px' }}>Business / Enterprise Name</label>
                    <input
                      type="text"
                      value={profileForm.businessName}
                      onChange={(e) => updateProfileForm({ ...profileForm, businessName: e.target.value })}
                      placeholder="e.g. Rajugari Ventures"
                      style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.84rem' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '4px' }}>Industry Category</label>
                    <select
                      value={profileForm.businessCategory}
                      onChange={(e) => updateProfileForm({ ...profileForm, businessCategory: e.target.value })}
                      style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.84rem' }}
                    >
                      {BUSINESS_CATEGORIES.filter(c => c !== 'All Categories').map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '4px' }}>Business WhatsApp Number (Digits with 91)</label>
                    <input
                      type="text"
                      value={profileForm.whatsapp}
                      onChange={(e) => updateProfileForm({ ...profileForm, whatsapp: e.target.value })}
                      placeholder="919849012345"
                      style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.84rem' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '4px' }}>Website / Portfolio Link</label>
                    <input
                      type="text"
                      value={profileForm.website}
                      onChange={(e) => updateProfileForm({ ...profileForm, website: e.target.value })}
                      placeholder="https://yourbusiness.com"
                      style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.84rem' }}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '4px' }}>Business Tagline / Headline</label>
                  <input
                    type="text"
                    value={profileForm.businessTagline}
                    onChange={(e) => updateProfileForm({ ...profileForm, businessTagline: e.target.value })}
                    placeholder="e.g. Transforming Enterprises in Tirupati with Digital Platforms"
                    style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.84rem' }}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px' }}>
                  <div>
                    <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '4px' }}>Business / Office Address</label>
                    <input
                      type="text"
                      value={profileForm.businessAddress}
                      onChange={(e) => updateProfileForm({ ...profileForm, businessAddress: e.target.value })}
                      placeholder="Tirupati, Andhra Pradesh"
                      style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.84rem' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '4px' }}>Jaycee Member Offer / Privilege</label>
                    <input
                      type="text"
                      value={profileForm.memberDiscount}
                      onChange={(e) => updateProfileForm({ ...profileForm, memberDiscount: e.target.value })}
                      placeholder="e.g. 15% Priority Consultation Discount for JCI Members"
                      style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.84rem' }}
                    />
                  </div>
                </div>

                {/* Business Logo & Cover Banner Uploaders */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px', marginTop: '4px' }}>
                  <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '12px 14px' }}>
                    <div style={{ fontSize: '0.74rem', fontWeight: '700', color: '#334155', marginBottom: '8px' }}>
                      Business Logo (Shown in Business of the Day &amp; Directory)
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                      {profileForm.businessLogo && (
                        <div style={{ background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '4px 8px', height: '54px', minWidth: '58px', maxWidth: '140px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <img src={profileForm.businessLogo} alt="Business Logo" style={{ width: 'auto', height: 'auto', maxWidth: '122px', maxHeight: '44px', objectFit: 'contain' }} />
                        </div>
                      )}
                      <label style={{ background: '#ffffff', border: '1.5px dashed #38bdf8', color: '#0369a1', padding: '7px 12px', borderRadius: '8px', fontSize: '0.76rem', fontWeight: '700', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <Upload size={14} />
                        <span>{profileForm.businessLogo ? 'Replace Business Logo' : 'Upload Business Logo'}</span>
                        <input type="file" accept="image/*" onChange={(e) => handleProfileImageUpload(e, 'businessLogo', 480)} style={{ display: 'none' }} />
                      </label>
                      {profileForm.businessLogo && (
                        <button type="button" onClick={() => updateProfileForm({ ...profileForm, businessLogo: '' })} style={{ background: '#fee2e2', color: '#dc2626', border: 'none', borderRadius: '6px', padding: '5px 9px', fontSize: '0.72rem', fontWeight: '700', cursor: 'pointer' }}>
                          Remove
                        </button>
                      )}
                    </div>
                  </div>

                  <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '12px 14px' }}>
                    <div style={{ fontSize: '0.74rem', fontWeight: '700', color: '#334155', marginBottom: '8px' }}>
                      Business Cover Banner (Shown on Directory Card &amp; Your Storefront)
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                      {profileForm.businessBanner && (
                        <img src={profileForm.businessBanner} alt="Business Banner" style={{ width: '96px', height: '54px', borderRadius: '10px', objectFit: 'cover', border: '1px solid #cbd5e1', background: '#ffffff' }} />
                      )}
                      <label style={{ background: '#ffffff', border: '1.5px dashed #38bdf8', color: '#0369a1', padding: '7px 12px', borderRadius: '8px', fontSize: '0.76rem', fontWeight: '700', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <Upload size={14} />
                        <span>{profileForm.businessBanner ? 'Replace Banner' : 'Upload Cover Banner'}</span>
                        <input type="file" accept="image/*" onChange={(e) => handleProfileImageUpload(e, 'businessBanner', 1100)} style={{ display: 'none' }} />
                      </label>
                      {profileForm.businessBanner && (
                        <button type="button" onClick={() => updateProfileForm({ ...profileForm, businessBanner: '' })} style={{ background: '#fee2e2', color: '#dc2626', border: 'none', borderRadius: '6px', padding: '5px 9px', fontSize: '0.72rem', fontWeight: '700', cursor: 'pointer' }}>
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Social Media Handles Editor */}
                <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '14px', marginTop: '4px' }}>
                  <div style={{ fontSize: '0.78rem', fontWeight: '800', color: '#0b1f44', marginBottom: '4px' }}>
                    Social Media Handles (Shown on Showcase Page &amp; Business Directory)
                  </div>
                  <div style={{ fontSize: '0.72rem', color: '#64748b', marginBottom: '12px' }}>
                    Enter full URLs or just your @username for Instagram, Facebook, LinkedIn, YouTube, or X.
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '10px' }}>
                    {MEMBER_SOCIAL_PLATFORMS.map((platform) => (
                      <div key={platform.id}>
                        <label style={{ fontSize: '0.72rem', fontWeight: '700', color: '#475569', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                          <span style={{ color: platform.lightColor, display: 'inline-flex' }}>{platform.icon(13)}</span>
                          <span>{platform.label}</span>
                        </label>
                        <input
                          type="text"
                          value={profileForm.socialLinks?.[platform.id] || ''}
                          onChange={(e) =>
                            updateProfileForm((prev) => ({
                              ...prev,
                              socialLinks: {
                                ...(prev.socialLinks || {}),
                                [platform.id]: e.target.value
                              }
                            }))
                          }
                          placeholder={platform.placeholder}
                          style={{ width: '100%', padding: '8px 11px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.82rem', background: '#ffffff' }}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Section 3: Business Documents & Extra Resources */}
              <div style={{
                background: '#ffffff',
                borderRadius: '16px',
                border: '1px solid #e2e8f0',
                padding: '22px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px'
              }}>
                <div style={{ fontSize: '0.78rem', fontWeight: '800', color: '#005696', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  3. Additional Resources &amp; Business Documents ({(profileForm.documents || []).length})
                </div>

                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
                  <input
                    type="text"
                    placeholder="Document Title (e.g. GST Certificate / Brochure)"
                    value={newResourceDoc.title}
                    onChange={(e) => setNewResourceDoc({ ...newResourceDoc, title: e.target.value })}
                    style={{ flex: '1 1 220px', padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.82rem' }}
                  />
                  <select
                    value={newResourceDoc.category}
                    onChange={(e) => setNewResourceDoc({ ...newResourceDoc, category: e.target.value })}
                    style={{ padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.82rem' }}
                  >
                    <option value="Business Brochure / Profile">Business Brochure / Profile</option>
                    <option value="Registration / GST / Trade License">Registration / GST / Trade License</option>
                    <option value="Award / Certificate">Award / Certificate</option>
                    <option value="Other Resource">Other Resource</option>
                  </select>
                  <label style={{ background: '#eff6ff', color: '#0369a1', border: '1px dashed #38bdf8', padding: '8px 14px', borderRadius: '8px', fontSize: '0.8rem', fontWeight: '700', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <Upload size={14} />
                    <span>Upload Image / Doc</span>
                    <input type="file" accept="image/*" onChange={handleUploadProfileResourceDoc} style={{ display: 'none' }} />
                  </label>
                </div>

                {(profileForm.documents || []).length > 0 && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: '12px', marginTop: '6px' }}>
                    {(profileForm.documents || []).map((doc) => (
                      <div key={doc.id} style={{ border: '1px solid #e2e8f0', borderRadius: '10px', padding: '10px', background: '#f8fafc' }}>
                        {doc.image && (
                          <img src={doc.image} alt={doc.title} style={{ width: '100%', height: '110px', objectFit: 'cover', borderRadius: '8px', marginBottom: '8px' }} />
                        )}
                        <div style={{ fontWeight: '700', fontSize: '0.8rem', color: '#0f172a' }}>{doc.title}</div>
                        <div style={{ fontSize: '0.7rem', color: '#64748b', marginBottom: '6px' }}>{doc.category}</div>
                        <button
                          type="button"
                          onClick={() => updateProfileForm((prev) => ({ ...prev, documents: prev.documents.filter((d) => d.id !== doc.id) }))}
                          style={{ background: '#fee2e2', color: '#dc2626', border: 'none', padding: '4px 10px', borderRadius: '6px', fontSize: '0.72rem', fontWeight: '700', cursor: 'pointer' }}
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="submit"
                  disabled={isSavingProfile}
                  style={{
                    background: '#005696',
                    color: '#ffffff',
                    border: 'none',
                    padding: '12px 24px',
                    borderRadius: '12px',
                    fontSize: '0.88rem',
                    fontWeight: '800',
                    cursor: isSavingProfile ? 'not-allowed' : 'pointer',
                    opacity: isSavingProfile ? 0.7 : 1
                  }}
                >
                  {isSavingProfile ? 'Saving & Syncing...' : 'Save All Profile & Business Changes'}
                </button>
              </div>
            </form>
          )}

          {/* ===================================================================
              VIEW 2: PRODUCTS & SERVICES CATALOG (MY CATALOG + ADMIN ALL-MEMBERS VIEW)
             =================================================================== */}
          {activeTab === 'catalog' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {canManageChapter && (
                <div
                  style={{
                    background: '#ffffff',
                    borderRadius: '14px',
                    border: '1px solid #e2e8f0',
                    padding: '10px 14px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '10px'
                  }}
                >
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => setCatalogViewMode('mine')}
                      style={{
                        background: catalogViewMode === 'mine' ? '#005696' : '#f1f5f9',
                        color: catalogViewMode === 'mine' ? '#ffffff' : '#334155',
                        border: 'none',
                        padding: '8px 14px',
                        borderRadius: '9px',
                        fontSize: '0.8rem',
                        fontWeight: '700',
                        cursor: 'pointer'
                      }}
                    >
                      My Products &amp; Services ({userProducts.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setCatalogViewMode('all')}
                      style={{
                        background: catalogViewMode === 'all' ? '#005696' : '#f1f5f9',
                        color: catalogViewMode === 'all' ? '#ffffff' : '#334155',
                        border: 'none',
                        padding: '8px 14px',
                        borderRadius: '9px',
                        fontSize: '0.8rem',
                        fontWeight: '700',
                        cursor: 'pointer'
                      }}
                    >
                      All Chapter Products &amp; Services ({totalChapterProductsCount})
                    </button>
                  </div>
                  <span style={{ fontSize: '0.74rem', color: '#64748b', fontWeight: '600' }}>
                    Admin Oversight: Every member’s created products &amp; services appear live in All Chapter Products.
                  </span>
                </div>
              )}

              {canManageChapter && catalogViewMode === 'all' ? (
                <AdminProductsCatalogPanel
                  members={chapterMembersList}
                  onOpenAddForMember={(memberId) => openAddProductModal(memberId)}
                  onEditMemberProduct={(memberId, prod, idx) => openEditProductModal(prod, idx, memberId)}
                  onDeleteMemberProduct={(memberId, idx, prodName) => handleDeleteProduct(idx, memberId, prodName)}
                  onToggleFeaturedMemberProduct={handleToggleFeaturedMemberProduct}
                  onVisitUrl={(hashUrl) => {
                    window.location.hash = hashUrl;
                    if (onExitToWebsite) onExitToWebsite();
                  }}
                />
              ) : (
                <>
              <div style={{
                background: '#ffffff',
                borderRadius: '16px',
                border: '1px solid #e2e8f0',
                padding: '24px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                flexWrap: 'wrap',
                gap: '16px',
                boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
              }}>
                <div>
                  <span style={{
                    background: '#e0f2fe',
                    color: '#0284c7',
                    fontSize: '0.72rem',
                    fontWeight: '800',
                    padding: '3px 10px',
                    borderRadius: '12px'
                  }}>
                    {currentUser.businessCategory || 'Member Business'}
                  </span>
                  <h2 style={{ fontSize: '1.4rem', fontWeight: '800', color: '#0f172a', margin: '8px 0 4px 0' }}>
                    {currentUser.businessName || currentUser.fullName}
                  </h2>
                  <p style={{ fontSize: '0.84rem', color: '#64748b', margin: '0 0 8px 0' }}>
                    {currentUser.businessTagline || 'Add your products and services below — they appear on your public member page and the Admin directory.'}
                  </p>
                  <div style={{ fontSize: '0.8rem', color: '#005696' }}>
                    📍 {currentUser.businessAddress || 'Tirupati, AP'}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <button
                    onClick={() => {
                      window.location.hash = `#profile/${encodeURIComponent(currentUser.id)}`;
                      if (onExitToWebsite) onExitToWebsite();
                    }}
                    style={{
                      background: '#f1f5f9',
                      color: '#005696',
                      border: '1px solid #cbd5e1',
                      padding: '9px 14px',
                      borderRadius: '8px',
                      fontSize: '0.82rem',
                      fontWeight: '700',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}
                  >
                    <ExternalLink size={15} />
                    <span>Member Website</span>
                  </button>
                  <button
                    onClick={() => {
                      window.location.hash = `#profile/${encodeURIComponent(currentUser.id)}/products`;
                      if (onExitToWebsite) onExitToWebsite();
                    }}
                    style={{
                      background: '#eff6ff',
                      color: '#0369a1',
                      border: '1px solid #bae6fd',
                      padding: '9px 14px',
                      borderRadius: '8px',
                      fontSize: '0.82rem',
                      fontWeight: '700',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}
                  >
                    <Package size={15} />
                    <span>All Products Page</span>
                  </button>
                  <button
                    onClick={() => openAddProductModal(currentUser.id)}
                    style={{
                      background: '#005696',
                      color: '#ffffff',
                      border: 'none',
                      padding: '9px 16px',
                      borderRadius: '8px',
                      fontSize: '0.82rem',
                      fontWeight: '700',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}
                  >
                    <PlusCircle size={16} />
                    <span>Add Product / Service</span>
                  </button>
                </div>
              </div>

              {/* Offer Banner */}
              <div style={{
                background: 'linear-gradient(90deg, #eff6ff 0%, #e0f2fe 100%)',
                border: '1px solid #bae6fd',
                borderRadius: '12px',
                padding: '16px 20px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: '800', color: '#0369a1', textTransform: 'uppercase' }}>
                    SPECIAL JAYCEE PRIVILEGE OFFER
                  </div>
                  <div style={{ fontSize: '0.96rem', fontWeight: '700', color: '#005696' }}>
                    {currentUser.memberDiscount || 'Set your Jaycee member offer in My Profile & Business'}
                  </div>
                </div>
                <span style={{
                  background: '#10b981',
                  color: '#ffffff',
                  padding: '4px 10px',
                  borderRadius: '20px',
                  fontSize: '0.72rem',
                  fontWeight: '700'
                }}>
                  Active on Directory
                </span>
              </div>

              {/* Products Approval Workflow Banner */}
              {!canManageChapter && (
                <div style={{
                  background: '#fffbeb',
                  border: '1px solid #fcd34d',
                  borderRadius: '12px',
                  padding: '12px 16px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  fontSize: '0.82rem',
                  color: '#92400e',
                  fontWeight: '600'
                }}>
                  <Clock size={17} color="#d97706" style={{ flexShrink: 0 }} />
                  <span>
                    New products/services and any edits are sent to the <strong>Admin Panel for approval</strong> before they go live on your public storefront and catalog.
                  </span>
                </div>
              )}

              {/* Catalog Status KPI Strip */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '12px' }}>
                <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '14px 16px' }}>
                  <div style={{ fontSize: '0.7rem', fontWeight: '700', color: '#64748b', textTransform: 'uppercase' }}>Total Offerings</div>
                  <div style={{ fontSize: '1.35rem', fontWeight: '800', color: '#0f172a', marginTop: '2px' }}>{userProducts.length}</div>
                </div>
                <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '12px', padding: '14px 16px' }}>
                  <div style={{ fontSize: '0.7rem', fontWeight: '700', color: '#047857', textTransform: 'uppercase' }}>Live / Approved</div>
                  <div style={{ fontSize: '1.35rem', fontWeight: '800', color: '#065f46', marginTop: '2px' }}>
                    {userProducts.filter(p => getProductApprovalStatus(p) === 'APPROVED').length}
                  </div>
                </div>
                <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '12px', padding: '14px 16px' }}>
                  <div style={{ fontSize: '0.7rem', fontWeight: '700', color: '#b45309', textTransform: 'uppercase' }}>Pending Approval</div>
                  <div style={{ fontSize: '1.35rem', fontWeight: '800', color: '#92400e', marginTop: '2px' }}>
                    {userProducts.filter(p => getProductApprovalStatus(p) === 'PENDING_APPROVAL').length}
                  </div>
                </div>
                <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '12px', padding: '14px 16px' }}>
                  <div style={{ fontSize: '0.7rem', fontWeight: '700', color: '#b91c1c', textTransform: 'uppercase' }}>Needs Changes</div>
                  <div style={{ fontSize: '1.35rem', fontWeight: '800', color: '#991b1b', marginTop: '2px' }}>
                    {userProducts.filter(p => getProductApprovalStatus(p) === 'REJECTED').length}
                  </div>
                </div>
              </div>

              {/* Products Grid */}
              <div style={{
                background: '#ffffff',
                borderRadius: '16px',
                border: '1px solid #e2e8f0',
                padding: '24px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
                  <h3 style={{ fontSize: '1.05rem', fontWeight: '700', color: '#0f172a', margin: 0 }}>
                    Catalog Items ({userProducts.length})
                  </h3>
                  <button
                    type="button"
                    onClick={openAddProductModal}
                    style={{
                      background: '#eff6ff',
                      border: '1px solid #bfdbfe',
                      color: '#005696',
                      padding: '6px 12px',
                      borderRadius: '8px',
                      fontSize: '0.78rem',
                      fontWeight: '700',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px'
                    }}
                  >
                    <PlusCircle size={14} />
                    <span>Add New Offering</span>
                  </button>
                </div>

                {userProducts.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '36px 20px', border: '1.5px dashed #cbd5e1', borderRadius: '14px', background: '#f8fafc' }}>
                    <Package size={36} color="#94a3b8" style={{ margin: '0 auto 10px' }} />
                    <div style={{ fontWeight: '800', color: '#0f172a', marginBottom: '4px' }}>No products or services added yet</div>
                    <div style={{ fontSize: '0.82rem', color: '#64748b', marginBottom: '14px' }}>
                      Add your offerings here and they will be sent to the Admin Panel for approval before going live.
                    </div>
                    <button
                      type="button"
                      onClick={() => openAddProductModal(currentUser.id)}
                      style={{ background: '#005696', color: '#ffffff', border: 'none', padding: '9px 18px', borderRadius: '8px', fontSize: '0.82rem', fontWeight: '700', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                    >
                      <PlusCircle size={15} />
                      <span>Add Your First Product / Service</span>
                    </button>
                  </div>
                ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
                  {userProducts.map((rawProd, idx) => {
                    const slug = rawProd.slug || slugifyProductName(rawProd.name, idx);
                    const isEnquiryMode = rawProd.displayMode === 'ENQUIRY' || (!rawProd.displayMode && !rawProd.price);
                    const isFeatured = rawProd.featured !== false;
                    const approvalStatus = getProductApprovalStatus(rawProd);
                    const isLive = approvalStatus === 'APPROVED';
                    const isPending = approvalStatus === 'PENDING_APPROVAL';
                    const isRejected = approvalStatus === 'REJECTED';
                    return (
                      <div
                        key={rawProd.id || `${slug}-${idx}`}
                        style={{
                          background: '#f8fafc',
                          border: isPending ? '1.5px solid #fbbf24' : isRejected ? '1.5px solid #f87171' : '1px solid #e2e8f0',
                          borderRadius: '14px',
                          padding: '16px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '10px'
                        }}
                      >
                        {rawProd.image && (
                          <img
                            src={rawProd.image}
                            alt={rawProd.name}
                            style={{ width: '100%', height: '130px', objectFit: 'cover', borderRadius: '10px', border: '1px solid #e2e8f0' }}
                          />
                        )}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                            <span style={{
                              background: isLive ? '#dcfce7' : isPending ? '#fef3c7' : '#fee2e2',
                              color: isLive ? '#166534' : isPending ? '#92400e' : '#b91c1c',
                              border: isLive ? '1px solid #86efac' : isPending ? '1px solid #fcd34d' : '1px solid #fca5a5',
                              padding: '3px 8px',
                              borderRadius: '999px',
                              fontSize: '0.67rem',
                              fontWeight: '800'
                            }}>
                              {isLive ? '✓ LIVE' : isPending ? '⏳ PENDING APPROVAL' : '✗ REJECTED'}
                            </span>
                            <span style={{
                              background: isEnquiryMode ? '#fef3c7' : '#e0f2fe',
                              color: isEnquiryMode ? '#92400e' : '#0369a1',
                              padding: '3px 8px',
                              borderRadius: '999px',
                              fontSize: '0.67rem',
                              fontWeight: '800'
                            }}>
                              {isEnquiryMode ? 'ENQUIRY CTA' : 'SHOWING PRICE'}
                            </span>
                            <span style={{
                              background: isFeatured ? '#dbeafe' : '#e2e8f0',
                              color: isFeatured ? '#1d4ed8' : '#475569',
                              padding: '3px 8px',
                              borderRadius: '999px',
                              fontSize: '0.67rem',
                              fontWeight: '700'
                            }}>
                              {isFeatured ? 'Featured' : 'Catalog Only'}
                            </span>
                          </div>
                          <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
                            <button
                              onClick={() => openEditProductModal(rawProd, idx, currentUser.id)}
                              title={isRejected ? 'Edit & resubmit for approval' : 'Edit product'}
                              style={{ background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '6px', padding: '4px 7px', color: '#005696', cursor: 'pointer' }}
                            >
                              <Edit3 size={14} />
                            </button>
                            <button
                              onClick={() => handleDeleteProduct(idx)}
                              title="Delete product"
                              style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '6px', padding: '4px 7px', color: '#ef4444', cursor: 'pointer' }}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>

                        <h4 style={{ fontSize: '0.98rem', fontWeight: '700', color: '#0f172a', margin: 0 }}>
                          {rawProd.name}
                        </h4>

                        <div style={{ fontSize: '0.88rem', fontWeight: '800', color: isEnquiryMode ? '#b45309' : '#005696' }}>
                          {isEnquiryMode ? 'Request Custom Quote / Enquiry Button' : (rawProd.price || 'Price not set')}
                        </div>

                        <p style={{ fontSize: '0.8rem', color: '#64748b', margin: 0, lineHeight: '1.45', flex: 1 }}>
                          {rawProd.desc}
                        </p>

                        {isRejected && (
                          <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '8px', padding: '8px 10px', fontSize: '0.75rem', color: '#991b1b' }}>
                            <strong>Admin feedback:</strong> {rawProd.rejectionReason || 'Please review details and resubmit for approval.'}
                          </div>
                        )}

                        {isPending && (
                          <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '8px', padding: '7px 10px', fontSize: '0.74rem', color: '#92400e' }}>
                            Hidden from public site until approved by Chapter Admin.
                          </div>
                        )}

                        {isLive ? (
                          <button
                            type="button"
                            onClick={() => {
                              window.location.hash = `#profile/${encodeURIComponent(currentUser.id)}/products/${encodeURIComponent(slug)}`;
                              if (onExitToWebsite) onExitToWebsite();
                            }}
                            style={{
                              marginTop: '4px',
                              background: '#ffffff',
                              border: '1px solid #cbd5e1',
                              color: '#005696',
                              padding: '7px 12px',
                              borderRadius: '8px',
                              fontSize: '0.78rem',
                              fontWeight: '700',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: '6px'
                            }}
                          >
                            <ExternalLink size={13} />
                            <span>Open Live Product Page</span>
                          </button>
                        ) : isRejected ? (
                          <button
                            type="button"
                            onClick={() => openEditProductModal(rawProd, idx)}
                            style={{
                              marginTop: '4px',
                              background: '#005696',
                              border: 'none',
                              color: '#ffffff',
                              padding: '7px 12px',
                              borderRadius: '8px',
                              fontSize: '0.78rem',
                              fontWeight: '700',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: '6px'
                            }}
                          >
                            <Edit3 size={13} />
                            <span>Edit &amp; Resubmit for Approval</span>
                          </button>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
                )}
              </div>
                </>
              )}
            </div>
          )}

          {/* ===================================================================
              VIEW 3: DIGITAL VISITING CARD & QR HUB
             =================================================================== */}
          {activeTab === 'vcard' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.2fr) minmax(0, 1fr)', gap: '24px' }} className="vcard-layout-grid">
              {/* Left Column: Live Card */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {/* Theme Selector */}
                <div style={{
                  background: '#ffffff',
                  padding: '16px 20px',
                  borderRadius: '14px',
                  border: '1px solid #e2e8f0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '10px'
                }}>
                  <span style={{ fontSize: '0.84rem', fontWeight: '700', color: '#0f172a' }}>
                    Card Theme Template:
                  </span>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    {CARD_THEMES.map(theme => (
                      <button
                        key={theme.id}
                        onClick={() => setCardThemeId(theme.id)}
                        style={{
                          background: theme.bg,
                          color: theme.id === 'minimal-slate' ? '#005696' : '#ffffff',
                          border: cardThemeId === theme.id ? '2px solid #005696' : '1px solid #cbd5e1',
                          padding: '6px 12px',
                          borderRadius: '8px',
                          fontSize: '0.74rem',
                          fontWeight: '700',
                          cursor: 'pointer'
                        }}
                      >
                        {theme.name.split(' ')[0]}
                      </button>
                    ))}
                  </div>
                </div>

                {/* The Physical Card Render */}
                <div style={{
                  background: currentTheme.bg,
                  border: `2px solid ${currentTheme.border}`,
                  borderRadius: '24px',
                  padding: '30px 24px',
                  color: currentTheme.textPrimary,
                  boxShadow: '0 20px 35px -10px rgba(0, 86, 150, 0.25)',
                  position: 'relative',
                  overflow: 'hidden'
                }}>
                  {/* Top Bar */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <JciLogo height={36} />
                      <div>
                        <div style={{ fontSize: '0.76rem', fontWeight: '800', letterSpacing: '0.05em', color: currentTheme.accent, textTransform: 'uppercase' }}>
                          JCI Tirupati Innovations
                        </div>
                        <div style={{ fontSize: '0.68rem', color: currentTheme.textSecondary }}>
                          Zone XXVI (26) • JCI India
                        </div>
                      </div>
                    </div>

                    <span style={{
                      background: currentTheme.badgeBg,
                      color: currentTheme.badgeColor,
                      fontSize: '0.7rem',
                      fontWeight: '800',
                      padding: '3px 8px',
                      borderRadius: '20px'
                    }}>
                      {currentUser.membershipId}
                    </span>
                  </div>

                  {/* Member Bio */}
                  <div style={{ display: 'flex', gap: '16px', alignItems: 'center', marginBottom: '18px' }}>
                    <img 
                      src={currentUser.avatar} 
                      alt={currentUser.fullName}
                      style={{
                        width: '68px',
                        height: '68px',
                        borderRadius: '50%',
                        objectFit: 'cover',
                        border: `2px solid ${currentTheme.accent}`
                      }}
                    />
                    <div>
                      <h3 style={{ fontSize: '1.25rem', fontWeight: '800', margin: '0 0 2px 0', color: currentTheme.textPrimary }}>
                        {currentUser.fullName}
                      </h3>
                      <div style={{ fontSize: '0.84rem', fontWeight: '600', color: currentTheme.accent }}>
                        {currentUser.designation}
                      </div>
                      <div style={{ fontSize: '0.72rem', color: currentTheme.textSecondary, marginTop: '2px' }}>
                        Blood Group: <strong>{currentUser.bloodGroup}</strong>
                      </div>
                    </div>
                  </div>

                  {/* Enterprise */}
                  <div style={{
                    background: 'rgba(0, 0, 0, 0.2)',
                    borderRadius: '12px',
                    padding: '12px 14px',
                    marginBottom: '16px'
                  }}>
                    <div style={{ fontSize: '0.92rem', fontWeight: '700', color: currentTheme.textPrimary }}>
                      {currentUser.businessName}
                    </div>
                    <div style={{ fontSize: '0.76rem', color: currentTheme.textSecondary, lineHeight: '1.3' }}>
                      {currentUser.businessTagline}
                    </div>
                  </div>

                  {/* Actions Grid */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px', marginBottom: '16px' }}>
                    <a href={`tel:${currentUser.phone}`} style={{ background: 'rgba(255,255,255,0.1)', borderRadius: '8px', padding: '8px 2px', textAlign: 'center', color: currentTheme.textPrimary, textDecoration: 'none', fontSize: '0.72rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                      <Phone size={15} color={currentTheme.accent} />
                      <span>Call</span>
                    </a>
                    <a href={`https://wa.me/${currentUser.whatsapp}`} target="_blank" rel="noreferrer" style={{ background: 'rgba(34, 197, 94, 0.2)', borderRadius: '8px', padding: '8px 2px', textAlign: 'center', color: '#86efac', textDecoration: 'none', fontSize: '0.72rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                      <Share2 size={15} />
                      <span>WhatsApp</span>
                    </a>
                    <a href={`mailto:${currentUser.email}`} style={{ background: 'rgba(255,255,255,0.1)', borderRadius: '8px', padding: '8px 2px', textAlign: 'center', color: currentTheme.textPrimary, textDecoration: 'none', fontSize: '0.72rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                      <Mail size={15} color={currentTheme.accent} />
                      <span>Email</span>
                    </a>
                    <a href={currentUser.website} target="_blank" rel="noreferrer" style={{ background: 'rgba(255,255,255,0.1)', borderRadius: '8px', padding: '8px 2px', textAlign: 'center', color: currentTheme.textPrimary, textDecoration: 'none', fontSize: '0.72rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                      <Globe size={15} color={currentTheme.accent} />
                      <span>Website</span>
                    </a>
                  </div>

                  {/* Footer vCard Download */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '12px', borderTop: '1px solid rgba(255,255,255,0.15)' }}>
                    <div style={{ fontSize: '0.7rem', color: currentTheme.textSecondary }}>
                      Scan QR to save contact instantly
                    </div>
                    <button
                      onClick={handleDownloadVcf}
                      style={{
                        background: currentTheme.accent,
                        color: currentTheme.id === 'executive-gold' ? '#000000' : '#ffffff',
                        border: 'none',
                        padding: '8px 14px',
                        borderRadius: '8px',
                        fontSize: '0.78rem',
                        fontWeight: '700',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px'
                      }}
                    >
                      <Download size={14} />
                      <span>Save Contact (.vcf)</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Right Column: QR Code & Tenant Box */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                {/* Standalone Dynamic QR */}
                <div style={{
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '16px',
                  padding: '24px',
                  textAlign: 'center',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
                }}>
                  <h4 style={{ fontSize: '1rem', fontWeight: '700', color: '#0f172a', margin: '0 0 12px 0' }}>
                    Member Contactless QR Code
                  </h4>

                  <div style={{
                    padding: '12px',
                    background: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '16px',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
                    marginBottom: '16px'
                  }}>
                    <img src={qrCodeUrl} alt="Dynamic QR" style={{ width: '180px', height: '180px', display: 'block' }} />
                  </div>

                  <div style={{ display: 'flex', gap: '8px', width: '100%', maxWidth: '280px' }}>
                    <button
                      onClick={handleCopyProfileLink}
                      style={{
                        flex: 1,
                        background: '#f1f5f9',
                        color: '#0f172a',
                        border: '1px solid #cbd5e1',
                        padding: '8px',
                        borderRadius: '8px',
                        fontSize: '0.78rem',
                        fontWeight: '600',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '5px'
                      }}
                    >
                      <Copy size={14} />
                      <span>{copiedLink ? 'Copied!' : 'Copy Link'}</span>
                    </button>
                    <a
                      href={qrCodeUrl}
                      download={`${currentUser.fullName}_QR.png`}
                      target="_blank"
                      rel="noreferrer"
                      style={{
                        flex: 1,
                        background: '#005696',
                        color: '#ffffff',
                        textDecoration: 'none',
                        padding: '8px',
                        borderRadius: '8px',
                        fontSize: '0.78rem',
                        fontWeight: '700',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '5px'
                      }}
                    >
                      <Download size={14} />
                      <span>Save QR</span>
                    </a>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowExchangeQrModal(true)}
                    style={{
                      marginTop: '10px',
                      width: '100%',
                      maxWidth: '280px',
                      background: 'linear-gradient(90deg, #0097d8 0%, #0f766e 100%)',
                      color: '#ffffff',
                      border: 'none',
                      padding: '10px 14px',
                      borderRadius: '10px',
                      fontSize: '0.8rem',
                      fontWeight: '700',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '7px'
                    }}
                  >
                    <QrCode size={15} />
                    <span>Event Contact Exchange QR</span>
                  </button>

                  <button
                    onClick={() => {
                      window.location.hash = `#profile/${currentUser.id}`;
                      if (onExitToWebsite) onExitToWebsite();
                    }}
                    style={{
                      width: '100%',
                      maxWidth: '280px',
                      marginTop: '10px',
                      background: '#e0f2fe',
                      color: '#0369a1',
                      border: '1px solid #bae6fd',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      fontSize: '0.78rem',
                      fontWeight: '700',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px'
                    }}
                  >
                    <ExternalLink size={14} />
                    <span>Open Public Profile & Business Page</span>
                  </button>
                </div>

                {/* Letstrack Multi-Tenant Suite */}
                <div style={{
                  background: '#ffffff',
                  border: '1px solid #fed7aa',
                  borderRadius: '16px',
                  padding: '20px',
                  boxShadow: '0 2px 8px rgba(249, 115, 22, 0.06)'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Zap size={18} color="#ea580c" />
                      <span style={{ fontSize: '0.92rem', fontWeight: '800', color: '#c2410c' }}>
                        Letstrack Tenant Suite
                      </span>
                    </div>
                    <span style={{ background: '#ffedd5', color: '#c2410c', fontSize: '0.68rem', fontWeight: '800', padding: '2px 8px', borderRadius: '10px' }}>
                      Paid Tier
                    </span>
                  </div>

                  <p style={{ fontSize: '0.78rem', color: '#64748b', lineHeight: '1.4', margin: '0 0 12px 0' }}>
                    Create dedicated enterprise tenant portals with live GPS fleet tracking, employee digital ID cards, and lead dispatch.
                  </p>

                  <div style={{
                    background: '#fff7ed',
                    padding: '12px',
                    borderRadius: '10px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}>
                    <div>
                      <div style={{ fontSize: '0.82rem', fontWeight: '700', color: '#9a3412' }}>
                        Status: {tenantActive ? 'Active (Enterprise)' : 'Inactive'}
                      </div>
                      <div style={{ fontSize: '0.72rem', color: '#c2410c' }}>
                        {String(currentUser?.businessName || 'enterprise').toLowerCase().replace(/[^a-z0-9]/g, '')}.letstrack.org
                      </div>
                    </div>

                    <button
                      onClick={() => setTenantActive(!tenantActive)}
                      style={{
                        background: tenantActive ? '#10b981' : '#ea580c',
                        color: '#ffffff',
                        border: 'none',
                        padding: '6px 12px',
                        borderRadius: '6px',
                        fontSize: '0.74rem',
                        fontWeight: '700',
                        cursor: 'pointer'
                      }}
                    >
                      {tenantActive ? '✓ Active' : 'Provision'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ===================================================================
              VIEW 3B: CARD SCANNER & RECIPROCAL CONTACT EXCHANGE ROLODEX
             =================================================================== */}
          {activeTab === 'cards' && (
            <CardScannerTab
              currentUser={currentUser}
              canManageChapter={canManageChapter}
              contacts={contactsList}
              onContactsChange={(nextContacts) => setContactsList(nextContacts)}
              onOpenExchangeQr={() => setShowExchangeQrModal(true)}
              onLeadCreated={(lead) => {
                if (lead) setLeadsList((prev) => [lead, ...prev.filter((l) => l.id !== lead.id)]);
              }}
              showToast={showToast}
            />
          )}

          {/* ===================================================================
              VIEW 4: FLYER STUDIO (CELEBRATIONS)
             =================================================================== */}
          {activeTab === 'flyers' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1.2fr)', gap: '24px' }} className="flyer-layout-grid">
              {/* Controls */}
              <div style={{
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '16px',
                padding: '24px',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
                boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
              }}>
                <h3 style={{ fontSize: '1.1rem', fontWeight: '800', color: '#0f172a', margin: 0 }}>
                  Automated Flyer Settings
                </h3>

                <div>
                  <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#64748b', display: 'block', marginBottom: '6px' }}>OCCASION</label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    <button
                      onClick={() => {
                        setFlyerType('BIRTHDAY');
                        setFlyerCustomWish('May this year bring immense leadership, prosperity, happiness, and greater heights in all your entrepreneurial endeavors!');
                      }}
                      style={{
                        background: flyerType === 'BIRTHDAY' ? '#be185d' : '#f8fafc',
                        color: flyerType === 'BIRTHDAY' ? '#ffffff' : '#334155',
                        border: '1px solid ' + (flyerType === 'BIRTHDAY' ? '#be185d' : '#cbd5e1'),
                        padding: '8px',
                        borderRadius: '8px',
                        fontSize: '0.8rem',
                        fontWeight: '700',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px'
                      }}
                    >
                      <Cake size={15} />
                      <span>Birthday</span>
                    </button>
                    <button
                      onClick={() => {
                        setFlyerType('ANNIVERSARY');
                        setFlyerCustomWish('Wishing the wonderful couple a lifetime of togetherness, endless joy, and enduring companionship!');
                      }}
                      style={{
                        background: flyerType === 'ANNIVERSARY' ? '#be185d' : '#f8fafc',
                        color: flyerType === 'ANNIVERSARY' ? '#ffffff' : '#334155',
                        border: '1px solid ' + (flyerType === 'ANNIVERSARY' ? '#be185d' : '#cbd5e1'),
                        padding: '8px',
                        borderRadius: '8px',
                        fontSize: '0.8rem',
                        fontWeight: '700',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px'
                      }}
                    >
                      <Heart size={15} />
                      <span>Anniversary</span>
                    </button>
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#64748b', display: 'block', marginBottom: '4px' }}>MEMBER NAME</label>
                  <input
                    type="text"
                    value={flyerMemberName}
                    onChange={(e) => setFlyerMemberName(e.target.value)}
                    style={{ width: '100%', background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 12px', fontSize: '0.84rem' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#64748b', display: 'block', marginBottom: '4px' }}>PORTFOLIO / DESIGNATION</label>
                  <input
                    type="text"
                    value={flyerDesignation}
                    onChange={(e) => setFlyerDesignation(e.target.value)}
                    style={{ width: '100%', background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 12px', fontSize: '0.84rem' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#64748b', display: 'block', marginBottom: '4px' }}>CUSTOM BLESSINGS / GREETING</label>
                  <textarea
                    rows={3}
                    value={flyerCustomWish}
                    onChange={(e) => setFlyerCustomWish(e.target.value)}
                    style={{ width: '100%', background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 12px', fontSize: '0.8rem', resize: 'none' }}
                  />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: 'auto' }}>
                  <button
                    onClick={handlePublishFlyer}
                    style={{
                      background: 'linear-gradient(135deg, #005696, #0284c7)',
                      color: '#ffffff',
                      border: 'none',
                      padding: '10px',
                      borderRadius: '8px',
                      fontSize: '0.84rem',
                      fontWeight: '700',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px'
                    }}
                  >
                    <Globe size={16} />
                    <span>Publish to Website Banner</span>
                  </button>

                  <button
                    onClick={() => {
                      window.print();
                    }}
                    style={{
                      background: '#f1f5f9',
                      color: '#0f172a',
                      border: '1px solid #cbd5e1',
                      padding: '9px',
                      borderRadius: '8px',
                      fontSize: '0.84rem',
                      fontWeight: '700',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px'
                    }}
                  >
                    <Download size={16} />
                    <span>Print / Save HD Flyer</span>
                  </button>

                  <button
                    onClick={() => {
                      const text = encodeURIComponent(`🎉 JCI Tirupati Innovations wishes ${flyerMemberName} a very Happy ${flyerType}! 🎂💐\n\n"${flyerCustomWish}"`);
                      window.open(`https://api.whatsapp.com/send?text=${text}`, '_blank');
                    }}
                    style={{
                      background: '#22c55e',
                      color: '#ffffff',
                      border: 'none',
                      padding: '10px',
                      borderRadius: '8px',
                      fontSize: '0.84rem',
                      fontWeight: '700',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px'
                    }}
                  >
                    <Share2 size={16} />
                    <span>Share on WhatsApp</span>
                  </button>
                </div>
              </div>

              {/* Live Canvas Flyer Render */}
              <div style={{
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '16px',
                padding: '24px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <div style={{
                  width: '100%',
                  maxWidth: '380px',
                  aspectRatio: '4 / 5',
                  background: 'linear-gradient(135deg, #003e6d 0%, #005696 50%, #0284c7 100%)',
                  borderRadius: '20px',
                  padding: '24px',
                  color: '#ffffff',
                  boxShadow: '0 20px 40px rgba(0, 86, 150, 0.3)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  textAlign: 'center',
                  position: 'relative'
                }}>
                  <JciLogo height={36} />
                  <div style={{ fontSize: '0.74rem', fontWeight: '800', color: '#f59e0b', letterSpacing: '0.08em', textTransform: 'uppercase', marginTop: '4px' }}>
                    JCI Tirupati Innovations
                  </div>

                  <div style={{
                    background: 'rgba(245, 158, 11, 0.2)',
                    border: '1px solid #f59e0b',
                    color: '#fef08a',
                    padding: '3px 12px',
                    borderRadius: '20px',
                    fontSize: '0.72rem',
                    fontWeight: '800',
                    margin: '12px 0'
                  }}>
                    {flyerType === 'BIRTHDAY' ? '★ Happy Birthday ★' : '★ Happy Wedding Anniversary ★'}
                  </div>

                  <img 
                    src={currentUser.avatar}
                    alt={flyerMemberName}
                    style={{
                      width: '90px',
                      height: '90px',
                      borderRadius: '50%',
                      objectFit: 'cover',
                      border: '3px solid #f59e0b',
                      boxShadow: '0 6px 16px rgba(0,0,0,0.3)',
                      marginBottom: '10px'
                    }}
                  />

                  <h4 style={{ fontSize: '1.15rem', fontWeight: '800', margin: '0 0 2px 0' }}>
                    {flyerMemberName}
                  </h4>
                  <div style={{ fontSize: '0.76rem', color: '#fde68a', fontWeight: '600' }}>
                    {flyerDesignation}
                  </div>

                  <p style={{
                    fontSize: '0.72rem',
                    color: '#e0f2fe',
                    fontStyle: 'italic',
                    background: 'rgba(0,0,0,0.25)',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    margin: '12px 0 auto 0',
                    lineHeight: '1.4'
                  }}>
                    "{flyerCustomWish}"
                  </p>

                  <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', borderTop: '1px solid rgba(255,255,255,0.2)', paddingTop: '8px' }}>
                    <div style={{ textAlign: 'left', fontSize: '0.64rem', color: '#bae6fd' }}>
                      <strong>Jc. Er. P. Ramachandra Raju</strong><br/>President 2026
                    </div>
                    <div style={{ textAlign: 'right', fontSize: '0.64rem', color: '#bae6fd' }}>
                      <strong>Jc. Adv. S. Venkat Reddy</strong><br/>Secretary 2026
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ===================================================================
              VIEW: TIRUPATI PROJECTS & PARTNER LO PROMOTIONS
             =================================================================== */}
          {activeTab === 'projects' && (
            <ProjectsPromotionsTab
              projects={visibleProjectsList}
              chapters={chaptersList}
              currentUser={currentUser}
              members={chapterMembersList}
              canCreateProject={canCreateProject}
              canManageAllProjects={canManagePrograms}
              onSaveProject={handleSaveProject}
              onDeleteProject={handleDeleteProject}
              onToast={showToast}
            />
          )}

          {/* ===================================================================
              VIEW: CHAPTER CALENDAR & SCHEDULED ALERTS (MONTHLY GRID + MONTH EVENTS)
             =================================================================== */}
          {activeTab === 'calendar' && (
            <MonthlyCalendarView
              events={visibleCalendarList}
              canCreate={canCreateCalendarEvent}
              canManageEvent={(ev) => canManagePrograms || (isPartnerLeader && ev.createdById === currentUser.id)}
              currentUserId={currentUser.id}
              onCreateEvent={(prefillDate) =>
                setProgramModalState({ mode: 'create', event: null, prefillDate })
              }
              onEditEvent={(ev) =>
                setProgramModalState({ mode: 'edit', event: ev, prefillDate: ev.date || '' })
              }
              onNotifyEvent={(ev) =>
                setProgramModalState({ mode: 'notify', event: ev, prefillDate: ev.date || '' })
              }
              onDeleteEvent={handleDeleteCalendarEvent}
              onCopyBroadcast={handleCopyBroadcastText}
              onExportCSV={handleExportCalendarCSV}
            />
          )}

          {/* ===================================================================
              VIEW 5: CHAPTER ASSETS — DIGITAL VAULT & PHYSICAL REGISTER
             =================================================================== */}
          {activeTab === 'assets' && (
            <ChapterAssetsTab
              assets={visibleAssetsList}
              members={chapterMembersList}
              currentUser={currentUser}
              canManageAssets={canManageAssets}
              isTopAdmin={isSuperAdmin || isPresident}
              onAssetsChange={(nextAssets) => setAssetsList(nextAssets)}
              showToast={showToast}
            />
          )}

          {activeTab === 'chapters' && isSuperAdmin && (
            <SuperAdminChaptersTab
              chapters={chaptersList}
              currentUser={currentUser}
              onChaptersChange={(next) => setChaptersList(next)}
              onSwitchChapter={(cid) => {
                setSuperAdminChapterScope(cid);
                setActiveTab('users');
                showToast(`Switched into ${getChapterNameById(cid, chaptersList)}`);
              }}
              showToast={showToast}
            />
          )}

          {activeTab === 'dog-feeders' && (canManageChapter || dogFeedersData?.canManage) && (
            <DogFeedersAdminTab
              data={dogFeedersData}
              members={usersList}
              currentUser={currentUser}
              isTopAdmin={isSuperAdmin || isPresident}
              onRefresh={() => {
                DatabaseService.getDogFeeders(currentUser).then((res) => {
                  if (res?.ok) setDogFeedersData(res.data);
                });
              }}
              onDataChange={(nextData) => setDogFeedersData(nextData)}
              showToast={showToast}
            />
          )}

          {/* ===================================================================
              VIEW 6: TREASURY & ACCOUNTS
             =================================================================== */}
          {activeTab === 'accounts' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
                <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '18px' }}>
                  <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: '700' }}>TOTAL INCOME RECEIVED</div>
                  <div style={{ fontSize: '1.4rem', fontWeight: '800', color: '#059669', margin: '4px 0' }}>
                    ₹ {totalIncome.toLocaleString()}
                  </div>
                  <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>Dues & Sponsorships</div>
                </div>

                <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '18px' }}>
                  <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: '700' }}>TOTAL EXPENSES APPROVED</div>
                  <div style={{ fontSize: '1.4rem', fontWeight: '800', color: '#dc2626', margin: '4px 0' }}>
                    ₹ {totalExpense.toLocaleString()}
                  </div>
                  <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>Meetings & Community Projects</div>
                </div>

                <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '18px' }}>
                  <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: '700' }}>NET CHAPTER TREASURY</div>
                  <div style={{ fontSize: '1.4rem', fontWeight: '800', color: '#005696', margin: '4px 0' }}>
                    ₹ {netBalance.toLocaleString()}
                  </div>
                  <div style={{ fontSize: '0.72rem', color: '#94a3b8' }}>Official Chapter Bank A/C</div>
                </div>
              </div>

              <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '20px', overflowX: 'auto' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
                  <div>
                    <h3 style={{ fontSize: '1.05rem', fontWeight: '700', color: '#0f172a', margin: '0 0 2px 0' }}>
                      Dual-Signoff Financial Transactions
                    </h3>
                    <p style={{ fontSize: '0.78rem', color: '#64748b', margin: 0 }}>
                      All expenditures require dual signoff between Chapter Treasurer and Chapter President.
                    </p>
                  </div>

                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      onClick={handleExportAccountsCSV}
                      style={{
                        background: '#f1f5f9',
                        color: '#0f172a',
                        border: '1px solid #cbd5e1',
                        padding: '8px 12px',
                        borderRadius: '8px',
                        fontSize: '0.8rem',
                        fontWeight: '600',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '5px'
                      }}
                    >
                      <Download size={14} />
                      <span>Export CSV</span>
                    </button>
                    {canManageAccounts && (
                      <button
                        onClick={() => setShowAddAccountModal(true)}
                        style={{
                          background: '#005696',
                          color: '#ffffff',
                          border: 'none',
                          padding: '8px 14px',
                          borderRadius: '8px',
                          fontSize: '0.8rem',
                          fontWeight: '700',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          boxShadow: '0 2px 6px rgba(0, 86, 150, 0.25)'
                        }}
                      >
                        <PlusCircle size={15} />
                        <span>Record Transaction</span>
                      </button>
                    )}
                  </div>
                </div>

                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.82rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid #e2e8f0', color: '#64748b' }}>
                      <th style={{ padding: '10px 8px' }}>Date</th>
                      <th style={{ padding: '10px 8px' }}>Voucher No</th>
                      <th style={{ padding: '10px 8px' }}>Category & Scope</th>
                      <th style={{ padding: '10px 8px' }}>Type</th>
                      <th style={{ padding: '10px 8px' }}>Amount (₹)</th>
                      <th style={{ padding: '10px 8px' }}>Approval Status</th>
                      <th style={{ padding: '10px 8px' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {accountsList.length === 0 ? (
                      <tr>
                        <td colSpan={7} style={{ padding: '28px 12px', textAlign: 'center', color: '#64748b' }}>
                          No treasury vouchers or income entries recorded yet.
                        </td>
                      </tr>
                    ) : accountsList.map(item => {
                      const isIncome = item.type === 'INCOME';
                      const isPending = item.status === 'PENDING_PRESIDENT_APPROVAL';
                      return (
                        <tr key={item.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                          <td style={{ padding: '12px 8px', color: '#64748b' }}>{item.date}</td>
                          <td style={{ padding: '12px 8px', fontWeight: '600' }}>{item.receiptVoucherNo}</td>
                          <td style={{ padding: '12px 8px' }}>
                            <div style={{ color: '#0f172a', fontWeight: '600' }}>{item.category}</div>
                            <div style={{ fontSize: '0.74rem', color: '#64748b' }}>{item.description}</div>
                          </td>
                          <td style={{ padding: '12px 8px' }}>
                            <span style={{
                              background: isIncome ? '#d1fae5' : '#fee2e2',
                              color: isIncome ? '#065f46' : '#991b1b',
                              padding: '2px 8px',
                              borderRadius: '8px',
                              fontSize: '0.72rem',
                              fontWeight: '700'
                            }}>
                              {item.type}
                            </span>
                          </td>
                          <td style={{ padding: '12px 8px', fontWeight: '700', color: isIncome ? '#059669' : '#dc2626' }}>
                            ₹ {item.amountINR.toLocaleString()}
                          </td>
                          <td style={{ padding: '12px 8px' }}>
                            {isPending ? (
                              <span style={{ color: '#d97706', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                ⏳ Pending President Sign-off
                              </span>
                            ) : (
                              <span style={{ color: '#059669', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <CheckCircle2 size={14} color="#059669" />
                                <span>Dual-Signed ({item.approvedBy?.split(' ')[1] || 'Approved'})</span>
                              </span>
                            )}
                          </td>
                          <td style={{ padding: '12px 8px' }}>
                            {isPending && canManageChapter ? (
                              <div style={{ display: 'flex', gap: '6px' }}>
                                <button
                                  onClick={() => handleApproveVoucher(item.id)}
                                  style={{
                                    background: '#059669',
                                    color: '#ffffff',
                                    border: 'none',
                                    padding: '5px 10px',
                                    borderRadius: '6px',
                                    fontSize: '0.74rem',
                                    fontWeight: '700',
                                    cursor: 'pointer'
                                  }}
                                >
                                  Dual-Sign
                                </button>
                                <button
                                  onClick={() => handleRejectVoucher(item.id)}
                                  style={{
                                    background: '#fee2e2',
                                    color: '#dc2626',
                                    border: '1px solid #fecaca',
                                    padding: '5px 8px',
                                    borderRadius: '6px',
                                    fontSize: '0.74rem',
                                    cursor: 'pointer'
                                  }}
                                  title="Reject Voucher"
                                >
                                  Reject
                                </button>
                              </div>
                            ) : (
                              <span style={{ fontSize: '0.72rem', color: '#94a3b8' }}>Audited</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ===================================================================
              VIEW 7: PRESIDENTIAL HANDOVER & SUCCESSION
             =================================================================== */}
          {activeTab === 'handover' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div style={{
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '16px',
                padding: '20px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '14px'
              }}>
                <div>
                  <h2 style={{ fontSize: '1.25rem', fontWeight: '800', color: '#0f172a', margin: '0 0 4px 0' }}>
                    Annual Presidential Succession & Cabinet Appointments
                  </h2>
                  <p style={{ fontSize: '0.82rem', color: '#64748b', margin: 0 }}>
                    Official tenure transfer mechanism and portfolio appointments.
                  </p>
                </div>

                <button
                  onClick={handleExecutePresidentialHandover}
                  style={{
                    background: 'linear-gradient(135deg, #7c3aed, #9333ea)',
                    color: '#ffffff',
                    border: 'none',
                    padding: '10px 18px',
                    borderRadius: '8px',
                    fontSize: '0.84rem',
                    fontWeight: '700',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}
                >
                  <Repeat size={16} />
                  <span>Execute Annual Handover</span>
                </button>
              </div>

              {(() => {
                const livePres = chapterMembersList.find((m) => m.role === 'president' || /president/i.test(m.designation || ''));
                const liveSec = chapterMembersList.find((m) => /secretary/i.test(m.designation || ''));
                const liveTreas = chapterMembersList.find((m) => /treasurer/i.test(m.designation || ''));
                const displayTenures = tenuresList.length > 0
                  ? tenuresList
                  : [
                      {
                        year: new Date().getFullYear(),
                        status: 'ACTIVE_TENURE',
                        presidentName: livePres?.fullName || 'Not Assigned Yet',
                        theme: 'JCI Tirupati Innovations • Zone XXVI (26)',
                        secretary: liveSec?.fullName || 'Not Assigned Yet',
                        treasurer: liveTreas?.fullName || 'Not Assigned Yet'
                      }
                    ];
                return (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
                {displayTenures.map(tenure => {
                  const isActive = tenure.status.includes('ACTIVE');
                  const isIncoming = tenure.status.includes('INCOMING');
                  return (
                    <div
                      key={tenure.year}
                      style={{
                        background: '#ffffff',
                        border: isActive ? '2px solid #005696' : isIncoming ? '2px solid #9333ea' : '1px solid #e2e8f0',
                        borderRadius: '16px',
                        padding: '20px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '12px',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.03)'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '1.2rem', fontWeight: '800', color: '#0f172a' }}>Year {tenure.year}</span>
                        <span style={{
                          background: isActive ? '#e0f2fe' : isIncoming ? '#f3e8ff' : '#f1f5f9',
                          color: isActive ? '#0369a1' : isIncoming ? '#7e22ce' : '#64748b',
                          fontSize: '0.72rem',
                          fontWeight: '700',
                          padding: '3px 8px',
                          borderRadius: '8px'
                        }}>
                          {tenure.status}
                        </span>
                      </div>

                      <div>
                        <div style={{ fontSize: '0.72rem', color: '#64748b' }}>CHAPTER PRESIDENT</div>
                        <div style={{ fontSize: '1.05rem', fontWeight: '700', color: '#005696' }}>{tenure.presidentName}</div>
                        <div style={{ fontSize: '0.76rem', color: '#64748b', fontStyle: 'italic', marginTop: '2px' }}>
                          Theme: "{tenure.theme}"
                        </div>
                      </div>

                      <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '10px', display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.78rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ color: '#64748b' }}>Secretary:</span>
                          <span style={{ color: '#0f172a', fontWeight: '600' }}>{tenure.secretary}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ color: '#64748b' }}>Treasurer:</span>
                          <span style={{ color: '#0f172a', fontWeight: '600' }}>{tenure.treasurer}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
                );
              })()}
            </div>
          )}

          {/* ===================================================================
              VIEW 8: BUSINESS OF THE DAY
             =================================================================== */}
          {activeTab === 'showcase' && (() => {
            const liveMemberBusinesses = getPublicChapterMembers()
              .filter((m) => m.businessName && String(m.businessName).trim().length > 0)
              .map((m) => ({
                id: m.id,
                name: m.businessName,
                ownerName: m.fullName,
                ownerAvatar: m.avatar,
                ownerDesignation: m.designation || 'Verified Jaycee Member',
                chapter: m.homeChapter || m.chapter || 'JCI Tirupati Innovations',
                category: m.businessCategory || 'Member Enterprise',
                logo: m.businessLogo || m.avatar || '',
                banner: m.businessBanner || '',
                socialLinks: m.socialLinks || {},
                memberOffer: m.memberDiscount || 'Direct B2B collaboration for fellow Jaycees',
                phone: m.phone || '',
                whatsapp: m.whatsapp || ''
              }));

            const activeSpotlight = resolveLiveBusinessSpotlight(localSiteSettings?.dailySpotlightOverride);
            const rotationDaysCount = Math.min(7, Math.max(liveMemberBusinesses.length, 1));
            const upcomingQueue = Array.from({ length: rotationDaysCount }, (_, idx) => {
              const slot = getAutoSpotlightForOffset(idx);
              return slot ? { offset: idx, ...slot } : null;
            }).filter(Boolean);

            return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                  <h2 style={{ fontSize: '1.25rem', fontWeight: '800', color: '#0f172a', margin: '0 0 4px 0' }}>
                    Business of the Day — Automatic 24-Hour Rotation
                  </h2>
                  <p style={{ fontSize: '0.82rem', color: '#64748b', margin: 0 }}>
                    Every 24 hours (at 12:00 AM IST), the portal automatically rotates through every approved member enterprise one by one.
                  </p>
                </div>
                {activeSpotlight?.isManualOverride && (
                  <button
                    type="button"
                    onClick={handleResetAutoSpotlight}
                    style={{
                      background: '#fffbeb',
                      border: '1px solid #f59e0b',
                      color: '#b45309',
                      padding: '8px 14px',
                      borderRadius: '10px',
                      fontSize: '0.78rem',
                      fontWeight: '800',
                      cursor: 'pointer'
                    }}
                  >
                    Resume Auto 24h Rotation
                  </button>
                )}
              </div>

              {/* Upcoming 24-Hour Sequential Rotation Queue */}
              {upcomingQueue.length > 0 && (
                <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '18px 20px' }}>
                  <div style={{ fontSize: '0.76rem', fontWeight: '800', color: '#005696', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '12px' }}>
                    Scheduled 24-Hour Sequential Queue ({upcomingQueue.length} Day Preview)
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '10px' }}>
                    {upcomingQueue.map((item) => (
                      <div
                        key={`${item.dateKey}-${item.id}`}
                        style={{
                          background: item.offset === 0 && !activeSpotlight?.isManualOverride ? '#fffbeb' : '#f8fafc',
                          border: item.offset === 0 && !activeSpotlight?.isManualOverride ? '1.5px solid #f59e0b' : '1px solid #e2e8f0',
                          borderRadius: '12px',
                          padding: '10px 12px'
                        }}
                      >
                        <div style={{ fontSize: '0.68rem', fontWeight: '800', color: item.offset === 0 ? '#b45309' : '#64748b' }}>
                          {item.offset === 0 ? `TODAY (${item.dateKey})` : item.offset === 1 ? `TOMORROW (${item.dateKey})` : item.dateKey}
                        </div>
                        <div style={{ fontSize: '0.86rem', fontWeight: '800', color: '#0f172a', marginTop: '3px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {item.name}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: '#64748b' }}>{item.ownerName}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {liveMemberBusinesses.length === 0 ? (
                <div style={{ background: '#ffffff', border: '1px dashed #cbd5e1', borderRadius: '16px', padding: '36px 24px', textAlign: 'center', color: '#64748b' }}>
                  No verified member businesses listed yet. Approve a member enterprise in Officers &amp; Members to feature it here.
                </div>
              ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
                {liveMemberBusinesses.map(biz => {
                  const isLive = activeSpotlight?.id === biz.id || activeSpotlight?.name === biz.name;
                  return (
                    <div
                      key={biz.id}
                      style={{
                        background: '#ffffff',
                        border: isLive ? '2px solid #f59e0b' : '1px solid #e2e8f0',
                        borderRadius: '16px',
                        padding: '18px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '10px',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.03)'
                      }}
                    >
                      <span style={{
                        background: isLive ? '#fef3c7' : '#f1f5f9',
                        color: isLive ? '#b45309' : '#475569',
                        fontSize: '0.7rem',
                        fontWeight: '800',
                        padding: '3px 8px',
                        borderRadius: '8px',
                        alignSelf: 'flex-start'
                      }}>
                        {isLive
                          ? activeSpotlight?.isManualOverride
                            ? '★ PINNED FOR TODAY (24H)'
                            : '★ AUTO-ROTATION LIVE TODAY'
                          : biz.category}
                      </span>

                      <h4 style={{ fontSize: '1rem', fontWeight: '700', color: '#0f172a', margin: 0 }}>
                        {biz.name}
                      </h4>

                      <div style={{ fontSize: '0.8rem', color: '#64748b' }}>
                        Owner: <strong>{biz.ownerName}</strong>
                      </div>

                      <button
                        onClick={() => handleSetBizOfTheDay(biz)}
                        disabled={isLive}
                        style={{
                          marginTop: 'auto',
                          background: isLive ? '#e2e8f0' : '#005696',
                          color: isLive ? '#64748b' : '#ffffff',
                          border: 'none',
                          padding: '8px',
                          borderRadius: '8px',
                          fontSize: '0.78rem',
                          fontWeight: '700',
                          cursor: isLive ? 'default' : 'pointer'
                        }}
                      >
                        {isLive ? 'Featured Today (24h)' : 'Pin for Today (24h Override)'}
                      </button>
                    </div>
                  );
                })}
              </div>
              )}
            </div>
            );
          })()}

          {/* ===================================================================
              VIEW 10: MEMBERS & OFFICERS MANAGEMENT (ADMIN & SUPER ADMIN)
             =================================================================== */}
          {activeTab === 'users' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {/* Top Header Card */}
              <div style={{
                background: '#ffffff',
                borderRadius: '16px',
                border: '1px solid #e2e8f0',
                padding: '24px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '14px',
                boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
              }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                    <span style={{
                      background: '#e0f2fe',
                      color: '#0369a1',
                      fontSize: '0.72rem',
                      fontWeight: '800',
                      padding: '3px 8px',
                      borderRadius: '8px'
                    }}>
                      PRESIDENTIAL GOVERNANCE
                    </span>
                  </div>
                  <h2 style={{ fontSize: '1.25rem', fontWeight: '800', color: '#0f172a', margin: '0 0 4px 0' }}>
                    Chapter Officers & Members Management
                  </h2>
                  <p style={{ fontSize: '0.82rem', color: '#64748b', margin: 0 }}>
                    Appoint your cabinet officers (Secretary, Treasurer, VPs, Directors), induct new members, and manage chapter access.
                  </p>
                </div>

                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {chapterMembersList.some(u => DEMO_USER_IDS.has(u.id) && u.id !== currentUser.id) && (
                    <button
                      onClick={handleClearDemoMembers}
                      style={{
                        background: '#fef2f2',
                        color: '#b91c1c',
                        border: '1px solid #fecaca',
                        padding: '9px 14px',
                        borderRadius: '8px',
                        fontSize: '0.82rem',
                        fontWeight: '700',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px'
                      }}
                    >
                      <Trash2 size={14} />
                      <span>Remove Demo Members</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleSyncDatabase}
                    style={{
                      background: '#f59e0b',
                      color: '#06122c',
                      border: 'none',
                      padding: '9px 14px',
                      borderRadius: '8px',
                      fontSize: '0.82rem',
                      fontWeight: '800',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}
                  >
                    <Repeat size={14} />
                    <span>{isSyncing ? 'Syncing...' : 'Refresh from Server'}</span>
                  </button>
                  <button
                    onClick={handleExportUsersCSV}
                    style={{
                      background: '#f1f5f9',
                      color: '#0f172a',
                      border: '1px solid #cbd5e1',
                      padding: '9px 14px',
                      borderRadius: '8px',
                      fontSize: '0.82rem',
                      fontWeight: '600',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}
                  >
                    <Download size={15} />
                    <span>Export CSV</span>
                  </button>
                  <button
                    onClick={() => setShowCreateUserModal(true)}
                    style={{
                      background: '#005696',
                      color: '#ffffff',
                      border: 'none',
                      padding: '9px 18px',
                      borderRadius: '8px',
                      fontSize: '0.82rem',
                      fontWeight: '700',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      boxShadow: '0 2px 6px rgba(0, 86, 150, 0.25)'
                    }}
                  >
                    <PlusCircle size={16} />
                    <span>Appoint Officer / Add Member</span>
                  </button>
                </div>
              </div>

              {/* Super Admin Only: Public Website B2B Display Mode Switcher */}
              {isSuperAdmin && (() => {
                const liveMetrics = computeActualChapterMetrics(connectFeed);
                const isLiveMode = localSiteSettings?.publicB2BMode === 'LIVE_METRICS';
                return (
                  <div style={{
                    background: 'linear-gradient(135deg, #0b1f44 0%, #1e3a8a 100%)',
                    border: '1px solid rgba(56, 189, 248, 0.35)',
                    borderRadius: '16px',
                    padding: '20px 24px',
                    color: '#ffffff',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '16px'
                  }}>
                    <div style={{ maxWidth: '580px' }}>
                      <div style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        fontSize: '0.7rem',
                        fontWeight: '800',
                        letterSpacing: '0.06em',
                        textTransform: 'uppercase',
                        color: '#fbbf24',
                        marginBottom: '6px'
                      }}>
                        <ShieldCheck size={14} />
                        <span>Super Admin Control • Public Website B2B Display Mode</span>
                      </div>
                      <h3 style={{ fontSize: '1.08rem', fontWeight: '800', margin: '0 0 4px 0', color: '#ffffff' }}>
                        {isLiveMode
                          ? 'Active: Showing Actual Live Business & Connect Counts Publicly'
                          : 'Active: Member Referral Desk Mode (Rupee Trade Volumes Hidden)'}
                      </h3>
                      <p style={{ fontSize: '0.8rem', color: '#cbd5e1', margin: 0, lineHeight: '1.5' }}>
                        Live database counts right now: <strong>{liveMetrics.businessesCount} Businesses</strong> • <strong>{liveMetrics.connectsCount} Connects</strong> • <strong>{liveMetrics.formattedFullINR} Verified Trade</strong>. Switch anytime between Launch Referral Desk and Live Trade Metrics.
                      </p>
                    </div>

                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={() => handleTogglePublicB2BMode('REFERRAL_DESK')}
                        style={{
                          padding: '9px 14px',
                          borderRadius: '10px',
                          fontSize: '0.8rem',
                          fontWeight: '700',
                          cursor: 'pointer',
                          border: !isLiveMode ? '2px solid #38bdf8' : '1px solid rgba(255,255,255,0.2)',
                          background: !isLiveMode ? '#e0f2fe' : 'rgba(255,255,255,0.08)',
                          color: !isLiveMode ? '#0b1f44' : '#e2e8f0'
                        }}
                      >
                        Referral Desk (Launch Default)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleTogglePublicB2BMode('LIVE_METRICS')}
                        style={{
                          padding: '9px 14px',
                          borderRadius: '10px',
                          fontSize: '0.8rem',
                          fontWeight: '700',
                          cursor: 'pointer',
                          border: isLiveMode ? '2px solid #fbbf24' : '1px solid rgba(255,255,255,0.2)',
                          background: isLiveMode ? '#f59e0b' : 'rgba(255,255,255,0.08)',
                          color: isLiveMode ? '#0b1f44' : '#e2e8f0'
                        }}
                      >
                        Show Actual Business & Trade Counts
                      </button>
                    </div>
                  </div>
                );
              })()}

              {/* Super Admin / Treasurer: Chapter Membership Payment QR Configuration */}
              {(isSuperAdmin || canManageAccounts) && (
                <form
                  onSubmit={handleSavePaymentQrConfig}
                  style={{
                    background: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '16px',
                    padding: '20px 24px',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                    gap: '18px',
                    alignItems: 'center',
                    boxShadow: '0 2px 10px rgba(15, 23, 42, 0.03)'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <div
                      style={{
                        width: '104px',
                        height: '104px',
                        borderRadius: '14px',
                        border: '1.5px dashed #cbd5e1',
                        background: '#f8fafc',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        overflow: 'hidden',
                        flexShrink: 0
                      }}
                    >
                      {paymentQrForm.qrImageDataUrl ? (
                        <img
                          src={paymentQrForm.qrImageDataUrl}
                          alt="Chapter Payment QR"
                          style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                        />
                      ) : (
                        <QrCode size={36} color="#64748b" />
                      )}
                    </div>
                    <div>
                      <div style={{ fontSize: '0.7rem', fontWeight: '800', color: '#0369a1', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        Onboarding Payment QR
                      </div>
                      <h3 style={{ fontSize: '1rem', fontWeight: '800', color: '#0b1f44', margin: '2px 0 6px' }}>
                        Membership Fee Payment QR
                      </h3>
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <label
                          style={{
                            background: '#005696',
                            color: '#ffffff',
                            padding: '6px 11px',
                            borderRadius: '8px',
                            fontSize: '0.74rem',
                            fontWeight: '700',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px'
                          }}
                        >
                          <Upload size={13} />
                          <span>{paymentQrForm.qrImageDataUrl ? 'Replace QR Image' : 'Upload Payment QR'}</span>
                          <input type="file" accept="image/*" onChange={handleUploadChapterQr} style={{ display: 'none' }} />
                        </label>
                        {paymentQrForm.qrImageDataUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              const nextQr = { ...paymentQrForm, qrImageDataUrl: '' };
                              setPaymentQrForm(nextQr);
                              const updated = onUpdateSiteSettings
                                ? onUpdateSiteSettings({ membershipPaymentQR: nextQr })
                                : saveSiteSettings({ ...localSiteSettings, membershipPaymentQR: nextQr });
                              setLocalSiteSettings(updated);
                              showToast('Reverted to auto-generated UPI QR.');
                            }}
                            style={{ background: '#fee2e2', color: '#b91c1c', border: 'none', padding: '6px 10px', borderRadius: '8px', fontSize: '0.74rem', fontWeight: '700', cursor: 'pointer' }}
                          >
                            Clear QR
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <div>
                      <label style={{ fontSize: '0.7rem', fontWeight: '700', color: '#64748b', display: 'block', marginBottom: '3px' }}>
                        Payee / Account Name
                      </label>
                      <input
                        type="text"
                        value={paymentQrForm.payeeName || ''}
                        onChange={(e) => setPaymentQrForm({ ...paymentQrForm, payeeName: e.target.value })}
                        placeholder="JCI Tirupati Innovations"
                        style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '7px 10px', fontSize: '0.8rem' }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.7rem', fontWeight: '700', color: '#64748b', display: 'block', marginBottom: '3px' }}>
                        Chapter UPI ID
                      </label>
                      <input
                        type="text"
                        value={paymentQrForm.upiId || ''}
                        onChange={(e) => setPaymentQrForm({ ...paymentQrForm, upiId: e.target.value })}
                        placeholder="chapter@sbi"
                        style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '7px 10px', fontSize: '0.8rem' }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.7rem', fontWeight: '700', color: '#64748b', display: 'block', marginBottom: '3px' }}>
                        Membership Fee Label
                      </label>
                      <input
                        type="text"
                        value={paymentQrForm.feeAmountINR || ''}
                        onChange={(e) => setPaymentQrForm({ ...paymentQrForm, feeAmountINR: e.target.value })}
                        placeholder="₹ 5,000"
                        style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '7px 10px', fontSize: '0.8rem' }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.7rem', fontWeight: '700', color: '#64748b', display: 'block', marginBottom: '3px' }}>
                        Instructions
                      </label>
                      <input
                        type="text"
                        value={paymentQrForm.instructions || ''}
                        onChange={(e) => setPaymentQrForm({ ...paymentQrForm, instructions: e.target.value })}
                        placeholder="Payment instructions shown to applicants..."
                        style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '7px 10px', fontSize: '0.8rem' }}
                      />
                    </div>
                    <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end' }}>
                      <button
                        type="submit"
                        style={{
                          background: '#0f172a',
                          color: '#ffffff',
                          border: 'none',
                          padding: '8px 16px',
                          borderRadius: '8px',
                          fontSize: '0.78rem',
                          fontWeight: '700',
                          cursor: 'pointer',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        Save QR, Fee &amp; UPI Config
                      </button>
                    </div>
                  </div>
                </form>
              )}

              {/* Admin Email / SMTP Configuration & Live Test Mail */}
              {canManageChapter && (
                <SmtpSettingsCard defaultTestEmail={currentUser.email} onToast={showToast} />
              )}

              {/* Invite / Setup Email Status Banner */}
              {inviteBanner && (
                <div style={{
                  background: inviteBanner.delivered ? '#ecfdf5' : '#eff6ff',
                  border: `1.5px solid ${inviteBanner.delivered ? '#10b981' : '#38bdf8'}`,
                  borderRadius: '14px',
                  padding: '16px 20px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '12px'
                }}>
                  <div style={{ flex: 1, minWidth: '240px' }}>
                    <div style={{ fontSize: '0.8rem', fontWeight: '800', color: inviteBanner.delivered ? '#065f46' : '#0369a1', marginBottom: '4px' }}>
                      {inviteBanner.delivered ? '✉ Setup Email Dispatched via VPS SMTP' : '🔗 Account Setup Link Ready to Share'}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#334155' }}>
                      For <strong>{inviteBanner.fullName}</strong> ({inviteBanner.email}) — {inviteBanner.message}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(inviteBanner.setupUrl);
                        showToast('✓ Account setup link copied to clipboard!');
                      }}
                      style={{ background: '#005696', color: '#ffffff', border: 'none', padding: '8px 12px', borderRadius: '8px', fontSize: '0.76rem', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px' }}
                    >
                      <Copy size={13} />
                      <span>Copy Setup URL</span>
                    </button>
                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(`Welcome to JCI Tirupati Innovations (Zone XXVI (26))! Please setup your member account password & live digital card here: ${inviteBanner.setupUrl}`)}`}
                      target="_blank"
                      rel="noreferrer"
                      style={{ background: '#16a34a', color: '#ffffff', textDecoration: 'none', padding: '8px 12px', borderRadius: '8px', fontSize: '0.76rem', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '5px' }}
                    >
                      <MessageCircle size={13} />
                      <span>Send via WhatsApp</span>
                    </a>
                    <button
                      onClick={() => setInviteBanner(null)}
                      style={{ background: 'transparent', border: 'none', color: '#64748b', cursor: 'pointer', padding: '4px' }}
                    >
                      <X size={16} />
                    </button>
                  </div>
                </div>
              )}

              {/* Pending Self-Signup Acceptance Queue */}
              {pendingApprovalMembers.length > 0 && (
                <div style={{
                  background: '#fffbeb',
                  border: '1.5px solid #f59e0b',
                  borderRadius: '16px',
                  padding: '20px',
                  boxShadow: '0 4px 14px rgba(245, 158, 11, 0.1)'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
                    <div>
                      <div style={{ fontSize: '0.72rem', fontWeight: '800', color: '#b45309', textTransform: 'uppercase' }}>
                        ACTION REQUIRED • SELF-SIGNUP ACCEPTANCE QUEUE
                      </div>
                      <h3 style={{ fontSize: '1.08rem', fontWeight: '800', color: '#0f172a', margin: 0 }}>
                        {pendingApprovalMembers.length} Member(s) Awaiting Admin Acceptance to Go Live
                      </h3>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {pendingApprovalMembers.map((pUser) => (
                      <div
                        key={pUser.id}
                        style={{
                          background: '#ffffff',
                          border: '1px solid #fde68a',
                          borderRadius: '12px',
                          padding: '12px 16px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: '12px'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <img src={pUser.avatar} alt={pUser.fullName} style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover' }} />
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                              <span style={{ fontWeight: '800', fontSize: '0.88rem', color: '#0f172a' }}>
                                {pUser.fullName}
                              </span>
                              <span style={{
                                fontSize: '0.66rem',
                                fontWeight: '800',
                                padding: '2px 8px',
                                borderRadius: '999px',
                                background: pUser.affiliationType === 'OTHER_LO' ? '#e0e7ff' : '#fef3c7',
                                color: pUser.affiliationType === 'OTHER_LO' ? '#3730a3' : '#92400e',
                                textTransform: 'uppercase'
                              }}>
                                {pUser.affiliationType === 'OTHER_LO'
                                  ? `Other LO Jaycee • ${pUser.homeChapter || pUser.chapter}`
                                  : 'Host LO Applicant'}
                              </span>
                            </div>
                            <div style={{ fontSize: '0.76rem', color: '#64748b' }}>
                              {pUser.email} • {pUser.phone || 'No phone'} • {pUser.businessName || 'No business entered'} ({pUser.businessCategory || 'Member'})
                            </div>
                            <div style={{ fontSize: '0.74rem', color: '#0369a1', fontWeight: '700', marginTop: '3px', display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                              {pUser.affiliationType === 'OTHER_LO' ? (
                                <span>🏛️ Home LO ID: {pUser.membershipId || 'N/A'} ({pUser.homeZone || 'Zone XXVI'})</span>
                              ) : (
                                <span>💳 {pUser.paymentProof?.utr ? `UTR: ${pUser.paymentProof.utr}` : pUser.paymentProof?.receiptImage ? 'Payment Receipt Attached' : 'No Payment Proof Yet'}</span>
                              )}
                              <span>•</span>
                              <span>🪪 {pUser.aadhaarProof?.image ? 'Aadhaar Attached' : 'No Aadhaar'}</span>
                              <span>•</span>
                              <span>🩸 {pUser.bloodGroup || 'N/A'}</span>
                              <span>•</span>
                              <span>🎂 {pUser.birthday || 'No Birthday'}</span>
                              <span>•</span>
                              <span>{pUser.maritalStatus === 'MARRIED' ? `💍 Married${pUser.anniversary ? ` (${pUser.anniversary})` : ''}` : 'Unmarried'}</span>
                              <span>•</span>
                              <span>📦 {Array.isArray(pUser.products) ? `${pUser.products.length} Offerings` : '0 Offerings'}</span>
                            </div>
                          </div>
                        </div>

                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                          <button
                            onClick={() => setInspectionApplicant(pUser)}
                            style={{ background: '#eff6ff', color: '#0369a1', border: '1px solid #bae6fd', padding: '7px 12px', borderRadius: '8px', fontSize: '0.76rem', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px' }}
                          >
                            <Eye size={14} />
                            <span>View Full Details</span>
                          </button>
                          <button
                            onClick={() => handleApprovePendingMember(pUser.id)}
                            style={{ background: '#10b981', color: '#ffffff', border: 'none', padding: '7px 14px', borderRadius: '8px', fontSize: '0.76rem', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px' }}
                          >
                            <Check size={14} />
                            <span>Approve & Go Live</span>
                          </button>
                          <button
                            onClick={() => handleRejectPendingMember(pUser.id)}
                            style={{ background: '#fee2e2', color: '#b91c1c', border: '1px solid #fecaca', padding: '7px 12px', borderRadius: '8px', fontSize: '0.76rem', fontWeight: '700', cursor: 'pointer' }}
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Executive KPI Stat Cards for Users */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
                <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '16px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                  <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: '700' }}>TOTAL CHAPTER STRENGTH</div>
                  <div style={{ fontSize: '1.4rem', fontWeight: '800', color: '#005696', margin: '4px 0' }}>
                    {chapterMembersList.length} Members
                  </div>
                  <div style={{ fontSize: '0.72rem', color: '#059669', fontWeight: '600' }}>✓ Verified Jaycees</div>
                </div>
                <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '16px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                  <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: '700' }}>CABINET OFFICERS</div>
                  <div style={{ fontSize: '1.4rem', fontWeight: '800', color: '#7c3aed', margin: '4px 0' }}>
                    {chapterMembersList.filter(u => u.role === 'officer' || u.role === 'president').length} Leaders
                  </div>
                  <div style={{ fontSize: '0.72rem', color: '#7c3aed', fontWeight: '600' }}>President, Secretary, Treasurer</div>
                </div>
                <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '16px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                  <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: '700' }}>ACTIVE GOOD STANDING</div>
                  <div style={{ fontSize: '1.4rem', fontWeight: '800', color: '#059669', margin: '4px 0' }}>
                    {chapterMembersList.filter(u => !isMemberSuspended(u)).length} Active
                  </div>
                  <div style={{ fontSize: '0.72rem', color: chapterMembersList.some(u => isMemberSuspended(u)) ? '#dc2626' : '#059669', fontWeight: '600' }}>
                    {chapterMembersList.some(u => isMemberSuspended(u))
                      ? `${chapterMembersList.filter(u => isMemberSuspended(u)).length} Suspended`
                      : '100% Operational Status'}
                  </div>
                </div>
                <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '16px', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
                  <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: '700' }}>LIVE CLOUD REPOSITORY</div>
                  <div style={{ fontSize: '1.15rem', fontWeight: '800', color: '#0284c7', margin: '4px 0' }}>innovations-25dd2</div>
                  <div style={{ fontSize: '0.72rem', color: '#059669', fontWeight: '600' }}>🟢 Real-time Synchronized</div>
                </div>
              </div>

              {/* Search & Filter Bar */}
              <div style={{
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '14px',
                padding: '16px 20px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '12px'
              }}>
                {/* Search Input */}
                <div style={{ position: 'relative', minWidth: '240px', flex: 1 }}>
                  <Search size={16} color="#94a3b8" style={{ position: 'absolute', left: '12px', top: '10px' }} />
                  <input
                    type="text"
                    placeholder="Search by name, email, phone, or portfolio..."
                    value={userSearchQuery}
                    onChange={(e) => setUserSearchQuery(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '8px 12px 8px 36px',
                      border: '1px solid #cbd5e1',
                      borderRadius: '8px',
                      fontSize: '0.82rem',
                      outline: 'none'
                    }}
                  />
                </div>

                {/* Role Filter Pills */}
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  {[
                    { id: 'ALL', label: 'All Members' },
                    ...(canAssignSuperAdmin ? [{ id: 'super_admin', label: 'Super Admins' }] : []),
                    { id: 'president', label: 'President (Admin)' },
                    { id: 'officer', label: 'Officers' },
                    { id: 'partner_leader', label: 'Tirupati Partner Leaders' },
                    { id: 'member', label: 'Members' }
                  ].map(tab => (
                    <button
                      key={tab.id}
                      onClick={() => setUserRoleFilter(tab.id)}
                      style={{
                        background: userRoleFilter === tab.id ? '#005696' : '#f8fafc',
                        color: userRoleFilter === tab.id ? '#ffffff' : '#475569',
                        border: '1px solid ' + (userRoleFilter === tab.id ? '#005696' : '#e2e8f0'),
                        padding: '6px 12px',
                        borderRadius: '8px',
                        fontSize: '0.76rem',
                        fontWeight: '700',
                        cursor: 'pointer'
                      }}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Bulk Select & Actions Toolbar (Invites / Profile Reminders / Payment Reminders) */}
              <div style={{
                background: '#f8fafc',
                border: '1px solid #cbd5e1',
                borderRadius: '14px',
                padding: '12px 16px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '10px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', fontSize: '0.76rem' }}>
                  <strong style={{ color: '#0f172a' }}>
                    Selected: {selectedMemberIds.length} / {chapterMembersList.length}
                  </strong>
                  <button
                    type="button"
                    onClick={() => setSelectedMemberIds(chapterMembersList.filter(u => !isMemberSuspended(u)).map(u => u.id))}
                    style={{ background: '#ffffff', border: '1px solid #cbd5e1', color: '#334155', padding: '4px 9px', borderRadius: '6px', fontSize: '0.72rem', fontWeight: '700', cursor: 'pointer' }}
                  >
                    All Active
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedMemberIds(chapterMembersList.filter(u => computeProfileCompletion(u).percent < 100 && !isMemberSuspended(u)).map(u => u.id))}
                    style={{ background: '#eff6ff', border: '1px solid #bfdbfe', color: '#0369a1', padding: '4px 9px', borderRadius: '6px', fontSize: '0.72rem', fontWeight: '700', cursor: 'pointer' }}
                  >
                    Incomplete Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedMemberIds(chapterMembersList.filter(u => getFeePaymentStatus(u) === 'UNPAID').map(u => u.id))}
                    style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', padding: '4px 9px', borderRadius: '6px', fontSize: '0.72rem', fontWeight: '700', cursor: 'pointer' }}
                  >
                    Unpaid Fees
                  </button>
                  {selectedMemberIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedMemberIds([])}
                      style={{ background: 'transparent', border: 'none', color: '#64748b', padding: '4px 6px', fontSize: '0.72rem', fontWeight: '700', cursor: 'pointer' }}
                    >
                      Clear
                    </button>
                  )}
                </div>

                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => openBulkAction('invite', selectedMemberIds)}
                    style={{ background: '#fef3c7', color: '#92400e', border: '1px solid #fcd34d', padding: '6px 11px', borderRadius: '8px', fontSize: '0.74rem', fontWeight: '700', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                  >
                    <Mail size={13} />
                    <span>Invite Selected (Google + Email)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openBulkAction('profile_reminder', selectedMemberIds)}
                    style={{ background: '#e0f2fe', color: '#0369a1', border: '1px solid #7dd3fc', padding: '6px 11px', borderRadius: '8px', fontSize: '0.74rem', fontWeight: '700', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                  >
                    <Bell size={13} />
                    <span>Remind Profile</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openBulkAction('payment_reminder', selectedMemberIds)}
                    style={{ background: '#fee2e2', color: '#b91c1c', border: '1px solid #fca5a5', padding: '6px 11px', borderRadius: '8px', fontSize: '0.74rem', fontWeight: '700', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                  >
                    <Coins size={13} />
                    <span>Payment Reminder</span>
                  </button>
                </div>
              </div>

              {bulkResultSummary && (
                <div style={{
                  background: bulkResultSummary.emailErrors.length > 0 || !bulkResultSummary.smtpConfigured ? '#fffbeb' : '#ecfdf5',
                  border: `1px solid ${bulkResultSummary.emailErrors.length > 0 || !bulkResultSummary.smtpConfigured ? '#fcd34d' : '#86efac'}`,
                  borderRadius: '12px',
                  padding: '10px 14px',
                  fontSize: '0.78rem',
                  color: '#0f172a',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '10px',
                  flexWrap: 'wrap'
                }}>
                  <span>
                    <strong>✓ Done:</strong> {bulkResultSummary.processedCount} member(s) notified in-app • <strong>{bulkResultSummary.emailsSent}</strong> email(s) sent.
                    {!bulkResultSummary.smtpConfigured && ' (Configure Gmail/Hostinger SMTP above to enable email delivery.)'}
                    {bulkResultSummary.emailErrors.length > 0 && ` • ${bulkResultSummary.emailErrors.length} email error(s): ${bulkResultSummary.emailErrors[0]?.error}`}
                  </span>
                  <button type="button" onClick={() => setBulkResultSummary(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontWeight: '800', color: '#64748b' }}>✕</button>
                </div>
              )}

              {/* Users Table */}
              <div style={{
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '16px',
                padding: '20px',
                overflowX: 'auto',
                boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
              }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.82rem' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid #e2e8f0', color: '#64748b' }}>
                      <th style={{ padding: '12px 8px', width: '34px' }}>
                        <input
                          type="checkbox"
                          checked={chapterMembersList.length > 0 && chapterMembersList.every(u => selectedMemberIds.includes(u.id))}
                          onChange={(e) => {
                            if (e.target.checked) setSelectedMemberIds(chapterMembersList.map(u => u.id));
                            else setSelectedMemberIds([]);
                          }}
                        />
                      </th>
                      <th style={{ padding: '12px 10px' }}>Jaycee Member</th>
                      <th style={{ padding: '12px 10px' }}>Contact & Login</th>
                      <th style={{ padding: '12px 10px' }}>Role</th>
                      <th style={{ padding: '12px 10px' }}>Portfolio / Designation</th>
                      <th style={{ padding: '12px 10px' }}>Status &amp; Fee</th>
                      <th style={{ padding: '12px 10px' }}>Action & Governance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(canAssignSuperAdmin
                      ? usersList.filter((u) => {
                          if (!u) return false;
                          if (u.role === 'super_admin') return true;
                          if (effectiveChapterScope === 'ALL') return true;
                          return resolveChapterId(u) === effectiveChapterScope;
                        })
                      : chapterMembersList
                    )
                      .filter(user => {
                        const matches = 
                          user.fullName.toLowerCase().includes(userSearchQuery.toLowerCase()) ||
                          user.email.toLowerCase().includes(userSearchQuery.toLowerCase()) ||
                          user.phone?.includes(userSearchQuery) ||
                          user.designation?.toLowerCase().includes(userSearchQuery.toLowerCase());
                        if (userRoleFilter === 'ALL') return matches;
                        return matches && user.role === userRoleFilter;
                      })
                      .map(user => {
                        const isSuperAdminRow = user.role === 'super_admin';
                        const isPresidentRow = user.role === 'president';
                        const isOfficerRow = user.role === 'officer';
                        const isSelfRow =
                          user.id === currentUser.id ||
                          (currentUser.email && user.email && user.email.toLowerCase() === currentUser.email.toLowerCase());
                        const isSuspendedRow = isMemberSuspended(user);
                        const canModifyThisUser = isSuperAdmin || (isPresident && !isSuperAdminRow);

                        const profilePct = computeProfileCompletion(user);
                        const feeStatus = getFeePaymentStatus(user);
                        const isChecked = selectedMemberIds.includes(user.id);

                        return (
                          <tr key={user.id} style={{ borderBottom: '1px solid #f1f5f9', background: isChecked ? '#eff6ff' : 'transparent' }}>
                            <td style={{ padding: '14px 8px' }}>
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={(e) => {
                                  if (e.target.checked) setSelectedMemberIds(prev => [...new Set([...prev, user.id])]);
                                  else setSelectedMemberIds(prev => prev.filter(id => id !== user.id));
                                }}
                              />
                            </td>
                            {/* Member info */}
                            <td style={{ padding: '14px 10px' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <img
                                  src={user.avatar}
                                  alt={user.fullName}
                                  style={{ width: '38px', height: '38px', borderRadius: '50%', objectFit: 'cover' }}
                                />
                                <div>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <span style={{ fontWeight: '700', color: '#0f172a' }}>{user.fullName}</span>
                                    {((currentUser.email && user.email && user.email.toLowerCase() === currentUser.email.toLowerCase()) || user.id === currentUser.id) && (
                                      <span style={{
                                        background: '#dbeafe',
                                        color: '#1d4ed8',
                                        fontSize: '0.66rem',
                                        fontWeight: '800',
                                        padding: '1px 7px',
                                        borderRadius: '99px',
                                        border: '1px solid #bfdbfe'
                                      }}>
                                        You (Logged In)
                                      </span>
                                    )}
                                  </div>
                                  <div style={{ fontSize: '0.7rem', color: '#64748b' }}>
                                    {user.membershipId} • {user.chapter}
                                  </div>
                                  <div style={{ fontSize: '0.67rem', fontWeight: '700', color: profilePct.percent === 100 ? '#059669' : '#0369a1', marginTop: '2px' }} title={profilePct.missing.length ? `Missing: ${profilePct.missing.join(', ')}` : 'Profile complete'}>
                                    Profile: {profilePct.percent}%{profilePct.missing.length > 0 ? ` (${profilePct.missing.length} missing)` : ' ✓'}
                                  </div>
                                </div>
                              </div>
                            </td>

                            {/* Contact info */}
                            <td style={{ padding: '14px 10px' }}>
                              <div style={{ fontWeight: '600', color: '#005696' }}>{user.email}</div>
                              <div style={{ fontSize: '0.74rem', color: '#64748b' }}>{user.phone}</div>
                            </td>

                            {/* Role Badge */}
                            <td style={{ padding: '14px 10px' }}>
                              <span style={{
                                background: isSuperAdminRow 
                                  ? '#f3e8ff' 
                                  : isPresidentRow 
                                  ? '#fef3c7' 
                                  : user.role === 'partner_leader'
                                  ? '#e0e7ff'
                                  : isOfficerRow 
                                  ? '#e0f2fe' 
                                  : '#d1fae5',
                                color: isSuperAdminRow 
                                  ? '#7e22ce' 
                                  : isPresidentRow 
                                  ? '#92400e' 
                                  : user.role === 'partner_leader'
                                  ? '#3730a3'
                                  : isOfficerRow 
                                  ? '#0369a1' 
                                  : '#065f46',
                                padding: '3px 10px',
                                borderRadius: '12px',
                                fontSize: '0.72rem',
                                fontWeight: '800',
                                textTransform: 'uppercase'
                              }}>
                                {user.role === 'super_admin'
                                  ? 'Super Admin'
                                  : user.role === 'president'
                                  ? 'President'
                                  : user.role === 'partner_leader'
                                  ? 'Partner LO Leader'
                                  : user.role === 'officer'
                                  ? 'Officer'
                                  : 'Member'}
                              </span>
                            </td>

                            {/* Portfolio Designation */}
                            <td style={{ padding: '14px 10px' }}>
                              <div style={{ fontWeight: '600', color: '#334155' }}>
                                {user.designation}
                              </div>
                              <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                                {user.businessName}
                              </div>
                            </td>

                            {/* Status */}
                            <td style={{ padding: '14px 10px' }}>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', alignItems: 'flex-start' }}>
                                <span style={{
                                  background: user.approvalStatus === 'PENDING_APPROVAL'
                                    ? '#fef3c7'
                                    : isSuspendedRow
                                    ? '#fee2e2'
                                    : '#d1fae5',
                                  color: user.approvalStatus === 'PENDING_APPROVAL'
                                    ? '#92400e'
                                    : isSuspendedRow
                                    ? '#991b1b'
                                    : '#065f46',
                                  padding: '2px 8px',
                                  borderRadius: '8px',
                                  fontSize: '0.7rem',
                                  fontWeight: '800'
                                }}>
                                  {user.approvalStatus === 'PENDING_APPROVAL' ? 'Pending Approval' : isSuspendedRow ? 'Suspended' : 'Active'}
                                </span>
                                {canModifyThisUser && (
                                  <select
                                    value={feeStatus}
                                    onChange={(e) => handleQuickFeeStatusChange(user, e.target.value)}
                                    title="Change membership fee payment status"
                                    style={{
                                      fontSize: '0.67rem',
                                      fontWeight: '800',
                                      padding: '2px 5px',
                                      borderRadius: '6px',
                                      cursor: 'pointer',
                                      border: feeStatus === 'UNPAID' ? '1px solid #fca5a5' : feeStatus === 'PENDING_VERIFICATION' ? '1px solid #fcd34d' : '1px solid #86efac',
                                      background: feeStatus === 'UNPAID' ? '#fef2f2' : feeStatus === 'PENDING_VERIFICATION' ? '#fffbeb' : feeStatus === 'EXEMPT' ? '#f1f5f9' : '#ecfdf5',
                                      color: feeStatus === 'UNPAID' ? '#b91c1c' : feeStatus === 'PENDING_VERIFICATION' ? '#92400e' : feeStatus === 'EXEMPT' ? '#475569' : '#047857'
                                    }}
                                  >
                                    <option value="PAID">Fee: Paid</option>
                                    <option value="UNPAID">Fee: Unpaid (Remind)</option>
                                    <option value="PENDING_VERIFICATION">Fee: Verify Proof</option>
                                    <option value="EXEMPT">Fee: Exempt</option>
                                  </select>
                                )}
                              </div>
                            </td>

                            {/* Actions */}
                            <td style={{ padding: '14px 10px' }}>
                              {canModifyThisUser ? (
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                  {user.approvalStatus === 'PENDING_APPROVAL' && (
                                    <button
                                      type="button"
                                      onClick={() => handleApprovePendingMember(user.id)}
                                      style={{
                                        background: '#10b981',
                                        color: '#ffffff',
                                        border: 'none',
                                        padding: '4px 9px',
                                        borderRadius: '6px',
                                        fontSize: '0.72rem',
                                        fontWeight: '800',
                                        cursor: 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '3px'
                                      }}
                                      title="Approve Member & Publish Live"
                                    >
                                      <Check size={12} />
                                      <span>Approve</span>
                                    </button>
                                  )}
                                  {/* Quick Portfolio Reassign Dropdown */}
                                  <select
                                    value={user.role}
                                    onChange={(e) => {
                                      const nextRole = e.target.value;
                                      let nextDesig = user.designation;
                                      if (nextRole === 'officer' && user.role !== 'officer') nextDesig = 'Director (Portfolio)';
                                      if (nextRole === 'partner_leader' && user.role !== 'partner_leader') nextDesig = 'LO President / Secretary';
                                      if (nextRole === 'member') nextDesig = 'Active Member / Entrepreneur';
                                      if (nextRole === 'president') nextDesig = 'Chapter President (2026)';
                                      if (nextRole === 'super_admin') nextDesig = 'Super Admin — All LOs';
                                      handleUpdateUserRole(user.id, nextRole, nextDesig);
                                    }}
                                    style={{
                                      background: '#f8fafc',
                                      border: '1px solid #cbd5e1',
                                      borderRadius: '6px',
                                      padding: '4px 6px',
                                      fontSize: '0.72rem',
                                      fontWeight: '600',
                                      outline: 'none',
                                      cursor: 'pointer'
                                    }}
                                  >
                                    <option value="member">General Member</option>
                                    <option value="officer">Chapter Officer</option>
                                    <option value="partner_leader">Partner LO Leader (Projects)</option>
                                    <option value="president">President (Admin)</option>
                                    {canAssignSuperAdmin && (
                                      <option value="super_admin">Super Admin (All LOs)</option>
                                    )}
                                  </select>

                                  <button
                                    onClick={() => handleSendMemberInvite(user, 'INVITE')}
                                    style={{
                                      background: '#fef3c7',
                                      color: '#92400e',
                                      border: '1px solid #fcd34d',
                                      padding: '4px 8px',
                                      borderRadius: '6px',
                                      fontSize: '0.72rem',
                                      fontWeight: '700',
                                      cursor: 'pointer',
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: '3px'
                                    }}
                                    title="Send / Resend Login Invitation (Google + Password)"
                                  >
                                    <Mail size={12} />
                                    <span>Invite</span>
                                  </button>

                                  {profilePct.percent < 100 && (
                                    <button
                                      type="button"
                                      onClick={() => openBulkAction('profile_reminder', [user.id])}
                                      style={{
                                        background: '#e0f2fe',
                                        color: '#0369a1',
                                        border: '1px solid #7dd3fc',
                                        padding: '4px 7px',
                                        borderRadius: '6px',
                                        fontSize: '0.72rem',
                                        fontWeight: '700',
                                        cursor: 'pointer',
                                        display: 'flex',
                                        alignItems: 'center'
                                      }}
                                      title={`Remind to complete profile (${profilePct.missing.join(', ')})`}
                                    >
                                      <Bell size={12} />
                                    </button>
                                  )}

                                  <button
                                    type="button"
                                    onClick={() => openBulkAction('payment_reminder', [user.id])}
                                    style={{
                                      background: feeStatus === 'UNPAID' ? '#fee2e2' : '#f8fafc',
                                      color: feeStatus === 'UNPAID' ? '#b91c1c' : '#475569',
                                      border: `1px solid ${feeStatus === 'UNPAID' ? '#fca5a5' : '#cbd5e1'}`,
                                      padding: '4px 7px',
                                      borderRadius: '6px',
                                      fontSize: '0.72rem',
                                      fontWeight: '700',
                                      cursor: 'pointer',
                                      display: 'flex',
                                      alignItems: 'center'
                                    }}
                                    title="Send Membership Fee Payment Reminder"
                                  >
                                    <Coins size={12} />
                                  </button>

                                  <button
                                    onClick={() => setInspectionApplicant(user)}
                                    style={{
                                      background: '#f1f5f9',
                                      color: '#0f172a',
                                      border: '1px solid #cbd5e1',
                                      padding: '4px 8px',
                                      borderRadius: '6px',
                                      fontSize: '0.72rem',
                                      fontWeight: '600',
                                      cursor: 'pointer',
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: '3px'
                                    }}
                                    title="View Full Signup & Profile Details"
                                  >
                                    <Eye size={12} />
                                    <span>View</span>
                                  </button>

                                  <button
                                    onClick={() => {
                                      setEditingUser({ ...user });
                                      setShowEditUserModal(true);
                                    }}
                                    style={{
                                      background: '#e0f2fe',
                                      color: '#0369a1',
                                      border: '1px solid #bae6fd',
                                      padding: '4px 8px',
                                      borderRadius: '6px',
                                      fontSize: '0.72rem',
                                      fontWeight: '600',
                                      cursor: 'pointer',
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: '3px'
                                    }}
                                    title="Edit Profile & Business Info"
                                  >
                                    <Edit3 size={12} />
                                    <span>Edit</span>
                                  </button>

                                  {!isSelfRow && !isSuperAdminRow && (
                                    <button
                                      type="button"
                                      onClick={() => handleToggleUserStatus(user.id)}
                                      style={{
                                        background: isSuspendedRow ? '#dcfce7' : '#f1f5f9',
                                        color: isSuspendedRow ? '#15803d' : '#64748b',
                                        border: '1px solid #cbd5e1',
                                        padding: '4px 8px',
                                        borderRadius: '6px',
                                        fontSize: '0.72rem',
                                        fontWeight: '600',
                                        cursor: 'pointer'
                                      }}
                                    >
                                      {isSuspendedRow ? 'Activate' : 'Suspend'}
                                    </button>
                                  )}

                                  {!isSuperAdminRow && (
                                    <button
                                      onClick={() => handleDeleteUser(user.id)}
                                      style={{
                                        background: '#fee2e2',
                                        color: '#dc2626',
                                        border: '1px solid #fecaca',
                                        padding: '4px 6px',
                                        borderRadius: '6px',
                                        fontSize: '0.72rem',
                                        cursor: 'pointer'
                                      }}
                                      title="Remove from Chapter"
                                    >
                                      <Trash2 size={12} />
                                    </button>
                                  )}
                                </div>
                              ) : (
                                <span style={{ fontSize: '0.72rem', color: '#94a3b8', fontStyle: 'italic' }}>
                                  Protected Master
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ===================================================================
              VIEW 10B: ADMIN PRODUCT & SERVICE APPROVALS QUEUE
             =================================================================== */}
          {activeTab === 'product-approvals' && canManageChapter && (() => {
            const approvedCount = allProductSubmissions.filter(s => s.approvalStatus === 'APPROVED').length;
            const pendingCount = pendingProductSubmissions.length;
            const rejectedCount = allProductSubmissions.filter(s => s.approvalStatus === 'REJECTED').length;

            const filteredSubmissions = allProductSubmissions.filter((item) => {
              const matchesStatus = productApprovalFilter === 'ALL' || item.approvalStatus === productApprovalFilter;
              const q = productApprovalSearch.trim().toLowerCase();
              const matchesSearch =
                !q ||
                String(item.product.name || '').toLowerCase().includes(q) ||
                String(item.product.category || '').toLowerCase().includes(q) ||
                String(item.product.desc || '').toLowerCase().includes(q) ||
                String(item.member.fullName || '').toLowerCase().includes(q) ||
                String(item.member.businessName || '').toLowerCase().includes(q);
              return matchesStatus && matchesSearch;
            });

            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                {/* Header */}
                <div style={{
                  background: '#ffffff',
                  borderRadius: '16px',
                  border: '1px solid #e2e8f0',
                  padding: '22px 24px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '14px'
                }}>
                  <div>
                    <div style={{ fontSize: '0.72rem', fontWeight: '800', color: '#ea580c', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px' }}>
                      ADMIN MODERATION QUEUE
                    </div>
                    <h2 style={{ fontSize: '1.28rem', fontWeight: '800', color: '#0f172a', margin: '0 0 4px 0' }}>
                      Product &amp; Service Approvals
                    </h2>
                    <p style={{ fontSize: '0.82rem', color: '#64748b', margin: 0 }}>
                      Review member-submitted products and services before they go live on public storefronts and the business directory.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleSyncDatabase}
                    style={{
                      background: '#f59e0b',
                      color: '#06122c',
                      border: 'none',
                      padding: '9px 14px',
                      borderRadius: '8px',
                      fontSize: '0.82rem',
                      fontWeight: '700',
                      cursor: 'pointer'
                    }}
                  >
                    Refresh Queue
                  </button>
                </div>

                {/* KPI Filter Cards */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '12px' }}>
                  {[
                    { key: 'PENDING_APPROVAL', label: 'Pending Review', count: pendingCount, color: '#b45309', bg: '#fffbeb', border: '#fcd34d' },
                    { key: 'APPROVED', label: 'Approved & Live', count: approvedCount, color: '#047857', bg: '#ecfdf5', border: '#86efac' },
                    { key: 'REJECTED', label: 'Rejected / Feedback', count: rejectedCount, color: '#b91c1c', bg: '#fef2f2', border: '#fca5a5' },
                    { key: 'ALL', label: 'All Submissions', count: allProductSubmissions.length, color: '#005696', bg: '#eff6ff', border: '#bfdbfe' }
                  ].map((card) => {
                    const isSelected = productApprovalFilter === card.key;
                    return (
                      <button
                        key={card.key}
                        type="button"
                        onClick={() => setProductApprovalFilter(card.key)}
                        style={{
                          textAlign: 'left',
                          background: isSelected ? card.bg : '#ffffff',
                          border: isSelected ? `2px solid ${card.border}` : '1px solid #e2e8f0',
                          borderRadius: '14px',
                          padding: '14px 16px',
                          cursor: 'pointer'
                        }}
                      >
                        <div style={{ fontSize: '0.72rem', fontWeight: '700', color: '#64748b', textTransform: 'uppercase' }}>{card.label}</div>
                        <div style={{ fontSize: '1.5rem', fontWeight: '900', color: card.color, marginTop: '2px' }}>{card.count}</div>
                      </button>
                    );
                  })}
                </div>

                {/* Search */}
                <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '10px 14px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Search size={17} color="#64748b" />
                  <input
                    type="text"
                    placeholder="Search by product name, member name, business, or category..."
                    value={productApprovalSearch}
                    onChange={(e) => setProductApprovalSearch(e.target.value)}
                    style={{ width: '100%', border: 'none', outline: 'none', fontSize: '0.86rem', background: 'transparent' }}
                  />
                </div>

                {/* Submissions List */}
                {filteredSubmissions.length === 0 ? (
                  <div style={{ background: '#ffffff', border: '1.5px dashed #cbd5e1', borderRadius: '16px', padding: '44px 20px', textAlign: 'center' }}>
                    <ShieldCheck size={40} color="#10b981" style={{ marginBottom: '10px' }} />
                    <div style={{ fontSize: '1.05rem', fontWeight: '800', color: '#0f172a', marginBottom: '4px' }}>
                      {productApprovalFilter === 'PENDING_APPROVAL'
                        ? 'All caught up — no pending product approvals!'
                        : 'No products match this filter.'}
                    </div>
                    <div style={{ fontSize: '0.83rem', color: '#64748b' }}>
                      When members add or edit products/services, they will appear here automatically.
                    </div>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    {filteredSubmissions.map((item) => {
                      const { member, product, productIndex, approvalStatus, key } = item;
                      const isPending = approvalStatus === 'PENDING_APPROVAL';
                      const isApproved = approvalStatus === 'APPROVED';
                      const isRejected = approvalStatus === 'REJECTED';
                      const isRejecting = rejectingProductKey === key;

                      return (
                        <div
                          key={key}
                          style={{
                            background: '#ffffff',
                            border: isPending ? '1.5px solid #fbbf24' : isRejected ? '1.5px solid #fca5a5' : '1px solid #e2e8f0',
                            borderRadius: '16px',
                            padding: '18px 20px',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '12px'
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '16px', flexWrap: 'wrap' }}>
                            <div style={{ display: 'flex', gap: '14px', flex: '1 1 360px', minWidth: 0 }}>
                              {product.image ? (
                                <img
                                  src={product.image}
                                  alt={product.name}
                                  style={{ width: '88px', height: '88px', borderRadius: '12px', objectFit: 'cover', border: '1px solid #e2e8f0', flexShrink: 0 }}
                                />
                              ) : (
                                <div style={{ width: '88px', height: '88px', borderRadius: '12px', background: '#f1f5f9', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                  <Package size={28} color="#94a3b8" />
                                </div>
                              )}
                              <div style={{ minWidth: 0, flex: 1 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '4px' }}>
                                  <span style={{
                                    fontSize: '0.68rem',
                                    fontWeight: '800',
                                    padding: '2px 9px',
                                    borderRadius: '999px',
                                    background: isApproved ? '#dcfce7' : isPending ? '#fef3c7' : '#fee2e2',
                                    color: isApproved ? '#166534' : isPending ? '#92400e' : '#b91c1c'
                                  }}>
                                    {isApproved ? '✓ LIVE APPROVED' : isPending ? '⏳ PENDING REVIEW' : '✗ REJECTED'}
                                  </span>
                                  <span style={{ fontSize: '0.7rem', fontWeight: '700', color: '#0369a1', background: '#e0f2fe', padding: '2px 8px', borderRadius: '999px' }}>
                                    {product.category || member.businessCategory || 'General'}
                                  </span>
                                  <span style={{ fontSize: '0.72rem', fontWeight: '800', color: product.displayMode === 'ENQUIRY' ? '#b45309' : '#005696' }}>
                                    {product.displayMode === 'ENQUIRY' ? 'Enquiry Only' : (product.price || 'Price Mode')}
                                  </span>
                                </div>

                                <h3 style={{ fontSize: '1.06rem', fontWeight: '800', color: '#0f172a', margin: '0 0 4px 0' }}>
                                  {product.name}
                                </h3>

                                <div style={{ fontSize: '0.78rem', color: '#475569', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                  <img src={member.avatar} alt={member.fullName} style={{ width: '20px', height: '20px', borderRadius: '50%', objectFit: 'cover' }} />
                                  <strong>{member.fullName}</strong>
                                  <span>•</span>
                                  <span>{member.businessName || 'No business name'}</span>
                                  <span>•</span>
                                  <span>{member.homeChapter || member.chapter || 'JCI Tirupati Innovations'}</span>
                                  {member.approvalStatus === 'PENDING_APPROVAL' && (
                                    <span style={{ background: '#fef3c7', color: '#92400e', fontSize: '0.66rem', fontWeight: '700', padding: '1px 6px', borderRadius: '999px' }}>
                                      Member Pending
                                    </span>
                                  )}
                                </div>

                                {product.desc && (
                                  <p style={{ fontSize: '0.82rem', color: '#334155', margin: '0 0 6px 0', lineHeight: '1.45' }}>
                                    {product.desc}
                                  </p>
                                )}

                                {Array.isArray(product.highlights) && product.highlights.length > 0 && (
                                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '6px' }}>
                                    {product.highlights.map((hl, hIdx) => (
                                      <span key={hIdx} style={{ fontSize: '0.71rem', background: '#f8fafc', border: '1px solid #e2e8f0', color: '#334155', padding: '2px 8px', borderRadius: '6px' }}>
                                        • {hl}
                                      </span>
                                    ))}
                                  </div>
                                )}

                                <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
                                  {product.submittedAt && `Submitted: ${new Date(product.submittedAt).toLocaleString('en-IN')}`}
                                  {product.reviewedAt && ` • Reviewed by ${product.reviewedBy || 'Admin'} on ${new Date(product.reviewedAt).toLocaleString('en-IN')}`}
                                </div>

                                {isRejected && product.rejectionReason && (
                                  <div style={{ marginTop: '6px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '8px', padding: '6px 10px', fontSize: '0.76rem', color: '#991b1b' }}>
                                    <strong>Rejection reason:</strong> {product.rejectionReason}
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Action Buttons */}
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'flex-end', flexShrink: 0 }}>
                              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                {!isApproved && (
                                  <button
                                    type="button"
                                    onClick={() => handleModerateProduct(member, product, productIndex, 'APPROVE')}
                                    style={{
                                      background: '#10b981',
                                      color: '#ffffff',
                                      border: 'none',
                                      padding: '8px 14px',
                                      borderRadius: '8px',
                                      fontSize: '0.78rem',
                                      fontWeight: '800',
                                      cursor: 'pointer',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '5px'
                                    }}
                                  >
                                    <Check size={15} />
                                    <span>Approve &amp; Go Live</span>
                                  </button>
                                )}
                                {!isRejected && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setRejectingProductKey(isRejecting ? null : key);
                                      setRejectionReasonDraft(product.rejectionReason || '');
                                    }}
                                    style={{
                                      background: '#fee2e2',
                                      color: '#b91c1c',
                                      border: '1px solid #fecaca',
                                      padding: '8px 13px',
                                      borderRadius: '8px',
                                      fontSize: '0.78rem',
                                      fontWeight: '700',
                                      cursor: 'pointer',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '5px'
                                    }}
                                  >
                                    <X size={14} />
                                    <span>{isApproved ? 'Unpublish / Reject' : 'Reject'}</span>
                                  </button>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  window.location.hash = `#profile/${encodeURIComponent(member.id)}`;
                                  if (onExitToWebsite) onExitToWebsite();
                                }}
                                style={{
                                  background: 'transparent',
                                  border: 'none',
                                  color: '#0284c7',
                                  fontSize: '0.74rem',
                                  fontWeight: '700',
                                  cursor: 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px'
                                }}
                              >
                                <ExternalLink size={12} />
                                <span>View Member Storefront</span>
                              </button>
                            </div>
                          </div>

                          {/* Inline Rejection Reason Drawer */}
                          {isRejecting && (
                            <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '12px', padding: '12px', display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
                              <input
                                type="text"
                                placeholder="Reason / feedback for the member (e.g. Add clearer image or pricing details)"
                                value={rejectionReasonDraft}
                                onChange={(e) => setRejectionReasonDraft(e.target.value)}
                                style={{ flex: '1 1 260px', padding: '8px 12px', borderRadius: '8px', border: '1px solid #fca5a5', fontSize: '0.82rem', background: '#ffffff' }}
                              />
                              <button
                                type="button"
                                onClick={() => handleModerateProduct(member, product, productIndex, 'REJECT', rejectionReasonDraft)}
                                style={{ background: '#dc2626', color: '#ffffff', border: 'none', padding: '8px 14px', borderRadius: '8px', fontSize: '0.78rem', fontWeight: '700', cursor: 'pointer' }}
                              >
                                Confirm Reject
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setRejectingProductKey(null);
                                  setRejectionReasonDraft('');
                                }}
                                style={{ background: '#ffffff', color: '#475569', border: '1px solid #cbd5e1', padding: '8px 12px', borderRadius: '8px', fontSize: '0.78rem', fontWeight: '600', cursor: 'pointer' }}
                              >
                                Cancel
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}

          {/* ===================================================================
              VIEW 11: SUPER ADMIN — MEMBER TYPES & INNER PORTFOLIOS SETUP
             =================================================================== */}
          {activeTab === 'member-types' && isSuperAdmin && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div style={{
                background: 'linear-gradient(135deg, #0b1f44 0%, #1e3a8a 100%)',
                borderRadius: '18px',
                padding: '24px',
                color: '#ffffff',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '16px'
              }}>
                <div>
                  <div style={{ fontSize: '0.7rem', fontWeight: '800', color: '#fbbf24', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '4px' }}>
                    Super Admin Hierarchy Builder
                  </div>
                  <h2 style={{ fontSize: '1.3rem', fontWeight: '800', margin: '0 0 6px 0', color: '#ffffff' }}>
                    Member Types &amp; Inner Portfolios
                  </h2>
                  <p style={{ fontSize: '0.84rem', color: '#cbd5e1', margin: 0, maxWidth: '640px' }}>
                    Define member tiers such as <strong>Vice Presidents</strong>, <strong>Directors</strong>, or custom committees, and configure inner portfolios (e.g., <em>VP - Business</em>, <em>VP - Individual</em>) used when appointing officers and displaying the public directory.
                  </p>
                </div>
              </div>

              {/* Create New Member Type Form */}
              <form
                onSubmit={handleAddMemberTypeSubmit}
                style={{
                  background: '#ffffff',
                  borderRadius: '18px',
                  border: '1px solid #e2e8f0',
                  padding: '22px',
                  boxShadow: '0 4px 16px rgba(15, 23, 42, 0.03)'
                }}
              >
                <h3 style={{ fontSize: '1rem', fontWeight: '800', color: '#0b1f44', margin: '0 0 14px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <PlusCircle size={18} color="#005696" />
                  <span>Create New Member Type</span>
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px', alignItems: 'end' }}>
                  <div>
                    <label style={{ fontSize: '0.74rem', color: '#64748b', display: 'block', marginBottom: '4px', fontWeight: '700' }}>
                      Member Type Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Vice Presidents"
                      value={newMemberTypeForm.name}
                      onChange={(e) => setNewMemberTypeForm({ ...newMemberTypeForm, name: e.target.value })}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '9px', padding: '9px 12px', fontSize: '0.84rem' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.74rem', color: '#64748b', display: 'block', marginBottom: '4px', fontWeight: '700' }}>
                      Public Directory Section
                    </label>
                    <select
                      value={newMemberTypeForm.section}
                      onChange={(e) => setNewMemberTypeForm({ ...newMemberTypeForm, section: e.target.value })}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '9px', padding: '9px 12px', fontSize: '0.84rem' }}
                    >
                      <option value="PST">PST (Executive Cabinet)</option>
                      <option value="LO_OFFICERS">LO Officers / Vice Presidents</option>
                      <option value="MEMBERS">Chapter Members</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: '0.74rem', color: '#64748b', display: 'block', marginBottom: '4px', fontWeight: '700' }}>
                      Default Access Role
                    </label>
                    <select
                      value={newMemberTypeForm.baseRole}
                      onChange={(e) => setNewMemberTypeForm({ ...newMemberTypeForm, baseRole: e.target.value })}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '9px', padding: '9px 12px', fontSize: '0.84rem' }}
                    >
                      <option value="officer">Chapter Officer</option>
                      <option value="president">President (Admin)</option>
                      <option value="member">General Member</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: '0.74rem', color: '#64748b', display: 'block', marginBottom: '4px', fontWeight: '700' }}>
                      Initial Portfolios (comma-separated)
                    </label>
                    <input
                      type="text"
                      placeholder="VP - Business, VP - Community"
                      value={newMemberTypeForm.initialPortfolios}
                      onChange={(e) => setNewMemberTypeForm({ ...newMemberTypeForm, initialPortfolios: e.target.value })}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '9px', padding: '9px 12px', fontSize: '0.84rem' }}
                    />
                  </div>
                  <button
                    type="submit"
                    style={{
                      background: '#005696',
                      color: '#ffffff',
                      border: 'none',
                      padding: '10px 18px',
                      borderRadius: '9px',
                      fontSize: '0.84rem',
                      fontWeight: '700',
                      cursor: 'pointer',
                      height: '40px'
                    }}
                  >
                    + Create Member Type
                  </button>
                </div>
              </form>

              {/* Existing Member Types & Inner Portfolios Cards */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '16px' }}>
                {memberTypes.map((mType) => (
                  <div
                    key={mType.id}
                    style={{
                      background: '#ffffff',
                      border: '1px solid #e2e8f0',
                      borderRadius: '18px',
                      padding: '20px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '14px',
                      boxShadow: '0 4px 16px rgba(15, 23, 42, 0.03)'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px' }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '4px' }}>
                          <span style={{
                            background: mType.section === 'PST' ? '#fef3c7' : mType.section === 'LO_OFFICERS' ? '#e0f2fe' : '#dcfce7',
                            color: mType.section === 'PST' ? '#92400e' : mType.section === 'LO_OFFICERS' ? '#0369a1' : '#065f46',
                            fontSize: '0.68rem',
                            fontWeight: '800',
                            padding: '3px 9px',
                            borderRadius: '999px'
                          }}>
                            {mType.section === 'PST' ? 'PST TIER' : mType.section === 'LO_OFFICERS' ? 'OFFICERS TIER' : 'MEMBERS TIER'}
                          </span>
                          <span style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: '700' }}>
                            Role: {mType.baseRole.toUpperCase()}
                          </span>
                        </div>
                        <h3 style={{ fontSize: '1.08rem', fontWeight: '800', color: '#0b1f44', margin: 0 }}>
                          {mType.name}
                        </h3>
                      </div>
                      {memberTypes.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleDeleteMemberType(mType.id)}
                          style={{
                            background: '#fef2f2',
                            border: '1px solid #fecaca',
                            color: '#dc2626',
                            borderRadius: '8px',
                            padding: '6px 8px',
                            cursor: 'pointer'
                          }}
                          title="Delete Member Type"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>

                    {/* Inner Portfolios Chips */}
                    <div>
                      <div style={{ fontSize: '0.72rem', fontWeight: '800', color: '#64748b', textTransform: 'uppercase', marginBottom: '8px' }}>
                        Inner Portfolios ({mType.portfolios.length})
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px' }}>
                        {mType.portfolios.length === 0 ? (
                          <span style={{ fontSize: '0.78rem', color: '#94a3b8', fontStyle: 'italic' }}>
                            No inner portfolios added yet.
                          </span>
                        ) : (
                          mType.portfolios.map((pf) => (
                            <span
                              key={pf}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '6px',
                                background: '#f8fafc',
                                border: '1px solid #cbd5e1',
                                borderRadius: '999px',
                                padding: '5px 11px',
                                fontSize: '0.76rem',
                                fontWeight: '700',
                                color: '#1e293b'
                              }}
                            >
                              <span>{pf}</span>
                              <button
                                type="button"
                                onClick={() => handleRemovePortfolioFromType(mType.id, pf)}
                                style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 0, fontWeight: '800', lineHeight: 1 }}
                                title="Remove portfolio"
                              >
                                ×
                              </button>
                            </span>
                          ))
                        )}
                      </div>
                    </div>

                    {/* Add Inner Portfolio inline input */}
                    <div style={{ display: 'flex', gap: '8px', marginTop: 'auto', paddingTop: '8px', borderTop: '1px solid #f1f5f9' }}>
                      <input
                        type="text"
                        placeholder="Add inner portfolio (e.g. VP - Business)"
                        value={portfolioDrafts[mType.id] || ''}
                        onChange={(e) => setPortfolioDrafts(prev => ({ ...prev, [mType.id]: e.target.value }))}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddPortfolioToType(mType.id);
                          }
                        }}
                        style={{ flex: 1, border: '1px solid #cbd5e1', borderRadius: '8px', padding: '7px 10px', fontSize: '0.8rem' }}
                      />
                      <button
                        type="button"
                        onClick={() => handleAddPortfolioToType(mType.id)}
                        style={{
                          background: '#eff6ff',
                          border: '1px solid #bae6fd',
                          color: '#0369a1',
                          padding: '7px 12px',
                          borderRadius: '8px',
                          fontSize: '0.78rem',
                          fontWeight: '700',
                          cursor: 'pointer'
                        }}
                      >
                        + Add
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ===================================================================
              VIEW 11: ADMIN MEMBER DOCUMENTS & RESOURCES VAULT
             =================================================================== */}
          {activeTab === 'documents' && canManageChapter && (() => {
            const getMemberDocs = (member) => {
              const items = [];
              if (member.aadhaarProof?.image) {
                items.push({
                  id: `${member.id}-aadhaar`,
                  kind: 'AADHAAR',
                  badge: 'Aadhaar KYC',
                  badgeBg: '#e0f2fe',
                  badgeColor: '#0369a1',
                  title: 'Aadhaar Card Copy',
                  subtitle: member.aadhaarProof.aadhaarNumber ? `Ref: ${member.aadhaarProof.aadhaarNumber}` : 'Uploaded KYC Document',
                  imageUrl: member.aadhaarProof.image,
                  fileName: member.aadhaarProof.fileName || `${member.fullName}-aadhaar.jpg`
                });
              }
              if (member.jciIdProof?.image) {
                items.push({
                  id: `${member.id}-jci-id`,
                  kind: 'AADHAAR',
                  badge: 'Other LO JCI ID',
                  badgeBg: '#e0e7ff',
                  badgeColor: '#3730a3',
                  title: `JCI ID Card (${member.homeChapter || member.chapter})`,
                  subtitle: member.membershipId || 'Partner LO Verification',
                  imageUrl: member.jciIdProof.image,
                  fileName: member.jciIdProof.fileName || `${member.fullName}-jci-id.jpg`
                });
              }
              if (member.paymentProof?.receiptImage) {
                items.push({
                  id: `${member.id}-payment`,
                  kind: 'PAYMENT',
                  badge: 'Payment Receipt',
                  badgeBg: '#fef3c7',
                  badgeColor: '#92400e',
                  title: `Membership Fee Receipt (${member.paymentProof.feeAmount || 'Fee'})`,
                  subtitle: [
                    member.paymentProof.utr ? `UTR: ${member.paymentProof.utr}` : null,
                    member.paymentProof.paidDate || null
                  ].filter(Boolean).join(' • ') || 'Uploaded Screenshot',
                  imageUrl: member.paymentProof.receiptImage,
                  fileName: member.paymentProof.fileName || `${member.fullName}-receipt.jpg`
                });
              }
              if (member.avatar) {
                items.push({
                  id: `${member.id}-avatar`,
                  kind: 'PROFILE_FAMILY',
                  badge: 'Profile Photo',
                  badgeBg: '#dcfce7',
                  badgeColor: '#166534',
                  title: 'Member Profile Avatar',
                  subtitle: member.designation || 'Member Photo',
                  imageUrl: member.avatar,
                  fileName: `${member.fullName}-avatar.jpg`
                });
              }
              if (member.spouseAvatar) {
                items.push({
                  id: `${member.id}-spouse`,
                  kind: 'PROFILE_FAMILY',
                  badge: 'Spouse Photo',
                  badgeBg: '#ffe4e6',
                  badgeColor: '#be123c',
                  title: 'Spouse Photo',
                  subtitle: member.spouseName ? `Spouse: ${member.spouseName}` : 'Anniversary Wishes Photo',
                  imageUrl: member.spouseAvatar,
                  fileName: `${member.fullName}-spouse.jpg`
                });
              }
              if (member.businessLogo) {
                items.push({
                  id: `${member.id}-biz-logo`,
                  kind: 'BUSINESS_PRODUCT',
                  badge: 'Business Logo',
                  badgeBg: '#e0f2fe',
                  badgeColor: '#0369a1',
                  title: member.businessName || 'Business Logo',
                  subtitle: 'Enterprise Logo',
                  imageUrl: member.businessLogo,
                  fileName: `${member.fullName}-business-logo.jpg`
                });
              }
              if (member.businessBanner) {
                items.push({
                  id: `${member.id}-biz-banner`,
                  kind: 'BUSINESS_PRODUCT',
                  badge: 'Business Banner',
                  badgeBg: '#dcfce7',
                  badgeColor: '#166534',
                  title: `${member.businessName || 'Enterprise'} Cover Banner`,
                  subtitle: 'Directory & Website Banner',
                  imageUrl: member.businessBanner,
                  fileName: `${member.fullName}-business-banner.jpg`
                });
              }
              if (Array.isArray(member.products)) {
                member.products.forEach((prod, pIdx) => {
                  if (prod?.image) {
                    items.push({
                      id: `${member.id}-prod-${pIdx}`,
                      kind: 'BUSINESS_PRODUCT',
                      badge: 'Product Image',
                      badgeBg: '#f3e8ff',
                      badgeColor: '#7e22ce',
                      title: prod.name || `Offering #${pIdx + 1}`,
                      subtitle: prod.category || member.businessCategory || 'Product / Service',
                      imageUrl: prod.image,
                      fileName: `${member.fullName}-product-${pIdx + 1}.jpg`
                    });
                  }
                });
              }
              if (Array.isArray(member.documents)) {
                member.documents.forEach((docItem, dIdx) => {
                  if (docItem?.image) {
                    items.push({
                      id: docItem.id || `${member.id}-doc-${dIdx}`,
                      kind: 'BUSINESS_PRODUCT',
                      badge: 'Business Doc',
                      badgeBg: '#ede9fe',
                      badgeColor: '#5b21b6',
                      title: docItem.title || `Resource #${dIdx + 1}`,
                      subtitle: docItem.category || 'Uploaded Resource',
                      imageUrl: docItem.image,
                      fileName: docItem.fileName || `${member.fullName}-doc-${dIdx + 1}.jpg`
                    });
                  }
                });
              }
              return items;
            };

            const memberGroups = chapterMembersList
              .filter((m) => {
                const q = docSearchQuery.trim().toLowerCase();
                if (!q) return true;
                return (
                  (m.fullName || '').toLowerCase().includes(q) ||
                  (m.email || '').toLowerCase().includes(q) ||
                  (m.businessName || '').toLowerCase().includes(q) ||
                  (m.membershipId || '').toLowerCase().includes(q)
                );
              })
              .map((m) => {
                const allDocs = getMemberDocs(m);
                const visibleDocs = docCategoryFilter === 'ALL'
                  ? allDocs
                  : allDocs.filter((d) => d.kind === docCategoryFilter);
                return { member: m, allDocs, visibleDocs };
              })
              .filter((g) => g.visibleDocs.length > 0 || (docCategoryFilter === 'ALL' && !docSearchQuery.trim()));

            const totalAadhaar = chapterMembersList.filter(m => m.aadhaarProof?.image).length;
            const totalReceipts = chapterMembersList.filter(m => m.paymentProof?.receiptImage).length;
            const totalBizResources = chapterMembersList.reduce((sum, m) => {
              const p = Array.isArray(m.products) ? m.products.filter(x => x?.image).length : 0;
              const d = Array.isArray(m.documents) ? m.documents.filter(x => x?.image).length : 0;
              return sum + p + d;
            }, 0);

            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                {/* Header */}
                <div style={{
                  background: 'linear-gradient(135deg, #06122c 0%, #0b1f44 100%)',
                  borderRadius: '18px',
                  padding: '22px 24px',
                  color: '#ffffff',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '14px'
                }}>
                  <div>
                    <div style={{ fontSize: '0.72rem', fontWeight: '800', color: '#38bdf8', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                      ADMIN PRIVATE VAULT • KYC, PAYMENTS &amp; RESOURCES
                    </div>
                    <h2 style={{ fontSize: '1.3rem', fontWeight: '800', color: '#ffffff', margin: '4px 0' }}>
                      Member Documents &amp; Uploaded Images Repository
                    </h2>
                    <p style={{ fontSize: '0.82rem', color: '#cbd5e1', margin: 0 }}>
                      Inspect and download every Aadhaar copy, payment screenshot, family photo, brochure, and product image uploaded by each member.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleSyncDatabase}
                    style={{
                      background: '#f59e0b',
                      color: '#06122c',
                      border: 'none',
                      padding: '10px 16px',
                      borderRadius: '10px',
                      fontSize: '0.82rem',
                      fontWeight: '800',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}
                  >
                    <Repeat size={15} />
                    <span>Refresh from Server</span>
                  </button>
                </div>

                {/* KPI Summary */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '14px' }}>
                  <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '16px' }}>
                    <div style={{ fontSize: '0.7rem', fontWeight: '800', color: '#64748b' }}>AADHAAR KYC COPIES</div>
                    <div style={{ fontSize: '1.4rem', fontWeight: '800', color: '#0369a1', marginTop: '4px' }}>{totalAadhaar}</div>
                  </div>
                  <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '16px' }}>
                    <div style={{ fontSize: '0.7rem', fontWeight: '800', color: '#64748b' }}>PAYMENT RECEIPTS</div>
                    <div style={{ fontSize: '1.4rem', fontWeight: '800', color: '#b45309', marginTop: '4px' }}>{totalReceipts}</div>
                  </div>
                  <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '16px' }}>
                    <div style={{ fontSize: '0.7rem', fontWeight: '800', color: '#64748b' }}>BUSINESS &amp; PRODUCT FILES</div>
                    <div style={{ fontSize: '1.4rem', fontWeight: '800', color: '#7c3aed', marginTop: '4px' }}>{totalBizResources}</div>
                  </div>
                  <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '16px' }}>
                    <div style={{ fontSize: '0.7rem', fontWeight: '800', color: '#64748b' }}>TOTAL MEMBERS TRACKED</div>
                    <div style={{ fontSize: '1.4rem', fontWeight: '800', color: '#0f172a', marginTop: '4px' }}>{chapterMembersList.length}</div>
                  </div>
                </div>

                {/* Search & Category Filter */}
                <div style={{
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '14px',
                  padding: '14px 18px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '12px'
                }}>
                  <div style={{ position: 'relative', minWidth: '240px', flex: 1 }}>
                    <Search size={16} color="#94a3b8" style={{ position: 'absolute', left: '12px', top: '10px' }} />
                    <input
                      type="text"
                      placeholder="Filter by member name, email, business, or ID..."
                      value={docSearchQuery}
                      onChange={(e) => setDocSearchQuery(e.target.value)}
                      style={{ width: '100%', padding: '8px 12px 8px 36px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.82rem', outline: 'none' }}
                    />
                  </div>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    {[
                      { id: 'ALL', label: 'All Uploads' },
                      { id: 'AADHAAR', label: 'Aadhaar KYC' },
                      { id: 'PAYMENT', label: 'Payment Receipts' },
                      { id: 'PROFILE_FAMILY', label: 'Photos (Member & Spouse)' },
                      { id: 'BUSINESS_PRODUCT', label: 'Business Docs & Products' }
                    ].map((pill) => (
                      <button
                        key={pill.id}
                        type="button"
                        onClick={() => setDocCategoryFilter(pill.id)}
                        style={{
                          padding: '6px 12px',
                          borderRadius: '8px',
                          fontSize: '0.76rem',
                          fontWeight: '700',
                          cursor: 'pointer',
                          border: docCategoryFilter === pill.id ? '1px solid #005696' : '1px solid #e2e8f0',
                          background: docCategoryFilter === pill.id ? '#005696' : '#f8fafc',
                          color: docCategoryFilter === pill.id ? '#ffffff' : '#475569'
                        }}
                      >
                        {pill.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Per-Member Document Vault Cards */}
                {memberGroups.length === 0 ? (
                  <div style={{ background: '#ffffff', border: '1px dashed #cbd5e1', borderRadius: '16px', padding: '36px', textAlign: 'center', color: '#64748b', fontSize: '0.88rem' }}>
                    No uploaded documents match your filter right now.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    {memberGroups.map(({ member, visibleDocs }) => (
                      <div key={member.id} style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '18px 20px', boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', paddingBottom: '12px', marginBottom: '14px', borderBottom: '1px solid #f1f5f9' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <img src={member.avatar} alt={member.fullName} style={{ width: '44px', height: '44px', borderRadius: '50%', objectFit: 'cover', border: '2px solid #cbd5e1' }} />
                            <div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                <span style={{ fontWeight: '800', fontSize: '0.94rem', color: '#0b1f44' }}>{member.fullName}</span>
                                <span style={{
                                  fontSize: '0.68rem',
                                  fontWeight: '800',
                                  padding: '2px 8px',
                                  borderRadius: '999px',
                                  background: member.approvalStatus === 'PENDING_APPROVAL' ? '#fef3c7' : '#dcfce7',
                                  color: member.approvalStatus === 'PENDING_APPROVAL' ? '#92400e' : '#166534'
                                }}>
                                  {member.approvalStatus === 'PENDING_APPROVAL' ? 'Pending Approval' : 'Approved'}
                                </span>
                              </div>
                              <div style={{ fontSize: '0.76rem', color: '#64748b' }}>
                                {member.email} • {member.businessName || 'No business name'} • {visibleDocs.length} file(s)
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setInspectionApplicant(member)}
                            style={{ background: '#eff6ff', color: '#0369a1', border: '1px solid #bae6fd', padding: '7px 12px', borderRadius: '8px', fontSize: '0.76rem', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px' }}
                          >
                            <Eye size={14} />
                            <span>Inspect Full Member</span>
                          </button>
                        </div>

                        {visibleDocs.length === 0 ? (
                          <div style={{ fontSize: '0.78rem', color: '#94a3b8', fontStyle: 'italic' }}>
                            No documents or images uploaded by this member yet.
                          </div>
                        ) : (
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '12px' }}>
                            {visibleDocs.map((docItem) => (
                              <div key={docItem.id} style={{ border: '1px solid #e2e8f0', borderRadius: '12px', padding: '10px', background: '#f8fafc', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                <div
                                  onClick={() => setPreviewDocument({
                                    memberName: member.fullName,
                                    memberEmail: member.email,
                                    ...docItem
                                  })}
                                  style={{ position: 'relative', borderRadius: '8px', overflow: 'hidden', background: '#ffffff', border: '1px solid #e2e8f0', height: '132px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                                >
                                  <img
                                    src={docItem.imageUrl}
                                    alt={docItem.title}
                                    style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                                  />
                                </div>
                                <div>
                                  <span style={{ display: 'inline-block', fontSize: '0.64rem', fontWeight: '800', padding: '2px 7px', borderRadius: '999px', background: docItem.badgeBg, color: docItem.badgeColor, marginBottom: '4px' }}>
                                    {docItem.badge}
                                  </span>
                                  <div style={{ fontSize: '0.8rem', fontWeight: '800', color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                    {docItem.title}
                                  </div>
                                  <div style={{ fontSize: '0.7rem', color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                    {docItem.subtitle}
                                  </div>
                                </div>
                                <div style={{ display: 'flex', gap: '6px', marginTop: 'auto' }}>
                                  <button
                                    type="button"
                                    onClick={() => setPreviewDocument({
                                      memberName: member.fullName,
                                      memberEmail: member.email,
                                      ...docItem
                                    })}
                                    style={{ flex: 1, background: '#ffffff', color: '#0369a1', border: '1px solid #bae6fd', padding: '5px 8px', borderRadius: '7px', fontSize: '0.72rem', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}
                                  >
                                    <Eye size={13} />
                                    <span>Preview</span>
                                  </button>
                                  <a
                                    href={docItem.imageUrl}
                                    download={docItem.fileName}
                                    style={{ flex: 1, background: '#005696', color: '#ffffff', textDecoration: 'none', padding: '5px 8px', borderRadius: '7px', fontSize: '0.72rem', fontWeight: '700', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}
                                  >
                                    <Download size={13} />
                                    <span>Download</span>
                                  </a>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })()}
        </main>
      </div>

      {/* LIGHTBOX MODAL: DOCUMENT / RESOURCE FULL PREVIEW */}
      {previewDocument && (
        <div
          onClick={() => setPreviewDocument(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1400,
            background: 'rgba(6, 18, 44, 0.82)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px'
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: '#ffffff',
              borderRadius: '18px',
              width: '100%',
              maxWidth: '760px',
              maxHeight: '92vh',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 24px 60px rgba(0,0,0,0.35)'
            }}
          >
            <div style={{ padding: '14px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
              <div>
                <div style={{ fontSize: '0.7rem', fontWeight: '800', color: '#0369a1', textTransform: 'uppercase' }}>
                  {previewDocument.memberName} • {previewDocument.badge}
                </div>
                <div style={{ fontSize: '1rem', fontWeight: '800', color: '#0b1f44' }}>{previewDocument.title}</div>
                <div style={{ fontSize: '0.74rem', color: '#64748b' }}>{previewDocument.subtitle}</div>
              </div>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <a
                  href={previewDocument.imageUrl}
                  download={previewDocument.fileName}
                  style={{ background: '#005696', color: '#ffffff', textDecoration: 'none', padding: '7px 14px', borderRadius: '8px', fontSize: '0.78rem', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '5px' }}
                >
                  <Download size={14} />
                  <span>Download</span>
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewDocument(null)}
                  style={{ background: '#f1f5f9', border: 'none', borderRadius: '8px', padding: '7px', cursor: 'pointer', color: '#475569' }}
                >
                  <X size={18} />
                </button>
              </div>
            </div>
            <div style={{ padding: '20px', background: '#f8fafc', overflowY: 'auto', textAlign: 'center' }}>
              <img
                src={previewDocument.imageUrl}
                alt={previewDocument.title}
                style={{ maxWidth: '100%', maxHeight: '70vh', borderRadius: '12px', objectFit: 'contain', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }}
              />
            </div>
          </div>
        </div>
      )}

      {/* SUB-MODAL: COMPLETE MEMBER & SIGNUP APPLICATION INSPECTOR */}
      {inspectionApplicant && (
        <div style={{
          position: 'fixed',
          inset: 0,
          zIndex: 1350,
          background: 'rgba(15, 23, 42, 0.72)',
          backdropFilter: 'blur(5px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '16px'
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '20px',
            width: '100%',
            maxWidth: '720px',
            maxHeight: '92vh',
            overflowY: 'auto',
            padding: '24px',
            boxShadow: '0 24px 48px rgba(0,0,0,0.26)'
          }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', paddingBottom: '16px', borderBottom: '1px solid #e2e8f0', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <img
                  src={inspectionApplicant.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80'}
                  alt={inspectionApplicant.fullName}
                  style={{ width: '54px', height: '54px', borderRadius: '50%', objectFit: 'cover', border: '2px solid #cbd5e1' }}
                />
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span style={{
                      fontSize: '0.68rem',
                      fontWeight: '800',
                      textTransform: 'uppercase',
                      padding: '2px 8px',
                      borderRadius: '999px',
                      background: inspectionApplicant.approvalStatus === 'PENDING_APPROVAL' ? '#fef3c7' : '#dcfce7',
                      color: inspectionApplicant.approvalStatus === 'PENDING_APPROVAL' ? '#92400e' : '#166534'
                    }}>
                      {inspectionApplicant.approvalStatus === 'PENDING_APPROVAL' ? 'Pending Admin Approval' : 'Approved Member'}
                    </span>
                    {inspectionApplicant.source && (
                      <span style={{ fontSize: '0.7rem', fontWeight: '700', color: '#64748b' }}>
                        Source: {inspectionApplicant.source}
                      </span>
                    )}
                  </div>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: '800', color: '#0b1f44', margin: '3px 0 2px' }}>
                    {inspectionApplicant.fullName}
                  </h3>
                  <div style={{ fontSize: '0.76rem', color: '#475569' }}>
                    {inspectionApplicant.membershipId || 'No ID'} • {inspectionApplicant.chapter || 'JCI Tirupati Innovations'} • {inspectionApplicant.designation || inspectionApplicant.roleTitle}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInspectionApplicant(null)}
                style={{ background: '#f1f5f9', border: 'none', borderRadius: '8px', padding: '7px', cursor: 'pointer', color: '#475569' }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {/* 1. Personal & JCI Details */}
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '14px 16px' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: '800', color: '#005696', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '10px' }}>
                  1. Personal &amp; JCI Membership Details
                </div>
                <div style={{ fontSize: '0.82rem', color: '#334155', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '8px 14px' }}>
                  <div><strong>Affiliation:</strong> {inspectionApplicant.affiliationType === 'OTHER_LO' ? `Partner LO (${inspectionApplicant.homeChapter || inspectionApplicant.chapter})` : 'Host LO (JCI Tirupati Innovations)'}</div>
                  <div><strong>JCI ID / Zone:</strong> {inspectionApplicant.membershipId || 'Pending'} ({inspectionApplicant.homeZone || 'Zone XXVI'})</div>
                  <div><strong>Email:</strong> {inspectionApplicant.email || 'N/A'}</div>
                  <div><strong>Phone:</strong> {inspectionApplicant.phone || 'N/A'}</div>
                  <div><strong>Blood Group:</strong> {inspectionApplicant.bloodGroup || 'N/A'}</div>
                  <div><strong>Birthday:</strong> {inspectionApplicant.birthday || 'Not provided'}</div>
                  <div><strong>Marital Status:</strong> {inspectionApplicant.maritalStatus === 'MARRIED' ? 'Married' : 'Unmarried / Single'}</div>
                  {inspectionApplicant.maritalStatus === 'MARRIED' && (
                    <div><strong>Wedding Anniversary:</strong> {inspectionApplicant.anniversary || 'Not specified'}</div>
                  )}
                </div>

                {inspectionApplicant.jciJourney?.bio && (
                  <div style={{ marginTop: '10px', paddingTop: '10px', borderTop: '1px solid #e2e8f0', fontSize: '0.8rem', color: '#475569' }}>
                    <strong style={{ color: '#0f172a' }}>JCI Bio / Introduction:</strong> {inspectionApplicant.jciJourney.bio}
                  </div>
                )}

                {inspectionApplicant.maritalStatus === 'MARRIED' && (inspectionApplicant.spouseAvatar || inspectionApplicant.spouseName) && (
                  <div style={{ marginTop: '12px', display: 'flex', alignItems: 'center', gap: '12px', background: '#fff1f2', border: '1px solid #fecdd3', borderRadius: '12px', padding: '10px 14px' }}>
                    {inspectionApplicant.spouseAvatar && (
                      <img
                        src={inspectionApplicant.spouseAvatar}
                        alt="Spouse"
                        style={{ width: '54px', height: '54px', borderRadius: '50%', objectFit: 'cover', border: '2px solid #e11d48' }}
                      />
                    )}
                    <div style={{ fontSize: '0.8rem', color: '#9f1239' }}>
                      <strong>Spouse Details</strong>
                      {inspectionApplicant.spouseName && <div>Name: {inspectionApplicant.spouseName}</div>}
                      {inspectionApplicant.anniversary && <div>Anniversary Date: {inspectionApplicant.anniversary}</div>}
                    </div>
                  </div>
                )}

                {inspectionApplicant.aadhaarProof?.image ? (
                  <div style={{ marginTop: '12px', background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: '12px', padding: '12px 14px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap', gap: '6px' }}>
                      <strong style={{ fontSize: '0.78rem', color: '#0369a1' }}>
                        Aadhaar KYC Copy {inspectionApplicant.aadhaarProof.aadhaarNumber ? `(${inspectionApplicant.aadhaarProof.aadhaarNumber})` : ''}
                      </strong>
                      <a
                        href={inspectionApplicant.aadhaarProof.image}
                        download={inspectionApplicant.aadhaarProof.fileName || `${inspectionApplicant.fullName}-aadhaar.jpg`}
                        style={{ fontSize: '0.74rem', fontWeight: '700', color: '#0284c7', textDecoration: 'underline' }}
                      >
                        Download Aadhaar
                      </a>
                    </div>
                    <img
                      src={inspectionApplicant.aadhaarProof.image}
                      alt="Member Aadhaar Copy"
                      style={{ maxWidth: '100%', maxHeight: '240px', borderRadius: '8px', border: '1px solid #bae6fd', objectFit: 'contain' }}
                    />
                  </div>
                ) : (
                  <div style={{ marginTop: '10px', fontSize: '0.76rem', color: '#64748b' }}>
                    <strong>Aadhaar KYC Copy:</strong> Not uploaded yet
                  </div>
                )}
              </div>

              {/* 2. Business Profile */}
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '14px 16px' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: '800', color: '#005696', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '10px' }}>
                  2. Business / Enterprise Details
                </div>
                <div style={{ fontSize: '0.82rem', color: '#334155', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '8px 14px' }}>
                  <div><strong>Business Name:</strong> {inspectionApplicant.businessName || 'Not provided'}</div>
                  <div><strong>Category:</strong> {inspectionApplicant.businessCategory || 'Not specified'}</div>
                  <div><strong>Business WhatsApp:</strong> {inspectionApplicant.whatsapp || inspectionApplicant.phone || 'Not provided'}</div>
                  <div><strong>Website:</strong> {inspectionApplicant.website ? <a href={inspectionApplicant.website.startsWith('http') ? inspectionApplicant.website : `https://${inspectionApplicant.website}`} target="_blank" rel="noreferrer" style={{ color: '#0284c7' }}>{inspectionApplicant.website}</a> : 'Not provided'}</div>
                  <div style={{ gridColumn: '1 / -1' }}><strong>Tagline / Summary:</strong> {inspectionApplicant.businessTagline || 'Not provided'}</div>
                  <div style={{ gridColumn: '1 / -1' }}><strong>Business Address:</strong> {inspectionApplicant.businessAddress || 'Not provided'}</div>
                  {inspectionApplicant.memberDiscount && (
                    <div style={{ gridColumn: '1 / -1', color: '#047857' }}><strong>Jaycee Member Privilege / Discount:</strong> {inspectionApplicant.memberDiscount}</div>
                  )}
                  {inspectionApplicant.socialLinks && Object.values(inspectionApplicant.socialLinks).some((v) => String(v || '').trim()) && (
                    <div style={{ gridColumn: '1 / -1', marginTop: '4px' }}>
                      <strong style={{ display: 'block', marginBottom: '6px' }}>Social Media Handles:</strong>
                      <MemberSocialLinks links={inspectionApplicant.socialLinks} size="sm" theme="light" showLabels />
                    </div>
                  )}
                </div>
              </div>

              {/* 3. Products & Services Submitted */}
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '14px 16px' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: '800', color: '#005696', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '10px' }}>
                  3. Products &amp; Services ({Array.isArray(inspectionApplicant.products) ? inspectionApplicant.products.length : 0})
                </div>
                {Array.isArray(inspectionApplicant.products) && inspectionApplicant.products.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {inspectionApplicant.products.map((prod, pIdx) => {
                      const prodStatus = getProductApprovalStatus(prod);
                      return (
                        <div key={prod.id || pIdx} style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '10px 12px', fontSize: '0.8rem' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                              <strong style={{ color: '#0b1f44', fontSize: '0.86rem' }}>{prod.name}</strong>
                              <span style={{
                                fontSize: '0.66rem',
                                fontWeight: '800',
                                padding: '2px 7px',
                                borderRadius: '999px',
                                background: prodStatus === 'APPROVED' ? '#dcfce7' : prodStatus === 'PENDING_APPROVAL' ? '#fef3c7' : '#fee2e2',
                                color: prodStatus === 'APPROVED' ? '#166534' : prodStatus === 'PENDING_APPROVAL' ? '#92400e' : '#b91c1c'
                              }}>
                                {prodStatus === 'APPROVED' ? 'LIVE' : prodStatus === 'PENDING_APPROVAL' ? 'PENDING' : 'REJECTED'}
                              </span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                              <span style={{
                                fontSize: '0.72rem',
                                fontWeight: '700',
                                padding: '2px 8px',
                                borderRadius: '999px',
                                background: prod.displayMode === 'ENQUIRY' ? '#fef3c7' : '#e0f2fe',
                                color: prod.displayMode === 'ENQUIRY' ? '#92400e' : '#0369a1'
                              }}>
                                {prod.displayMode === 'ENQUIRY' ? 'Enquiry Only' : (prod.price || 'Price Mode')}
                              </span>
                              {prodStatus !== 'APPROVED' && (
                                <button
                                  type="button"
                                  onClick={() => handleModerateProduct(inspectionApplicant, prod, pIdx, 'APPROVE')}
                                  style={{ background: '#10b981', color: '#ffffff', border: 'none', padding: '3px 8px', borderRadius: '6px', fontSize: '0.7rem', fontWeight: '700', cursor: 'pointer' }}
                                >
                                  Approve
                                </button>
                              )}
                              {prodStatus !== 'REJECTED' && (
                                <button
                                  type="button"
                                  onClick={() => handleModerateProduct(inspectionApplicant, prod, pIdx, 'REJECT', 'Please update offering details')}
                                  style={{ background: '#fee2e2', color: '#b91c1c', border: 'none', padding: '3px 8px', borderRadius: '6px', fontSize: '0.7rem', fontWeight: '700', cursor: 'pointer' }}
                                >
                                  Reject
                                </button>
                              )}
                            </div>
                          </div>
                          {prod.category && <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '2px' }}>Category: {prod.category}</div>}
                          {prod.desc && <div style={{ color: '#475569', marginTop: '4px' }}>{prod.desc}</div>}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div style={{ fontSize: '0.8rem', color: '#64748b', fontStyle: 'italic' }}>
                    Applicant did not add products/services during signup (can add anytime from dashboard).
                  </div>
                )}
              </div>

              {/* 4. Membership Payment Proof OR Partner LO Credentials */}
              {inspectionApplicant.affiliationType === 'OTHER_LO' ? (
                <div style={{ border: '1px solid #a5b4fc', background: '#eef2ff', borderRadius: '14px', padding: '14px 16px' }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: '800', color: '#3730a3', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '10px' }}>
                    4. Partner LO Jaycee Verification (No Host LO Fee)
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#312e81', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '8px', marginBottom: '10px' }}>
                    <div><strong>Home JCI LO:</strong> {inspectionApplicant.homeChapter || inspectionApplicant.chapter}</div>
                    <div><strong>Existing JCI ID:</strong> {inspectionApplicant.membershipId || 'N/A'}</div>
                    <div><strong>Zone:</strong> {inspectionApplicant.homeZone || 'Zone XXVI (26)'}</div>
                    <div><strong>Designation:</strong> {inspectionApplicant.designation || 'Partner LO Member'}</div>
                  </div>
                  {inspectionApplicant.jciIdProof?.image ? (
                    <div style={{ textAlign: 'center', marginTop: '8px' }}>
                      <img
                        src={inspectionApplicant.jciIdProof.image}
                        alt="JCI ID Card"
                        style={{ maxWidth: '100%', maxHeight: '320px', borderRadius: '10px', border: '1px solid #818cf8', objectFit: 'contain' }}
                      />
                    </div>
                  ) : (
                    <div style={{ fontSize: '0.78rem', color: '#4338ca' }}>
                      No JCI ID card photo uploaded — verify Member ID with {inspectionApplicant.homeChapter || 'Home LO'}.
                    </div>
                  )}
                </div>
              ) : (
              <div style={{ border: '1px solid #fde68a', background: '#fffbeb', borderRadius: '14px', padding: '14px 16px' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: '800', color: '#92400e', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '10px' }}>
                  4. Membership Fee Payment Proof
                </div>
                <div style={{ fontSize: '0.8rem', color: '#78350f', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '8px', marginBottom: '10px' }}>
                  <div><strong>Fee Amount:</strong> {inspectionApplicant.paymentProof?.feeAmount || 'N/A'}</div>
                  <div><strong>UTR Reference:</strong> {inspectionApplicant.paymentProof?.utr || 'Not entered'}</div>
                  <div><strong>Payment Date:</strong> {inspectionApplicant.paymentProof?.paidDate || 'Not specified'}</div>
                </div>
                {inspectionApplicant.paymentProof?.receiptImage ? (
                  <div style={{ textAlign: 'center', marginTop: '8px' }}>
                    <img
                      src={inspectionApplicant.paymentProof.receiptImage}
                      alt="Applicant Payment Receipt"
                      style={{ maxWidth: '100%', maxHeight: '360px', borderRadius: '10px', border: '1px solid #fcd34d', objectFit: 'contain' }}
                    />
                  </div>
                ) : (
                  <div style={{ fontSize: '0.78rem', color: '#92400e', textAlign: 'center', padding: '8px' }}>
                    No payment screenshot image uploaded.
                  </div>
                )}
              </div>
              )}

              {/* Modal Actions */}
              <div style={{ display: 'flex', gap: '10px', marginTop: '4px', flexWrap: 'wrap' }}>
                {inspectionApplicant.approvalStatus === 'PENDING_APPROVAL' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        const targetId = inspectionApplicant.id;
                        setInspectionApplicant(null);
                        handleApprovePendingMember(targetId);
                      }}
                      style={{ flex: 1, background: '#10b981', color: '#ffffff', border: 'none', padding: '11px 16px', borderRadius: '10px', fontSize: '0.84rem', fontWeight: '700', cursor: 'pointer' }}
                    >
                      Approve Payment &amp; Go Live
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const targetId = inspectionApplicant.id;
                        setInspectionApplicant(null);
                        handleRejectPendingMember(targetId);
                      }}
                      style={{ background: '#fee2e2', color: '#b91c1c', border: '1px solid #fecaca', padding: '11px 16px', borderRadius: '10px', fontSize: '0.84rem', fontWeight: '700', cursor: 'pointer' }}
                    >
                      Reject
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      const target = inspectionApplicant;
                      setInspectionApplicant(null);
                      setEditingUser({ ...target });
                      setShowEditUserModal(true);
                    }}
                    style={{ flex: 1, background: '#005696', color: '#ffffff', border: 'none', padding: '11px 16px', borderRadius: '10px', fontSize: '0.84rem', fontWeight: '700', cursor: 'pointer' }}
                  >
                    Edit Profile &amp; Portfolio
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setInspectionApplicant(null)}
                  style={{ background: '#f1f5f9', color: '#334155', border: '1px solid #cbd5e1', padding: '11px 20px', borderRadius: '10px', fontSize: '0.84rem', fontWeight: '700', cursor: 'pointer' }}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          SUB-MODAL: CREATE NEW USER / APPOINT OFFICER
         ========================================================================= */}
      {showCreateUserModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          zIndex: 1250,
          background: 'rgba(15, 23, 42, 0.6)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '16px'
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '18px',
            width: '100%',
            maxWidth: '500px',
            padding: '24px',
            boxShadow: '0 20px 40px rgba(0,0,0,0.1)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: '800', color: '#0f172a', margin: 0 }}>
                  {isSuperAdmin ? 'Create New System User' : 'Appoint Officer / Add Member'}
                </h3>
                <span style={{ fontSize: '0.74rem', color: '#64748b' }}>
                  Assign role, official portfolio & login credentials
                </span>
              </div>
              <button onClick={() => setShowCreateUserModal(false)} style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateUser} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '0.74rem', color: '#64748b', display: 'block', marginBottom: '4px', fontWeight: '700' }}>
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. S. Karthik Reddy"
                  value={newUserForm.fullName}
                  onChange={(e) => setNewUserForm({ ...newUserForm, fullName: e.target.value })}
                  style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 12px', fontSize: '0.84rem' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '0.74rem', color: '#64748b', display: 'block', marginBottom: '4px', fontWeight: '700' }}>
                    Email (Login ID)
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="name@innovations.com"
                    value={newUserForm.email}
                    onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })}
                    style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 12px', fontSize: '0.84rem' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.74rem', color: '#64748b', display: 'block', marginBottom: '4px', fontWeight: '700' }}>
                    Password
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Min 6 characters"
                    value={newUserForm.password}
                    onChange={(e) => setNewUserForm({ ...newUserForm, password: e.target.value })}
                    style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 12px', fontSize: '0.84rem' }}
                  />
                </div>
              </div>

              {/* Chapter Affiliation (Host LO vs Tirupati Partner LO President/Secretary) */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '10px' }}>
                <div>
                  <label style={{ fontSize: '0.72rem', color: '#475569', display: 'block', marginBottom: '4px', fontWeight: '700' }}>
                    Chapter Affiliation
                  </label>
                  <select
                    value={newUserForm.affiliationType || 'HOST_LO'}
                    onChange={(e) => {
                      const nextAff = e.target.value;
                      setNewUserForm({
                        ...newUserForm,
                        affiliationType: nextAff,
                        role: nextAff === 'OTHER_LO' ? 'partner_leader' : (newUserForm.role === 'partner_leader' ? 'member' : newUserForm.role),
                        homeChapter: nextAff === 'OTHER_LO' ? 'JCI Tirupati' : 'JCI Tirupati Innovations',
                        designation: nextAff === 'OTHER_LO' ? 'LO President' : newUserForm.designation
                      });
                    }}
                    style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '7px 10px', fontSize: '0.8rem', background: '#ffffff' }}
                  >
                    <option value="HOST_LO">JCI Tirupati Innovations (Host LO)</option>
                    <option value="OTHER_LO">Other Tirupati JCI LO (President / Secretary)</option>
                  </select>
                </div>

                {newUserForm.affiliationType === 'OTHER_LO' ? (
                  <div>
                    <label style={{ fontSize: '0.72rem', color: '#4338ca', display: 'block', marginBottom: '4px', fontWeight: '700' }}>
                      Tirupati Partner Chapter (LO)
                    </label>
                    <select
                      value={newUserForm.homeChapter || 'JCI Tirupati'}
                      onChange={(e) => setNewUserForm({ ...newUserForm, homeChapter: e.target.value })}
                      style={{ width: '100%', border: '1px solid #818cf8', borderRadius: '8px', padding: '7px 10px', fontSize: '0.8rem', background: '#eef2ff', color: '#312e81', fontWeight: '700' }}
                    >
                      <option value="JCI Tirupati">JCI Tirupati</option>
                      <option value="JCI Tirupati Odyssey">JCI Tirupati Odyssey</option>
                      <option value="JCI Tirupati Power">JCI Tirupati Power</option>
                      <option value="JCI Tirupati Smart City">JCI Tirupati Smart City</option>
                      <option value="Other">Other Tirupati / Zone XXVI LO</option>
                    </select>
                  </div>
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', fontSize: '0.72rem', color: '#64748b', lineHeight: 1.4 }}>
                    Select "Other Tirupati JCI LO" to create a login for another Tirupati LO President or Secretary to create &amp; promote projects.
                  </div>
                )}
              </div>

              {newUserForm.affiliationType === 'OTHER_LO' && newUserForm.homeChapter === 'Other' && (
                <div>
                  <label style={{ fontSize: '0.74rem', color: '#4338ca', display: 'block', marginBottom: '4px', fontWeight: '700' }}>
                    Specify Partner JCI LO Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. JCI Tirupati Golden"
                    value={newUserForm.customChapter || ''}
                    onChange={(e) => setNewUserForm({ ...newUserForm, customChapter: e.target.value })}
                    style={{ width: '100%', border: '1px solid #818cf8', borderRadius: '8px', padding: '8px 12px', fontSize: '0.84rem' }}
                  />
                </div>
              )}

              {canAssignSuperAdmin && (
                <div>
                  <label style={{ fontSize: '0.74rem', color: '#92400e', display: 'block', marginBottom: '4px', fontWeight: '800' }}>
                    System Access Role
                  </label>
                  <select
                    value={newUserForm.role || 'member'}
                    onChange={(e) => {
                      const nextRole = e.target.value;
                      setNewUserForm({
                        ...newUserForm,
                        role: nextRole,
                        designation: nextRole === 'super_admin' ? 'Super Admin — All LOs' : newUserForm.designation
                      });
                    }}
                    style={{ width: '100%', border: '1px solid #fcd34d', background: '#fffbeb', borderRadius: '8px', padding: '8px 12px', fontSize: '0.84rem', fontWeight: '700', color: '#0b1f44' }}
                  >
                    <option value="member">General Member</option>
                    <option value="officer">Chapter Officer</option>
                    <option value="partner_leader">Partner LO Leader (Projects)</option>
                    <option value="president">President (LO Admin)</option>
                    <option value="super_admin">Super Admin (All LOs Controller)</option>
                  </select>
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '0.74rem', color: '#64748b', display: 'block', marginBottom: '4px', fontWeight: '700' }}>
                    Member Type
                  </label>
                  <select
                    value={newUserForm.memberTypeId || ''}
                    onChange={(e) => {
                      const selectedType = memberTypes.find(t => t.id === e.target.value);
                      if (selectedType) {
                        const isPartnerType = selectedType.baseRole === 'partner_leader';
                        setNewUserForm({
                          ...newUserForm,
                          memberTypeId: selectedType.id,
                          memberTypeName: selectedType.name,
                          memberTypeSection: selectedType.section,
                          role: selectedType.baseRole,
                          affiliationType: isPartnerType ? 'OTHER_LO' : newUserForm.affiliationType,
                          homeChapter: isPartnerType && newUserForm.homeChapter === 'JCI Tirupati Innovations' ? 'JCI Tirupati' : newUserForm.homeChapter,
                          designation: selectedType.portfolios[0] || selectedType.name
                        });
                      }
                    }}
                    style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 12px', fontSize: '0.84rem' }}
                  >
                    {memberTypes.map((mt) => (
                      <option key={mt.id} value={mt.id}>{mt.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '0.74rem', color: '#64748b', display: 'block', marginBottom: '4px', fontWeight: '700' }}>
                    Inner Portfolio / Designation
                  </label>
                  <input
                    type="text"
                    list="create-user-portfolios-list"
                    placeholder="e.g. VP - Business"
                    value={newUserForm.designation}
                    onChange={(e) => setNewUserForm({ ...newUserForm, designation: e.target.value })}
                    style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 12px', fontSize: '0.84rem' }}
                  />
                  <datalist id="create-user-portfolios-list">
                    {(memberTypes.find(t => t.id === newUserForm.memberTypeId)?.portfolios || []).map((pf) => (
                      <option key={pf} value={pf} />
                    ))}
                  </datalist>
                </div>
              </div>

              {(memberTypes.find(t => t.id === newUserForm.memberTypeId)?.portfolios || []).length > 0 && (
                <div>
                  <label style={{ fontSize: '0.7rem', color: '#64748b', display: 'block', marginBottom: '4px', fontWeight: '600' }}>
                    Quick Select Portfolio in {memberTypes.find(t => t.id === newUserForm.memberTypeId)?.name}:
                  </label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {(memberTypes.find(t => t.id === newUserForm.memberTypeId)?.portfolios || []).map((pf) => (
                      <button
                        key={pf}
                        type="button"
                        onClick={() => setNewUserForm({ ...newUserForm, designation: pf })}
                        style={{
                          padding: '4px 10px',
                          borderRadius: '999px',
                          fontSize: '0.72rem',
                          fontWeight: '700',
                          cursor: 'pointer',
                          border: newUserForm.designation === pf ? '1.5px solid #005696' : '1px solid #cbd5e1',
                          background: newUserForm.designation === pf ? '#e0f2fe' : '#f8fafc',
                          color: newUserForm.designation === pf ? '#005696' : '#475569'
                        }}
                      >
                        {pf}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '0.74rem', color: '#64748b', display: 'block', marginBottom: '4px', fontWeight: '700' }}>
                    Phone Number
                  </label>
                  <input
                    type="text"
                    placeholder="+91 98490 12345"
                    value={newUserForm.phone}
                    onChange={(e) => setNewUserForm({ ...newUserForm, phone: e.target.value })}
                    style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 12px', fontSize: '0.84rem' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.74rem', color: '#64748b', display: 'block', marginBottom: '4px', fontWeight: '700' }}>
                    Enterprise Name
                  </label>
                  <input
                    type="text"
                    placeholder="Company name"
                    value={newUserForm.businessName}
                    onChange={(e) => setNewUserForm({ ...newUserForm, businessName: e.target.value })}
                    style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 12px', fontSize: '0.84rem' }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                <button
                  type="button"
                  onClick={() => setShowCreateUserModal(false)}
                  style={{ flex: 1, background: '#f1f5f9', border: 'none', color: '#475569', padding: '9px', borderRadius: '8px', fontSize: '0.82rem', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{ flex: 1, background: '#005696', border: 'none', color: '#ffffff', padding: '9px', borderRadius: '8px', fontSize: '0.82rem', fontWeight: '700', cursor: 'pointer' }}
                >
                  Confirm & Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          SUB-MODAL: LOG NEW LEAD
         ========================================================================= */}
      {showAddLeadModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          zIndex: 1200,
          background: 'rgba(15, 23, 42, 0.6)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '16px'
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '16px',
            width: '100%',
            maxWidth: '480px',
            padding: '24px',
            boxShadow: '0 20px 40px rgba(0,0,0,0.1)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '1.15rem', fontWeight: '700', color: '#0f172a', margin: 0 }}>
                Log New Lead / Pass Referral
              </h3>
              <button onClick={() => setShowAddLeadModal(false)} style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateLead} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '0.74rem', color: '#64748b', display: 'block', marginBottom: '4px' }}>Requirement / Project Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 10kW Rooftop Solar Installation"
                  value={newLeadForm.title}
                  onChange={(e) => setNewLeadForm({ ...newLeadForm, title: e.target.value })}
                  style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 12px', fontSize: '0.84rem' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '0.74rem', color: '#64748b', display: 'block', marginBottom: '4px' }}>Client Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Mr. K. Rajesh"
                    value={newLeadForm.clientName}
                    onChange={(e) => setNewLeadForm({ ...newLeadForm, clientName: e.target.value })}
                    style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 12px', fontSize: '0.84rem' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.74rem', color: '#64748b', display: 'block', marginBottom: '4px' }}>Phone Number</label>
                  <input
                    type="text"
                    placeholder="+91 98490 12345"
                    value={newLeadForm.clientPhone}
                    onChange={(e) => setNewLeadForm({ ...newLeadForm, clientPhone: e.target.value })}
                    style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 12px', fontSize: '0.84rem' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '0.74rem', color: '#64748b', display: 'block', marginBottom: '4px' }}>Est. Deal Value (₹)</label>
                  <input
                    type="number"
                    placeholder="50000"
                    value={newLeadForm.estimatedValueINR}
                    onChange={(e) => setNewLeadForm({ ...newLeadForm, estimatedValueINR: e.target.value })}
                    style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 12px', fontSize: '0.84rem' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.74rem', color: '#64748b', display: 'block', marginBottom: '4px' }}>Lead Source</label>
                  <select
                    value={newLeadForm.source}
                    onChange={(e) => setNewLeadForm({ ...newLeadForm, source: e.target.value })}
                    style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 12px', fontSize: '0.84rem' }}
                  >
                    <option value="Website Public Directory / WhatsApp Click">Website Directory</option>
                    <option value="P2P Jaycee Referral">P2P Jaycee Referral</option>
                    <option value="Social Media / Flyer Link">Social Media Flyer</option>
                    <option value="Digital Visiting Card QR Scan">Digital Card QR Scan</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.74rem', color: '#64748b', display: 'block', marginBottom: '4px' }}>Notes</label>
                <textarea
                  rows={2}
                  value={newLeadForm.notes}
                  onChange={(e) => setNewLeadForm({ ...newLeadForm, notes: e.target.value })}
                  style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 12px', fontSize: '0.84rem' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                <button
                  type="button"
                  onClick={() => setShowAddLeadModal(false)}
                  style={{ flex: 1, background: '#f1f5f9', border: 'none', color: '#475569', padding: '9px', borderRadius: '8px', fontSize: '0.82rem', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{ flex: 1, background: '#005696', border: 'none', color: '#ffffff', padding: '9px', borderRadius: '8px', fontSize: '0.82rem', fontWeight: '700', cursor: 'pointer' }}
                >
                  Save Lead
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          SUB-MODAL: CONFIRM CLOSED WON VALUE & THANK REFERRER
         ========================================================================= */}
      {closingLeadModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          zIndex: 1300,
          background: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '16px'
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '16px',
            width: '100%',
            maxWidth: '460px',
            padding: '24px',
            boxShadow: '0 20px 40px rgba(0,0,0,0.16)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <h3 style={{ fontSize: '1.15rem', fontWeight: '800', color: '#0b1f44', margin: 0 }}>
                Confirm Closed Deal Value
              </h3>
              <button onClick={() => setClosingLeadModal(null)} style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>
            <p style={{ fontSize: '0.82rem', color: '#64748b', marginBottom: '14px' }}>
              Record the final closed revenue for <strong>{closingLeadModal.lead.title}</strong> to update your conversion metrics and chapter tracker.
            </p>
            <form onSubmit={handleConfirmCloseWon} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: '700', color: '#334155', display: 'block', marginBottom: '4px' }}>
                  Final Closed Value in INR (₹) *
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  placeholder="e.g. 125000"
                  value={closingLeadModal.closedValueINR}
                  onChange={(e) => setClosingLeadModal({ ...closingLeadModal, closedValueINR: e.target.value })}
                  style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '10px 12px', fontSize: '1rem', fontWeight: '800' }}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: '700', color: '#334155', display: 'block', marginBottom: '4px' }}>
                  Closing Notes / Reference
                </label>
                <textarea
                  rows={2}
                  value={closingLeadModal.notes}
                  onChange={(e) => setClosingLeadModal({ ...closingLeadModal, notes: e.target.value })}
                  style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 12px', fontSize: '0.84rem' }}
                />
              </div>
              {closingLeadModal.lead.referredByUserId && (
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '10px', padding: '10px 12px', fontSize: '0.8rem', color: '#92400e', fontWeight: '700', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={closingLeadModal.sendThankYou}
                    onChange={(e) => setClosingLeadModal({ ...closingLeadModal, sendThankYou: e.target.checked })}
                  />
                  <span>Notify &amp; Thank Referrer ({closingLeadModal.lead.referrerName})</span>
                </label>
              )}
              <div style={{ display: 'flex', gap: '10px', marginTop: '4px' }}>
                <button type="button" onClick={() => setClosingLeadModal(null)} style={{ flex: 1, background: '#f1f5f9', border: 'none', color: '#475569', padding: '9px', borderRadius: '8px', fontSize: '0.82rem', cursor: 'pointer' }}>
                  Cancel
                </button>
                <button type="submit" style={{ flex: 1, background: '#059669', border: 'none', color: '#ffffff', padding: '9px', borderRadius: '8px', fontSize: '0.82rem', fontWeight: '700', cursor: 'pointer' }}>
                  Confirm Deal Won
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          SUB-MODAL: EDIT FOLLOW-UP & NOTES
         ========================================================================= */}
      {editFollowUpModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          zIndex: 1300,
          background: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '16px'
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '16px',
            width: '100%',
            maxWidth: '440px',
            padding: '24px',
            boxShadow: '0 20px 40px rgba(0,0,0,0.16)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: '800', color: '#0b1f44', margin: 0 }}>
                Update Follow-Up &amp; Notes
              </h3>
              <button onClick={() => setEditFollowUpModal(null)} style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>
            <div style={{ fontSize: '0.8rem', color: '#64748b', marginBottom: '12px' }}>{editFollowUpModal.title}</div>
            <form onSubmit={handleSaveFollowUpUpdate} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#334155', display: 'block', marginBottom: '4px' }}>Next Follow-Up Date</label>
                  <input
                    type="date"
                    required
                    value={editFollowUpModal.nextFollowUpDate}
                    onChange={(e) => setEditFollowUpModal({ ...editFollowUpModal, nextFollowUpDate: e.target.value })}
                    style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 10px', fontSize: '0.84rem' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#334155', display: 'block', marginBottom: '4px' }}>Est. Deal Value (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={editFollowUpModal.estimatedValueINR}
                    onChange={(e) => setEditFollowUpModal({ ...editFollowUpModal, estimatedValueINR: e.target.value })}
                    style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 10px', fontSize: '0.84rem' }}
                  />
                </div>
              </div>
              <div>
                <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#334155', display: 'block', marginBottom: '4px' }}>Call / Discussion Notes</label>
                <textarea
                  rows={3}
                  value={editFollowUpModal.notes}
                  onChange={(e) => setEditFollowUpModal({ ...editFollowUpModal, notes: e.target.value })}
                  style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 10px', fontSize: '0.84rem' }}
                />
              </div>
              <div style={{ display: 'flex', gap: '10px', marginTop: '4px' }}>
                <button type="button" onClick={() => setEditFollowUpModal(null)} style={{ flex: 1, background: '#f1f5f9', border: 'none', color: '#475569', padding: '9px', borderRadius: '8px', fontSize: '0.82rem', cursor: 'pointer' }}>
                  Cancel
                </button>
                <button type="submit" style={{ flex: 1, background: '#005696', border: 'none', color: '#ffffff', padding: '9px', borderRadius: '8px', fontSize: '0.82rem', fontWeight: '700', cursor: 'pointer' }}>
                  Save Update
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          SUB-MODAL: ADD PRODUCT
         ========================================================================= */}
      {showAddProductModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          zIndex: 1200,
          background: 'rgba(15, 23, 42, 0.6)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '16px'
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '16px',
            width: '100%',
            maxWidth: '540px',
            maxHeight: '90vh',
            overflowY: 'auto',
            padding: '24px',
            boxShadow: '0 20px 40px rgba(0,0,0,0.1)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '1.15rem', fontWeight: '700', color: '#0f172a', margin: 0 }}>
                {editingProductIndex !== null ? 'Edit Product / Service Offering' : 'Add Product / Service Offering'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowAddProductModal(false);
                  setEditingProductIndex(null);
                }}
                style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAddProduct} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {canManageChapter && editingProductIndex === null && (
                <div>
                  <label style={{ fontSize: '0.74rem', color: '#475569', fontWeight: '700', display: 'block', marginBottom: '4px' }}>
                    Offering Owner (Member)
                  </label>
                  <select
                    value={productTargetMemberId || currentUser.id}
                    onChange={(e) => setProductTargetMemberId(e.target.value)}
                    style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 12px', fontSize: '0.84rem', background: '#f8fafc' }}
                  >
                    {chapterMembersList.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.fullName} {m.businessName ? `(${m.businessName})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label style={{ fontSize: '0.74rem', color: '#64748b', display: 'block', marginBottom: '4px' }}>Offering Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Turnkey Construction Works"
                  value={newProductForm.name}
                  onChange={(e) => setNewProductForm({ ...newProductForm, name: e.target.value })}
                  style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 12px', fontSize: '0.84rem' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.74rem', color: '#64748b', display: 'block', marginBottom: '6px' }}>Pricing Display Option</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={() => setNewProductForm({ ...newProductForm, displayMode: 'PRICE' })}
                    style={{
                      padding: '9px 10px',
                      borderRadius: '8px',
                      fontSize: '0.8rem',
                      fontWeight: '700',
                      cursor: 'pointer',
                      border: newProductForm.displayMode === 'PRICE' ? '2px solid #005696' : '1px solid #cbd5e1',
                      background: newProductForm.displayMode === 'PRICE' ? '#eff6ff' : '#ffffff',
                      color: newProductForm.displayMode === 'PRICE' ? '#005696' : '#475569'
                    }}
                  >
                    Show Fixed / Starting Price
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewProductForm({ ...newProductForm, displayMode: 'ENQUIRY' })}
                    style={{
                      padding: '9px 10px',
                      borderRadius: '8px',
                      fontSize: '0.8rem',
                      fontWeight: '700',
                      cursor: 'pointer',
                      border: newProductForm.displayMode === 'ENQUIRY' ? '2px solid #b45309' : '1px solid #cbd5e1',
                      background: newProductForm.displayMode === 'ENQUIRY' ? '#fffbeb' : '#ffffff',
                      color: newProductForm.displayMode === 'ENQUIRY' ? '#b45309' : '#475569'
                    }}
                  >
                    Enquiry Button Only
                  </button>
                </div>
              </div>

              {newProductForm.displayMode === 'PRICE' ? (
                <div>
                  <label style={{ fontSize: '0.74rem', color: '#64748b', display: 'block', marginBottom: '4px' }}>Indicative Price / Rate *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. ₹ 2,400 / sqft"
                    value={newProductForm.price}
                    onChange={(e) => setNewProductForm({ ...newProductForm, price: e.target.value })}
                    style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 12px', fontSize: '0.84rem' }}
                  />
                </div>
              ) : (
                <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '8px', padding: '10px 12px', fontSize: '0.76rem', color: '#92400e' }}>
                  Visitors will see a <strong>Request Quote / Send Enquiry</strong> button instead of a public price tag.
                </div>
              )}

              <div>
                <label style={{ fontSize: '0.74rem', color: '#64748b', display: 'block', marginBottom: '4px' }}>Category</label>
                <input
                  type="text"
                  placeholder="e.g. Consulting, EPC, Software"
                  value={newProductForm.category}
                  onChange={(e) => setNewProductForm({ ...newProductForm, category: e.target.value })}
                  style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 12px', fontSize: '0.84rem' }}
                />
              </div>

              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px' }}>
                <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#334155', display: 'block', marginBottom: '6px' }}>
                  Product / Service Image (Upload Photo or Paste URL)
                </label>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap', marginBottom: '8px' }}>
                  {newProductForm.image && (
                    <img
                      src={newProductForm.image}
                      alt="Offering preview"
                      style={{ width: '64px', height: '48px', borderRadius: '8px', objectFit: 'cover', border: '1px solid #cbd5e1' }}
                    />
                  )}
                  <label style={{ background: '#ffffff', border: '1.5px dashed #38bdf8', color: '#0369a1', padding: '7px 12px', borderRadius: '8px', fontSize: '0.76rem', fontWeight: '700', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <Upload size={14} />
                    <span>{isProductImageProcessing ? 'Processing...' : newProductForm.image ? 'Replace Photo' : 'Upload Photo'}</span>
                    <input type="file" accept="image/*" onChange={handleProductImageUpload} style={{ display: 'none' }} />
                  </label>
                  {newProductForm.image && (
                    <button
                      type="button"
                      onClick={() => setNewProductForm({ ...newProductForm, image: '' })}
                      style={{ background: '#fee2e2', color: '#dc2626', border: 'none', borderRadius: '6px', padding: '5px 9px', fontSize: '0.72rem', fontWeight: '700', cursor: 'pointer' }}
                    >
                      Remove
                    </button>
                  )}
                </div>
                <input
                  type="url"
                  placeholder="Or paste an image URL (https://...)"
                  value={newProductForm.image && newProductForm.image.startsWith('data:') ? '' : newProductForm.image}
                  onChange={(e) => setNewProductForm({ ...newProductForm, image: e.target.value })}
                  style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '7px 10px', fontSize: '0.8rem', background: '#ffffff' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.74rem', color: '#64748b', display: 'block', marginBottom: '4px' }}>Description</label>
                <textarea
                  rows={3}
                  placeholder="Describe scope, benefits, and deliverables..."
                  value={newProductForm.desc}
                  onChange={(e) => setNewProductForm({ ...newProductForm, desc: e.target.value })}
                  style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 12px', fontSize: '0.84rem' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.74rem', color: '#64748b', display: 'block', marginBottom: '4px' }}>Key Deliverables / Highlights (one per line)</label>
                <textarea
                  rows={3}
                  placeholder="Site Feasibility Inspection&#10;Turnkey Execution&#10;5-Year Warranty"
                  value={newProductForm.highlightsText}
                  onChange={(e) => setNewProductForm({ ...newProductForm, highlightsText: e.target.value })}
                  style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 12px', fontSize: '0.84rem' }}
                />
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', color: '#334155', fontWeight: '600', cursor: 'pointer', padding: '4px 0' }}>
                <input
                  type="checkbox"
                  checked={newProductForm.featured !== false}
                  onChange={(e) => setNewProductForm({ ...newProductForm, featured: e.target.checked })}
                />
                <span>Feature on my Member Website Landing Page (unchecked items appear on All Products page)</span>
              </label>

              {canManageChapter ? (
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8rem', color: '#047857', fontWeight: '700', background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '8px', padding: '8px 12px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={adminApproveDirectly}
                    onChange={(e) => setAdminApproveDirectly(e.target.checked)}
                  />
                  <span>Approve &amp; publish live immediately (Admin privilege)</span>
                </label>
              ) : (
                <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '8px', padding: '9px 12px', fontSize: '0.76rem', color: '#92400e' }}>
                  <strong>Approval Required:</strong> This offering will be sent to the Admin Panel for review before becoming visible on your public storefront.
                </div>
              )}

              <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
                <button
                  type="button"
                  onClick={() => {
                    setShowAddProductModal(false);
                    setEditingProductIndex(null);
                  }}
                  style={{ flex: 1, background: '#f1f5f9', border: 'none', color: '#475569', padding: '9px', borderRadius: '8px', fontSize: '0.82rem', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{ flex: 1, background: '#005696', border: 'none', color: '#ffffff', padding: '9px', borderRadius: '8px', fontSize: '0.82rem', fontWeight: '700', cursor: 'pointer' }}
                >
                  {canManageChapter && adminApproveDirectly
                    ? (editingProductIndex !== null ? 'Save & Publish Live' : 'Publish Offering Live')
                    : (editingProductIndex !== null ? 'Resubmit for Admin Approval' : 'Submit for Admin Approval')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          SUB-MODAL: EDIT USER PROFILE & BUSINESS
         ========================================================================= */}
      {showEditUserModal && editingUser && (
        <div style={{
          position: 'fixed',
          inset: 0,
          zIndex: 1300,
          background: 'rgba(15, 23, 42, 0.6)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '16px'
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '18px',
            width: '100%',
            maxWidth: '760px',
            padding: '24px',
            maxHeight: '90vh',
            overflowY: 'auto',
            boxShadow: '0 24px 48px rgba(15, 23, 42, 0.22)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', paddingBottom: '12px', borderBottom: '1px solid #e2e8f0' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                {editingUser.avatar ? (
                  <img
                    src={editingUser.avatar}
                    alt={editingUser.fullName}
                    style={{ width: '46px', height: '46px', borderRadius: '50%', objectFit: 'cover', border: '2px solid #005696' }}
                  />
                ) : (
                  <div style={{ width: '46px', height: '46px', borderRadius: '50%', background: '#e0f2fe', color: '#005696', fontWeight: '800', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {String(editingUser.fullName || 'M').replace(/^Jc\.\s*/i, '')[0]}
                  </div>
                )}
                <div>
                  <h3 style={{ fontSize: '1.15rem', fontWeight: '800', color: '#0f172a', margin: 0 }}>
                    Edit Member Photos, Logo &amp; Full Profile
                  </h3>
                  <span style={{ fontSize: '0.74rem', color: '#64748b' }}>
                    {editingUser.membershipId || 'Pending ID'} • {editingUser.roleTitle || 'Jaycee Member'}
                  </span>
                </div>
              </div>
              <button onClick={() => setShowEditUserModal(false)} style={{ background: '#f1f5f9', border: 'none', borderRadius: '8px', padding: '7px', color: '#475569', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleEditUserSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {/* 1. PHOTOS, BUSINESS LOGO & COVER BANNER */}
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '14px 16px' }}>
                <div style={{ fontSize: '0.74rem', fontWeight: '800', color: '#005696', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '12px' }}>
                  1. Profile Photo, Business Logo &amp; Cover Banner
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '12px' }}>
                  {/* Member Profile Pic */}
                  <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '12px' }}>
                    <div style={{ fontSize: '0.73rem', fontWeight: '700', color: '#334155', marginBottom: '8px' }}>Profile Picture</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                      {editingUser.avatar && (
                        <img src={editingUser.avatar} alt="Avatar" style={{ width: '50px', height: '50px', borderRadius: '50%', objectFit: 'cover', border: '2px solid #cbd5e1' }} />
                      )}
                      <label style={{ background: '#f0f9ff', border: '1.5px dashed #38bdf8', color: '#0369a1', padding: '6px 10px', borderRadius: '8px', fontSize: '0.74rem', fontWeight: '700', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                        <Upload size={13} />
                        <span>{editingUser.avatar ? 'Change Pic' : 'Upload Pic'}</span>
                        <input type="file" accept="image/*" onChange={(e) => handleEditingUserImageUpload(e, 'avatar', 520)} style={{ display: 'none' }} />
                      </label>
                      {editingUser.avatar && (
                        <button type="button" onClick={() => setEditingUser({ ...editingUser, avatar: '' })} style={{ background: '#fee2e2', color: '#dc2626', border: 'none', borderRadius: '6px', padding: '5px 8px', fontSize: '0.7rem', fontWeight: '700', cursor: 'pointer' }}>
                          Remove
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Business Logo (Adaptive Uncropped) */}
                  <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '12px' }}>
                    <div style={{ fontSize: '0.73rem', fontWeight: '700', color: '#334155', marginBottom: '8px' }}>Business Logo (Any Shape)</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                      {editingUser.businessLogo && (
                        <div style={{ background: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '4px 8px', height: '50px', minWidth: '54px', maxWidth: '130px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <img src={editingUser.businessLogo} alt="Business Logo" style={{ width: 'auto', height: 'auto', maxWidth: '112px', maxHeight: '40px', objectFit: 'contain' }} />
                        </div>
                      )}
                      <label style={{ background: '#f0f9ff', border: '1.5px dashed #38bdf8', color: '#0369a1', padding: '6px 10px', borderRadius: '8px', fontSize: '0.74rem', fontWeight: '700', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                        <Upload size={13} />
                        <span>{editingUser.businessLogo ? 'Change Logo' : 'Upload Logo'}</span>
                        <input type="file" accept="image/*" onChange={(e) => handleEditingUserImageUpload(e, 'businessLogo', 480)} style={{ display: 'none' }} />
                      </label>
                      {editingUser.businessLogo && (
                        <button type="button" onClick={() => setEditingUser({ ...editingUser, businessLogo: '' })} style={{ background: '#fee2e2', color: '#dc2626', border: 'none', borderRadius: '6px', padding: '5px 8px', fontSize: '0.7rem', fontWeight: '700', cursor: 'pointer' }}>
                          Remove
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Business Cover Banner */}
                  <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '12px' }}>
                    <div style={{ fontSize: '0.73rem', fontWeight: '700', color: '#334155', marginBottom: '8px' }}>Business Cover Banner</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                      {editingUser.businessBanner && (
                        <img src={editingUser.businessBanner} alt="Banner" style={{ width: '88px', height: '50px', borderRadius: '8px', objectFit: 'cover', border: '1px solid #cbd5e1' }} />
                      )}
                      <label style={{ background: '#f0f9ff', border: '1.5px dashed #38bdf8', color: '#0369a1', padding: '6px 10px', borderRadius: '8px', fontSize: '0.74rem', fontWeight: '700', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                        <Upload size={13} />
                        <span>{editingUser.businessBanner ? 'Change Banner' : 'Upload Banner'}</span>
                        <input type="file" accept="image/*" onChange={(e) => handleEditingUserImageUpload(e, 'businessBanner', 1100)} style={{ display: 'none' }} />
                      </label>
                      {editingUser.businessBanner && (
                        <button type="button" onClick={() => setEditingUser({ ...editingUser, businessBanner: '' })} style={{ background: '#fee2e2', color: '#dc2626', border: 'none', borderRadius: '6px', padding: '5px 8px', fontSize: '0.7rem', fontWeight: '700', cursor: 'pointer' }}>
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. PERSONAL & JCI MEMBERSHIP DETAILS */}
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ fontSize: '0.74rem', fontWeight: '800', color: '#005696', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  2. Personal &amp; JCI Membership Details
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '10px' }}>
                  <div>
                    <label style={{ fontSize: '0.73rem', color: '#475569', display: 'block', marginBottom: '4px', fontWeight: '700' }}>Full Name *</label>
                    <input
                      type="text"
                      required
                      value={editingUser.fullName || ''}
                      onChange={(e) => setEditingUser({ ...editingUser, fullName: e.target.value })}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 11px', fontSize: '0.84rem', background: '#ffffff' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.73rem', color: '#475569', display: 'block', marginBottom: '4px', fontWeight: '700' }}>JCI Membership ID</label>
                    <input
                      type="text"
                      value={editingUser.membershipId || ''}
                      onChange={(e) => setEditingUser({ ...editingUser, membershipId: e.target.value })}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 11px', fontSize: '0.84rem', background: '#ffffff' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.73rem', color: '#475569', display: 'block', marginBottom: '4px', fontWeight: '700' }}>Email Address</label>
                    <input
                      type="email"
                      value={editingUser.email || ''}
                      onChange={(e) => setEditingUser({ ...editingUser, email: e.target.value })}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 11px', fontSize: '0.84rem', background: '#ffffff' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '10px' }}>
                  <div>
                    <label style={{ fontSize: '0.73rem', color: '#475569', display: 'block', marginBottom: '4px', fontWeight: '700' }}>Phone</label>
                    <input
                      type="text"
                      value={editingUser.phone || ''}
                      onChange={(e) => setEditingUser({ ...editingUser, phone: e.target.value })}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 11px', fontSize: '0.84rem', background: '#ffffff' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.73rem', color: '#475569', display: 'block', marginBottom: '4px', fontWeight: '700' }}>WhatsApp Number</label>
                    <input
                      type="text"
                      value={editingUser.whatsapp || ''}
                      onChange={(e) => setEditingUser({ ...editingUser, whatsapp: e.target.value })}
                      placeholder="9198490..."
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 11px', fontSize: '0.84rem', background: '#ffffff' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.73rem', color: '#475569', display: 'block', marginBottom: '4px', fontWeight: '700' }}>Blood Group</label>
                    <select
                      value={editingUser.bloodGroup || 'B+ve'}
                      onChange={(e) => setEditingUser({ ...editingUser, bloodGroup: e.target.value })}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 11px', fontSize: '0.84rem', background: '#ffffff' }}
                    >
                      {['A+ve', 'A-ve', 'B+ve', 'B-ve', 'O+ve', 'O-ve', 'AB+ve', 'AB-ve'].map(bg => (
                        <option key={bg} value={bg}>{bg}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: '0.73rem', color: '#475569', display: 'block', marginBottom: '4px', fontWeight: '700' }}>Date of Birth</label>
                    <input
                      type="date"
                      value={editingUser.birthday || ''}
                      onChange={(e) => setEditingUser({ ...editingUser, birthday: e.target.value })}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 11px', fontSize: '0.84rem', background: '#ffffff' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '10px', alignItems: 'end' }}>
                  <div>
                    <label style={{ fontSize: '0.73rem', color: '#475569', display: 'block', marginBottom: '4px', fontWeight: '700' }}>Marital Status</label>
                    <select
                      value={editingUser.maritalStatus || 'SINGLE'}
                      onChange={(e) => setEditingUser({ ...editingUser, maritalStatus: e.target.value })}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 11px', fontSize: '0.84rem', background: '#ffffff' }}
                    >
                      <option value="SINGLE">Unmarried / Single</option>
                      <option value="MARRIED">Married</option>
                    </select>
                  </div>
                  {editingUser.maritalStatus === 'MARRIED' && (
                    <>
                      <div>
                        <label style={{ fontSize: '0.73rem', color: '#475569', display: 'block', marginBottom: '4px', fontWeight: '700' }}>Wedding Anniversary</label>
                        <input
                          type="date"
                          value={editingUser.anniversary || ''}
                          onChange={(e) => setEditingUser({ ...editingUser, anniversary: e.target.value })}
                          style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 11px', fontSize: '0.84rem', background: '#ffffff' }}
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: '0.73rem', color: '#475569', display: 'block', marginBottom: '4px', fontWeight: '700' }}>Spouse Name</label>
                        <input
                          type="text"
                          value={editingUser.spouseName || ''}
                          onChange={(e) => setEditingUser({ ...editingUser, spouseName: e.target.value })}
                          style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 11px', fontSize: '0.84rem', background: '#ffffff' }}
                        />
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        {editingUser.spouseAvatar && (
                          <img src={editingUser.spouseAvatar} alt="Spouse" style={{ width: '36px', height: '36px', borderRadius: '50%', objectFit: 'cover', border: '1.5px solid #e11d48' }} />
                        )}
                        <label style={{ background: '#fff1f2', border: '1px dashed #fb7185', color: '#be123c', padding: '7px 10px', borderRadius: '8px', fontSize: '0.72rem', fontWeight: '700', cursor: 'pointer' }}>
                          {editingUser.spouseAvatar ? 'Change Spouse Pic' : 'Upload Spouse Pic'}
                          <input type="file" accept="image/*" onChange={(e) => handleEditingUserImageUpload(e, 'spouseAvatar', 500)} style={{ display: 'none' }} />
                        </label>
                      </div>
                    </>
                  )}
                </div>

                {canAssignSuperAdmin && (
                  <div style={{ marginBottom: '10px' }}>
                    <label style={{ fontSize: '0.73rem', color: '#92400e', display: 'block', marginBottom: '4px', fontWeight: '800' }}>System Access Role</label>
                    <select
                      value={editingUser.role || 'member'}
                      onChange={(e) => {
                        const nextRole = e.target.value;
                        const nextTitle =
                          nextRole === 'super_admin'
                            ? 'Super Admin — All LOs'
                            : nextRole === 'president'
                            ? 'Admin - Current Year President'
                            : nextRole === 'partner_leader'
                            ? `Partner LO Leader • ${editingUser.homeChapter || editingUser.chapter || 'Tirupati LO'}`
                            : nextRole === 'officer'
                            ? 'Chapter Officer'
                            : 'Member - Entrepreneur';
                        setEditingUser({
                          ...editingUser,
                          role: nextRole,
                          roleTitle: nextTitle,
                          designation: nextRole === 'super_admin' ? 'Super Admin — All LOs' : editingUser.designation
                        });
                      }}
                      style={{ width: '100%', border: '1px solid #fcd34d', borderRadius: '8px', padding: '8px 11px', fontSize: '0.84rem', background: '#fffbeb', fontWeight: '700', color: '#0b1f44' }}
                    >
                      <option value="member">General Member</option>
                      <option value="officer">Chapter Officer</option>
                      <option value="partner_leader">Partner LO Leader (Projects)</option>
                      <option value="president">President (LO Admin)</option>
                      <option value="super_admin">Super Admin (All LOs Controller)</option>
                    </select>
                  </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '10px' }}>
                  <div>
                    <label style={{ fontSize: '0.73rem', color: '#475569', display: 'block', marginBottom: '4px', fontWeight: '700' }}>Member Type</label>
                    <select
                      value={editingUser.memberTypeId || (editingUser.role === 'president' ? 'type-pst' : editingUser.role === 'officer' ? 'type-vp' : 'type-member')}
                      onChange={(e) => {
                        const selectedType = memberTypes.find(t => t.id === e.target.value);
                        if (selectedType) {
                          const rTitle =
                            selectedType.baseRole === 'president'
                              ? 'Admin - Current Year President'
                              : selectedType.baseRole === 'officer'
                              ? selectedType.name
                              : 'Member - Entrepreneur';
                          setEditingUser({
                            ...editingUser,
                            memberTypeId: selectedType.id,
                            memberTypeName: selectedType.name,
                            memberTypeSection: selectedType.section,
                            role: selectedType.baseRole,
                            roleTitle: rTitle,
                            designation: selectedType.portfolios[0] || editingUser.designation
                          });
                        }
                      }}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 11px', fontSize: '0.84rem', background: '#ffffff' }}
                    >
                      {memberTypes.map((mt) => (
                        <option key={mt.id} value={mt.id}>{mt.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: '0.73rem', color: '#475569', display: 'block', marginBottom: '4px', fontWeight: '700' }}>Inner Portfolio / Designation</label>
                    <input
                      type="text"
                      list="cabinet-positions-list"
                      value={editingUser.designation || ''}
                      onChange={(e) => setEditingUser({ ...editingUser, designation: e.target.value })}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 11px', fontSize: '0.84rem', background: '#ffffff' }}
                      placeholder="e.g. VP - Business"
                    />
                    <datalist id="cabinet-positions-list">
                      {memberTypes.flatMap(mt => mt.portfolios || []).map((pf) => (
                        <option key={pf} value={pf} />
                      ))}
                    </datalist>
                  </div>
                </div>

                {(() => {
                  const activeType = memberTypes.find(t => t.id === (editingUser.memberTypeId || (editingUser.role === 'president' ? 'type-pst' : editingUser.role === 'officer' ? 'type-vp' : 'type-member')));
                  if (!activeType || !activeType.portfolios?.length) return null;
                  return (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      {activeType.portfolios.map((pf) => (
                        <button
                          key={pf}
                          type="button"
                          onClick={() => setEditingUser({ ...editingUser, designation: pf })}
                          style={{
                            padding: '4px 10px',
                            borderRadius: '999px',
                            fontSize: '0.72rem',
                            fontWeight: '700',
                            cursor: 'pointer',
                            border: editingUser.designation === pf ? '1.5px solid #005696' : '1px solid #cbd5e1',
                            background: editingUser.designation === pf ? '#e0f2fe' : '#ffffff',
                            color: editingUser.designation === pf ? '#005696' : '#475569'
                          }}
                        >
                          {pf}
                        </button>
                      ))}
                    </div>
                  );
                })()}

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '10px' }}>
                  <div>
                    <label style={{ fontSize: '0.73rem', color: '#475569', display: 'block', marginBottom: '4px', fontWeight: '700' }}>LO Affiliation</label>
                    <select
                      value={editingUser.affiliationType || 'HOST_LO'}
                      onChange={(e) => setEditingUser({ ...editingUser, affiliationType: e.target.value })}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 11px', fontSize: '0.84rem', background: '#ffffff' }}
                    >
                      <option value="HOST_LO">Host LO (JCI Tirupati Innovations)</option>
                      <option value="OTHER_LO">Partner / Other JCI LO</option>
                    </select>
                  </div>
                  {editingUser.affiliationType === 'OTHER_LO' && (
                    <div>
                      <label style={{ fontSize: '0.73rem', color: '#475569', display: 'block', marginBottom: '4px', fontWeight: '700' }}>Home JCI Chapter</label>
                      <input
                        type="text"
                        value={editingUser.homeChapter || editingUser.chapter || ''}
                        onChange={(e) => setEditingUser({ ...editingUser, homeChapter: e.target.value, chapter: e.target.value })}
                        style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 11px', fontSize: '0.84rem', background: '#ffffff' }}
                      />
                    </div>
                  )}
                  <div>
                    <label style={{ fontSize: '0.73rem', color: '#475569', display: 'block', marginBottom: '4px', fontWeight: '700' }}>Member Since (Year)</label>
                    <input
                      type="text"
                      value={editingUser.jciJourney?.memberSince || ''}
                      onChange={(e) => setEditingUser({ ...editingUser, jciJourney: { ...(editingUser.jciJourney || {}), memberSince: e.target.value } })}
                      placeholder="2026"
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 11px', fontSize: '0.84rem', background: '#ffffff' }}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: '0.73rem', color: '#475569', display: 'block', marginBottom: '4px', fontWeight: '700' }}>JCI Bio / Introduction</label>
                  <textarea
                    rows={2}
                    value={editingUser.jciJourney?.bio || ''}
                    onChange={(e) => setEditingUser({ ...editingUser, jciJourney: { ...(editingUser.jciJourney || {}), bio: e.target.value } })}
                    style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 11px', fontSize: '0.84rem', background: '#ffffff' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.73rem', color: '#475569', display: 'block', marginBottom: '4px', fontWeight: '700' }}>Awards &amp; Recognitions (comma-separated)</label>
                  <input
                    type="text"
                    value={
                      typeof editingUser._awardsText === 'string'
                        ? editingUser._awardsText
                        : Array.isArray(editingUser.jciJourney?.awards)
                        ? editingUser.jciJourney.awards.join(', ')
                        : ''
                    }
                    onChange={(e) => setEditingUser({ ...editingUser, _awardsText: e.target.value })}
                    placeholder="e.g. Charter Member, Best B2B Contributor"
                    style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 11px', fontSize: '0.84rem', background: '#ffffff' }}
                  />
                </div>
              </div>

              {/* 3. BUSINESS DETAILS & SOCIAL MEDIA */}
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ fontSize: '0.74rem', fontWeight: '800', color: '#005696', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  3. Business / Enterprise &amp; Social Media Handles
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
                  <div>
                    <label style={{ fontSize: '0.73rem', color: '#475569', display: 'block', marginBottom: '4px', fontWeight: '700' }}>Business Enterprise Name</label>
                    <input
                      type="text"
                      value={editingUser.businessName || ''}
                      onChange={(e) => setEditingUser({ ...editingUser, businessName: e.target.value })}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 11px', fontSize: '0.84rem', background: '#ffffff' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.73rem', color: '#475569', display: 'block', marginBottom: '4px', fontWeight: '700' }}>Industry Category</label>
                    <select
                      value={editingUser.businessCategory || 'Technology & Software'}
                      onChange={(e) => setEditingUser({ ...editingUser, businessCategory: e.target.value })}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 11px', fontSize: '0.84rem', background: '#ffffff' }}
                    >
                      {BUSINESS_CATEGORIES.filter(c => c !== 'All').map((cat) => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                      {editingUser.businessCategory && !BUSINESS_CATEGORIES.includes(editingUser.businessCategory) && (
                        <option value={editingUser.businessCategory}>{editingUser.businessCategory}</option>
                      )}
                    </select>
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: '0.73rem', color: '#475569', display: 'block', marginBottom: '4px', fontWeight: '700' }}>Business Tagline</label>
                  <input
                    type="text"
                    value={editingUser.businessTagline || ''}
                    onChange={(e) => setEditingUser({ ...editingUser, businessTagline: e.target.value })}
                    style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 11px', fontSize: '0.84rem', background: '#ffffff' }}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
                  <div>
                    <label style={{ fontSize: '0.73rem', color: '#475569', display: 'block', marginBottom: '4px', fontWeight: '700' }}>Business Address / Location</label>
                    <input
                      type="text"
                      value={editingUser.businessAddress || ''}
                      onChange={(e) => setEditingUser({ ...editingUser, businessAddress: e.target.value })}
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 11px', fontSize: '0.84rem', background: '#ffffff' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.73rem', color: '#475569', display: 'block', marginBottom: '4px', fontWeight: '700' }}>Website URL</label>
                    <input
                      type="text"
                      value={editingUser.website || ''}
                      onChange={(e) => setEditingUser({ ...editingUser, website: e.target.value })}
                      placeholder="https://..."
                      style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 11px', fontSize: '0.84rem', background: '#ffffff' }}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: '0.73rem', color: '#475569', display: 'block', marginBottom: '4px', fontWeight: '700' }}>Exclusive Jaycee Member Offer / Discount</label>
                  <input
                    type="text"
                    value={editingUser.memberDiscount || ''}
                    onChange={(e) => setEditingUser({ ...editingUser, memberDiscount: e.target.value })}
                    style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 11px', fontSize: '0.84rem', background: '#ffffff' }}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '10px', marginTop: '4px' }}>
                  {MEMBER_SOCIAL_PLATFORMS.map((platform) => (
                    <div key={platform.id}>
                      <label style={{ fontSize: '0.72rem', fontWeight: '700', color: '#475569', display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '4px' }}>
                        <span style={{ color: platform.lightColor, display: 'inline-flex' }}>{platform.icon(13)}</span>
                        <span>{platform.label}</span>
                      </label>
                      <input
                        type="text"
                        value={editingUser.socialLinks?.[platform.id] || ''}
                        onChange={(e) =>
                          setEditingUser((prev) => ({
                            ...prev,
                            socialLinks: {
                              ...(prev.socialLinks || {}),
                              [platform.id]: e.target.value
                            }
                          }))
                        }
                        placeholder={platform.placeholder}
                        style={{ width: '100%', padding: '8px 10px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.82rem', background: '#ffffff' }}
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '4px' }}>
                <button
                  type="button"
                  onClick={() => setShowEditUserModal(false)}
                  style={{ flex: 1, background: '#f1f5f9', border: 'none', color: '#475569', padding: '10px', borderRadius: '8px', fontSize: '0.84rem', fontWeight: '700', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{ flex: 1, background: '#005696', border: 'none', color: '#ffffff', padding: '10px', borderRadius: '8px', fontSize: '0.84rem', fontWeight: '800', cursor: 'pointer' }}
                >
                  Save Member Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          SUB-MODAL: REGISTER CHAPTER ASSET
         ========================================================================= */}
      {showAddAssetModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          zIndex: 1300,
          background: 'rgba(15, 23, 42, 0.6)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '16px'
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '16px',
            width: '100%',
            maxWidth: '480px',
            padding: '24px',
            boxShadow: '0 20px 40px rgba(0,0,0,0.1)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '1.15rem', fontWeight: '800', color: '#0f172a', margin: 0 }}>
                Register New Chapter Asset
              </h3>
              <button onClick={() => setShowAddAssetModal(false)} style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAddAssetSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '0.74rem', color: '#64748b', display: 'block', marginBottom: '4px', fontWeight: '700' }}>Asset Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Presidential Official Gavel & Base"
                  value={newAssetForm.name}
                  onChange={(e) => setNewAssetForm({ ...newAssetForm, name: e.target.value })}
                  style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 12px', fontSize: '0.84rem' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '0.74rem', color: '#64748b', display: 'block', marginBottom: '4px', fontWeight: '700' }}>Category</label>
                  <select
                    value={newAssetForm.category}
                    onChange={(e) => setNewAssetForm({ ...newAssetForm, category: e.target.value })}
                    style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 12px', fontSize: '0.84rem' }}
                  >
                    <option value="Regalia & Badges">Regalia & Badges</option>
                    <option value="Audio & Visual">Audio & Visual</option>
                    <option value="Display & Signage">Display & Signage</option>
                    <option value="Office & Furniture">Office & Furniture</option>
                    <option value="Electronics & IT">Electronics & IT</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '0.74rem', color: '#64748b', display: 'block', marginBottom: '4px', fontWeight: '700' }}>Estimated Value (₹)</label>
                  <input
                    type="number"
                    value={newAssetForm.valuationINR}
                    onChange={(e) => setNewAssetForm({ ...newAssetForm, valuationINR: e.target.value })}
                    style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 12px', fontSize: '0.84rem' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '0.74rem', color: '#64748b', display: 'block', marginBottom: '4px', fontWeight: '700' }}>Custodian</label>
                  <select
                    value={newAssetForm.custodian}
                    onChange={(e) => setNewAssetForm({ ...newAssetForm, custodian: e.target.value })}
                    style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 12px', fontSize: '0.84rem' }}
                  >
                    <option value="">Select Officer Custodian</option>
                    {usersList.map(u => (
                      <option key={u.id} value={`${u.fullName} (${u.designation})`}>
                        {u.fullName} ({u.designation})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '0.74rem', color: '#64748b', display: 'block', marginBottom: '4px', fontWeight: '700' }}>Condition</label>
                  <select
                    value={newAssetForm.condition}
                    onChange={(e) => setNewAssetForm({ ...newAssetForm, condition: e.target.value })}
                    style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 12px', fontSize: '0.84rem' }}
                  >
                    <option value="Excellent">Excellent (Mint Condition)</option>
                    <option value="Good">Good (Working Order)</option>
                    <option value="Needs Maintenance">Needs Maintenance</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.74rem', color: '#64748b', display: 'block', marginBottom: '4px', fontWeight: '700' }}>Physical Location</label>
                <input
                  type="text"
                  placeholder="e.g. Chapter Secretariat / President Office"
                  value={newAssetForm.location}
                  onChange={(e) => setNewAssetForm({ ...newAssetForm, location: e.target.value })}
                  style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 12px', fontSize: '0.84rem' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                <button
                  type="button"
                  onClick={() => setShowAddAssetModal(false)}
                  style={{ flex: 1, background: '#f1f5f9', border: 'none', color: '#475569', padding: '9px', borderRadius: '8px', fontSize: '0.82rem', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{ flex: 1, background: '#005696', border: 'none', color: '#ffffff', padding: '9px', borderRadius: '8px', fontSize: '0.82rem', fontWeight: '700', cursor: 'pointer' }}
                >
                  Register Asset
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          SUB-MODAL: TRANSFER ASSET CUSTODY
         ========================================================================= */}
      {showTransferAssetModal && transferAssetTarget && (
        <div style={{
          position: 'fixed',
          inset: 0,
          zIndex: 1300,
          background: 'rgba(15, 23, 42, 0.6)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '16px'
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '16px',
            width: '100%',
            maxWidth: '440px',
            padding: '24px',
            boxShadow: '0 20px 40px rgba(0,0,0,0.1)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: '800', color: '#0f172a', margin: 0 }}>
                  Transfer Asset Custody
                </h3>
                <span style={{ fontSize: '0.74rem', color: '#64748b' }}>
                  {transferAssetTarget.name}
                </span>
              </div>
              <button onClick={() => setShowTransferAssetModal(false)} style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleTransferAssetSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '0.74rem', color: '#64748b', display: 'block', marginBottom: '4px', fontWeight: '700' }}>
                  Select New Custodian
                </label>
                <select
                  required
                  value={transferCustodian}
                  onChange={(e) => setTransferCustodian(e.target.value)}
                  style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 12px', fontSize: '0.84rem' }}
                >
                  <option value="">Select Officer or Member</option>
                  {usersList.map(u => (
                    <option key={u.id} value={`${u.fullName} (${u.designation})`}>
                      {u.fullName} ({u.designation})
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                <button
                  type="button"
                  onClick={() => setShowTransferAssetModal(false)}
                  style={{ flex: 1, background: '#f1f5f9', border: 'none', color: '#475569', padding: '9px', borderRadius: '8px', fontSize: '0.82rem', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{ flex: 1, background: '#005696', border: 'none', color: '#ffffff', padding: '9px', borderRadius: '8px', fontSize: '0.82rem', fontWeight: '700', cursor: 'pointer' }}
                >
                  Confirm Handover
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          SUB-MODAL: RECORD FINANCIAL TRANSACTION (TREASURY)
         ========================================================================= */}
      {showAddAccountModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          zIndex: 1300,
          background: 'rgba(15, 23, 42, 0.6)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '16px'
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '16px',
            width: '100%',
            maxWidth: '480px',
            padding: '24px',
            boxShadow: '0 20px 40px rgba(0,0,0,0.1)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: '800', color: '#0f172a', margin: 0 }}>
                  Record Financial Voucher
                </h3>
                <span style={{ fontSize: '0.74rem', color: '#64748b' }}>
                  Dual-signoff approval workflow for Chapter Treasury
                </span>
              </div>
              <button onClick={() => setShowAddAccountModal(false)} style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAddAccountSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '0.74rem', color: '#64748b', display: 'block', marginBottom: '4px', fontWeight: '700' }}>Transaction Type</label>
                  <select
                    value={newAccountForm.type}
                    onChange={(e) => setNewAccountForm({ ...newAccountForm, type: e.target.value })}
                    style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 12px', fontSize: '0.84rem' }}
                  >
                    <option value="INCOME">INCOME (Received)</option>
                    <option value="EXPENSE">EXPENSE (Paid Out)</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '0.74rem', color: '#64748b', display: 'block', marginBottom: '4px', fontWeight: '700' }}>Amount (₹)</label>
                  <input
                    type="number"
                    required
                    placeholder="e.g. 15000"
                    value={newAccountForm.amountINR}
                    onChange={(e) => setNewAccountForm({ ...newAccountForm, amountINR: e.target.value })}
                    style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 12px', fontSize: '0.84rem' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '0.74rem', color: '#64748b', display: 'block', marginBottom: '4px', fontWeight: '700' }}>Category</label>
                  <select
                    value={newAccountForm.category}
                    onChange={(e) => setNewAccountForm({ ...newAccountForm, category: e.target.value })}
                    style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 12px', fontSize: '0.84rem' }}
                  >
                    <option value="Membership Dues">Membership Dues</option>
                    <option value="Corporate Sponsorship">Corporate Sponsorship</option>
                    <option value="Meeting Venue & Food">Meeting Venue & Food</option>
                    <option value="Community Project">Community Project</option>
                    <option value="Administration & Regalia">Administration & Regalia</option>
                    <option value="Training & Faculty">Training & Faculty</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '0.74rem', color: '#64748b', display: 'block', marginBottom: '4px', fontWeight: '700' }}>Voucher / Receipt Ref</label>
                  <input
                    type="text"
                    value={newAccountForm.receiptVoucherNo}
                    onChange={(e) => setNewAccountForm({ ...newAccountForm, receiptVoucherNo: e.target.value })}
                    style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 12px', fontSize: '0.84rem' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.74rem', color: '#64748b', display: 'block', marginBottom: '4px', fontWeight: '700' }}>Description & Purpose</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Annual chapter dues received from 5 new members"
                  value={newAccountForm.description}
                  onChange={(e) => setNewAccountForm({ ...newAccountForm, description: e.target.value })}
                  style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 12px', fontSize: '0.84rem' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                <button
                  type="button"
                  onClick={() => setShowAddAccountModal(false)}
                  style={{ flex: 1, background: '#f1f5f9', border: 'none', color: '#475569', padding: '9px', borderRadius: '8px', fontSize: '0.82rem', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{ flex: 1, background: '#005696', border: 'none', color: '#ffffff', padding: '9px', borderRadius: '8px', fontSize: '0.82rem', fontWeight: '700', cursor: 'pointer' }}
                >
                  Submit Voucher
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          SUB-MODAL: CREATE / EDIT / NOTIFY PROGRAM OR ACTIVITY (CALENDAR)
         ========================================================================= */}
      {programModalState && (
        <ProgramEventModal
          mode={programModalState.mode}
          initialEvent={programModalState.event}
          prefillDate={programModalState.prefillDate}
          chapters={chaptersList}
          currentUser={currentUser}
          members={isSuperAdmin ? usersList.filter(u => u && u.role !== 'super_admin') : chapterMembersList}
          onClose={() => setProgramModalState(null)}
          onSubmit={handleProgramModalSubmit}
        />
      )}

      {showExchangeQrModal && (
        <ExchangeQrModal
          user={currentUser}
          onClose={() => setShowExchangeQrModal(false)}
          onOpenRolodex={() => setActiveTab('cards')}
        />
      )}

      {showMemberFeeModal && (
        <MemberFeePaymentModal
          currentUser={currentUser}
          paymentQrConfig={localSiteSettings?.membershipPaymentQR || {}}
          onClose={() => setShowMemberFeeModal(false)}
          onSubmitted={(updatedMember, allUsers) => {
            if (Array.isArray(allUsers)) {
              const normalized = normalizeMembersList(allUsers, getDeletedUserKeys());
              setUsersList(normalized);
              persistUsersSafeCache(normalized);
            }
            if (updatedMember) {
              setCurrentUser(updatedMember);
              saveStoredData('jci_auth_user', updatedMember);
              if (onUpdateCurrentUser) onUpdateCurrentUser(updatedMember);
            }
            showToast('✓ Payment proof submitted! Admin will verify and mark your fee as Paid.');
          }}
        />
      )}

      {bulkActionModal && (
        <div
          onClick={() => !bulkBusy && setBulkActionModal(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1350,
            background: 'rgba(6, 18, 44, 0.72)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px'
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ background: '#ffffff', borderRadius: '18px', width: '100%', maxWidth: '480px', padding: '22px', boxShadow: '0 24px 50px rgba(0,0,0,0.3)' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <h3 style={{ margin: 0, fontSize: '1.06rem', fontWeight: '800', color: '#0b1f44' }}>
                {bulkActionModal.action === 'invite' && `Send Login Invitations (${bulkActionModal.targetIds.length})`}
                {bulkActionModal.action === 'profile_reminder' && `Request Profile Completion (${bulkActionModal.targetIds.length})`}
                {bulkActionModal.action === 'payment_reminder' && `Send Payment Reminder (${bulkActionModal.targetIds.length})`}
              </h3>
              <button type="button" onClick={() => !bulkBusy && setBulkActionModal(null)} style={{ background: '#f1f5f9', border: 'none', width: '30px', height: '30px', borderRadius: '50%', cursor: 'pointer' }}>
                <X size={16} />
              </button>
            </div>
            <p style={{ fontSize: '0.8rem', color: '#64748b', marginTop: 0 }}>
              {bulkActionModal.action === 'invite' && 'Sends an invitation explaining BOTH "Continue with Google" and "Set Password", plus an in-app welcome alert.'}
              {bulkActionModal.action === 'profile_reminder' && 'Activates the Complete Your Profile banner + Bell notification listing each member’s missing items.'}
              {bulkActionModal.action === 'payment_reminder' && 'Marks selected members as Unpaid, shows the Payment QR reminder banner in their dashboard, and sends alerts.'}
            </p>
            <form onSubmit={handleConfirmBulkAction} style={{ display: 'flex', flexDirection: 'column', gap: '11px' }}>
              {bulkActionModal.action === 'payment_reminder' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label style={{ fontSize: '0.72rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '3px' }}>Amount Due</label>
                    <input
                      type="text"
                      value={bulkActionModal.dueAmount}
                      onChange={(e) => setBulkActionModal({ ...bulkActionModal, dueAmount: e.target.value })}
                      style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.72rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '3px' }}>Due Date (Optional)</label>
                    <input
                      type="date"
                      value={bulkActionModal.dueDate}
                      onChange={(e) => setBulkActionModal({ ...bulkActionModal, dueDate: e.target.value })}
                      style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }}
                    />
                  </div>
                </div>
              )}

              {bulkActionModal.action !== 'invite' && (
                <div>
                  <label style={{ fontSize: '0.72rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '3px' }}>Custom Message</label>
                  <textarea
                    rows={3}
                    value={bulkActionModal.note}
                    onChange={(e) => setBulkActionModal({ ...bulkActionModal, note: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }}
                  />
                </div>
              )}

              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8rem', fontWeight: '600', color: '#334155', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={bulkActionModal.sendEmail}
                  onChange={(e) => setBulkActionModal({ ...bulkActionModal, sendEmail: e.target.checked })}
                />
                <span>Also send email via configured SMTP (Gmail / Hostinger)</span>
              </label>

              <div style={{ display: 'flex', gap: '10px', marginTop: '4px' }}>
                <button type="button" onClick={() => setBulkActionModal(null)} disabled={bulkBusy} style={{ flex: 1, background: '#f1f5f9', border: 'none', color: '#475569', padding: '10px', borderRadius: '10px', fontSize: '0.82rem', fontWeight: '600', cursor: 'pointer' }}>
                  Cancel
                </button>
                <button type="submit" disabled={bulkBusy} style={{ flex: 1.5, background: '#005696', border: 'none', color: '#ffffff', padding: '10px', borderRadius: '10px', fontSize: '0.84rem', fontWeight: '800', cursor: bulkBusy ? 'wait' : 'pointer' }}>
                  {bulkBusy ? 'Sending...' : 'Send Now'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Responsive & Sidebar Interaction Styles */}
      <style>{`
        .sidebar-nav-item:not(.active):hover {
          background: rgba(255, 255, 255, 0.07) !important;
          color: #ffffff !important;
        }
        @media (max-width: 1024px) {
          .dashboard-sidebar {
            position: fixed !important;
            top: 0;
            bottom: 0;
            left: 0;
            transform: translateX(-100%);
          }
          .dashboard-sidebar.open {
            transform: translateX(0) !important;
          }
          .dashboard-hamburger {
            display: block !important;
          }
          .mobile-close-btn {
            display: block !important;
          }
          .persona-label {
            display: none !important;
          }
          .vcard-layout-grid, .flyer-layout-grid {
            grid-template-columns: 1fr !important;
          }
          .dashboard-main {
            padding: 14px !important;
          }
        }
        @media (max-width: 768px) {
          .dashboard-topbar {
            padding: 0 12px !important;
          }
        }
      `}</style>
    </div>
  );
}
