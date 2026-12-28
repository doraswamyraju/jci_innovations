import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import DailyHighlights from './components/DailyHighlights';
import ConnectTrackerSection from './components/ConnectTrackerSection';
import BusinessDirectory from './components/BusinessDirectory';
import PillarsSection from './components/PillarsSection';
import FlagshipProjectsSection from './components/FlagshipProjectsSection';
import EventsSection from './components/EventsSection';
import PartnerBenefits from './components/PartnerBenefits';
import Footer from './components/Footer';
import MemberCardsShowcase from './components/MemberCardsShowcase';
import MembersDirectoryPage from './components/MembersDirectoryPage';
import MemberProfilePage from './components/MemberProfilePage';
import MemberProductsPage from './components/MemberProductsPage';
import MemberProductDetailPage from './components/MemberProductDetailPage';
import AboutUsPage from './components/AboutUsPage';
import BusinessNetworkPage from './components/BusinessNetworkPage';
import ActivitiesPage from './components/ActivitiesPage';
import ContactPage from './components/ContactPage';
import AccountSetupPage from './components/AccountSetupPage';
import ContactExchangePage from './components/ContactExchangePage';
import PermanentProjectsSection from './components/PermanentProjectsSection';
import DogFeedersPage from './components/DogFeedersPage';
import DpFrameMakerPage from './components/DpFrameMakerPage';

import JayceeRegistrationModal from './components/JayceeRegistrationModal';
import AdminApprovalQueueModal from './components/AdminApprovalQueueModal';
import LogConnectModal from './components/LogConnectModal';
import AdminPanel from './components/AdminPanel';
import JayceeDashboard from './components/JayceeDashboard';
import AuthModal from './components/AuthModal';

import { PENDING_JAYCEE_APPLICATIONS, RECENT_CONNECT_FEED, BUSINESSES } from './data/mockData';
import { loadStoredData, saveStoredData } from './utils/storage';
import {
  resolveProfileForViewer,
  upsertStoredMember,
  findMemberByEmail,
  resolveBusinessToMember,
  findMemberProduct,
  slugifyProductName,
  fetchMembersFromServer,
  resolveLiveBusinessSpotlight,
  getIstDateKey,
  isMemberSuspended
} from './utils/memberData';
import {
  getSiteSettings,
  saveSiteSettings,
  fetchSiteSettingsFromCloud,
  filterRealConnects
} from './utils/siteSettings';
import { fetchMemberTypesFromServer } from './utils/memberHierarchy';
import { apiGet, apiPost } from './services/vpsApi';
import { DatabaseService } from './services/databaseService';

function parseHashRoute() {
  if (typeof window === 'undefined') return { view: 'home', portalTab: 'leads', profileId: null, productSlug: null, query: {} };
  const rawHash = window.location.hash || '';
  const [hashPath, queryString] = rawHash.split('?');
  const params = new URLSearchParams(queryString || '');

  if (hashPath === '#portal' || hashPath === '#/portal' || hashPath.startsWith('#portal/') || hashPath.startsWith('#/portal/')) {
    const portalTab = decodeURIComponent(hashPath.replace(/^#\/?portal\/?/, '').split('/')[0] || 'leads');
    return { view: 'portal', portalTab: portalTab || 'leads', profileId: null, productSlug: null, query: {} };
  }

  if (hashPath === '#members' || hashPath === '#/members') {
    return { view: 'members', profileId: null, productSlug: null, query: {} };
  }
  if (hashPath === '#about-us' || hashPath === '#/about-us') {
    return { view: 'about-us', profileId: null, productSlug: null, query: {} };
  }
  if (hashPath === '#business-network' || hashPath === '#/business-network') {
    return { view: 'business-network', profileId: null, productSlug: null, query: {} };
  }
  if (hashPath === '#activities' || hashPath === '#/activities') {
    return { view: 'activities', profileId: null, productSlug: null, query: {} };
  }
  if (hashPath === '#contact' || hashPath === '#/contact') {
    return { view: 'contact', profileId: null, productSlug: null, query: {} };
  }
  if (hashPath === '#login' || hashPath === '#/login') {
    return { view: 'login', profileId: null, productSlug: null, query: {} };
  }
  if (hashPath === '#setup-account' || hashPath === '#/setup-account') {
    return {
      view: 'setup-account',
      profileId: null,
      productSlug: null,
      query: {
        email: params.get('email') || '',
        token: params.get('token') || ''
      }
    };
  }
  if (hashPath === '#projects/dog-feeders' || hashPath === '#/projects/dog-feeders' || hashPath === '#dog-feeders' || hashPath === '#/dog-feeders') {
    return { view: 'dog-feeders', profileId: null, productSlug: null, query: {} };
  }
  if (
    hashPath === '#dp-frame' ||
    hashPath === '#/dp-frame' ||
    hashPath === '#dp-frames' ||
    hashPath === '#/dp-frames' ||
    hashPath === '#frames' ||
    hashPath === '#/frames'
  ) {
    return {
      view: 'dp-frame',
      profileId: null,
      productSlug: null,
      query: {
        frame: params.get('frame') || '',
        lo: params.get('lo') || ''
      }
    };
  }
  if (hashPath.startsWith('#exchange/') || hashPath.startsWith('#/exchange/')) {
    const memberId = decodeURIComponent(hashPath.replace(/^#\/?exchange\//, '').split('/')[0] || '');
    return {
      view: 'exchange',
      profileId: memberId,
      productSlug: null,
      query: {
        event: params.get('event') || params.get('program') || ''
      }
    };
  }
  if (hashPath.startsWith('#profile/') || hashPath.startsWith('#/profile/')) {
    const rest = hashPath.replace(/^#\/?profile\//, '');
    const parts = rest.split('/').filter(Boolean);
    const profileId = decodeURIComponent(parts[0] || '');
    if (parts[1] === 'products' && parts[2]) {
      return {
        view: 'member-product-detail',
        profileId,
        productSlug: decodeURIComponent(parts[2]),
        query: {}
      };
    }
    if (parts[1] === 'products') {
      return {
        view: 'member-products',
        profileId,
        productSlug: null,
        query: {}
      };
    }
    return { view: 'profile', profileId, productSlug: null, query: {} };
  }
  return { view: 'home', profileId: null, productSlug: null, query: {} };
}

const LEGACY_MOCK_APP_IDS = new Set(['app-101', 'app-102']);

export default function App() {
  const [routeState, setRouteState] = useState(() => parseHashRoute());
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [isAdminQueueOpen, setIsAdminQueueOpen] = useState(false);
  const [isAdminPanelOpen, setIsAdminPanelOpen] = useState(false);
  const [authenticatedUser, setAuthenticatedUser] = useState(() => {
    const cached = loadStoredData('jci_auth_user', null);
    if (cached && isMemberSuspended(cached)) {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('jci_auth_user');
      }
      return null;
    }
    return cached;
  });
  const [isJayceePortalOpen, setIsJayceePortalOpen] = useState(() => {
    const initialRoute = parseHashRoute();
    const cached = loadStoredData('jci_auth_user', null);
    return initialRoute.view === 'portal' && Boolean(cached) && !isMemberSuspended(cached);
  });
  const [isLogConnectOpen, setIsLogConnectOpen] = useState(false);
  const [logConnectTargetBiz, setLogConnectTargetBiz] = useState(null);

  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authInitialMode, setAuthInitialMode] = useState('login');

  const openMemberLoginModal = () => {
    setAuthInitialMode('login');
    setIsAuthOpen(true);
  };

  const openJoinJayceeModal = () => {
    setAuthInitialMode('signup');
    setIsAuthOpen(true);
  };

  const [applications, setApplications] = useState(() => {
    const stored = loadStoredData('jci_applications', []);
    return Array.isArray(stored) ? stored.filter((a) => a && !LEGACY_MOCK_APP_IDS.has(a.id)) : [];
  });
  const [connectFeed, setConnectFeed] = useState(() => filterRealConnects(loadStoredData('jci_connect_feed', [])));
  const [calendarEvents, setCalendarEvents] = useState(() => loadStoredData('jci_calendar', []));
  const [projectsList, setProjectsList] = useState(() => loadStoredData('jci_projects', []));
  const [siteSettings, setSiteSettings] = useState(() => getSiteSettings());
  const [dataSyncVersion, setDataSyncVersion] = useState(0);
  const [customBizOfTheDay, setCustomBizOfTheDay] = useState(() => {
    return loadStoredData('jci_active_spotlight', null);
  });
  const [liveCelebrationFlyer, setLiveCelebrationFlyer] = useState(() => {
    return loadStoredData('jci_celebration_flyer', null);
  });

  useEffect(() => {
    Promise.all([
      fetchSiteSettingsFromCloud(),
      fetchMembersFromServer(),
      fetchMemberTypesFromServer(),
      apiGet('/api/connects'),
      DatabaseService.getCalendar(),
      DatabaseService.getProjects()
    ]).then(([cloudSettings, serverMembers, , connectsRes, serverCalendar, serverProjects]) => {
      if (cloudSettings) {
        setSiteSettings(cloudSettings);
      }
      if (Array.isArray(serverCalendar)) {
        setCalendarEvents(serverCalendar);
      }
      if (Array.isArray(serverProjects)) {
        setProjectsList(serverProjects);
      }
      if (Array.isArray(serverMembers)) {
        const cachedAuth = loadStoredData('jci_auth_user', null);
        if (cachedAuth) {
          const authEmail = cachedAuth.email?.toLowerCase();
          const freshAuth = serverMembers.find(
            (u) => u.id === cachedAuth.id || (authEmail && u.email?.toLowerCase() === authEmail)
          );
          if (freshAuth) {
            if (isMemberSuspended(freshAuth)) {
              setAuthenticatedUser(null);
              if (typeof window !== 'undefined') {
                localStorage.removeItem('jci_auth_user');
              }
              setIsJayceePortalOpen(false);
            } else {
              setAuthenticatedUser(freshAuth);
              saveStoredData('jci_auth_user', freshAuth);
            }
          }
        }
      }
      if (connectsRes?.ok && Array.isArray(connectsRes.data?.connectFeed)) {
        const clean = filterRealConnects(connectsRes.data.connectFeed);
        setConnectFeed(clean);
        saveStoredData('jci_connect_feed', clean);
      }
      if (serverMembers || cloudSettings) {
        setDataSyncVersion((v) => v + 1);
      }
    });
  }, []);

  useEffect(() => {
    if (routeState.view === 'login') {
      if (authenticatedUser && !isMemberSuspended(authenticatedUser)) {
        openPortalDashboard('leads');
      } else {
        setAuthInitialMode('login');
        setIsAuthOpen(true);
      }
      return;
    }
    if (routeState.view === 'portal' && !authenticatedUser) {
      setIsJayceePortalOpen(false);
      setIsAuthOpen(true);
    }
  }, [routeState.view, authenticatedUser]);

  useEffect(() => {
    const handleHashChange = () => {
      const next = parseHashRoute();
      setRouteState(next);
      if (next.view === 'portal') {
        const cached = loadStoredData('jci_auth_user', null);
        if (cached && !isMemberSuspended(cached)) {
          setIsJayceePortalOpen(true);
        } else {
          if (cached && isMemberSuspended(cached) && typeof window !== 'undefined') {
            localStorage.removeItem('jci_auth_user');
            setAuthenticatedUser(null);
          }
          setIsJayceePortalOpen(false);
          setIsAuthOpen(true);
        }
      } else if (next.view === 'login') {
        if (loadStoredData('jci_auth_user', null)) {
          setIsJayceePortalOpen(true);
        } else {
          setAuthInitialMode('login');
          setIsAuthOpen(true);
        }
      } else {
        setIsJayceePortalOpen(false);
        if (next.view !== 'home') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const isAdminUser = ['super_admin', 'president', 'admin'].includes(authenticatedUser?.role);

  // Disable right-click, image dragging & inspect shortcuts for everyone except Admin / Super Admin
  useEffect(() => {
    if (isAdminUser) return undefined;

    const blockContextMenu = (e) => {
      e.preventDefault();
    };
    const blockImageDrag = (e) => {
      if (e.target && e.target.tagName === 'IMG') {
        e.preventDefault();
      }
    };
    const blockDevToolsShortcuts = (e) => {
      const key = (e.key || '').toUpperCase();
      if (
        e.key === 'F12' ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && (key === 'I' || key === 'J' || key === 'C')) ||
        ((e.ctrlKey || e.metaKey) && key === 'U')
      ) {
        e.preventDefault();
      }
    };

    document.addEventListener('contextmenu', blockContextMenu, true);
    document.addEventListener('dragstart', blockImageDrag, true);
    document.addEventListener('keydown', blockDevToolsShortcuts, true);
    return () => {
      document.removeEventListener('contextmenu', blockContextMenu, true);
      document.removeEventListener('dragstart', blockImageDrag, true);
      document.removeEventListener('keydown', blockDevToolsShortcuts, true);
    };
  }, [isAdminUser]);

  const businessOfTheDay = resolveLiveBusinessSpotlight(customBizOfTheDay);

  const handleNavigatePage = (route) => {
    const targetHash = !route || route === 'home' ? '' : `#${route}`;
    if (targetHash) {
      window.location.hash = targetHash;
    } else {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    setRouteState({ view: route || 'home', profileId: null, query: {} });
    setIsJayceePortalOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigateMembers = () => handleNavigatePage('members');

  const handleNavigateProfile = (member) => {
    const targetId = member?.id;
    if (!targetId) return;
    window.location.hash = `#profile/${encodeURIComponent(targetId)}`;
    setRouteState({ view: 'profile', profileId: targetId, productSlug: null, query: {} });
    setIsJayceePortalOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenMemberAllProducts = (member) => {
    const targetId = member?.id;
    if (!targetId) return;
    window.location.hash = `#profile/${encodeURIComponent(targetId)}/products`;
    setRouteState({ view: 'member-products', profileId: targetId, productSlug: null, query: {} });
    setIsJayceePortalOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenMemberProductDetail = (member, product, index = 0) => {
    const targetId = member?.id;
    if (!targetId || !product) return;
    const slug = product.slug || slugifyProductName(product.name, index);
    window.location.hash = `#profile/${encodeURIComponent(targetId)}/products/${encodeURIComponent(slug)}`;
    setRouteState({ view: 'member-product-detail', profileId: targetId, productSlug: slug, query: {} });
    setIsJayceePortalOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenBusinessAsMemberPage = (biz) => {
    if (!biz) return;
    const targetMember = resolveBusinessToMember(biz);
    if (targetMember) {
      handleNavigateProfile(targetMember);
    }
  };

  const handleNavigateHomeSection = (sectionId) => {
    if (sectionId === 'about-us' || sectionId === 'business-network' || sectionId === 'activities' || sectionId === 'contact') {
      handleNavigatePage(sectionId);
      return;
    }

    if (routeState.view !== 'home') {
      handleNavigatePage('home');
      setTimeout(() => {
        if (sectionId === 'top') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          if (sectionId === 'our-members-showcase') {
            window.history.replaceState(null, '', '#our-members-showcase');
          }
          const el = document.getElementById(sectionId);
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 80);
    } else if (sectionId === 'top') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      if (sectionId === 'our-members-showcase') {
        window.history.replaceState(null, '', '#our-members-showcase');
      }
      const el = document.getElementById(sectionId);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const openPortalDashboard = (tab = 'leads') => {
    const cleanTab = tab || 'leads';
    window.location.hash = `#portal/${cleanTab}`;
    setRouteState({ view: 'portal', portalTab: cleanTab, profileId: null, productSlug: null, query: {} });
    setIsJayceePortalOpen(true);
  };

  const handleLoginSuccess = (user) => {
    if (isMemberSuspended(user)) {
      setAuthenticatedUser(null);
      if (typeof window !== 'undefined') {
        localStorage.removeItem('jci_auth_user');
      }
      setIsJayceePortalOpen(false);
      return;
    }
    setAuthenticatedUser(user);
    saveStoredData('jci_auth_user', user);
    setIsAuthOpen(false);
    openPortalDashboard(routeState.view === 'portal' ? routeState.portalTab : 'leads');
  };

  const handleLogout = () => {
    setAuthenticatedUser(null);
    if (typeof window !== 'undefined') {
      localStorage.removeItem('jci_auth_user');
    }
    setIsJayceePortalOpen(false);
    handleNavigatePage('home');
  };

  const handleSetLiveSpotlight = (biz) => {
    const pinnedBiz = biz ? { ...biz, pinnedDate: getIstDateKey(0) } : null;
    setCustomBizOfTheDay(pinnedBiz);
    saveStoredData('jci_active_spotlight', pinnedBiz);
    handleUpdateSiteSettings({ dailySpotlightOverride: pinnedBiz });
  };

  const handleSetLiveFlyer = (flyer) => {
    setLiveCelebrationFlyer(flyer);
    saveStoredData('jci_celebration_flyer', flyer);
  };

  const handleAddApplication = (newApp) => {
    setApplications(prev => [newApp, ...prev]);
    // Also queue into jci_users with PENDING_APPROVAL if not already in Admin roster
    if (newApp?.email && !findMemberByEmail(newApp.email)) {
      const pendingMember = {
        id: `user-reg-${Date.now()}`,
        role: 'member',
        roleTitle: 'Member - Entrepreneur',
        fullName: newApp.fullName?.startsWith('Jc. ') ? newApp.fullName : `Jc. ${newApp.fullName || 'Jaycee Member'}`,
        membershipId: newApp.membershipId || `JCI-TI-PEND-${Math.floor(1000 + Math.random() * 9000)}`,
        designation: newApp.designation || 'Active Member / Entrepreneur',
        chapter: newApp.chapter || 'JCI Tirupati Innovations',
        phone: newApp.phone || '+91 98490 00000',
        email: newApp.email,
        password: 'Password@2027',
        whatsapp: newApp.phone?.replace(/[^0-9]/g, '') || '919849000000',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80',
        bloodGroup: 'O+ve',
        businessName: newApp.businessName || 'New Jaycee Enterprise',
        businessCategory: newApp.businessCategory || 'Technology & Software',
        businessTagline: 'Pending Verification — JCI Tirupati Innovations',
        businessAddress: 'Tirupati, AP, India',
        approvalStatus: 'PENDING_APPROVAL',
        accountStatus: 'PENDING_INVITE',
        source: 'Join Jaycee Form',
        products: []
      };
      const nextList = upsertStoredMember(pendingMember);
      DatabaseService.saveUser(pendingMember, nextList);
    }
  };

  const handleApproveApplication = (appId) => {
    setApplications(prev => prev.map(a => a.id === appId ? { ...a, status: 'APPROVED' } : a));
  };

  const handleRejectApplication = (appId) => {
    setApplications(prev => prev.filter(a => a.id !== appId));
  };

  const handleAddConnect = (newConnect) => {
    setConnectFeed(prev => {
      const next = [newConnect, ...filterRealConnects(prev)];
      saveStoredData('jci_connect_feed', next);
      apiPost('/api/connects', { connectFeed: next });
      return next;
    });
  };

  const handleUpdateSiteSettings = (partialSettings) => {
    const saved = saveSiteSettings({
      ...siteSettings,
      ...partialSettings,
      updatedBy: authenticatedUser?.fullName || 'Super Admin'
    });
    setSiteSettings(saved);
    return saved;
  };

  const pendingCount = applications.filter(a => a.status === 'PENDING').length;

  // SPA Full-Page Dedicated Dashboard Mode
  if (isJayceePortalOpen) {
    return (
      <JayceeDashboard
        authenticatedUser={authenticatedUser}
        initialTab={routeState.portalTab || 'leads'}
        onTabChange={(tab) => {
          if (tab && typeof window !== 'undefined' && window.location.hash !== `#portal/${tab}`) {
            window.history.replaceState(null, '', `#portal/${tab}`);
            setRouteState((prev) => ({ ...prev, view: 'portal', portalTab: tab }));
          }
        }}
        siteSettings={siteSettings}
        connectFeed={connectFeed}
        onConnectFeedSync={(nextFeed) => {
          const clean = filterRealConnects(nextFeed);
          setConnectFeed(clean);
          saveStoredData('jci_connect_feed', clean);
        }}
        onUpdateSiteSettings={handleUpdateSiteSettings}
        onUpdateCurrentUser={(nextUser) => {
          if (!nextUser) return;
          setAuthenticatedUser(nextUser);
          saveStoredData('jci_auth_user', nextUser);
        }}
        onExitToWebsite={() => {
          setIsJayceePortalOpen(false);
          setSiteSettings(getSiteSettings());
          setDataSyncVersion((v) => v + 1);
          window.history.replaceState(null, '', window.location.pathname + window.location.search);
          setRouteState(parseHashRoute());
        }}
        onLogout={handleLogout}
        onSetBusinessOfTheDay={handleSetLiveSpotlight}
        onPublishCelebrationToWebsite={handleSetLiveFlyer}
      />
    );
  }

  const isProfileSubRoute =
    routeState.view === 'profile' ||
    routeState.view === 'member-products' ||
    routeState.view === 'member-product-detail';

  let profileResolution = isProfileSubRoute
    ? resolveProfileForViewer(routeState.profileId, authenticatedUser)
    : { member: null, status: null };

  if (isProfileSubRoute && profileResolution.status === 'not_found' && routeState.profileId) {
    const matchedBiz = BUSINESSES.find((b) => b.id === routeState.profileId);
    if (matchedBiz) {
      profileResolution = { member: resolveBusinessToMember(matchedBiz), status: 'approved' };
    }
  }

  const activeDetailProduct =
    routeState.view === 'member-product-detail' && profileResolution.member
      ? findMemberProduct(profileResolution.member, routeState.productSlug)
      : null;

  return (
    <div className="app-root">
      {/* Floating Capsule Glassmorphism Navigation Bar */}
      <Navbar
        currentUser={authenticatedUser}
        currentRoute={routeState.view}
        siteSettings={siteSettings}
        connectFeed={connectFeed}
        onNavigatePage={handleNavigatePage}
        onNavigateHomeSection={handleNavigateHomeSection}
        onNavigateMembers={handleNavigateMembers}
        onOpenAuth={openMemberLoginModal}
        onLogout={handleLogout}
        onOpenRegister={openJoinJayceeModal}
        onOpenAdminQueue={() => setIsAdminQueueOpen(true)}
        onOpenFullAdmin={() => setIsAdminPanelOpen(true)}
        onOpenJayceePortal={() => {
          if (!authenticatedUser) {
            setIsAuthOpen(true);
          } else {
            openPortalDashboard('leads');
          }
        }}
        pendingCount={pendingCount}
      />

      {routeState.view === 'members' ? (
        <MembersDirectoryPage
          key={`members-${dataSyncVersion}`}
          onSelectMember={handleNavigateProfile}
          onBackHome={() => handleNavigatePage('home')}
          onOpenRegister={openJoinJayceeModal}
        />
      ) : routeState.view === 'profile' ? (
        <MemberProfilePage
          member={profileResolution.member}
          profileStatus={profileResolution.status}
          onBackToMembers={handleNavigateMembers}
          onBackHome={() => handleNavigatePage('home')}
          onOpenAllProducts={handleOpenMemberAllProducts}
          onOpenProductDetail={handleOpenMemberProductDetail}
          onOpenLogConnect={(biz) => {
            setLogConnectTargetBiz(biz || null);
            setIsLogConnectOpen(true);
          }}
        />
      ) : routeState.view === 'member-products' ? (
        profileResolution.status === 'approved' || profileResolution.status === 'pending_owner' ? (
          <MemberProductsPage
            member={profileResolution.member}
            onBackToProfile={handleNavigateProfile}
            onBackToMembers={handleNavigateMembers}
            onOpenProductDetail={handleOpenMemberProductDetail}
          />
        ) : (
          <MemberProfilePage
            member={profileResolution.member}
            profileStatus={profileResolution.status}
            onBackToMembers={handleNavigateMembers}
            onBackHome={() => handleNavigatePage('home')}
            onOpenAllProducts={handleOpenMemberAllProducts}
            onOpenProductDetail={handleOpenMemberProductDetail}
            onOpenLogConnect={(biz) => {
              setLogConnectTargetBiz(biz || null);
              setIsLogConnectOpen(true);
            }}
          />
        )
      ) : routeState.view === 'member-product-detail' ? (
        profileResolution.status === 'approved' || profileResolution.status === 'pending_owner' ? (
          <MemberProductDetailPage
            member={profileResolution.member}
            product={activeDetailProduct}
            onBackToProfile={handleNavigateProfile}
            onBackToAllProducts={handleOpenMemberAllProducts}
            onOpenProductDetail={handleOpenMemberProductDetail}
          />
        ) : (
          <MemberProfilePage
            member={profileResolution.member}
            profileStatus={profileResolution.status}
            onBackToMembers={handleNavigateMembers}
            onBackHome={() => handleNavigatePage('home')}
            onOpenAllProducts={handleOpenMemberAllProducts}
            onOpenProductDetail={handleOpenMemberProductDetail}
            onOpenLogConnect={(biz) => {
              setLogConnectTargetBiz(biz || null);
              setIsLogConnectOpen(true);
            }}
          />
        )
      ) : routeState.view === 'about-us' ? (
        <AboutUsPage
          onBackHome={() => handleNavigatePage('home')}
          onNavigateMembers={handleNavigateMembers}
          onOpenRegister={openJoinJayceeModal}
        />
      ) : routeState.view === 'business-network' ? (
        <BusinessNetworkPage
          key={`biz-network-${dataSyncVersion}`}
          connectFeed={connectFeed}
          siteSettings={siteSettings}
          onBackHome={() => handleNavigatePage('home')}
          onOpenLogConnect={() => {
            setLogConnectTargetBiz(null);
            setIsLogConnectOpen(true);
          }}
          onSelectBusiness={handleOpenBusinessAsMemberPage}
          onOpenRegister={openJoinJayceeModal}
        />
      ) : routeState.view === 'activities' ? (
        <ActivitiesPage
          siteSettings={siteSettings}
          calendarEvents={calendarEvents}
          projects={projectsList}
          onBackHome={() => handleNavigatePage('home')}
          onOpenRegister={openJoinJayceeModal}
          onSelectMember={handleNavigateProfile}
        />
      ) : routeState.view === 'contact' ? (
        <ContactPage
          onBackHome={() => handleNavigatePage('home')}
          onNavigateMembers={handleNavigateMembers}
        />
      ) : routeState.view === 'dog-feeders' ? (
        <DogFeedersPage
          siteSettings={siteSettings}
          onBackHome={() => handleNavigatePage('home')}
        />
      ) : routeState.view === 'dp-frame' ? (
        <DpFrameMakerPage
          currentUser={authenticatedUser}
          initialFrameId={routeState.query?.frame || ''}
          initialLo={routeState.query?.lo || ''}
          onBackHome={() => handleNavigatePage('home')}
        />
      ) : routeState.view === 'exchange' ? (
        <ContactExchangePage
          memberId={routeState.profileId}
          eventTag={routeState.query?.event || ''}
          onBackHome={() => handleNavigatePage('home')}
          onOpenMemberProfile={handleNavigateProfile}
        />
      ) : routeState.view === 'setup-account' ? (
        <AccountSetupPage
          email={routeState.query?.email}
          token={routeState.query?.token}
          onBackHome={() => handleNavigatePage('home')}
          onSetupComplete={(user) => {
            setAuthenticatedUser(user);
            saveStoredData('jci_auth_user', user);
            openPortalDashboard('leads');
          }}
        />
      ) : (
        <>
          <Hero
            key={`hero-${dataSyncVersion}`}
            onOpenRegister={openJoinJayceeModal}
            onOpenLogConnect={() => {
              setLogConnectTargetBiz(null);
              setIsLogConnectOpen(true);
            }}
            onSelectBusiness={handleOpenBusinessAsMemberPage}
            onNavigateMembers={handleNavigateMembers}
            businessOfTheDay={businessOfTheDay}
            connectFeed={connectFeed}
            siteSettings={siteSettings}
          />

          <MemberCardsShowcase
            key={`showcase-${dataSyncVersion}`}
            onSelectMember={handleNavigateProfile}
            onNavigateMembers={handleNavigateMembers}
          />

          <DailyHighlights
            key={`highlights-${dataSyncVersion}`}
            onSelectBusiness={handleOpenBusinessAsMemberPage}
            customBusinessOfTheDay={customBizOfTheDay}
            liveCelebrationFlyer={liveCelebrationFlyer}
            onNavigateMembers={handleNavigateMembers}
            onOpenRegister={openJoinJayceeModal}
          />

          <ConnectTrackerSection
            connectFeed={connectFeed}
            siteSettings={siteSettings}
            onOpenLogConnect={() => {
              setLogConnectTargetBiz(null);
              setIsLogConnectOpen(true);
            }}
            onOpenBusinessNetworkPage={() => handleNavigatePage('business-network')}
          />

          <BusinessDirectory
            key={`biz-dir-${dataSyncVersion}`}
            onSelectBusiness={handleOpenBusinessAsMemberPage}
            onOpenRegister={openJoinJayceeModal}
            onOpenBusinessNetworkPage={() => handleNavigatePage('business-network')}
          />

          <PillarsSection
            onOpenAboutPage={() => handleNavigatePage('about-us')}
          />

          <FlagshipProjectsSection
            onOpenMembers={handleNavigateMembers}
            onOpenBusinessNetwork={() => handleNavigatePage('business-network')}
          />

          <PermanentProjectsSection
            onOpenDogFeeders={() => handleNavigatePage('projects/dog-feeders')}
          />

          <EventsSection
            siteSettings={siteSettings}
            onOpenRegister={openJoinJayceeModal}
            onOpenActivitiesPage={() => handleNavigatePage('activities')}
          />

          <PartnerBenefits
            key={`perks-${dataSyncVersion}`}
            siteSettings={siteSettings}
            onSelectMember={handleNavigateProfile}
            onOpenRegister={openJoinJayceeModal}
          />
        </>
      )}

      <Footer
        currentUser={authenticatedUser}
        onOpenRegister={openJoinJayceeModal}
        onOpenAuth={openMemberLoginModal}
        onOpenJayceePortal={() => {
          if (!authenticatedUser) {
            openMemberLoginModal();
          } else {
            openPortalDashboard('leads');
          }
        }}
        onNavigateHomeSection={handleNavigateHomeSection}
        onNavigateMembers={handleNavigateMembers}
      />

      {isRegisterOpen && (
        <JayceeRegistrationModal
          onClose={() => setIsRegisterOpen(false)}
          onSubmitApplication={handleAddApplication}
        />
      )}

      {isAdminQueueOpen && (
        <AdminApprovalQueueModal
          applications={applications}
          onClose={() => setIsAdminQueueOpen(false)}
          onApprove={handleApproveApplication}
          onReject={handleRejectApplication}
        />
      )}

      {isAdminPanelOpen && (
        <AdminPanel
          applications={applications}
          onApproveApplication={handleApproveApplication}
          onRejectApplication={handleRejectApplication}
          onClose={() => setIsAdminPanelOpen(false)}
          connectFeed={connectFeed}
          siteSettings={siteSettings}
          onUpdateSiteSettings={handleUpdateSiteSettings}
        />
      )}

      {isLogConnectOpen && (
        <LogConnectModal
          preselectedBusiness={logConnectTargetBiz}
          currentUser={authenticatedUser}
          onClose={() => setIsLogConnectOpen(false)}
          onAddConnect={handleAddConnect}
        />
      )}

      {isAuthOpen && (
        <AuthModal
          siteSettings={siteSettings}
          initialMode={authInitialMode}
          onClose={() => setIsAuthOpen(false)}
          onLoginSuccess={handleLoginSuccess}
        />
      )}
    </div>
  );
}
