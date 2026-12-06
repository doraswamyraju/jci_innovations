import React, { useMemo, useState } from 'react';
import {
  Award,
  Crown,
  ShieldCheck,
  Users,
  Building2,
  ArrowRight,
  QrCode,
  Pause,
  Play,
  Sparkles
} from 'lucide-react';
import { getCategorizedMembers } from '../utils/memberData';

export default function MemberCardsShowcase({ onSelectMember, onNavigateMembers }) {
  const [isPaused, setIsPaused] = useState(false);

  const { orderedMembers, pstCount, officerCount, memberCount } = useMemo(() => {
    const { pst, loOfficers, generalMembers } = getCategorizedMembers();
    const list = [
      ...pst.map((m) => ({ ...m, _tier: 'PST' })),
      ...loOfficers.map((m) => ({ ...m, _tier: 'OFFICER' })),
      ...generalMembers.map((m) => ({ ...m, _tier: 'MEMBER' }))
    ];
    return {
      orderedMembers: list,
      pstCount: pst.length,
      officerCount: loOfficers.length,
      memberCount: generalMembers.length
    };
  }, []);

  if (orderedMembers.length === 0) return null;

  // Duplicate list twice for seamless infinite marquee scroll
  const trackItems = [...orderedMembers, ...orderedMembers];

  const getTierMeta = (tier) => {
    if (tier === 'PST') {
      return {
        label: 'PST • Executive Cabinet',
        topBar: 'linear-gradient(90deg, #f59e0b 0%, #fbbf24 50%, #d97706 100%)',
        pillBg: 'linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)',
        pillColor: '#92400e',
        pillBorder: 'rgba(245, 158, 11, 0.55)',
        ringColor: '#f59e0b',
        icon: Crown
      };
    }
    if (tier === 'OFFICER') {
      return {
        label: 'LO Officer',
        topBar: 'linear-gradient(90deg, #005696 0%, #0284c7 50%, #38bdf8 100%)',
        pillBg: '#e0f2fe',
        pillColor: '#0369a1',
        pillBorder: '#7dd3fc',
        ringColor: '#0284c7',
        icon: ShieldCheck
      };
    }
    return {
      label: 'Chapter Member',
      topBar: 'linear-gradient(90deg, #059669 0%, #10b981 50%, #34d399 100%)',
      pillBg: '#dcfce7',
      pillColor: '#065f46',
      pillBorder: '#86efac',
      ringColor: '#10b981',
      icon: Users
    };
  };

  return (
    <section
      id="our-members-showcase"
      data-nav-anchor
      style={{
        position: 'relative',
        background: 'linear-gradient(180deg, #ffffff 0%, #f0f7ff 55%, #ffffff 100%)',
        paddingTop: '54px',
        paddingBottom: '68px',
        overflow: 'hidden',
        borderBottom: '1px solid #e2e8f0'
      }}
    >
      {/* Subtle Ambient Glows */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          top: '-80px',
          left: '10%',
          width: '360px',
          height: '360px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(56, 189, 248, 0.14) 0%, transparent 70%)',
          pointerEvents: 'none'
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          bottom: '-100px',
          right: '8%',
          width: '380px',
          height: '380px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(245, 158, 11, 0.12) 0%, transparent 70%)',
          pointerEvents: 'none'
        }}
      />

      {/* Section Header */}
      <div className="container" style={{ position: 'relative', zIndex: 2, marginBottom: '34px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            flexWrap: 'wrap',
            gap: '20px'
          }}
        >
          <div style={{ maxWidth: '660px' }}>
            <div className="badge-tag" style={{ marginBottom: '10px' }}>
              <Award size={14} />
              <span>Zone XXVI (26) • JCI Tirupati Innovations</span>
            </div>

            <h2
              className="section-title"
              style={{
                marginBottom: '10px',
                fontSize: 'clamp(1.75rem, 3.2vw, 2.4rem)'
              }}
            >
              Meet Our Leaders, Officers & Member Entrepreneurs
            </h2>

            <p style={{ fontSize: '0.96rem', color: '#475569', margin: 0, lineHeight: '1.6' }}>
              Explore verified Jaycee profiles across our PST Cabinet ({pstCount}), LO Officers ({officerCount}), and Active Members ({memberCount}). Click any card to view their JCI Journey & live business catalog.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <button
              onClick={() => setIsPaused(!isPaused)}
              style={{
                background: '#ffffff',
                border: '1px solid #cbd5e1',
                color: '#334155',
                padding: '10px 14px',
                borderRadius: '999px',
                fontSize: '0.8rem',
                fontWeight: '700',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                cursor: 'pointer',
                boxShadow: '0 2px 8px rgba(15, 23, 42, 0.05)'
              }}
              title={isPaused ? 'Resume auto-scroll' : 'Pause auto-scroll'}
            >
              {isPaused ? <Play size={14} color="#005696" /> : <Pause size={14} color="#005696" />}
              <span>{isPaused ? 'Resume' : 'Pause'}</span>
            </button>

            <a
              href="#members"
              onClick={(e) => {
                e.preventDefault();
                onNavigateMembers();
              }}
              className="btn btn-primary"
              style={{
                borderRadius: '999px',
                padding: '11px 22px',
                fontSize: '0.88rem',
                fontWeight: '800',
                boxShadow: '0 8px 24px rgba(0, 86, 150, 0.28)'
              }}
            >
              <span>View All ({orderedMembers.length})</span>
              <ArrowRight size={16} />
            </a>
          </div>
        </div>
      </div>

      {/* Auto-Scrolling Seamless Marquee Carousel */}
      <div
        className="member-marquee-viewport"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        style={{ position: 'relative', zIndex: 2 }}
      >
        <div
          className={`member-marquee-track ${isPaused ? 'paused' : ''}`}
          style={{
            animationDuration: `${Math.max(24, orderedMembers.length * 4.5)}s`
          }}
        >
          {trackItems.map((member, idx) => {
            const tierMeta = getTierMeta(member._tier);
            const TierIcon = tierMeta.icon;
            const offeringsCount = member.products?.length || 0;

            return (
              <div
                key={`${member.id}-${idx}`}
                onClick={() => onSelectMember(member)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectMember(member);
                  }
                }}
                className="member-showcase-card"
              >
                {/* Top Colored Accent Ribbon */}
                <div style={{ height: '5px', width: '100%', background: tierMeta.topBar }} />

                <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px', flex: 1 }}>
                  {/* Tier Pill & Membership ID */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                    <span
                      style={{
                        background: tierMeta.pillBg,
                        color: tierMeta.pillColor,
                        border: `1px solid ${tierMeta.pillBorder}`,
                        borderRadius: '999px',
                        padding: '3px 10px',
                        fontSize: '0.68rem',
                        fontWeight: '800',
                        letterSpacing: '0.03em',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}
                    >
                      <TierIcon size={11} />
                      <span>{tierMeta.label}</span>
                    </span>

                    <span style={{ fontSize: '0.68rem', color: '#64748b', fontWeight: '700' }}>
                      {member.membershipId}
                    </span>
                  </div>

                  {/* Avatar + Identity */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                    <div style={{ position: 'relative', flexShrink: 0 }}>
                      <img
                        src={member.avatar}
                        alt={member.fullName}
                        style={{
                          width: '62px',
                          height: '62px',
                          borderRadius: '18px',
                          objectFit: 'cover',
                          border: `2.5px solid ${tierMeta.ringColor}`,
                          boxShadow: '0 6px 16px rgba(15, 23, 42, 0.12)'
                        }}
                      />
                      <span
                        style={{
                          position: 'absolute',
                          bottom: '-2px',
                          right: '-2px',
                          width: '13px',
                          height: '13px',
                          borderRadius: '50%',
                          background: '#10b981',
                          border: '2px solid #ffffff'
                        }}
                      />
                    </div>

                    <div style={{ minWidth: 0 }}>
                      <h3
                        style={{
                          fontSize: '1.04rem',
                          fontWeight: '800',
                          color: '#0b1f44',
                          margin: '0 0 3px 0',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}
                      >
                        {member.fullName}
                      </h3>
                      <div
                        style={{
                          fontSize: '0.79rem',
                          fontWeight: '700',
                          color: member._tier === 'PST' ? '#b45309' : '#005696',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}
                      >
                        {member.designation}
                      </div>
                      <div style={{ fontSize: '0.7rem', color: '#64748b', marginTop: '2px' }}>
                        Since {member.jciJourney?.memberSince || '2026'} • Zone XXVI
                      </div>
                    </div>
                  </div>

                  {/* Business Preview Box */}
                  <div
                    style={{
                      background: 'linear-gradient(135deg, #f8fafc 0%, #eff6ff 100%)',
                      border: '1px solid #e2e8f0',
                      borderRadius: '14px',
                      padding: '12px 14px'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '3px' }}>
                      <Building2 size={13} color="#005696" style={{ flexShrink: 0 }} />
                      <span
                        style={{
                          fontSize: '0.83rem',
                          fontWeight: '800',
                          color: '#0f172a',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}
                      >
                        {member.businessName || 'Jaycee Enterprise'}
                      </span>
                    </div>
                    <div
                      style={{
                        fontSize: '0.72rem',
                        fontWeight: '600',
                        color: '#0284c7',
                        marginBottom: '6px'
                      }}
                    >
                      {member.businessCategory || 'Professional Services'}
                    </div>
                    <div
                      style={{
                        fontSize: '0.74rem',
                        color: '#475569',
                        lineHeight: '1.4',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden'
                      }}
                    >
                      {member.businessTagline || 'Trusted business leader in Tirupati Jaycee network.'}
                    </div>
                  </div>

                  {/* Card Footer */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      paddingTop: '10px',
                      borderTop: '1px solid #f1f5f9',
                      marginTop: 'auto'
                    }}
                  >
                    <span
                      style={{
                        fontSize: '0.72rem',
                        fontWeight: '700',
                        color: '#64748b',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}
                    >
                      <QrCode size={13} color="#005696" />
                      <span>{offeringsCount} Offerings</span>
                    </span>

                    <span className="member-card-cta">
                      <span>View Profile</span>
                      <ArrowRight size={14} />
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Mobile-Friendly View All Strip */}
      <div className="container" style={{ position: 'relative', zIndex: 2, marginTop: '28px', textAlign: 'center' }}>
        <a
          href="#members"
          onClick={(e) => {
            e.preventDefault();
            onNavigateMembers();
          }}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '11px 24px',
            borderRadius: '999px',
            background: 'rgba(255, 255, 255, 0.9)',
            border: '1.5px solid #cbd5e1',
            color: '#0b1f44',
            fontSize: '0.84rem',
            fontWeight: '800',
            textDecoration: 'none',
            boxShadow: '0 4px 14px rgba(15, 23, 42, 0.05)'
          }}
        >
          <Sparkles size={15} color="#f59e0b" />
          <span>View Full PST Cabinet, LO Officers & Members Directory</span>
          <ArrowRight size={15} color="#005696" />
        </a>
      </div>

      <style>{`
        .member-marquee-viewport {
          width: 100%;
          overflow: hidden;
          padding: 10px 0 18px;
          -webkit-mask-image: linear-gradient(to right, transparent 0%, black 5%, black 95%, transparent 100%);
          mask-image: linear-gradient(to right, transparent 0%, black 5%, black 95%, transparent 100%);
        }

        .member-marquee-track {
          display: flex;
          gap: 20px;
          width: max-content;
          animation-name: memberMarqueeLoop;
          animation-timing-function: linear;
          animation-iteration-count: infinite;
          will-change: transform;
        }

        .member-marquee-track.paused {
          animation-play-state: paused;
        }

        @keyframes memberMarqueeLoop {
          0% {
            transform: translate3d(0, 0, 0);
          }
          100% {
            transform: translate3d(-50%, 0, 0);
          }
        }

        .member-showcase-card {
          width: 315px;
          flex-shrink: 0;
          background: rgba(255, 255, 255, 0.96);
          backdrop-filter: blur(14px);
          -webkit-backdrop-filter: blur(14px);
          border: 1px solid rgba(203, 213, 225, 0.85);
          border-radius: 22px;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          cursor: pointer;
          box-shadow: 0 10px 28px -8px rgba(15, 23, 42, 0.09);
          transition: transform 0.25s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.25s ease, border-color 0.25s ease;
        }

        .member-showcase-card:hover {
          transform: translateY(-6px);
          border-color: rgba(2, 132, 199, 0.55);
          box-shadow: 0 20px 40px -10px rgba(0, 86, 150, 0.2);
        }

        .member-card-cta {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          font-size: 0.78rem;
          font-weight: 800;
          color: #005696;
          transition: gap 0.2s ease, color 0.2s ease;
        }

        .member-showcase-card:hover .member-card-cta {
          gap: 8px;
          color: #0284c7;
        }

        @media (max-width: 640px) {
          .member-marquee-viewport {
            -webkit-mask-image: linear-gradient(to right, transparent 0%, black 2%, black 98%, transparent 100%);
            mask-image: linear-gradient(to right, transparent 0%, black 2%, black 98%, transparent 100%);
          }
          .member-showcase-card {
            width: 280px;
          }
        }
      `}</style>
    </section>
  );
}
