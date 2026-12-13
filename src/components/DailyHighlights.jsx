import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Sparkles,
  Cake,
  Heart,
  MessageCircle,
  Phone,
  ArrowUpRight,
  BadgePercent,
  Building2,
  ShieldCheck
} from 'lucide-react';
import { resolveLiveBusinessSpotlight, getTodayMilestonesFromMembers } from '../utils/memberData';
import { MemberSocialLinks } from './SocialLinksRow';

export default function DailyHighlights({
  onSelectBusiness,
  customBusinessOfTheDay,
  liveCelebrationFlyer,
  onNavigateMembers,
  onOpenRegister
}) {
  const businessOfTheDay = resolveLiveBusinessSpotlight(customBusinessOfTheDay);
  const { birthdaysToday, anniversariesToday } = getTodayMilestonesFromMembers();
  const [wishedIds, setWishedIds] = useState([]);

  const triggerConfetti = (id, name, type) => {
    confetti({
      particleCount: 80,
      spread: 70,
      origin: { y: 0.6 }
    });
    if (!wishedIds.includes(id)) {
      setWishedIds((prev) => [...prev, id]);
    }
    const message = encodeURIComponent(
      `Dear ${name}, wishing you a very Happy ${type}! May you be blessed with immense joy, prosperity and continued success. - Fellow Jaycee, JCI Tirupati Innovations`
    );
    window.open(`https://wa.me/?text=${message}`, '_blank');
  };

  return (
    <section
      id="highlights"
      className="section-padding"
      style={{
        background: 'linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)',
        position: 'relative'
      }}
    >
      <div id="our-members" data-nav-anchor style={{ position: 'absolute', top: 0 }} />
      <div className="container">
        {/* Section Heading */}
        <div className="section-header">
          <div className="badge-tag badge-gold">
            <Sparkles size={14} />
            <span>Today&apos;s Daily Spotlight</span>
          </div>
          <h2 className="section-title">Daily Member &amp; Business Highlights</h2>
          <p className="section-subtitle">
            Spotlight on our featured Jaycee enterprise and chapter member milestones.
          </p>
        </div>

        {/* Live Published Celebration Flyer Banner */}
        {liveCelebrationFlyer && (
          <div
            style={{
              background: 'linear-gradient(90deg, #be185d 0%, #db2777 50%, #9d174d 100%)',
              color: '#ffffff',
              borderRadius: '18px',
              padding: '16px 24px',
              marginBottom: '28px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '14px',
              boxShadow: '0 12px 28px -6px rgba(219, 39, 119, 0.35)',
              border: '1px solid rgba(255, 255, 255, 0.22)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <div
                style={{
                  background: '#ffffff',
                  color: '#be185d',
                  borderRadius: '50%',
                  width: '42px',
                  height: '42px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}
              >
                <Cake size={22} />
              </div>
              <div>
                <div style={{ fontSize: '0.72rem', fontWeight: '800', letterSpacing: '0.08em', color: '#fbcfe8', textTransform: 'uppercase' }}>
                  LIVE HOMEPAGE CELEBRATION DISPATCH ({liveCelebrationFlyer.publishedAt})
                </div>
                <div style={{ fontSize: '1.05rem', fontWeight: '800', color: '#ffffff' }}>
                  {liveCelebrationFlyer.type === 'BIRTHDAY' ? 'Happy Birthday to ' : 'Happy Wedding Anniversary to '}
                  <strong>{liveCelebrationFlyer.memberName}</strong> ({liveCelebrationFlyer.designation})
                </div>
              </div>
            </div>

            <button
              onClick={() =>
                triggerConfetti(
                  'live-banner',
                  liveCelebrationFlyer.memberName,
                  liveCelebrationFlyer.type === 'BIRTHDAY' ? 'Birthday' : 'Anniversary'
                )
              }
              style={{
                background: '#ffffff',
                color: '#be185d',
                border: 'none',
                padding: '10px 18px',
                borderRadius: '999px',
                fontSize: '0.82rem',
                fontWeight: '800',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
              }}
            >
              <Sparkles size={16} color="#be185d" />
              <span>Send Wishes &amp; Confetti!</span>
            </button>
          </div>
        )}

        {/* Redesigned Executive 2-Column Highlight Grid */}
        <div className="responsive-split-wide" style={{ alignItems: 'stretch' }}>
          {/* LEFT CARD: CLICKABLE BUSINESS OF THE DAY */}
          <div
            onClick={() => {
              if (businessOfTheDay && onSelectBusiness) {
                onSelectBusiness(businessOfTheDay);
              }
            }}
            role={businessOfTheDay ? 'button' : undefined}
            tabIndex={businessOfTheDay ? 0 : undefined}
            onKeyDown={(e) => {
              if (businessOfTheDay && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                onSelectBusiness?.(businessOfTheDay);
              }
            }}
            className="glass-card spotlight-featured-card"
            style={{
              borderRadius: '26px',
              border: '1.5px solid rgba(245, 158, 11, 0.4)',
              background: '#ffffff',
              boxShadow: '0 20px 44px -12px rgba(11, 31, 68, 0.12)',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              cursor: businessOfTheDay ? 'pointer' : 'default',
              transition: 'transform 0.22s ease, box-shadow 0.22s ease'
            }}
          >
            {businessOfTheDay ? (
              <>
                {/* Top Navy & Gold Showcase Banner */}
                <div
                  style={{
                    position: 'relative',
                    padding: '22px 26px 46px',
                    background: businessOfTheDay.banner
                      ? `linear-gradient(120deg, rgba(6, 18, 44, 0.88) 0%, rgba(11, 31, 68, 0.72) 100%), url('${businessOfTheDay.banner}') center/cover no-repeat`
                      : 'linear-gradient(135deg, #06122c 0%, #0b2454 55%, #0284c7 100%)',
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '10px'
                  }}
                >
                  <span
                    style={{
                      background: 'linear-gradient(135deg, #f59e0b 0%, #fbbf24 100%)',
                      color: '#06122c',
                      padding: '6px 14px',
                      borderRadius: '999px',
                      fontWeight: '900',
                      fontSize: '0.75rem',
                      letterSpacing: '0.04em',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      boxShadow: '0 4px 12px rgba(245, 158, 11, 0.35)'
                    }}
                  >
                    <Sparkles size={13} />
                    <span>BUSINESS OF THE DAY</span>
                  </span>

                  <span
                    style={{
                      background: 'rgba(255, 255, 255, 0.14)',
                      backdropFilter: 'blur(8px)',
                      color: '#e0f2fe',
                      border: '1px solid rgba(255, 255, 255, 0.22)',
                      padding: '5px 12px',
                      borderRadius: '999px',
                      fontSize: '0.73rem',
                      fontWeight: '700',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px'
                    }}
                  >
                    <ShieldCheck size={13} color="#34d399" />
                    <span>{businessOfTheDay.category}</span>
                  </span>
                </div>

                {/* Body with Overlapping Business Logo */}
                <div style={{ padding: '0 26px 26px', display: 'flex', flexDirection: 'column', flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'flex-end', gap: '16px', marginTop: '-34px', marginBottom: '16px', flexWrap: 'wrap' }}>
                    {/* Prominent Adaptive Business Logo */}
                    <div
                      style={{
                        minWidth: '82px',
                        maxWidth: businessOfTheDay.hasCustomBusinessLogo ? '190px' : '82px',
                        height: '82px',
                        borderRadius: '20px',
                        background: '#ffffff',
                        padding: businessOfTheDay.hasCustomBusinessLogo ? '6px 12px' : '4px',
                        border: '3px solid #ffffff',
                        boxShadow: '0 10px 24px rgba(6, 18, 44, 0.18)',
                        flexShrink: 0,
                        overflow: 'hidden',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      {businessOfTheDay.logo ? (
                        <img
                          src={businessOfTheDay.logo}
                          alt={`${businessOfTheDay.name} logo`}
                          style={
                            businessOfTheDay.hasCustomBusinessLogo
                              ? { width: 'auto', height: 'auto', maxWidth: '164px', maxHeight: '66px', objectFit: 'contain' }
                              : { width: '72px', height: '72px', objectFit: 'cover', borderRadius: '14px' }
                          }
                        />
                      ) : (
                        <Building2 size={32} color="#005696" />
                      )}
                    </div>

                    <div style={{ flex: '1 1 200px', paddingTop: '36px' }}>
                      <h3 style={{ fontSize: '1.38rem', fontWeight: '900', color: '#0b1f44', margin: '0 0 4px 0', lineHeight: 1.2, wordBreak: 'break-word' }}>
                        {businessOfTheDay.name}
                      </h3>
                      <div style={{ fontSize: '0.78rem', fontWeight: '700', color: '#0284c7' }}>
                        {businessOfTheDay.chapter}
                      </div>
                    </div>
                  </div>

                  {/* Owner / Founder Strip */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      background: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      borderRadius: '12px',
                      padding: '10px 14px',
                      marginBottom: '16px'
                    }}
                  >
                    {businessOfTheDay.ownerAvatar && (
                      <img
                        src={businessOfTheDay.ownerAvatar}
                        alt={businessOfTheDay.ownerName}
                        style={{ width: '36px', height: '36px', borderRadius: '50%', objectFit: 'cover', border: '2px solid #cbd5e1' }}
                      />
                    )}
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '0.86rem', fontWeight: '800', color: '#0f172a' }}>
                        {businessOfTheDay.ownerName}
                      </div>
                      <div style={{ fontSize: '0.74rem', color: '#64748b' }}>
                        {businessOfTheDay.ownerDesignation}
                      </div>
                    </div>
                  </div>

                  {/* Business Summary / Bio */}
                  <p style={{ fontSize: '0.93rem', color: '#334155', lineHeight: '1.6', margin: '0 0 14px 0' }}>
                    {businessOfTheDay.description}
                  </p>

                  {businessOfTheDay.socialLinks && Object.values(businessOfTheDay.socialLinks).some((v) => String(v || '').trim()) && (
                    <div style={{ marginBottom: '16px' }}>
                      <MemberSocialLinks links={businessOfTheDay.socialLinks} size="sm" theme="light" />
                    </div>
                  )}

                  {/* Special Member Privilege Box */}
                  <div
                    style={{
                      background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.14) 0%, rgba(217, 119, 6, 0.05) 100%)',
                      border: '1px dashed #d97706',
                      borderRadius: '14px',
                      padding: '12px 15px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      marginBottom: '20px'
                    }}
                  >
                    <BadgePercent size={22} color="#b45309" style={{ flexShrink: 0 }} />
                    <div>
                      <div style={{ fontSize: '0.7rem', fontWeight: '800', color: '#b45309', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                        Special Jaycee Privilege
                      </div>
                      <div style={{ fontSize: '0.85rem', fontWeight: '600', color: '#78350f' }}>
                        {businessOfTheDay.memberOffer}
                      </div>
                    </div>
                  </div>

                  {/* Card Footer Action Strip */}
                  <div
                    onClick={(e) => e.stopPropagation()}
                    style={{ marginTop: 'auto', display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectBusiness(businessOfTheDay)}
                      className="btn btn-primary"
                      style={{ flex: '1 1 190px', borderRadius: '12px' }}
                    >
                      <span>Visit Business Page</span>
                      <ArrowUpRight size={16} />
                    </button>

                    {businessOfTheDay.phone && (
                      <a
                        href={`tel:${businessOfTheDay.phone}`}
                        className="btn btn-outline"
                        style={{ borderRadius: '12px', padding: '11px 16px' }}
                        title={`Call ${businessOfTheDay.phone}`}
                      >
                        <Phone size={16} />
                        <span>Call</span>
                      </a>
                    )}

                    {businessOfTheDay.whatsapp && (
                      <a
                        href={`https://wa.me/${businessOfTheDay.whatsapp}?text=${encodeURIComponent(
                          `Hi ${businessOfTheDay.ownerName}, I saw ${businessOfTheDay.name} on JCI Tirupati Innovations Portal. I'd like to connect!`
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-whatsapp"
                        style={{ borderRadius: '12px', padding: '11px 16px' }}
                      >
                        <MessageCircle size={17} />
                        <span>WhatsApp</span>
                      </a>
                    )}
                  </div>
                </div>
              </>
            ) : (
              <div style={{ padding: '36px 24px', textAlign: 'center', margin: 'auto 0' }}>
                <Building2 size={42} color="#d97706" style={{ margin: '0 auto 12px' }} />
                <h3 style={{ fontSize: '1.25rem', fontWeight: '800', color: '#0b1f44', marginBottom: '8px' }}>
                  Business Spotlight
                </h3>
                <p style={{ fontSize: '0.9rem', color: '#64748b', lineHeight: 1.6, marginBottom: '18px' }}>
                  Verified Jaycee member enterprises will be featured here with exclusive B2B privileges.
                </p>
                {onOpenRegister && (
                  <button onClick={onOpenRegister} className="btn btn-gold" style={{ borderRadius: '999px' }}>
                    <Sparkles size={15} />
                    <span>Join &amp; Feature Your Enterprise</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* RIGHT COLUMN: MILESTONES & CELEBRATIONS */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* Birthdays Today */}
            <div
              className="glass-card"
              style={{
                padding: '24px',
                borderRadius: '24px',
                background: 'linear-gradient(135deg, #ffffff 0%, #fdf4ff 100%)',
                border: '1px solid rgba(217, 70, 239, 0.22)',
                boxShadow: '0 12px 30px -12px rgba(192, 38, 211, 0.14)',
                flex: 1,
                display: 'flex',
                flexDirection: 'column'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', gap: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div
                    style={{
                      width: '40px',
                      height: '40px',
                      borderRadius: '12px',
                      background: 'linear-gradient(135deg, #f5d0fe 0%, #f0abfc 100%)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#86198f'
                    }}
                  >
                    <Cake size={20} />
                  </div>
                  <div>
                    <h4 style={{ fontSize: '1.08rem', fontWeight: '800', color: '#0b1f44', margin: 0 }}>Birthdays Today</h4>
                    <span style={{ fontSize: '0.75rem', color: '#64748b' }}>Wish our beloved Jaycees</span>
                  </div>
                </div>
                <span className="badge-tag" style={{ background: 'rgba(217, 70, 239, 0.12)', color: '#86198f', marginBottom: 0 }}>
                  {birthdaysToday.length} Celebrating
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', flex: 1, justifyContent: birthdaysToday.length === 0 ? 'center' : 'flex-start' }}>
                {birthdaysToday.length === 0 ? (
                  <div
                    style={{
                      padding: '18px 14px',
                      borderRadius: '14px',
                      background: 'rgba(255, 255, 255, 0.78)',
                      border: '1px dashed #e9d5ff',
                      textAlign: 'center',
                      fontSize: '0.84rem',
                      fontWeight: '600',
                      color: '#64748b'
                    }}
                  >
                    No member birthdays today.
                  </div>
                ) : (
                  birthdaysToday.map((person) => (
                    <div
                      key={person.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '10px',
                        padding: '12px',
                        borderRadius: '14px',
                        background: '#ffffff',
                        border: '1px solid #f3e8ff'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <img
                          src={person.avatar}
                          alt={person.name}
                          style={{ width: '44px', height: '44px', borderRadius: '50%', objectFit: 'cover', border: '2px solid #e879f9' }}
                        />
                        <div>
                          <div style={{ fontWeight: '800', fontSize: '0.92rem', color: '#0f172a' }}>{person.name}</div>
                          <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{person.role} • {person.chapter}</div>
                        </div>
                      </div>

                      <button
                        onClick={() => triggerConfetti(person.id, person.name, 'Birthday')}
                        className="btn btn-sm"
                        style={{
                          background: wishedIds.includes(person.id) ? '#dcfce7' : 'linear-gradient(135deg, #d946ef 0%, #c026d3 100%)',
                          color: wishedIds.includes(person.id) ? '#166534' : '#ffffff',
                          fontWeight: '700',
                          borderRadius: '999px'
                        }}
                      >
                        {wishedIds.includes(person.id) ? 'Wishes Sent!' : 'Wish Now'}
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Wedding Anniversaries */}
            <div
              className="glass-card"
              style={{
                padding: '24px',
                borderRadius: '24px',
                background: 'linear-gradient(135deg, #ffffff 0%, #fff1f2 100%)',
                border: '1px solid rgba(244, 63, 94, 0.22)',
                boxShadow: '0 12px 30px -12px rgba(225, 29, 72, 0.14)',
                flex: 1,
                display: 'flex',
                flexDirection: 'column'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', gap: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div
                    style={{
                      width: '40px',
                      height: '40px',
                      borderRadius: '12px',
                      background: 'linear-gradient(135deg, #fecdd3 0%, #fda4af 100%)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#be123c'
                    }}
                  >
                    <Heart size={20} />
                  </div>
                  <div>
                    <h4 style={{ fontSize: '1.08rem', fontWeight: '800', color: '#0b1f44', margin: 0 }}>Wedding Anniversaries</h4>
                    <span style={{ fontSize: '0.75rem', color: '#64748b' }}>Celebrating Jaycee Couples</span>
                  </div>
                </div>
                <span className="badge-tag" style={{ background: 'rgba(244, 63, 94, 0.12)', color: '#be123c', marginBottom: 0 }}>
                  {anniversariesToday.length} {anniversariesToday.length === 1 ? 'Couple' : 'Couples'}
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', flex: 1, justifyContent: anniversariesToday.length === 0 ? 'center' : 'flex-start' }}>
                {anniversariesToday.length === 0 ? (
                  <div
                    style={{
                      padding: '18px 14px',
                      borderRadius: '14px',
                      background: 'rgba(255, 255, 255, 0.78)',
                      border: '1px dashed #fecdd3',
                      textAlign: 'center',
                      fontSize: '0.84rem',
                      fontWeight: '600',
                      color: '#64748b'
                    }}
                  >
                    No wedding anniversaries today.
                  </div>
                ) : (
                  anniversariesToday.map((item) => (
                    <div
                      key={item.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '10px',
                        padding: '12px',
                        borderRadius: '14px',
                        background: '#ffffff',
                        border: '1px solid #ffe4e6'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <img
                          src={item.avatar}
                          alt={item.names}
                          style={{ width: '44px', height: '44px', borderRadius: '50%', objectFit: 'cover', border: '2px solid #fb7185' }}
                        />
                        <div>
                          <div style={{ fontWeight: '800', fontSize: '0.92rem', color: '#0f172a' }}>{item.names}</div>
                          <div style={{ fontSize: '0.75rem', color: '#e11d48', fontWeight: '600' }}>{item.years} • {item.chapter}</div>
                        </div>
                      </div>

                      <button
                        onClick={() => triggerConfetti(item.id, item.names, 'Wedding Anniversary')}
                        className="btn btn-sm"
                        style={{
                          background: wishedIds.includes(item.id) ? '#dcfce7' : 'linear-gradient(135deg, #f43f5e 0%, #e11d48 100%)',
                          color: wishedIds.includes(item.id) ? '#166534' : '#ffffff',
                          fontWeight: '700',
                          borderRadius: '999px'
                        }}
                      >
                        {wishedIds.includes(item.id) ? 'Wishes Sent!' : 'Wish Couple'}
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>

        {onNavigateMembers && (
          <div style={{ textAlign: 'center', marginTop: '36px' }}>
            <button
              onClick={onNavigateMembers}
              className="btn btn-primary"
              style={{ borderRadius: '999px', padding: '13px 28px' }}
            >
              <span>Meet Full Chapter PST, LO Officers &amp; Members</span>
              <ArrowUpRight size={17} />
            </button>
          </div>
        )}
      </div>

      <style>{`
        .spotlight-featured-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 24px 52px -12px rgba(11, 31, 68, 0.18) !important;
        }
      `}</style>
    </section>
  );
}
