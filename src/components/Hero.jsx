import React, { useState } from 'react';
import {
  Users,
  Rocket,
  Handshake,
  Sprout,
  HeartPulse,
  GraduationCap,
  ArrowRight,
  Sparkles,
  TrendingUp,
  Coins,
  CheckCircle2,
  Building2,
  Play,
  Award,
  MapPin,
  Laptop,
  Globe,
  Trees,
  Smile
} from 'lucide-react';
import { computeActualChapterMetrics } from '../utils/siteSettings';
import { getCategorizedMembers } from '../utils/memberData';

const HERO_FOCUS_PILLARS = [
  {
    id: 'leadership',
    title: 'Leadership & Governance',
    icon: Award,
    accent: '#38bdf8',
    summary: 'Board governance, parliamentary procedures, and Zone XXVI leadership conclaves.',
    targetHref: '#pillars',
    cta: 'Explore Pillars'
  },
  {
    id: 'business',
    title: 'Business & B2B Trade',
    icon: Handshake,
    accent: '#fbbf24',
    summary: 'High-trust B2B referrals and direct member storefronts across Tirupati’s Zone XXVI (26) ecosystem.',
    targetHref: '#connect-tracker',
    cta: 'View B2B Tracker'
  },
  {
    id: 'individual',
    title: 'Individual Development',
    icon: Sparkles,
    accent: '#22d3ee',
    summary: 'Effective Public Speaking (EPS), executive presence, and JCI signature training workshops.',
    targetHref: '#pillars',
    cta: 'Personal Growth'
  },
  {
    id: 'innovation',
    title: 'Entrepreneurship & Tech',
    icon: Laptop,
    accent: '#60a5fa',
    summary: 'Empowering Tirupati founders with digital visiting cards, startup showcases, and modern platforms.',
    targetHref: '#business-network',
    cta: 'Browse Enterprises'
  },
  {
    id: 'community',
    title: 'Community Impact',
    icon: Sprout,
    accent: '#34d399',
    summary: 'Sustainable civic drives, school infrastructure support, and social welfare across Tirupati.',
    targetHref: '#activities',
    cta: 'See Activities'
  },
  {
    id: 'health',
    title: 'Health & Wellness',
    icon: HeartPulse,
    accent: '#f472b6',
    summary: 'Walk the Talk 5K runs, Mega Blood Donation camps, and preventive medical screenings.',
    targetHref: '#activities',
    cta: 'Health Drives'
  },
  {
    id: 'youth',
    title: 'Youth & Education',
    icon: GraduationCap,
    accent: '#a78bfa',
    summary: 'Campus leadership workshops, skill bootcamps, and Junior Jaycee career mentoring.',
    targetHref: '#pillars',
    cta: 'Youth Programs'
  },
  {
    id: 'internationalism',
    title: 'Networking & Twinning',
    icon: Globe,
    accent: '#38bdf8',
    summary: 'Inter-LO twinning across Zone XXVI, national conclaves, and global Jaycee friendships.',
    targetHref: '#pillars',
    cta: 'Chapter Alliances'
  },
  {
    id: 'environment',
    title: 'Green Tirupati & Eco',
    icon: Trees,
    accent: '#4ade80',
    summary: 'Urban tree plantation drives, clean campus campaigns, and sustainable local business practices.',
    targetHref: '#activities',
    cta: 'Eco Initiatives'
  },
  {
    id: 'fellowship',
    title: 'Fellowship & Culture',
    icon: Smile,
    accent: '#fb923c',
    summary: 'Family fellowships, milestone celebrations, and lifelong camaraderie across Tirupati Jaycees.',
    targetHref: '#highlights',
    cta: 'Celebrations'
  }
];

export default function Hero({
  onOpenRegister,
  onOpenLogConnect,
  onSelectBusiness,
  onNavigateMembers,
  businessOfTheDay,
  connectFeed = [],
  siteSettings
}) {
  const [activeWidgetTab, setActiveWidgetTab] = useState('spotlight'); // 'spotlight' | 'impact' | 'chapter'
  const [activeFocusId, setActiveFocusId] = useState('business');

  const isLiveMetrics = siteSettings?.publicB2BMode === 'LIVE_METRICS';
  const actualMetrics = computeActualChapterMetrics(connectFeed);
  const { pst: livePstLeaders } = getCategorizedMembers();

  const selectedFocus = HERO_FOCUS_PILLARS.find(p => p.id === activeFocusId) || HERO_FOCUS_PILLARS[0];

  return (
    <section
      className="hero-section-wrapper"
      style={{
        position: 'relative',
        backgroundColor: '#06122c',
        color: '#ffffff',
        paddingTop: '162px',
        paddingBottom: '0px',
        overflow: 'hidden'
      }}
    >
      {/* =====================================================================
          AUTHENTIC TIRUPATI SUNRISE & TEMPLE BACKDROP + ATMOSPHERIC OVERLAY
         ===================================================================== */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `url('/tirupati-hero.jpg')`,
          backgroundSize: 'cover',
          backgroundPosition: 'right center',
          backgroundRepeat: 'no-repeat',
          transform: 'scale(1.02)'
        }}
      />

      {/* Directional Deep Sapphire Vignette preserving the Temple & Seven Hills on the right */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(100deg, rgba(5, 14, 38, 0.96) 0%, rgba(7, 22, 56, 0.89) 40%, rgba(8, 25, 62, 0.56) 66%, rgba(6, 17, 42, 0.24) 100%)'
        }}
      />

      {/* Bottom Atmospheric Blend so the 6-Pillar Strip is crisp and readable */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: '250px',
          background:
            'linear-gradient(180deg, rgba(6, 17, 42, 0) 0%, rgba(6, 17, 44, 0.86) 58%, rgba(5, 14, 36, 0.96) 100%)'
        }}
      />

      <div className="container" style={{ position: 'relative', zIndex: 2 }}>
        {/* ===================================================================
            MAIN 2-COLUMN HERO LAYOUT
           =================================================================== */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1.2fr) minmax(0, 0.85fr)',
            gap: '36px',
            alignItems: 'center',
            marginBottom: '42px'
          }}
          className="hero-main-grid"
        >
          {/* LEFT COLUMN: Editorial Copy & Action Buttons */}
          <div>
            {/* Eyebrow Pill */}
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '6px 14px',
                borderRadius: '999px',
                background: 'rgba(255, 255, 255, 0.1)',
                border: '1px solid rgba(125, 211, 252, 0.35)',
                backdropFilter: 'blur(12px)',
                marginBottom: '18px',
                fontSize: '0.76rem',
                letterSpacing: '0.12em',
                fontWeight: '800',
                color: '#e0f2fe',
                textTransform: 'uppercase'
              }}
            >
              <MapPin size={13} color="#fbbf24" />
              <span>JCI Tirupati Innovations • Zone XXVI (26)</span>
            </div>

            {/* Authentic Bold Editorial Headline */}
            <h1
              style={{
                fontSize: 'clamp(2.45rem, 4.7vw, 3.85rem)',
                fontWeight: '900',
                fontStyle: 'italic',
                lineHeight: '1.08',
                letterSpacing: '-0.02em',
                marginBottom: '12px',
                color: '#ffffff',
                textShadow: '0 6px 24px rgba(4, 10, 23, 0.45)'
              }}
            >
              Tirupati’s <br />
              Next Generation <br />
              <span
                style={{
                  background: 'linear-gradient(90deg, #38bdf8 0%, #22d3ee 60%, #7dd3fc 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  display: 'inline-block'
                }}
              >
                JCI Chapter
              </span>
            </h1>

            {/* Hand-crafted Golden Underline Accent */}
            <svg
              width="210"
              height="14"
              viewBox="0 0 210 14"
              fill="none"
              style={{ display: 'block', marginBottom: '20px' }}
              aria-hidden="true"
            >
              <path
                d="M3 10.5C52 3.5 138 2 206 7.5"
                stroke="#fbbf24"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
            </svg>

            {/* Subtext */}
            <p
              style={{
                fontSize: '1.06rem',
                color: '#e2e8f0',
                lineHeight: '1.68',
                marginBottom: '28px',
                maxWidth: '550px',
                textShadow: '0 2px 12px rgba(4, 10, 23, 0.6)'
              }}
            >
              A leadership and innovation platform for young leaders, entrepreneurs and professionals to connect, grow and create a meaningful impact in Tirupati.
            </p>

            {/* Action Buttons */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}>
              <button
                onClick={onOpenRegister}
                className="btn btn-gold"
                style={{
                  padding: '13px 26px',
                  fontSize: '0.95rem',
                  borderRadius: '999px',
                  fontWeight: '800',
                  boxShadow: '0 10px 28px rgba(245, 158, 11, 0.42)'
                }}
              >
                <Users size={17} />
                <span>Be a Charter Member</span>
                <ArrowRight size={16} />
              </button>

              <a
                href="#about-us"
                className="btn btn-outline-white"
                style={{
                  padding: '12px 22px',
                  fontSize: '0.92rem',
                  borderRadius: '999px',
                  background: 'rgba(8, 22, 47, 0.55)',
                  borderColor: 'rgba(255, 255, 255, 0.38)'
                }}
              >
                <span
                  style={{
                    width: '20px',
                    height: '20px',
                    borderRadius: '50%',
                    background: '#fbbf24',
                    color: '#1a0e00',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  <Play size={10} fill="#1a0e00" />
                </span>
                <span>Know More</span>
              </a>

              <button
                onClick={onOpenLogConnect}
                className="btn btn-outline-white"
                style={{
                  padding: '12px 18px',
                  fontSize: '0.86rem',
                  borderRadius: '999px',
                  background: 'rgba(255, 255, 255, 0.08)'
                }}
              >
                <TrendingUp size={15} color="#fbbf24" />
                <span>Pass Connect</span>
              </button>
            </div>
          </div>

          {/* RIGHT COLUMN: Compact Interactive Glass Dock Positioned Cleanly Over Scenic Backdrop */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '14px' }} className="hero-right-col">
            {/* Tilted Golden Chapter Heritage Stamp */}
            <div
              style={{
                background: 'linear-gradient(135deg, #fde047 0%, #f59e0b 100%)',
                color: '#1e1200',
                padding: '7px 16px',
                borderRadius: '14px',
                fontSize: '0.78rem',
                fontWeight: '900',
                letterSpacing: '0.03em',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
                boxShadow: '0 10px 25px rgba(245, 158, 11, 0.38)',
                transform: 'rotate(-2deg)',
                border: '1px solid rgba(255, 255, 255, 0.6)'
              }}
            >
              <Sparkles size={14} />
              <span>Tirupati’s 4th LO • Zone XXVI (26)</span>
            </div>

            {/* Interactive Tabbed Glass Card */}
            <div
              style={{
                width: '100%',
                maxWidth: '400px',
                background: 'rgba(7, 20, 48, 0.64)',
                border: '1px solid rgba(255, 255, 255, 0.22)',
                borderRadius: '24px',
                padding: '20px',
                backdropFilter: 'blur(22px) saturate(180%)',
                WebkitBackdropFilter: 'blur(22px) saturate(180%)',
                boxShadow: '0 24px 48px -12px rgba(4, 10, 23, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.22)'
              }}
            >
              {/* Interactive Tab Switcher */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: '4px',
                  background: 'rgba(255, 255, 255, 0.08)',
                  padding: '4px',
                  borderRadius: '999px',
                  marginBottom: '16px',
                  border: '1px solid rgba(255, 255, 255, 0.1)'
                }}
              >
                {[
                  { id: 'spotlight', label: 'Spotlight' },
                  { id: 'impact', label: isLiveMetrics ? 'Live Metrics' : 'B2B Network' },
                  { id: 'chapter', label: 'Chapter PST' }
                ].map((tab) => {
                  const isActive = activeWidgetTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveWidgetTab(tab.id)}
                      style={{
                        padding: '6px 8px',
                        borderRadius: '999px',
                        fontSize: '0.73rem',
                        fontWeight: isActive ? '800' : '600',
                        color: isActive ? '#06122c' : '#cbd5e1',
                        background: isActive ? '#38bdf8' : 'transparent',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease'
                      }}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* TAB 1: LIVE CHAPTER NETWORK / ACTUAL METRICS */}
              {activeWidgetTab === 'impact' && (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div
                        style={{
                          width: '36px',
                          height: '36px',
                          borderRadius: '10px',
                          background: isLiveMetrics ? 'rgba(245, 158, 11, 0.22)' : 'rgba(56, 189, 248, 0.2)',
                          color: isLiveMetrics ? '#fbbf24' : '#38bdf8',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                      >
                        {isLiveMetrics ? <Coins size={18} /> : <Handshake size={18} />}
                      </div>
                      <div>
                        <div style={{ fontSize: '0.68rem', color: '#94a3b8', textTransform: 'uppercase', fontWeight: '800' }}>
                          {isLiveMetrics ? 'Verified B2B Trade' : 'Member Referral Desk'}
                        </div>
                        <div style={{ fontSize: isLiveMetrics ? '1.45rem' : '1.15rem', fontWeight: '900', color: '#ffffff', lineHeight: 1.15 }}>
                          {isLiveMetrics ? actualMetrics.formattedCompactINR : 'Zone XXVI (26) • Tirupati'}
                        </div>
                      </div>
                    </div>

                    <span
                      style={{
                        background: '#10b981',
                        color: '#022c22',
                        fontSize: '0.66rem',
                        fontWeight: '900',
                        padding: '3px 9px',
                        borderRadius: '99px',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}
                    >
                      <CheckCircle2 size={11} />
                      {isLiveMetrics ? 'LIVE' : 'ACTIVE'}
                    </span>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '14px' }}>
                    <div style={{ background: 'rgba(0, 0, 0, 0.28)', border: '1px solid rgba(255, 255, 255, 0.1)', padding: '10px 12px', borderRadius: '14px' }}>
                      <div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>
                        {isLiveMetrics ? 'Connects Passed' : 'Verified Jaycees'}
                      </div>
                      <div style={{ fontSize: '1.25rem', fontWeight: '800', color: '#38bdf8' }}>
                        {isLiveMetrics ? actualMetrics.connectsCount : actualMetrics.approvedMembersCount}
                      </div>
                    </div>
                    <div style={{ background: 'rgba(0, 0, 0, 0.28)', border: '1px solid rgba(255, 255, 255, 0.1)', padding: '10px 12px', borderRadius: '14px' }}>
                      <div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>
                        {isLiveMetrics ? 'Listed Businesses' : 'Member Storefronts'}
                      </div>
                      <div style={{ fontSize: '1.25rem', fontWeight: '800', color: '#34d399' }}>
                        {actualMetrics.businessesCount}
                      </div>
                    </div>
                  </div>

                  <a
                    href="#directory"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                      width: '100%',
                      padding: '9px 14px',
                      borderRadius: '12px',
                      background: 'rgba(56, 189, 248, 0.16)',
                      border: '1px solid rgba(56, 189, 248, 0.35)',
                      color: '#bae6fd',
                      fontSize: '0.8rem',
                      fontWeight: '700',
                      textDecoration: 'none'
                    }}
                  >
                    <Building2 size={14} />
                    <span>Explore Member Storefronts</span>
                    <ArrowRight size={14} />
                  </a>
                </div>
              )}

              {/* TAB 2: TODAY'S BUSINESS SPOTLIGHT */}
              {activeWidgetTab === 'spotlight' && (
                businessOfTheDay ? (
                  <div>
                    <div style={{ fontSize: '0.7rem', fontWeight: '800', color: '#fbbf24', textTransform: 'uppercase', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                      <Sparkles size={12} />
                      <span>Today’s Business of the Day</span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                      <div
                        style={{
                          minWidth: '52px',
                          maxWidth: businessOfTheDay.hasCustomBusinessLogo ? '124px' : '52px',
                          height: '52px',
                          borderRadius: '14px',
                          background: businessOfTheDay.hasCustomBusinessLogo ? '#ffffff' : 'rgba(255,255,255,0.08)',
                          padding: businessOfTheDay.hasCustomBusinessLogo ? '5px 8px' : '0',
                          border: '1px solid rgba(255,255,255,0.28)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          overflow: 'hidden',
                          flexShrink: 0
                        }}
                      >
                        <img
                          src={businessOfTheDay.logo}
                          alt={businessOfTheDay.name}
                          style={
                            businessOfTheDay.hasCustomBusinessLogo
                              ? { width: 'auto', height: 'auto', maxWidth: '108px', maxHeight: '42px', objectFit: 'contain' }
                              : { width: '52px', height: '52px', objectFit: 'cover', borderRadius: '13px' }
                          }
                        />
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: '800', fontSize: '0.94rem', color: '#ffffff', lineHeight: 1.25, wordBreak: 'break-word' }}>
                          {businessOfTheDay.name}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: '#bae6fd' }}>
                          {businessOfTheDay.ownerName}
                        </div>
                        <div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>
                          {businessOfTheDay.category}
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => onSelectBusiness(businessOfTheDay)}
                      className="btn btn-gold btn-sm"
                      style={{ width: '100%', borderRadius: '12px', justifyContent: 'center' }}
                    >
                      <span>View Enterprise & Offer</span>
                      <ArrowRight size={14} />
                    </button>
                  </div>
                ) : (
                  <div>
                    <div style={{ fontSize: '0.7rem', fontWeight: '800', color: '#fbbf24', textTransform: 'uppercase', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                      <Sparkles size={12} />
                      <span>Daily Enterprise Spotlight</span>
                    </div>
                    <p style={{ fontSize: '0.8rem', color: '#cbd5e1', lineHeight: 1.5, margin: '0 0 12px' }}>
                      Founding Jaycee member enterprises will be featured daily on rotation upon chapter induction.
                    </p>
                    <button
                      onClick={onOpenRegister}
                      className="btn btn-gold btn-sm"
                      style={{ width: '100%', borderRadius: '12px', justifyContent: 'center' }}
                    >
                      <span>Join &amp; Showcase Your Business</span>
                      <ArrowRight size={14} />
                    </button>
                  </div>
                )
              )}

              {/* TAB 3: CHAPTER PST & ROSTER */}
              {activeWidgetTab === 'chapter' && (
                <div>
                  <div style={{ fontSize: '0.7rem', fontWeight: '800', color: '#7dd3fc', textTransform: 'uppercase', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <Award size={12} color="#fbbf24" />
                    <span>PST Executive Cabinet • JCI Tirupati Innovations</span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '7px', marginBottom: '12px' }}>
                    {livePstLeaders.length > 0 ? (
                      livePstLeaders.slice(0, 3).map((leader) => (
                        <div
                          key={leader.id}
                          style={{
                            background: 'rgba(255, 255, 255, 0.06)',
                            border: '1px solid rgba(255, 255, 255, 0.1)',
                            borderRadius: '10px',
                            padding: '6px 10px',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: '8px',
                            fontSize: '0.76rem'
                          }}
                        >
                          <span style={{ color: '#fbbf24', fontWeight: '800', flexShrink: 0 }}>{leader.designation || leader.roleTitle}</span>
                          <span style={{ color: '#f8fafc', fontWeight: '600', textAlign: 'right', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{leader.fullName}</span>
                        </div>
                      ))
                    ) : (
                      <div style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px', padding: '10px', fontSize: '0.76rem', color: '#cbd5e1' }}>
                        PST Executive Cabinet onboarding in progress for Zone XXVI (26).
                      </div>
                    )}
                  </div>
                  <button
                    onClick={onNavigateMembers}
                    className="btn btn-primary btn-sm"
                    style={{ width: '100%', borderRadius: '12px', justifyContent: 'center' }}
                  >
                    <Users size={14} />
                    <span>Meet PST, Officers & Members</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ===================================================================
            INTERACTIVE 10-PILLAR GLASS DOCK BAR
           =================================================================== */}
        <div
          style={{
            background: 'rgba(6, 17, 44, 0.68)',
            backdropFilter: 'blur(20px) saturate(180%)',
            WebkitBackdropFilter: 'blur(20px) saturate(180%)',
            border: '1px solid rgba(255, 255, 255, 0.16)',
            borderRadius: '22px',
            padding: '14px 12px',
            boxShadow: '0 16px 40px rgba(4, 10, 23, 0.5)',
            marginBottom: '16px'
          }}
        >
          <div className="hero-pillars-strip">
            {HERO_FOCUS_PILLARS.map((pillar) => {
              const IconComp = pillar.icon;
              const isSelected = activeFocusId === pillar.id;
              return (
                <button
                  key={pillar.id}
                  onClick={() => setActiveFocusId(pillar.id)}
                  onMouseEnter={() => setActiveFocusId(pillar.id)}
                  className={`hero-pillar-tile ${isSelected ? 'active' : ''}`}
                >
                  <div
                    className="hero-pillar-icon"
                    style={{
                      background: isSelected
                        ? `linear-gradient(135deg, ${pillar.accent} 0%, #0284c7 100%)`
                        : 'rgba(255, 255, 255, 0.09)',
                      borderColor: isSelected ? 'rgba(255, 255, 255, 0.65)' : 'rgba(255, 255, 255, 0.16)',
                      boxShadow: isSelected ? `0 8px 22px ${pillar.accent}55` : 'none'
                    }}
                  >
                    <IconComp size={18} color="#ffffff" />
                  </div>
                  <div className="hero-pillar-label">{pillar.title}</div>
                </button>
              );
            })}
          </div>

          {/* Interactive Detail Strip for Selected Pillar */}
          <div
            style={{
              marginTop: '12px',
              paddingTop: '12px',
              borderTop: '1px solid rgba(255, 255, 255, 0.1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '10px',
              paddingLeft: '10px',
              paddingRight: '10px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.84rem', color: '#e2e8f0' }}>
              <span
                style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  background: selectedFocus.accent,
                  boxShadow: `0 0 10px ${selectedFocus.accent}`,
                  flexShrink: 0
                }}
              />
              <span>
                <strong style={{ color: '#ffffff' }}>{selectedFocus.title}:</strong> {selectedFocus.summary}
              </span>
            </div>

            <a
              href={selectedFocus.targetHref}
              style={{
                fontSize: '0.8rem',
                fontWeight: '800',
                color: '#fbbf24',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                textDecoration: 'none',
                whiteSpace: 'nowrap'
              }}
            >
              <span>{selectedFocus.cta}</span>
              <ArrowRight size={14} />
            </a>
          </div>
        </div>
      </div>

      {/* =====================================================================
          FLOWING CYAN-TO-WHITE CURVED WAVE TRANSITION
         ===================================================================== */}
      <div style={{ position: 'relative', zIndex: 2, lineHeight: 0, marginTop: '6px' }}>
        <svg
          viewBox="0 0 1440 84"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          preserveAspectRatio="none"
          style={{ width: '100%', height: '64px', display: 'block' }}
        >
          <defs>
            <linearGradient id="heroWaveGlow" x1="0" y1="0" x2="1440" y2="0" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.6" />
              <stop offset="50%" stopColor="#0ea5e9" stopOpacity="0.7" />
              <stop offset="100%" stopColor="#22d3ee" stopOpacity="0.8" />
            </linearGradient>
          </defs>
          <path
            d="M0 44C260 4 490 74 790 42C1050 14 1260 64 1440 28V84H0V44Z"
            fill="url(#heroWaveGlow)"
          />
          <path
            d="M0 56C290 18 540 82 860 48C1130 20 1300 66 1440 38V84H0V56Z"
            fill="#ffffff"
          />
        </svg>
      </div>

      <style>{`
        .hero-pillars-strip {
          display: grid;
          grid-template-columns: repeat(5, minmax(0, 1fr));
          gap: 6px;
        }
        .hero-pillar-tile {
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid rgba(255, 255, 255, 0.07);
          border-radius: 14px;
          padding: 9px 6px;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 7px;
          cursor: pointer;
          text-align: center;
          transition: all 0.2s ease;
        }
        .hero-pillar-tile.active {
          background: rgba(56, 189, 248, 0.12);
          border-color: rgba(56, 189, 248, 0.35);
        }
        .hero-pillar-tile:hover {
          transform: translateY(-2px);
          background: rgba(255, 255, 255, 0.07);
        }
        .hero-pillar-icon {
          width: 40px;
          height: 40px;
          border-radius: 12px;
          border: 1px solid rgba(255, 255, 255, 0.16);
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.22s ease;
        }
        .hero-pillar-label {
          font-size: 0.72rem;
          font-weight: 700;
          color: #cbd5e1;
          line-height: 1.25;
        }
        .hero-pillar-tile.active .hero-pillar-label {
          color: #ffffff;
        }

        @media (max-width: 980px) {
          .hero-main-grid {
            grid-template-columns: 1fr !important;
          }
          .hero-right-col {
            align-items: flex-start !important;
          }
          .hero-pillars-strip {
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 8px;
          }
        }
        @media (max-width: 560px) {
          .hero-section-wrapper {
            padding-top: 126px !important;
          }
          .hero-pillars-strip {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }
      `}</style>
    </section>
  );
}
