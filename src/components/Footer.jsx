import React, { useState } from 'react';
import {
  MapPin,
  Phone,
  Mail,
  Award,
  Sparkles,
  LogIn,
  ArrowUpRight,
  MessageCircle,
  Users,
  ShieldCheck,
  X
} from 'lucide-react';
import JciLogo from './JciLogo';
import SocialLinksRow from './SocialLinksRow';
import { TIRUPATI_CHAPTERS } from '../data/mockData';

export default function Footer({
  currentUser,
  onOpenRegister,
  onOpenAuth,
  onOpenJayceePortal,
  onNavigateHomeSection,
  onNavigateMembers
}) {
  const [legalModal, setLegalModal] = useState(null); // 'privacy' | 'ethics' | null

  const handleLinkClick = (e, action) => {
    e.preventDefault();
    if (action) action();
  };

  return (
    <footer
      id="contact"
      style={{
        position: 'relative',
        background: 'radial-gradient(ellipse at top, #0f2b5c 0%, #071226 55%, #040914 100%)',
        color: '#cbd5e1',
        borderTop: '1px solid rgba(56, 189, 248, 0.2)',
        paddingTop: '72px',
        paddingBottom: '34px',
        overflow: 'hidden'
      }}
    >
      {/* Ambient Glass Glow Orbs */}
      <div
        style={{
          position: 'absolute',
          top: '-120px',
          left: '8%',
          width: '420px',
          height: '420px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(2, 132, 199, 0.2) 0%, transparent 65%)',
          pointerEvents: 'none'
        }}
      />
      <div
        style={{
          position: 'absolute',
          bottom: '-140px',
          right: '6%',
          width: '380px',
          height: '380px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(245, 158, 11, 0.14) 0%, transparent 65%)',
          pointerEvents: 'none'
        }}
      />

      <div className="container" style={{ position: 'relative', zIndex: 2 }}>
        {/* =====================================================================
            TOP FLOATING GLASS CALL-TO-ACTION BANNER
           ===================================================================== */}
        <div
          style={{
            background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.08) 0%, rgba(2, 132, 199, 0.14) 100%)',
            backdropFilter: 'blur(22px) saturate(180%)',
            WebkitBackdropFilter: 'blur(22px) saturate(180%)',
            border: '1px solid rgba(255, 255, 255, 0.18)',
            borderRadius: '28px',
            padding: '28px 32px',
            marginBottom: '52px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '20px',
            boxShadow: '0 20px 48px rgba(4, 10, 23, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.22)'
          }}
        >
          <div style={{ maxWidth: '640px' }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                background: 'rgba(245, 158, 11, 0.2)',
                border: '1px solid rgba(251, 191, 36, 0.4)',
                color: '#fef3c7',
                padding: '4px 12px',
                borderRadius: '999px',
                fontSize: '0.72rem',
                fontWeight: '800',
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                marginBottom: '10px'
              }}
            >
              <Award size={12} color="#fbbf24" />
              <span>JCI India • Zone XXVI (26) • 4th LO Tirupati</span>
            </div>
            <h3 style={{ fontSize: 'clamp(1.35rem, 2.5vw, 1.85rem)', fontWeight: '800', color: '#ffffff', margin: '0 0 6px 0' }}>
              Ready to Connect with Tirupati's Young Leaders & Entrepreneurs?
            </h3>
            <p style={{ fontSize: '0.92rem', color: '#cbd5e1', margin: 0, lineHeight: '1.55' }}>
              Become an inducted Jaycee member or access your Digital Visiting Card, B2B referrals, and chapter programs.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            {currentUser ? (
              <button
                onClick={onOpenJayceePortal}
                style={{
                  background: 'rgba(255, 255, 255, 0.14)',
                  backdropFilter: 'blur(10px)',
                  color: '#ffffff',
                  border: '1px solid rgba(125, 211, 252, 0.45)',
                  padding: '12px 22px',
                  borderRadius: '999px',
                  fontSize: '0.88rem',
                  fontWeight: '700',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  cursor: 'pointer'
                }}
              >
                <Users size={16} color="#7dd3fc" />
                <span>Open Member Portal</span>
              </button>
            ) : (
              <button
                onClick={onOpenAuth}
                style={{
                  background: 'rgba(255, 255, 255, 0.12)',
                  backdropFilter: 'blur(10px)',
                  color: '#ffffff',
                  border: '1px solid rgba(255, 255, 255, 0.28)',
                  padding: '12px 22px',
                  borderRadius: '999px',
                  fontSize: '0.88rem',
                  fontWeight: '700',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  cursor: 'pointer'
                }}
              >
                <LogIn size={16} />
                <span>Member Login</span>
              </button>
            )}

            <button
              onClick={onOpenRegister}
              className="btn btn-gold"
              style={{
                borderRadius: '999px',
                padding: '12px 24px',
                fontSize: '0.9rem',
                fontWeight: '800'
              }}
            >
              <Sparkles size={16} />
              <span>Join Jaycee</span>
            </button>
          </div>
        </div>

        {/* =====================================================================
            MAIN FOOTER 4-COLUMN GLASS GRID
           ===================================================================== */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '34px',
            marginBottom: '48px'
          }}
        >
          {/* Col 1: Brand Logo Medallion & Zone Identity */}
          <div>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'rgba(255, 255, 255, 0.96)',
                padding: '8px 22px',
                borderRadius: '9999px',
                boxShadow: '0 8px 24px rgba(0, 0, 0, 0.28), inset 0 1px 0 rgba(255, 255, 255, 1)',
                marginBottom: '18px'
              }}
            >
              <JciLogo height={52} />
            </div>

            <p style={{ fontSize: '0.88rem', color: '#94a3b8', lineHeight: '1.65', marginBottom: '16px' }}>
              Pioneering young active citizens, impactful community programs, and high-trust B2B commerce across Tirupati's 4 Local Organizations.
            </p>

            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                background: 'rgba(245, 158, 11, 0.14)',
                border: '1px solid rgba(245, 158, 11, 0.35)',
                color: '#fbbf24',
                padding: '5px 12px',
                borderRadius: '999px',
                fontSize: '0.78rem',
                fontWeight: '700',
                marginBottom: '18px'
              }}
            >
              <ShieldCheck size={14} />
              <span>Affiliated with JCI India • Zone XXVI (26)</span>
            </div>

            {/* Official Social Media Handles */}
            <div>
              <div style={{ fontSize: '0.72rem', fontWeight: '800', color: '#7dd3fc', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '10px' }}>
                Follow JCI Tirupati Innovations
              </div>
              <SocialLinksRow variant="footer" />
            </div>
          </div>

          {/* Col 2: Quick Navigation (Aligned with Top Floating Capsule Menu) */}
          <div>
            <h4 style={{ fontSize: '0.96rem', fontWeight: '800', color: '#ffffff', marginBottom: '16px', letterSpacing: '0.02em' }}>
              Explore Platform
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.88rem' }}>
              {[
                { label: 'About Us (10 Pillars)', action: () => onNavigateHomeSection?.('about-us') },
                { label: 'Our Members (PST & Roster)', action: () => onNavigateMembers?.() },
                { label: 'Business Network', action: () => onNavigateHomeSection?.('business-network') },
                { label: 'Activities & Conclaves', action: () => onNavigateHomeSection?.('activities') },
                { label: 'B2B Connect Tracker (₹)', action: () => onNavigateHomeSection?.('connect-tracker') },
                { label: 'DP Frame Studio (Free)', externalUrl: '/#dp-frame' },
                { label: 'Lead 360 (Flagship Project)', externalUrl: 'https://lead.jcitirupatiinnovations.com' }
              ].map((item, idx) => (
                <a
                  key={idx}
                  href={item.externalUrl || '#'}
                  target={item.externalUrl ? '_blank' : undefined}
                  rel={item.externalUrl ? 'noreferrer' : undefined}
                  onClick={item.externalUrl ? undefined : (e) => handleLinkClick(e, item.action)}
                  className="footer-glass-link"
                >
                  <span>{item.label}</span>
                  <ArrowUpRight size={14} style={{ opacity: 0.6 }} />
                </a>
              ))}
            </div>
          </div>

          {/* Col 3: All 4 Tirupati LOs */}
          <div>
            <h4 style={{ fontSize: '0.96rem', fontWeight: '800', color: '#ffffff', marginBottom: '16px', letterSpacing: '0.02em' }}>
              Tirupati JCI Chapters
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {TIRUPATI_CHAPTERS.map((ch) => (
                <div
                  key={ch.id}
                  style={{
                    background: ch.isHost ? 'rgba(2, 132, 199, 0.16)' : 'rgba(255, 255, 255, 0.04)',
                    border: ch.isHost ? '1px solid rgba(56, 189, 248, 0.35)' : '1px solid rgba(255, 255, 255, 0.08)',
                    borderRadius: '12px',
                    padding: '9px 12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px'
                  }}
                >
                  <span style={{ fontSize: '0.84rem', color: ch.isHost ? '#e0f2fe' : '#cbd5e1', fontWeight: ch.isHost ? '700' : '500' }}>
                    {ch.name}
                  </span>
                  {ch.isHost && (
                    <span style={{ fontSize: '0.66rem', fontWeight: '800', color: '#38bdf8', background: 'rgba(56, 189, 248, 0.15)', padding: '2px 7px', borderRadius: '999px' }}>
                      4th LO
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Col 4: Secretariat & Chapter Desk Glass Card */}
          <div>
            <h4 style={{ fontSize: '0.96rem', fontWeight: '800', color: '#ffffff', marginBottom: '16px', letterSpacing: '0.02em' }}>
              Secretariat & Chapter Desk
            </h4>
            <div
              style={{
                background: 'rgba(255, 255, 255, 0.05)',
                backdropFilter: 'blur(16px)',
                border: '1px solid rgba(255, 255, 255, 0.12)',
                borderRadius: '18px',
                padding: '18px',
                display: 'flex',
                flexDirection: 'column',
                gap: '13px',
                fontSize: '0.84rem'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', color: '#cbd5e1', lineHeight: '1.5' }}>
                <MapPin size={16} color="#38bdf8" style={{ flexShrink: 0, marginTop: '3px' }} />
                <span>#38, 1st Floor, TUDA Complex, Bairagipatteda, Tirupati, Andhra Pradesh - 517501</span>
              </div>

              <a href="tel:+917997991101" style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#e2e8f0', textDecoration: 'none' }}>
                <Phone size={15} color="#38bdf8" style={{ flexShrink: 0 }} />
                <span>+91 7997991101</span>
              </a>

              <a href="mailto:connect@jcitirupatiinnovations.org" style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#e2e8f0', textDecoration: 'none', wordBreak: 'break-word' }}>
                <Mail size={15} color="#38bdf8" style={{ flexShrink: 0 }} />
                <span>connect@jcitirupatiinnovations.org</span>
              </a>

              <a
                href="https://wa.me/917997991101?text=Hello%20JCI%20Tirupati%20Innovations%20Secretariat"
                target="_blank"
                rel="noreferrer"
                style={{
                  marginTop: '4px',
                  background: 'rgba(37, 211, 102, 0.16)',
                  border: '1px solid rgba(37, 211, 102, 0.38)',
                  color: '#86efac',
                  padding: '9px 14px',
                  borderRadius: '12px',
                  fontSize: '0.8rem',
                  fontWeight: '700',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '7px',
                  textDecoration: 'none'
                }}
              >
                <MessageCircle size={15} />
                <span>Chat on WhatsApp Desk</span>
              </a>
            </div>
          </div>
        </div>

        {/* =====================================================================
            BOTTOM GLASS BAR
           ===================================================================== */}
        <div
          style={{
            borderTop: '1px solid rgba(255, 255, 255, 0.1)',
            paddingTop: '24px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '14px',
            fontSize: '0.8rem',
            color: '#94a3b8'
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
            <span>
              © 2026–2027 <strong style={{ color: '#e2e8f0' }}>JCI Tirupati Innovations</strong> (4th LO • Zone XXVI (26)). All Rights Reserved.
            </span>
            <span style={{ color: '#475569' }}>•</span>
            <span>
              Built with ❤️ by{' '}
              <a
                href="https://www.rajugariventures.com"
                target="_blank"
                rel="noreferrer"
                style={{ color: '#fbbf24', fontWeight: '700', textDecoration: 'underline' }}
              >
                Rajugari Ventures
              </a>
            </span>
          </div>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button
              onClick={() => setLegalModal('privacy')}
              style={{
                background: 'rgba(255, 255, 255, 0.06)',
                border: '1px solid rgba(255, 255, 255, 0.12)',
                color: '#cbd5e1',
                padding: '5px 12px',
                borderRadius: '999px',
                fontSize: '0.76rem',
                fontWeight: '600',
                cursor: 'pointer'
              }}
            >
              Privacy Policy
            </button>
            <button
              onClick={() => setLegalModal('ethics')}
              style={{
                background: 'rgba(255, 255, 255, 0.06)',
                border: '1px solid rgba(255, 255, 255, 0.12)',
                color: '#cbd5e1',
                padding: '5px 12px',
                borderRadius: '999px',
                fontSize: '0.76rem',
                fontWeight: '600',
                cursor: 'pointer'
              }}
            >
              JCI Code of Ethics
            </button>
          </div>
        </div>
      </div>

      {/* Legal / Ethics Modal */}
      {legalModal && (
        <div className="modal-overlay" onClick={() => setLegalModal(null)}>
          <div
            className="modal-container"
            style={{ maxWidth: '520px', padding: '28px' }}
            onClick={(e) => e.stopPropagation()}
          >
            <button className="modal-close-btn" onClick={() => setLegalModal(null)}>
              <X size={18} />
            </button>
            <h3 style={{ fontSize: '1.25rem', fontWeight: '800', color: '#0b1f44', marginBottom: '12px' }}>
              {legalModal === 'privacy' ? 'Privacy Policy — JCI Tirupati Innovations' : 'JCI Creed & Code of Ethics'}
            </h3>
            <p style={{ fontSize: '0.9rem', color: '#475569', lineHeight: '1.65', marginBottom: '12px' }}>
              {legalModal === 'privacy'
                ? 'Member profiles, business listings, digital visiting card URLs, and B2B referral data are displayed exclusively for authorized chapter networking, community programs, and member commerce within JCI Tirupati Innovations (Zone XXVI (26)).'
                : 'Members uphold integrity in B2B transactions, respect chapter constitutional governance under JCI India Zone XXVI (26), and prioritize ethical leadership and service to humanity.'}
            </p>
            <button onClick={() => setLegalModal(null)} className="btn btn-primary btn-sm">
              Close
            </button>
          </div>
        </div>
      )}

      <style>{`
        .footer-glass-link {
          display: inline-flex;
          align-items: center;
          justify-content: space-between;
          padding: 8px 12px;
          border-radius: 10px;
          color: #cbd5e1;
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid rgba(255, 255, 255, 0.06);
          text-decoration: none;
          transition: all 0.2s ease;
        }
        .footer-glass-link:hover {
          color: #ffffff;
          background: rgba(56, 189, 248, 0.14);
          border-color: rgba(56, 189, 248, 0.35);
          transform: translateX(3px);
        }
      `}</style>
    </footer>
  );
}
