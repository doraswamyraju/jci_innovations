import React from 'react';
import {
  Gift,
  BadgePercent,
  Calendar,
  ArrowUpRight,
  Sparkles
} from 'lucide-react';
import { getPublicChapterMembers } from '../utils/memberData';
import { getSiteSettings } from '../utils/siteSettings';

export default function PartnerBenefits({ siteSettings, onSelectMember, onOpenRegister }) {
  const liveSettings = siteSettings || getSiteSettings();
  const adminPerks = Array.isArray(liveSettings?.merchantPerks) ? liveSettings.merchantPerks : [];

  const memberOfferedPerks = getPublicChapterMembers()
    .filter((m) => m.businessName && m.memberDiscount && String(m.memberDiscount).trim().length > 0)
    .map((m) => ({
      id: `member-perk-${m.id}`,
      name: m.businessName,
      category: m.businessCategory || 'Member Business',
      offer: m.memberDiscount,
      validTill: 'Active Member Offer',
      logo: m.avatar,
      terms: `Exclusive privilege offered by ${m.fullName} (${m.homeChapter || m.chapter || 'JCI Tirupati Innovations'}).`,
      memberRef: m
    }));

  const livePerks = [...adminPerks, ...memberOfferedPerks];

  return (
    <section id="partners" className="section-padding" style={{ background: '#ffffff' }}>
      <div className="container">
        {/* Section Header */}
        <div className="section-header">
          <div className="badge-tag badge-gold">
            <Gift size={14} />
            <span>Exclusive Jaycee Privileges</span>
          </div>
          <h2 className="section-title">Tirupati Member &amp; Partner Perks</h2>
          <p className="section-subtitle">
            Special member-to-member discounts and partner privileges offered exclusively by verified Jaycee enterprises and Tirupati partner merchants.
          </p>
        </div>

        {/* Partners Grid or Launch Empty State */}
        {livePerks.length > 0 ? (
          <div className="grid-3">
            {livePerks.map((partner) => (
              <div
                key={partner.id}
                className="glass-card"
                style={{
                  padding: '26px',
                  borderRadius: '20px',
                  border: '1px solid #e2e8f0',
                  display: 'flex',
                  flexDirection: 'column',
                  background: 'linear-gradient(180deg, #ffffff 0%, #fcfbf7 100%)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '16px' }}>
                  {partner.logo && (
                    <img
                      src={partner.logo}
                      alt={partner.name}
                      style={{
                        width: '60px',
                        height: '60px',
                        borderRadius: '14px',
                        objectFit: 'cover',
                        border: '1px solid #e2e8f0'
                      }}
                    />
                  )}
                  <div>
                    <h3 style={{ fontSize: '1.16rem', fontWeight: '800', color: '#0b1f44', margin: 0 }}>
                      {partner.name}
                    </h3>
                    <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: '600' }}>
                      {partner.category}
                    </span>
                  </div>
                </div>

                {/* Offer Callout */}
                <div style={{
                  background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.15) 0%, rgba(217, 119, 6, 0.08) 100%)',
                  border: '1px dashed #d97706',
                  borderRadius: '12px',
                  padding: '14px',
                  marginBottom: '16px',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '10px'
                }}>
                  <BadgePercent size={22} color="#b45309" style={{ flexShrink: 0, marginTop: '2px' }} />
                  <div style={{ fontSize: '0.92rem', fontWeight: '800', color: '#78350f' }}>
                    {partner.offer}
                  </div>
                </div>

                {/* Terms */}
                <p style={{ fontSize: '0.82rem', color: '#64748b', lineHeight: '1.5', marginBottom: '16px' }}>
                  {partner.terms}
                </p>

                <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '12px', borderTop: '1px solid #f1f5f9', gap: '8px' }}>
                  <div style={{ fontSize: '0.75rem', color: '#94a3b8', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Calendar size={13} />
                    <span>{partner.validTill}</span>
                  </div>

                  {partner.memberRef && onSelectMember ? (
                    <button
                      type="button"
                      onClick={() => onSelectMember(partner.memberRef)}
                      style={{
                        background: '#eff6ff',
                        color: '#0369a1',
                        border: '1px solid #bae6fd',
                        fontSize: '0.72rem',
                        fontWeight: '800',
                        padding: '4px 10px',
                        borderRadius: '99px',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}
                    >
                      <span>View Business</span>
                      <ArrowUpRight size={12} />
                    </button>
                  ) : (
                    <span style={{
                      background: '#dcfce7',
                      color: '#166534',
                      fontSize: '0.72rem',
                      fontWeight: '800',
                      padding: '3px 8px',
                      borderRadius: '99px'
                    }}>
                      ACTIVE PERK
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{
            background: '#f8fafc',
            borderRadius: '20px',
            border: '1px dashed #cbd5e1',
            padding: '44px 24px',
            textAlign: 'center',
            maxWidth: '720px',
            margin: '0 auto'
          }}>
            <Gift size={40} color="#d97706" style={{ margin: '0 auto 12px' }} />
            <h3 style={{ fontSize: '1.22rem', fontWeight: '800', color: '#0b1f44', marginBottom: '8px' }}>
              Jaycee Privileges &amp; Partner Perks Launching Soon
            </h3>
            <p style={{ fontSize: '0.9rem', color: '#64748b', lineHeight: '1.6', maxWidth: '540px', margin: '0 auto 18px' }}>
              Whenever an approved Jaycee member adds a Member Privilege / Offer in their Business Profile, or Chapter Administration partners with Tirupati merchants, those perks appear live here automatically.
            </p>
            {onOpenRegister && (
              <button onClick={onOpenRegister} className="btn btn-gold btn-sm" style={{ borderRadius: '999px' }}>
                <Sparkles size={14} />
                <span>Join &amp; Add Your Member Offer</span>
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
