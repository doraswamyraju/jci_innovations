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

const NAV_ITEMS = [
  { id: 'about-us', label: 'About Us', href: '#about-us', icon: Info },
  { id: 'our-members', label: 'Our Members', href: '#our-members', icon: Users },
  { id: 'business-network', label: 'Business Network', href: '#business-network', icon: Briefcase },
  { id: 'activities', label: 'Activities', href: '#activities', icon: Calendar },
  { id: 'contact', label: 'Contact', href: '#contact', icon: Mail }
];

export default function Navbar({ 
  currentUser,
  onOpenAuth,
  onLogout,
  onOpenRegister, 
  onOpenJayceePortal 
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeLink, setActiveLink] = useState('about-us');
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 18);

      // Update active pill based on actual viewport position
      let bestId = NAV_ITEMS[0].id;
      let bestTop = -Infinity;
      for (const item of NAV_ITEMS) {
        const el = document.getElementById(item.id);
        if (el) {
          const rectTop = el.getBoundingClientRect().top;
          if (rectTop <= 200 && rectTop > bestTop) {
            bestTop = rectTop;
            bestId = item.id;
          }
        }
      }
      setActiveLink(bestId);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <header style={{ position: 'sticky', top: 0, zIndex: 900 }}>
      {/* =========================================================================
          ROW 1: FROSTED DARK-SAPPHIRE GLASS UTILITY BAR (ZONE XXVI (26))
         ========================================================================= */}
      <div style={{
        background: 'linear-gradient(90deg, rgba(6, 20, 46, 0.94) 0%, rgba(0, 74, 134, 0.92) 50%, rgba(2, 112, 176, 0.92) 100%)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        color: '#ffffff',
        fontSize: '0.78rem',
        fontWeight: '600',
        padding: '6px 0',
        borderBottom: '1px solid rgba(255, 255, 255, 0.14)'
      }}>
        <div className="container" style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '8px'
        }}>
          {/* Organization Tag with Zone XXVI (26) Glass Emblem */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              background: 'rgba(245, 158, 11, 0.2)',
              backdropFilter: 'blur(8px)',
              border: '1px solid rgba(251, 191, 36, 0.48)',
              padding: '2px 9px',
              borderRadius: '999px',
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.25)'
            }}>
              <Award size={12} color="#fbbf24" />
              <span style={{ fontSize: '0.71rem', fontWeight: '800', color: '#fef3c7', letterSpacing: '0.04em' }}>
                ZONE XXVI (26)
              </span>
            </div>
            <span style={{ color: '#e0f2fe', letterSpacing: '0.01em' }}>
              JCI India | <strong>JCI Tirupati Innovations</strong>
            </span>
          </div>

          {/* Right Utility Strip */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }} className="top-bar-right">
            <a 
              href="#connect-tracker" 
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                color: '#fef08a',
                textDecoration: 'none',
                background: 'rgba(255, 255, 255, 0.08)',
                padding: '2px 10px',
                borderRadius: '999px',
                border: '1px solid rgba(254, 240, 138, 0.25)'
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
              <span style={{ fontWeight: '700' }}>₹1.18+ Cr</span>
              <span style={{ color: '#bae6fd', fontSize: '0.72rem' }}>B2B Trade</span>
            </a>

            <a 
              href="#our-members" 
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                color: '#fbcfe8',
                textDecoration: 'none'
              }}
            >
              <Cake size={13} color="#f472b6" />
              <span>Today's Milestones</span>
            </a>

            <div style={{ display: 'flex', alignItems: 'center', gap: '5px', color: '#cbd5e1' }}>
              <Phone size={12} />
              <span>+91 98490 12345</span>
            </div>
          </div>
        </div>
      </div>

      {/* =========================================================================
          ROW 2: MODERN GLASSMORPHISM NAVIGATION BAR
         ========================================================================= */}
      <div style={{
        background: scrolled
          ? 'linear-gradient(135deg, rgba(255, 255, 255, 0.84) 0%, rgba(240, 249, 255, 0.78) 100%)'
          : 'linear-gradient(135deg, rgba(255, 255, 255, 0.74) 0%, rgba(248, 250, 252, 0.68) 100%)',
        backdropFilter: 'blur(22px) saturate(190%)',
        WebkitBackdropFilter: 'blur(22px) saturate(190%)',
        borderBottom: '1px solid rgba(255, 255, 255, 0.65)',
        boxShadow: scrolled
          ? '0 12px 36px -6px rgba(15, 23, 42, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.9)'
          : '0 6px 24px -4px rgba(15, 23, 42, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.8)',
        height: '78px',
        display: 'flex',
        alignItems: 'center',
        transition: 'all 0.28s cubic-bezier(0.16, 1, 0.3, 1)'
      }}>
        <div className="container" style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px',
          width: '100%'
        }}>
          {/* Logo */}
          <a href="#" style={{ display: 'flex', alignItems: 'center', textDecoration: 'none', flexShrink: 0 }} title="JCI Tirupati Innovations">
            <JciLogo height={48} />
          </a>

          {/* Center: Floating Glass Pill Menu Dock */}
          <nav className="main-nav-links glass-nav-dock" aria-label="Main navigation">
            {NAV_ITEMS.map((item) => {
              const isActive = activeLink === item.id;
              return (
                <a
                  key={item.id}
                  href={item.href}
                  onClick={() => setActiveLink(item.id)}
                  className={`glass-nav-item ${isActive ? 'active' : ''}`}
                >
                  <span>{item.label}</span>
                </a>
              );
            })}
          </nav>

          {/* Right: Member Login & Join Jaycee Buttons (or Authenticated Pill) */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
            {currentUser ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button
                  onClick={onOpenJayceePortal}
                  className="glass-user-pill"
                  title="Open Your Jaycee Dashboard"
                >
                  <img
                    src={currentUser.avatar}
                    alt={currentUser.fullName}
                    style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '50%',
                      objectFit: 'cover',
                      border: '2px solid #0284c7'
                    }}
                  />
                  <div style={{ textAlign: 'left', lineHeight: '1.2' }}>
                    <div style={{ fontSize: '0.82rem', fontWeight: '800', color: '#0f172a' }}>
                      {currentUser.fullName.split(' ')[1] || currentUser.fullName}
                    </div>
                    <div style={{ fontSize: '0.66rem', fontWeight: '700', color: '#005696', textTransform: 'uppercase' }}>
                      {currentUser.role === 'super_admin' ? 'Super Admin' : currentUser.role === 'president' ? 'President' : currentUser.role === 'officer' ? 'Officer' : 'Member'}
                    </div>
                  </div>
                  <ChevronRight size={15} color="#0284c7" />
                </button>

                <button
                  onClick={onLogout}
                  className="glass-logout-btn"
                  title="Sign out"
                >
                  <LogOut size={15} />
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }} className="desktop-auth-buttons">
                <button
                  onClick={onOpenAuth}
                  className="glass-login-btn"
                >
                  <LogIn size={15} />
                  <span>Member Login</span>
                </button>

                <button
                  onClick={onOpenRegister}
                  className="glass-join-btn"
                >
                  <Sparkles size={15} />
                  <span>Join Jaycee</span>
                </button>
              </div>
            )}

            {/* Mobile Hamburger Toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="mobile-nav-toggle glass-hamburger-btn"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            >
              {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
      </div>

      {/* =========================================================================
          MOBILE GLASSMORPHISM SLIDE-DOWN DRAWER
         ========================================================================= */}
      {mobileMenuOpen && (
        <div className="mobile-glass-drawer">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {NAV_ITEMS.map((item) => {
              const IconComp = item.icon;
              const isActive = activeLink === item.id;
              return (
                <a
                  key={item.id}
                  href={item.href}
                  onClick={() => {
                    setActiveLink(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`mobile-glass-link ${isActive ? 'active' : ''}`}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span className="mobile-glass-icon">
                      <IconComp size={16} />
                    </span>
                    <span>{item.label}</span>
                  </span>
                  <ChevronRight size={16} style={{ opacity: 0.55 }} />
                </a>
              );
            })}
          </div>

          {/* Auth Action in Mobile Drawer */}
          <div style={{ paddingTop: '12px', borderTop: '1px solid rgba(15, 23, 42, 0.08)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {currentUser ? (
              <button
                onClick={() => { setMobileMenuOpen(false); onOpenJayceePortal(); }}
                style={{
                  padding: '12px',
                  borderRadius: '14px',
                  background: 'linear-gradient(135deg, #005696, #0284c7)',
                  color: '#ffffff',
                  fontWeight: '700',
                  border: '1px solid rgba(255, 255, 255, 0.25)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  cursor: 'pointer',
                  boxShadow: '0 8px 20px rgba(2, 132, 199, 0.25)'
                }}
              >
                <span>Go to My Dashboard ({currentUser.roleTitle?.split('-')[0] || 'Member'})</span>
                <ChevronRight size={16} />
              </button>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <button
                  onClick={() => { setMobileMenuOpen(false); onOpenAuth(); }}
                  className="glass-login-btn"
                  style={{ justifyContent: 'center', width: '100%' }}
                >
                  <LogIn size={15} />
                  <span>Member Login</span>
                </button>
                <button
                  onClick={() => { setMobileMenuOpen(false); onOpenRegister(); }}
                  className="glass-join-btn"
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

      {/* Glassmorphism Navigation & Pill Styles */}
      <style>{`
        .glass-nav-dock {
          display: none;
          align-items: center;
          gap: 4px;
          padding: 5px;
          border-radius: 9999px;
          background: rgba(255, 255, 255, 0.55);
          backdrop-filter: blur(16px);
          -webkit-backdrop-filter: blur(16px);
          border: 1px solid rgba(255, 255, 255, 0.85);
          box-shadow:
            0 4px 20px rgba(15, 23, 42, 0.05),
            inset 0 1px 2px rgba(255, 255, 255, 0.9);
        }

        .glass-nav-item {
          position: relative;
          font-size: 0.86rem;
          font-weight: 600;
          color: #334155;
          text-decoration: none;
          padding: 8px 16px;
          border-radius: 9999px;
          border: 1px solid transparent;
          transition: all 0.22s cubic-bezier(0.16, 1, 0.3, 1);
          white-space: nowrap;
        }

        .glass-nav-item:hover {
          color: #005696;
          background: rgba(255, 255, 255, 0.82);
          border-color: rgba(2, 132, 199, 0.16);
          box-shadow: 0 4px 12px rgba(2, 132, 199, 0.08);
          transform: translateY(-1px);
        }

        .glass-nav-item.active {
          color: #005696;
          font-weight: 700;
          background: linear-gradient(135deg, rgba(255, 255, 255, 0.96) 0%, rgba(224, 242, 254, 0.85) 100%);
          border-color: rgba(2, 132, 199, 0.25);
          box-shadow:
            0 4px 14px rgba(0, 86, 150, 0.12),
            inset 0 1px 0 rgba(255, 255, 255, 1);
        }

        .glass-login-btn {
          background: rgba(255, 255, 255, 0.72);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          color: #005696;
          border: 1.5px solid rgba(0, 86, 150, 0.32);
          padding: 9px 18px;
          border-radius: 9999px;
          font-size: 0.84rem;
          font-weight: 700;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          cursor: pointer;
          box-shadow: 0 4px 14px rgba(0, 86, 150, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.9);
          transition: all 0.22s ease;
          white-space: nowrap;
        }

        .glass-login-btn:hover {
          background: rgba(255, 255, 255, 0.96);
          border-color: #005696;
          box-shadow: 0 6px 20px rgba(0, 86, 150, 0.16);
          transform: translateY(-1px);
        }

        .glass-join-btn {
          background: linear-gradient(135deg, #fbbf24 0%, #f59e0b 55%, #d97706 100%);
          color: #1a0e00;
          border: 1px solid rgba(255, 255, 255, 0.55);
          padding: 10px 20px;
          border-radius: 9999px;
          font-size: 0.85rem;
          font-weight: 800;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          cursor: pointer;
          box-shadow:
            0 6px 20px rgba(245, 158, 11, 0.35),
            inset 0 1px 1px rgba(255, 255, 255, 0.65);
          transition: all 0.22s ease;
          white-space: nowrap;
        }

        .glass-join-btn:hover {
          box-shadow:
            0 10px 26px rgba(245, 158, 11, 0.48),
            inset 0 1px 1px rgba(255, 255, 255, 0.8);
          transform: translateY(-1px);
        }

        .glass-user-pill {
          background: rgba(255, 255, 255, 0.82);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          border: 1.5px solid rgba(2, 132, 199, 0.4);
          border-radius: 9999px;
          padding: 5px 14px 5px 6px;
          display: flex;
          align-items: center;
          gap: 10px;
          cursor: pointer;
          box-shadow: 0 4px 16px rgba(2, 132, 199, 0.14), inset 0 1px 0 rgba(255, 255, 255, 0.9);
          transition: all 0.2s ease;
        }

        .glass-user-pill:hover {
          background: rgba(255, 255, 255, 0.98);
          transform: translateY(-1px);
        }

        .glass-logout-btn {
          background: rgba(254, 226, 226, 0.72);
          backdrop-filter: blur(10px);
          color: #dc2626;
          border: 1px solid rgba(252, 165, 165, 0.65);
          padding: 9px 11px;
          border-radius: 9999px;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.2s ease;
        }

        .glass-logout-btn:hover {
          background: rgba(254, 202, 202, 0.9);
        }

        .glass-hamburger-btn {
          color: #0f172a;
          padding: 8px;
          border-radius: 12px;
          background: rgba(255, 255, 255, 0.75);
          backdrop-filter: blur(10px);
          border: 1px solid rgba(226, 232, 240, 0.9);
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .mobile-glass-drawer {
          background: rgba(255, 255, 255, 0.86);
          backdrop-filter: blur(24px) saturate(190%);
          -webkit-backdrop-filter: blur(24px) saturate(190%);
          border-bottom: 1px solid rgba(2, 132, 199, 0.22);
          border-bottom-left-radius: 22px;
          border-bottom-right-radius: 22px;
          padding: 16px 20px 20px;
          display: flex;
          flex-direction: column;
          gap: 14px;
          box-shadow: 0 20px 40px -10px rgba(15, 23, 42, 0.16);
        }

        .mobile-glass-link {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 10px 14px;
          border-radius: 14px;
          color: #0f172a;
          font-size: 0.94rem;
          font-weight: 600;
          text-decoration: none;
          background: rgba(255, 255, 255, 0.55);
          border: 1px solid rgba(226, 232, 240, 0.8);
          transition: all 0.2s ease;
        }

        .mobile-glass-link.active,
        .mobile-glass-link:hover {
          color: #005696;
          background: rgba(224, 242, 254, 0.75);
          border-color: rgba(2, 132, 199, 0.3);
        }

        .mobile-glass-icon {
          width: 30px;
          height: 30px;
          border-radius: 9px;
          background: rgba(0, 86, 150, 0.08);
          color: #005696;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }

        @media (max-width: 900px) {
          .top-bar-right { display: none !important; }
        }

        @media (max-width: 560px) {
          .desktop-auth-buttons { display: none !important; }
        }

        @media (min-width: 1024px) {
          .glass-nav-dock { display: flex !important; }
          .mobile-nav-toggle { display: none !important; }
        }
      `}</style>
    </header>
  );
}
