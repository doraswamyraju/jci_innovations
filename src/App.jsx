import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import DailyHighlights from './components/DailyHighlights';
import ConnectTrackerSection from './components/ConnectTrackerSection';
import BusinessDirectory from './components/BusinessDirectory';
import PillarsSection from './components/PillarsSection';
import EventsSection from './components/EventsSection';
import PartnerBenefits from './components/PartnerBenefits';
import Footer from './components/Footer';
import MembersDirectoryPage from './components/MembersDirectoryPage';
import MemberProfilePage from './components/MemberProfilePage';

import BusinessShowcaseModal from './components/BusinessShowcaseModal';
import JayceeRegistrationModal from './components/JayceeRegistrationModal';
import AdminApprovalQueueModal from './components/AdminApprovalQueueModal';
import LogConnectModal from './components/LogConnectModal';
import AdminPanel from './components/AdminPanel';
import JayceeDashboard from './components/JayceeDashboard';
import AuthModal from './components/AuthModal';

import { PENDING_JAYCEE_APPLICATIONS, RECENT_CONNECT_FEED, BUSINESSES } from './data/mockData';
import { loadStoredData, saveStoredData } from './utils/storage';
import { findMemberById } from './utils/memberData';

function parseHashRoute() {
  if (typeof window === 'undefined') return { view: 'home', profileId: null };
  const hash = window.location.hash || '';
  if (hash === '#members' || hash === '#/members') {
    return { view: 'members', profileId: null };
  }
  if (hash.startsWith('#profile/')) {
    const id = decodeURIComponent(hash.replace('#profile/', '').split('?')[0]);
    return { view: 'profile', profileId: id };
  }
  return { view: 'home', profileId: null };
}

export default function App() {
  const [routeState, setRouteState] = useState(() => parseHashRoute());
  const [selectedBusiness, setSelectedBusiness] = useState(null);
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [isAdminQueueOpen, setIsAdminQueueOpen] = useState(false);
  const [isAdminPanelOpen, setIsAdminPanelOpen] = useState(false);
  const [isJayceePortalOpen, setIsJayceePortalOpen] = useState(false);
  const [isLogConnectOpen, setIsLogConnectOpen] = useState(false);
  const [logConnectTargetBiz, setLogConnectTargetBiz] = useState(null);

  // Sync URL hash routing (#members and #profile/<id> for Digital Card links)
  useEffect(() => {
    const handleHashChange = () => {
      const next = parseHashRoute();
      setRouteState(next);
      if (next.view === 'members' || next.view === 'profile') {
        setIsJayceePortalOpen(false);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Authentication State with Persistence
  const [authenticatedUser, setAuthenticatedUser] = useState(() => {
    return loadStoredData('jci_auth_user', null);
  });
  const [isAuthOpen, setIsAuthOpen] = useState(false);

  // Dynamic state with local storage persistence
  const [applications, setApplications] = useState(() => loadStoredData('jci_applications', PENDING_JAYCEE_APPLICATIONS));
  const [connectFeed, setConnectFeed] = useState(() => loadStoredData('jci_connect_feed', RECENT_CONNECT_FEED));
  const [customBizOfTheDay, setCustomBizOfTheDay] = useState(() => {
    return loadStoredData('jci_active_spotlight', BUSINESSES.find(b => b.isBusinessOfTheDay) || BUSINESSES[0]);
  });
  const [liveCelebrationFlyer, setLiveCelebrationFlyer] = useState(() => {
    return loadStoredData('jci_celebration_flyer', null);
  });

  const businessOfTheDay = customBizOfTheDay || BUSINESSES.find(b => b.isBusinessOfTheDay) || BUSINESSES[0];

  const handleNavigateMembers = () => {
    window.location.hash = '#members';
    setRouteState({ view: 'members', profileId: null });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigateProfile = (member) => {
    const targetId = member?.id;
    if (!targetId) return;
    window.location.hash = `#profile/${encodeURIComponent(targetId)}`;
    setRouteState({ view: 'profile', profileId: targetId });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigateHomeSection = (sectionId) => {
    if (routeState.view !== 'home') {
      if (sectionId === 'top') {
        window.location.hash = '';
      } else {
        window.location.hash = `#${sectionId}`;
      }
      setRouteState({ view: 'home', profileId: null });
      setTimeout(() => {
        if (sectionId === 'top') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          const el = document.getElementById(sectionId);
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 60);
    } else {
      if (sectionId === 'top') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        const el = document.getElementById(sectionId);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  };

  const handleLoginSuccess = (user) => {
    setAuthenticatedUser(user);
    saveStoredData('jci_auth_user', user);
    setIsAuthOpen(false);
    setIsJayceePortalOpen(true);
  };

  const handleLogout = () => {
    setAuthenticatedUser(null);
    if (typeof window !== 'undefined') {
      localStorage.removeItem('jci_auth_user');
    }
    setIsJayceePortalOpen(false);
  };

  const handleSetLiveSpotlight = (biz) => {
    setCustomBizOfTheDay(biz);
    saveStoredData('jci_active_spotlight', biz);
  };

  const handleSetLiveFlyer = (flyer) => {
    setLiveCelebrationFlyer(flyer);
    saveStoredData('jci_celebration_flyer', flyer);
  };

  const handleAddApplication = (newApp) => {
    setApplications(prev => [newApp, ...prev]);
  };

  const handleApproveApplication = (appId) => {
    setApplications(prev => prev.map(a => a.id === appId ? { ...a, status: 'APPROVED' } : a));
  };

  const handleRejectApplication = (appId) => {
    setApplications(prev => prev.filter(a => a.id !== appId));
  };

  const handleAddConnect = (newConnect) => {
    setConnectFeed(prev => [newConnect, ...prev]);
  };

  const pendingCount = applications.filter(a => a.status === 'PENDING').length;

  // SPA Full-Page Dedicated Dashboard Mode
  if (isJayceePortalOpen) {
    return (
      <JayceeDashboard
        authenticatedUser={authenticatedUser}
        onExitToWebsite={() => {
          setIsJayceePortalOpen(false);
          setRouteState(parseHashRoute());
        }}
        onLogout={handleLogout}
        onSetBusinessOfTheDay={handleSetLiveSpotlight}
        onPublishCelebrationToWebsite={handleSetLiveFlyer}
      />
    );
  }

  const activeProfileMember = routeState.view === 'profile' ? findMemberById(routeState.profileId) : null;

  return (
    <div className="app-root">
      {/* Floating Capsule Glassmorphism Navigation Bar */}
      <Navbar
        currentUser={authenticatedUser}
        currentRoute={routeState.view}
        onNavigateHomeSection={handleNavigateHomeSection}
        onNavigateMembers={handleNavigateMembers}
        onOpenAuth={() => setIsAuthOpen(true)}
        onLogout={handleLogout}
        onOpenRegister={() => setIsRegisterOpen(true)}
        onOpenAdminQueue={() => setIsAdminQueueOpen(true)}
        onOpenFullAdmin={() => setIsAdminPanelOpen(true)}
        onOpenJayceePortal={() => {
          if (!authenticatedUser) {
            setIsAuthOpen(true);
          } else {
            setIsJayceePortalOpen(true);
          }
        }}
        pendingCount={pendingCount}
      />

      {routeState.view === 'members' ? (
        <MembersDirectoryPage
          onSelectMember={handleNavigateProfile}
          onBackHome={() => handleNavigateHomeSection('top')}
          onOpenRegister={() => setIsRegisterOpen(true)}
        />
      ) : routeState.view === 'profile' ? (
        <MemberProfilePage
          member={activeProfileMember}
          onBackToMembers={handleNavigateMembers}
          onBackHome={() => handleNavigateHomeSection('top')}
          onOpenLogConnect={(biz) => {
            setLogConnectTargetBiz(biz || null);
            setIsLogConnectOpen(true);
          }}
        />
      ) : (
        <>
          {/* Hero Banner with Tirupati Backdrop & Interactive Focus Hub */}
          <Hero
            onOpenRegister={() => setIsRegisterOpen(true)}
            onOpenLogConnect={() => {
              setLogConnectTargetBiz(null);
              setIsLogConnectOpen(true);
            }}
            onSelectBusiness={(biz) => setSelectedBusiness(biz)}
            onNavigateMembers={handleNavigateMembers}
            businessOfTheDay={businessOfTheDay}
          />

          {/* Daily Highlights: Business of the Day, Birthdays & Anniversaries */}
          <DailyHighlights
            onSelectBusiness={(biz) => setSelectedBusiness(biz)}
            customBusinessOfTheDay={customBizOfTheDay}
            liveCelebrationFlyer={liveCelebrationFlyer}
          />

          {/* Live Business Connect & Value Tracker (₹) */}
          <ConnectTrackerSection
            onOpenLogConnect={() => {
              setLogConnectTargetBiz(null);
              setIsLogConnectOpen(true);
            }}
          />

          {/* Member-Owned Business Directory */}
          <BusinessDirectory
            onSelectBusiness={(biz) => setSelectedBusiness(biz)}
            onOpenRegister={() => setIsRegisterOpen(true)}
          />

          {/* 10 Organizational Pillars (About Us) */}
          <PillarsSection />

          {/* Upcoming Events & Digital Pass RSVP (Activities) */}
          <EventsSection />

          {/* Partner Perks */}
          <PartnerBenefits />
        </>
      )}

      {/* Footer (Contact) */}
      <Footer
        currentUser={authenticatedUser}
        onOpenRegister={() => setIsRegisterOpen(true)}
        onOpenAuth={() => setIsAuthOpen(true)}
        onOpenJayceePortal={() => {
          if (!authenticatedUser) {
            setIsAuthOpen(true);
          } else {
            setIsJayceePortalOpen(true);
          }
        }}
        onNavigateHomeSection={handleNavigateHomeSection}
        onNavigateMembers={handleNavigateMembers}
      />

      {/* Dedicated Business Page Modal */}
      {selectedBusiness && (
        <BusinessShowcaseModal
          business={selectedBusiness}
          onClose={() => setSelectedBusiness(null)}
          onOpenLogConnect={(biz) => {
            setLogConnectTargetBiz(biz);
            setIsLogConnectOpen(true);
          }}
        />
      )}

      {/* Registration Modal */}
      {isRegisterOpen && (
        <JayceeRegistrationModal
          onClose={() => setIsRegisterOpen(false)}
          onSubmitApplication={handleAddApplication}
        />
      )}

      {/* Quick Approval Queue Modal */}
      {isAdminQueueOpen && (
        <AdminApprovalQueueModal
          applications={applications}
          onClose={() => setIsAdminQueueOpen(false)}
          onApprove={handleApproveApplication}
          onReject={handleRejectApplication}
        />
      )}

      {/* Full Admin Command Center */}
      {isAdminPanelOpen && (
        <AdminPanel
          applications={applications}
          onApproveApplication={handleApproveApplication}
          onRejectApplication={handleRejectApplication}
          onClose={() => setIsAdminPanelOpen(false)}
          connectFeed={connectFeed}
        />
      )}

      {/* Pass a Connect / Log Closed Deal Modal */}
      {isLogConnectOpen && (
        <LogConnectModal
          preselectedBusiness={logConnectTargetBiz}
          onClose={() => setIsLogConnectOpen(false)}
          onAddConnect={handleAddConnect}
        />
      )}

      {/* User Login & Signup Modal */}
      {isAuthOpen && (
        <AuthModal
          onClose={() => setIsAuthOpen(false)}
          onLoginSuccess={handleLoginSuccess}
        />
      )}
    </div>
  );
}
