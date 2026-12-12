import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Menu,
  X,
  Phone,
  Award,
  LogIn,
  LogOut,
  ChevronRight,
  Users,
  Briefcase,
  Calendar,
  Mail,
  Info,
  Cake
} from 'lucide-react';
import JciLogo from './JciLogo';
import SocialLinksRow from './SocialLinksRow';
import { computeActualChapterMetrics } from '../utils/siteSettings';

const NAV_ITEMS = [
  { id: 'about-us', label: 'About Us', href: '#about-us', route: 'about-us', icon: Info },
  { id: 'our-members', label: 'Our Members', href: '#our-members-showcase', route: 'home-section', targetSection: 'our-members-showcase', icon: Users },
  { id: 'business-network', label: 'Business Network', href: '#business-network', route: 'business-network', icon: Briefcase },
  { id: 'activities', label: 'Activities', href: '#activities', route: 'activities', icon: Calendar },
  { id: 'contact', label: 'Contact', href: '#contact', route: 'contact', icon: Mail }
];

export default function Navbar({
  currentUser,
  currentRoute,
  siteSettings,
  connectFeed = [],
  onNavigatePage,
  onNavigateHomeSection,
  onNavigateMembers,
  onOpenAuth,
  onLogout,
  onOpenRegister,
  onOpenJayceePortal
}) {
  const isLiveMetrics = siteSettings?.publicB2BMode === 'LIVE_METRICS';
  const actualMetrics = computeActualChapterMetrics(connectFeed);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeLink, setActiveLink] = useState('about-us');
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    if (
      currentRoute === 'members' ||
      currentRoute === 'profile' ||
      currentRoute === 'member-products' ||
      currentRoute === 'member-product-detail'
    ) {
      setActiveLink('our-members');
    } else if (currentRoute === 'about-us') {
      setActiveLink('about-us');
    } else if (currentRoute === 'business-network') {
      setActiveLink('business-network');
    } else if (currentRoute === 'activities') {
      setActiveLink('activities');
    } else if (currentRoute === 'contact') {
      setActiveLink('contact');
    } else if (typeof window !== 'undefined' && window.location.hash === '#our-members-showcase') {
      setActiveLink('our-members');
    } else {
      setActiveLink('');
    }
  }, [currentRoute]);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 24);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleNavClick = (e, item) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    setActiveLink(item.id);

    if (item.route === 'home-section' && onNavigateHomeSection) {
      onNavigateHomeSection(item.targetSection);
    } else if (onNavigatePage) {
      onNavigatePage(item.route);
    } else if (item.route === 'members' && onNavigateMembers) {
      onNavigateMembers();
    } else if (onNavigateHomeSection) {
      onNavigateHomeSection(item.id);
    }
  };

  return (
    <header style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      zIndex: 900,
      pointerEvents: 'none'
    }}>
      {/* =========================================================================
          ROW 1: ULTRA-SLIM DARK SAPPHIRE GLASS TICKER (ZONE XXVI (26))
         ========================================================================= */}
      <div style={{
        pointerEvents: 'auto',
        background: 'rgba(5, 14, 34, 0.84)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        color: '#ffffff',
        fontSize: '0.75rem',
        fontWeight: '600',
        padding: '5px 0',
        borderBottom: '1px solid rgba(255, 255, 255, 0.1)'
      }}>
        <div className="container" style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '8px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              background: 'rgba(245, 158, 11, 0.2)',
              border: '1px solid rgba(251, 191, 36, 0.48)',
              padding: '2px 9px',
              borderRadius: '999px',
              display: 'flex',
              alignItems: 'center',
              gap: '5px'
            }}>
              <Award size={11} color="#fbbf24" />
              <span style={{ fontSize: '0.69rem', fontWeight: '800', color: '#fef3c7', letterSpacing: '0.05em' }}>
                ZONE XXVI (26)
              </span>
            </div>
            <span style={{ color: '#e0f2fe', letterSpacing: '0.01em' }}>
              JCI India • <strong>JCI Tirupati Innovations</strong>
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }} className="top-bar-right">
            <a
              href="#connect-tracker"
              onClick={(e) => { e.preventDefault(); onNavigateHomeSection('connect-tracker'); }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                color: '#fef08a',
                textDecoration: 'none'
              }}
            >
              <span style={{
                width: '6px',
                height: '6px',
                borderRadius: '50%',
                background: '#4ade80',
                boxShadow: '0 0 8px #4ade80',
                display: 'inline-block'
              }} />
              <span style={{ fontWeight: '700' }}>
                {isLiveMetrics
                  ? (actualMetrics.totalTradeValueINR > 0
                      ? `${actualMetrics.formattedCompactINR} B2B Trade`
                      : `${actualMetrics.businessesCount} Businesses • ${actualMetrics.connectsCount} Connects`)
                  : 'Member-to-Member Referral Desk'}
              </span>
            </a>

            <a
              href="#highlights"
              onClick={(e) => { e.preventDefault(); onNavigateHomeSection('highlights'); }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                color: '#fbcfe8',
                textDecoration: 'none'
              }}
            >
              <Cake size={12} color="#f472b6" />
              <span>Today's Milestones</span>
            </a>

            <a href="tel:+917997991101" style={{ display: 'flex', alignItems: 'center', gap: '5px', color: '#cbd5e1', textDecoration: 'none' }}>
              <Phone size={12} />
              <span>+91 7997991101</span>
            </a>

            <div style={{ width: '1px', height: '14px', background: 'rgba(255, 255, 255, 0.18)' }} />
            <SocialLinksRow variant="topbar" />
          </div>
        </div>
      </div>

      {/* =========================================================================
          ROW 2: FLOATING GLASSMORPHISM CAPSULE NAVIGATION
         ========================================================================= */}
      <div className="container" style={{ paddingTop: scrolled ? '8px' : '14px', transition: 'padding 0.28s ease' }}>
        <div
          className={`floating-glass-capsule ${scrolled ? 'is-scrolled' : ''}`}
          style={{ pointerEvents: 'auto' }}
        >
          {/* Left: Enlarged Brand Logo inside luminous glass medallion */}
          <a
            href="#"
            onClick={(e) => {
              e.preventDefault();
              setMobileMenuOpen(false);
              onNavigateHomeSection('top');
            }}
            className="capsule-logo-pill"
            title="JCI Tirupati Innovations"
          >
            <JciLogo height={56} />
          </a>

          {/* Center: 5 Floating Glass Menu Links */}
          <nav className="main-nav-links capsule-nav-track" aria-label="Main navigation">
            {NAV_ITEMS.map((item) => {
              const isActive = activeLink === item.id;
              return (
                <a
                  key={item.id}
                  href={item.href}
                  onClick={(e) => handleNavClick(e, item)}
                  className={`capsule-nav-link ${isActive ? 'active' : ''}`}
                >
                  <span>{item.label}</span>
                </a>
              );
            })}
          </nav>

          {/* Right: Member Login & Join Jaycee Buttons (or Authenticated Pill) */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
            {currentUser ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button
                  onClick={onOpenJayceePortal}
                  className="capsule-user-pill"
                  title="Open Your Jaycee Dashboard"
                >
                  <img
                    src={currentUser.avatar}
                    alt={currentUser.fullName}
                    style={{
                      width: '34px',
                      height: '34px',
                      borderRadius: '50%',
                      objectFit: 'cover',
                      border: '2px solid #38bdf8'
                    }}
                  />
                  <div style={{ textAlign: 'left', lineHeight: '1.2' }}>
                    <div style={{ fontSize: '0.82rem', fontWeight: '800', color: '#ffffff' }}>
                      {currentUser.fullName.split(' ')[1] || currentUser.fullName}
                    </div>
                    <div style={{ fontSize: '0.65rem', fontWeight: '700', color: '#7dd3fc', textTransform: 'uppercase' }}>
                      {currentUser.role === 'super_admin' ? 'Super Admin' : currentUser.role === 'president' ? 'President' : currentUser.role === 'officer' ? 'Officer' : 'Member'}
                    </div>
                  </div>
                  <ChevronRight size={15} color="#7dd3fc" />
                </button>

                <button
                  onClick={onLogout}
                  className="capsule-logout-btn"
                  title="Sign out"
                >
                  <LogOut size={15} />
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }} className="desktop-auth-buttons">
                  <button onClick={onOpenAuth} className="capsule-login-btn">
                    <LogIn size={15} />
                    <span>Member Login</span>
                  </button>

                  <button onClick={onOpenRegister} className="capsule-join-btn">
                    <Sparkles size={15} />
                    <span>Join Jaycee</span>
                  </button>
                </div>

                {/* Compact Join pill visible directly in mobile header when logged out */}
                <button
                  onClick={onOpenRegister}
                  className="mobile-header-join-btn"
                  style={{ display: 'none' }}
                  aria-label="Join Jaycee"
                >
                  <Sparkles size={13} />
                  <span>Join</span>
                </button>
              </div>
            )}

            {/* Mobile Hamburger Toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="mobile-nav-toggle capsule-hamburger-btn"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            >
              {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>

        {/* =========================================================================
            MOBILE FLOATING GLASS DRAWER
           ========================================================================= */}
        {mobileMenuOpen && (
          <div className="mobile-capsule-drawer" style={{ pointerEvents: 'auto' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {NAV_ITEMS.map((item) => {
                const IconComp = item.icon;
                const isActive = activeLink === item.id;
                return (
                  <a
                    key={item.id}
                    href={item.href}
                    onClick={(e) => handleNavClick(e, item)}
                    className={`mobile-capsule-link ${isActive ? 'active' : ''}`}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span className="mobile-capsule-icon">
                        <IconComp size={16} />
                      </span>
                      <span>{item.label}</span>
                    </span>
                    <ChevronRight size={16} style={{ opacity: 0.6 }} />
                  </a>
                );
              })}
            </div>

            <div style={{ paddingTop: '12px', borderTop: '1px solid rgba(255, 255, 255, 0.14)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {currentUser ? (
                <button
                  onClick={() => { setMobileMenuOpen(false); onOpenJayceePortal(); }}
                  className="capsule-join-btn"
                  style={{ width: '100%', justifyContent: 'center', padding: '12px' }}
                >
                  <span>Open Member Portal ({currentUser.roleTitle?.split('-')[0] || 'Member'})</span>
                  <ChevronRight size={16} />
                </button>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <button
                    onClick={() => { setMobileMenuOpen(false); onOpenAuth(); }}
                    className="capsule-login-btn"
                    style={{ justifyContent: 'center', width: '100%' }}
                  >
                    <LogIn size={15} />
                    <span>Member Login</span>
                  </button>
                  <button
                    onClick={() => { setMobileMenuOpen(false); onOpenRegister(); }}
                    className="capsule-join-btn"
                    style={{ justifyContent: 'center', width: '100%' }}
                  >
                    <Sparkles size={15} />
                    <span>Join Jaycee</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Floating Glassmorphism Capsule CSS */}
      <style>{`
        .floating-glass-capsule {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
          padding: 8px 10px 8px 10px;
          border-radius: 9999px;
          background: linear-gradient(135deg, rgba(11, 28, 62, 0.72) 0%, rgba(10, 42, 88, 0.66) 55%, rgba(8, 22, 47, 0.78) 100%);
          backdrop-filter: blur(28px) saturate(190%);
          -webkit-backdrop-filter: blur(28px) saturate(190%);
          border: 1px solid rgba(255, 255, 255, 0.22);
          box-shadow:
            0 18px 44px -10px rgba(4, 10, 23, 0.55),
            0 0 0 1px rgba(56, 189, 248, 0.12),
            inset 0 1px 0 rgba(255, 255, 255, 0.28);
          transition: all 0.28s cubic-bezier(0.16, 1, 0.3, 1);
        }

        .floating-glass-capsule.is-scrolled {
          background: linear-gradient(135deg, rgba(8, 20, 46, 0.88) 0%, rgba(7, 36, 78, 0.84) 55%, rgba(6, 16, 36, 0.9) 100%);
          border-color: rgba(125, 211, 252, 0.28);
          box-shadow:
            0 20px 48px -10px rgba(4, 10, 23, 0.68),
            inset 0 1px 0 rgba(255, 255, 255, 0.32);
        }

        .capsule-logo-pill {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          background: rgba(255, 255, 255, 0.96);
          padding: 6px 20px;
          border-radius: 9999px;
          box-shadow:
            0 4px 16px rgba(0, 0, 0, 0.22),
            inset 0 1px 0 rgba(255, 255, 255, 1);
          flex-shrink: 0;
          text-decoration: none;
          transition: transform 0.2s ease, box-shadow 0.2s ease;
        }

        .capsule-logo-pill:hover {
          transform: scale(1.02);
          box-shadow: 0 6px 22px rgba(56, 189, 248, 0.3);
        }

        .capsule-nav-track {
          display: none;
          align-items: center;
          gap: 4px;
          padding: 4px;
          border-radius: 9999px;
          background: rgba(255, 255, 255, 0.07);
          border: 1px solid rgba(255, 255, 255, 0.12);
          box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.18);
        }

        .capsule-nav-link {
          font-size: 0.86rem;
          font-weight: 600;
          color: rgba(226, 232, 240, 0.92);
          text-decoration: none;
          padding: 9px 16px;
          border-radius: 9999px;
          border: 1px solid transparent;
          transition: all 0.22s cubic-bezier(0.16, 1, 0.3, 1);
          white-space: nowrap;
        }

        .capsule-nav-link:hover {
          color: #ffffff;
          background: rgba(255, 255, 255, 0.14);
          border-color: rgba(255, 255, 255, 0.22);
          transform: translateY(-1px);
        }

        .capsule-nav-link.active {
          color: #ffffff;
          font-weight: 700;
          background: linear-gradient(135deg, rgba(56, 189, 248, 0.32) 0%, rgba(2, 132, 199, 0.45) 100%);
          border-color: rgba(125, 211, 252, 0.45);
          box-shadow:
            0 4px 16px rgba(2, 132, 199, 0.35),
            inset 0 1px 0 rgba(255, 255, 255, 0.35);
        }

        .capsule-login-btn {
          background: rgba(255, 255, 255, 0.12);
          backdrop-filter: blur(10px);
          color: #ffffff;
          border: 1px solid rgba(255, 255, 255, 0.3);
          padding: 10px 18px;
          border-radius: 9999px;
          font-size: 0.84rem;
          font-weight: 700;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          cursor: pointer;
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.2);
          transition: all 0.22s ease;
          white-space: nowrap;
        }

        .capsule-login-btn:hover {
          background: rgba(255, 255, 255, 0.22);
          border-color: rgba(255, 255, 255, 0.55);
          transform: translateY(-1px);
        }

        .capsule-join-btn {
          background: linear-gradient(135deg, #fbbf24 0%, #f59e0b 55%, #d97706 100%);
          color: #1a0e00;
          border: 1px solid rgba(255, 255, 255, 0.55);
          padding: 10px 20px;
          border-radius: 9999px;
          font-size: 0.84rem;
          font-weight: 800;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          cursor: pointer;
          box-shadow:
            0 6px 22px rgba(245, 158, 11, 0.42),
            inset 0 1px 1px rgba(255, 255, 255, 0.7);
          transition: all 0.22s ease;
          white-space: nowrap;
        }

        .capsule-join-btn:hover {
          box-shadow: 0 10px 28px rgba(245, 158, 11, 0.58);
          transform: translateY(-1px);
        }

        .capsule-user-pill {
          background: rgba(255, 255, 255, 0.12);
          border: 1px solid rgba(125, 211, 252, 0.4);
          border-radius: 9999px;
          padding: 5px 14px 5px 6px;
          display: flex;
          align-items: center;
          gap: 10px;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .capsule-user-pill:hover {
          background: rgba(255, 255, 255, 0.2);
        }

        .capsule-logout-btn {
          background: rgba(239, 68, 68, 0.2);
          color: #fecaca;
          border: 1px solid rgba(248, 113, 113, 0.4);
          padding: 10px;
          border-radius: 9999px;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .capsule-hamburger-btn {
          color: #ffffff;
          padding: 10px;
          border-radius: 9999px;
          background: rgba(255, 255, 255, 0.14);
          border: 1px solid rgba(255, 255, 255, 0.24);
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .mobile-capsule-drawer {
          margin-top: 10px;
          background: rgba(10, 26, 58, 0.92);
          backdrop-filter: blur(28px) saturate(190%);
          -webkit-backdrop-filter: blur(28px) saturate(190%);
          border: 1px solid rgba(255, 255, 255, 0.2);
          border-radius: 26px;
          padding: 16px;
          display: flex;
          flex-direction: column;
          gap: 14px;
          box-shadow: 0 24px 48px rgba(4, 10, 23, 0.65);
        }

        .mobile-capsule-link {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 11px 14px;
          border-radius: 16px;
          color: #e2e8f0;
          font-size: 0.94rem;
          font-weight: 600;
          text-decoration: none;
          background: rgba(255, 255, 255, 0.06);
          border: 1px solid rgba(255, 255, 255, 0.1);
        }

        .mobile-capsule-link.active,
        .mobile-capsule-link:hover {
          color: #ffffff;
          background: rgba(2, 132, 199, 0.32);
          border-color: rgba(125, 211, 252, 0.45);
        }

        .mobile-capsule-icon {
          width: 30px;
          height: 30px;
          border-radius: 10px;
          background: rgba(255, 255, 255, 0.12);
          color: #7dd3fc;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }

        @media (max-width: 900px) {
          .top-bar-right { display: none !important; }
        }

        @media (max-width: 580px) {
          .desktop-auth-buttons { display: none !important; }
          .mobile-header-join-btn {
            display: inline-flex !important;
            align-items: center;
            gap: 5px;
            padding: 7px 13px;
            border-radius: 9999px;
            font-size: 0.78rem;
            font-weight: 800;
            border: none;
            cursor: pointer;
            color: #0b1f44;
            background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
            box-shadow: 0 4px 12px rgba(245, 158, 11, 0.35);
            white-space: nowrap;
          }
          .capsule-logo-pill { padding: 5px 14px; }
          .capsule-logo-pill img { height: 44px !important; }
        }

        @media (min-width: 1024px) {
          .capsule-nav-track { display: flex !important; }
          .mobile-nav-toggle { display: none !important; }
        }
      `}</style>
    </header>
  );
}
