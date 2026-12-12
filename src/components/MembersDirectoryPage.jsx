import React, { useState, useMemo } from 'react';
import {
  Award,
  ShieldCheck,
  Users,
  Search,
  Building2,
  ArrowRight,
  ArrowLeft,
  Crown,
  Sparkles,
  QrCode,
  MapPin
} from 'lucide-react';
import { getCategorizedMembers } from '../utils/memberData';

export default function MembersDirectoryPage({ onSelectMember, onBackHome, onOpenRegister }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('ALL'); // 'ALL' | 'PST' | 'OFFICERS' | 'MEMBERS'

  const { pst, loOfficers, generalMembers, partnerLoMembers, allPublic } = useMemo(() => getCategorizedMembers(), []);

  const matchesSearch = (member) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      member.fullName?.toLowerCase().includes(q) ||
      member.designation?.toLowerCase().includes(q) ||
      member.businessName?.toLowerCase().includes(q) ||
      member.businessCategory?.toLowerCase().includes(q) ||
      member.homeChapter?.toLowerCase().includes(q) ||
      member.chapter?.toLowerCase().includes(q) ||
      member.membershipId?.toLowerCase().includes(q)
    );
  };

  const filteredPST = pst.filter(matchesSearch);
  const filteredOfficers = loOfficers.filter(matchesSearch);
  const filteredMembers = generalMembers.filter(matchesSearch);
  const filteredPartnerLO = partnerLoMembers.filter(matchesSearch);

  const renderMemberCard = (member, tier) => {
    const isPST = tier === 'PST';
    const isOfficer = tier === 'OFFICER';
    const isPartnerLo = tier === 'PARTNER_LO';

    const officerLabel = member.memberTypeName ? member.memberTypeName.toUpperCase() : 'LO OFFICER';
    const badgeStyles = isPST
      ? { bg: 'linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)', color: '#92400e', border: '#f59e0b', label: member.memberTypeName ? `${member.memberTypeName.toUpperCase()} • CABINET` : 'PST • EXECUTIVE CABINET' }
      : isOfficer
      ? { bg: '#e0f2fe', color: '#0369a1', border: '#7dd3fc', label: officerLabel }
      : isPartnerLo
      ? { bg: '#eef2ff', color: '#3730a3', border: '#a5b4fc', label: `PARTNER LO • ${(member.homeChapter || member.chapter || 'VISITING JAYCEE').toUpperCase()}` }
      : { bg: '#dcfce7', color: '#065f46', border: '#86efac', label: member.memberTypeName ? member.memberTypeName.toUpperCase() : 'JAYCEE MEMBER' };

    return (
      <div
        key={member.id}
        onClick={() => onSelectMember(member)}
        className="glass-card"
        style={{
          background: isPST
            ? 'linear-gradient(160deg, #ffffff 0%, #fffbeb 100%)'
            : '#ffffff',
          border: isPST
            ? '1.5px solid rgba(245, 158, 11, 0.45)'
            : '1px solid #e2e8f0',
          borderRadius: '22px',
          padding: '24px',
          cursor: 'pointer',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
          position: 'relative',
          overflow: 'hidden'
        }}
      >
        {/* Top Banner & Tier Tag */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
          <span
            style={{
              background: badgeStyles.bg,
              color: badgeStyles.color,
              border: `1px solid ${badgeStyles.border}`,
              padding: '4px 10px',
              borderRadius: '999px',
              fontSize: '0.68rem',
              fontWeight: '800',
              letterSpacing: '0.04em',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px'
            }}
          >
            {isPST ? <Crown size={12} /> : isOfficer ? <ShieldCheck size={12} /> : <Users size={12} />}
            {badgeStyles.label}
          </span>

          <span style={{ fontSize: '0.7rem', color: '#64748b', fontWeight: '700' }}>
            {member.membershipId}
          </span>
        </div>

        {/* Identity Row */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ position: 'relative', flexShrink: 0 }}>
            <img
              src={member.avatar}
              alt={member.fullName}
              style={{
                width: isPST ? '76px' : '66px',
                height: isPST ? '76px' : '66px',
                borderRadius: '50%',
                objectFit: 'cover',
                border: isPST ? '3px solid #f59e0b' : '2.5px solid #0284c7',
                boxShadow: '0 6px 16px rgba(15, 23, 42, 0.12)'
              }}
            />
          </div>

          <div style={{ minWidth: 0 }}>
            <h3 style={{
              fontSize: isPST ? '1.16rem' : '1.05rem',
              fontWeight: '800',
              color: '#0b1f44',
              marginBottom: '4px',
              lineHeight: '1.25'
            }}>
              {member.fullName}
            </h3>
            <div style={{
              fontSize: '0.84rem',
              fontWeight: '700',
              color: isPST ? '#b45309' : '#005696',
              marginBottom: '4px'
            }}>
              {member.designation}
            </div>
            <div style={{ fontSize: '0.74rem', color: '#64748b', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Award size={12} color="#0284c7" />
              <span>Member since {member.jciJourney?.memberSince || '2026'} • Zone XXVI (26)</span>
            </div>
          </div>
        </div>

        {/* Business / Profession Card Preview */}
        <div style={{
          background: isPST ? 'rgba(255, 255, 255, 0.85)' : '#f8fafc',
          border: '1px solid #e2e8f0',
          borderRadius: '14px',
          padding: '14px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '7px', marginBottom: '4px' }}>
            <Building2 size={14} color="#005696" />
            <span style={{ fontSize: '0.86rem', fontWeight: '800', color: '#0f172a' }}>
              {member.businessName || 'Jaycee Enterprise'}
            </span>
          </div>
          <div style={{ fontSize: '0.75rem', fontWeight: '600', color: '#0284c7', marginBottom: '6px' }}>
            {member.businessCategory || 'Professional Services'}
          </div>
          <p style={{
            fontSize: '0.78rem',
            color: '#475569',
            lineHeight: '1.45',
            margin: 0,
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden'
          }}>
            {member.businessTagline || 'Trusted enterprise in Tirupati Jaycee Network.'}
          </p>
        </div>

        {/* Bottom Footer CTA */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingTop: '10px',
          borderTop: '1px solid #f1f5f9',
          marginTop: 'auto'
        }}>
          <span style={{
            fontSize: '0.74rem',
            color: '#64748b',
            fontWeight: '600',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px'
          }}>
            <QrCode size={14} color="#005696" />
            <span>{member.products?.length || 0} Offerings Listed</span>
          </span>

          <span style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            fontSize: '0.8rem',
            fontWeight: '800',
            color: '#005696'
          }}>
            <span>JCI Journey & Business</span>
            <ArrowRight size={15} />
          </span>
        </div>
      </div>
    );
  };

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc' }}>
      {/* Hero Header Banner */}
      <section style={{
        background: 'radial-gradient(ellipse at top, #0f2b5c 0%, #08162f 60%, #040a17 100%)',
        color: '#ffffff',
        padding: '155px 0 64px',
        position: 'relative',
        overflow: 'hidden'
      }}>
        <div className="container" style={{ position: 'relative', zIndex: 2 }}>
          <button
            onClick={onBackHome}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              background: 'rgba(255, 255, 255, 0.1)',
              border: '1px solid rgba(255, 255, 255, 0.22)',
              backdropFilter: 'blur(12px)',
              color: '#e0f2fe',
              padding: '7px 14px',
              borderRadius: '999px',
              fontSize: '0.8rem',
              fontWeight: '700',
              cursor: 'pointer',
              marginBottom: '22px'
            }}
          >
            <ArrowLeft size={15} />
            <span>Back to Home</span>
          </button>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '20px' }}>
            <div style={{ maxWidth: '720px' }}>
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                background: 'rgba(245, 158, 11, 0.18)',
                border: '1px solid rgba(251, 191, 36, 0.4)',
                color: '#fef3c7',
                padding: '5px 14px',
                borderRadius: '999px',
                fontSize: '0.76rem',
                fontWeight: '800',
                letterSpacing: '0.05em',
                textTransform: 'uppercase',
                marginBottom: '14px'
              }}>
                <Award size={14} color="#fbbf24" />
                <span>JCI Tirupati Innovations • Zone XXVI (26)</span>
              </div>

              <h1 style={{
                fontSize: 'clamp(2rem, 4vw, 2.9rem)',
                fontWeight: '900',
                color: '#ffffff',
                marginBottom: '12px',
                lineHeight: '1.15'
              }}>
                Our Leadership & Chapter Members
              </h1>

              <p style={{ fontSize: '1.02rem', color: '#cbd5e1', lineHeight: '1.6', margin: 0 }}>
                Meet our executive PST cabinet, Local Organization Officers, and verified Jaycee entrepreneurs. Click any profile to explore their JCI Journey, live business offerings, and digital card.
              </p>
            </div>

            <button
              onClick={onOpenRegister}
              className="btn btn-gold"
              style={{ borderRadius: '999px', padding: '12px 24px' }}
            >
              <Sparkles size={16} />
              <span>Join JCI Tirupati Innovations</span>
            </button>
          </div>
        </div>
      </section>

      {/* Search & Filter Dock */}
      <div className="container" style={{ marginTop: '-26px', position: 'relative', zIndex: 10 }}>
        <div style={{
          background: 'rgba(255, 255, 255, 0.94)',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(226, 232, 240, 0.9)',
          borderRadius: '20px',
          padding: '16px 20px',
          boxShadow: '0 14px 32px rgba(15, 23, 42, 0.08)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '14px'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            background: '#f1f5f9',
            padding: '10px 16px',
            borderRadius: '12px',
            flex: '1 1 280px',
            border: '1px solid #e2e8f0'
          }}>
            <Search size={18} color="#64748b" />
            <input
              type="text"
              placeholder="Search member name, PST role, business, or category..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                border: 'none',
                background: 'transparent',
                outline: 'none',
                fontSize: '0.9rem',
                color: '#0f172a'
              }}
            />
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {[
              { id: 'ALL', label: `All (${allPublic.length})` },
              { id: 'PST', label: `PST (${pst.length})` },
              { id: 'OFFICERS', label: `LO Officers (${loOfficers.length})` },
              { id: 'MEMBERS', label: `Members (${generalMembers.length})` },
              { id: 'PARTNER_LO', label: `Partner LO Jaycees (${partnerLoMembers.length})` }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveFilter(tab.id)}
                style={{
                  padding: '8px 16px',
                  borderRadius: '999px',
                  fontSize: '0.8rem',
                  fontWeight: '700',
                  border: activeFilter === tab.id ? '1px solid #005696' : '1px solid #e2e8f0',
                  background: activeFilter === tab.id ? '#005696' : '#ffffff',
                  color: activeFilter === tab.id ? '#ffffff' : '#475569',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Directory Sections */}
      <div className="container" style={{ paddingTop: '48px', paddingBottom: '80px', display: 'flex', flexDirection: 'column', gap: '56px' }}>
        {/* SECTION 1: PST (President, Secretary & Treasurer) */}
        {(activeFilter === 'ALL' || activeFilter === 'PST') && (
          <section>
            <div style={{ marginBottom: '24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <div style={{ fontSize: '0.75rem', fontWeight: '800', color: '#b45309', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '4px' }}>
                  EXECUTIVE GOVERNANCE • 2026 TENURE
                </div>
                <h2 style={{ fontSize: '1.75rem', fontWeight: '900', color: '#0b1f44', margin: 0 }}>
                  PST — President, Secretary & Treasurer
                </h2>
              </div>
              <span style={{ fontSize: '0.82rem', color: '#64748b', fontWeight: '600' }}>
                Click any leader to view their JCI Journey & Business Profile
              </span>
            </div>

            {filteredPST.length > 0 ? (
              <div className="grid-3">
                {filteredPST.map(member => renderMemberCard(member, 'PST'))}
              </div>
            ) : (
              <div style={{ background: '#ffffff', padding: '24px', borderRadius: '16px', border: '1px solid #e2e8f0', color: '#64748b' }}>
                No PST officers match "{searchQuery}".
              </div>
            )}
          </section>
        )}

        {/* SECTION 2: LO OFFICERS */}
        {(activeFilter === 'ALL' || activeFilter === 'OFFICERS') && (
          <section>
            <div style={{ marginBottom: '24px' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: '800', color: '#0284c7', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '4px' }}>
                LOCAL ORGANIZATION BOARD
              </div>
              <h2 style={{ fontSize: '1.65rem', fontWeight: '900', color: '#0b1f44', margin: 0 }}>
                LO Officers (Vice Presidents & Directors)
              </h2>
            </div>

            {filteredOfficers.length > 0 ? (
              <div className="grid-3">
                {filteredOfficers.map(member => renderMemberCard(member, 'OFFICER'))}
              </div>
            ) : (
              <div style={{ background: '#ffffff', padding: '24px', borderRadius: '16px', border: '1px solid #e2e8f0', color: '#64748b' }}>
                No LO Officers match "{searchQuery}".
              </div>
            )}
          </section>
        )}

        {/* SECTION 3: GENERAL MEMBERS */}
        {(activeFilter === 'ALL' || activeFilter === 'MEMBERS') && (
          <section>
            <div style={{ marginBottom: '24px' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: '800', color: '#059669', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '4px' }}>
                VERIFIED JAYCEE ENTREPRENEURS
              </div>
              <h2 style={{ fontSize: '1.65rem', fontWeight: '900', color: '#0b1f44', margin: 0 }}>
                Chapter Members
              </h2>
            </div>

            {filteredMembers.length > 0 ? (
              <div className="grid-3">
                {filteredMembers.map(member => renderMemberCard(member, 'MEMBER'))}
              </div>
            ) : (
              <div style={{ background: '#ffffff', padding: '24px', borderRadius: '16px', border: '1px solid #e2e8f0', color: '#64748b' }}>
                No Chapter Members match "{searchQuery}".
              </div>
            )}
          </section>
        )}

        {/* SECTION 4: PARTNER LO / VISITING JAYCEES */}
        {(activeFilter === 'PARTNER_LO' || (activeFilter === 'ALL' && filteredPartnerLO.length > 0)) && (
          <section>
            <div style={{ marginBottom: '24px' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: '800', color: '#4338ca', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '4px' }}>
                INTER-CHAPTER B2B ALLIANCE • OTHER JCI LOs
              </div>
              <h2 style={{ fontSize: '1.65rem', fontWeight: '900', color: '#0b1f44', margin: 0 }}>
                Partner LO &amp; Visiting Jaycees
              </h2>
            </div>

            {filteredPartnerLO.length > 0 ? (
              <div className="grid-3">
                {filteredPartnerLO.map(member => renderMemberCard(member, 'PARTNER_LO'))}
              </div>
            ) : (
              <div style={{ background: '#ffffff', padding: '24px', borderRadius: '16px', border: '1px solid #e2e8f0', color: '#64748b' }}>
                No Partner LO Jaycees currently listed{searchQuery ? ` matching "${searchQuery}"` : ''}.
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
