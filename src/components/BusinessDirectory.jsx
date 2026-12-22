import React, { useState, useMemo } from 'react';
import {
  Building2,
  Search,
  Filter,
  MapPin,
  MessageCircle,
  Phone,
  ArrowUpRight,
  ShieldCheck,
  BadgePercent,
  Sparkles,
  Globe
} from 'lucide-react';
import { BUSINESS_CATEGORIES, TIRUPATI_CHAPTERS } from '../data/mockData';
import { getPublicChapterMembers, isProductPubliclyApproved } from '../utils/memberData';
import { MemberSocialLinks } from './SocialLinksRow';

export default function BusinessDirectory({ onSelectBusiness, onOpenRegister, onOpenBusinessNetworkPage, hidePageCta = false }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedChapter, setSelectedChapter] = useState('All');

  const combinedBusinesses = useMemo(() => {
    const publicMembers = getPublicChapterMembers();
    return publicMembers
      .filter((m) => m.businessName && String(m.businessName).trim().length > 0)
      .map((m) => ({
        id: m.id,
        name: m.businessName,
        ownerName: m.fullName,
        ownerAvatar: m.avatar || '',
        ownerDesignation: m.affiliationType === 'OTHER_LO'
          ? `Partner LO Jaycee (${m.homeChapter || m.chapter})`
          : (m.designation || 'Jaycee Member'),
        affiliationType: m.affiliationType || 'HOST_LO',
        category: m.businessCategory || 'Other',
        chapter: m.homeChapter || m.chapter || 'JCI Tirupati Innovations',
        tagline: m.businessTagline || m.jciJourney?.bio || 'Verified Jaycee Member Enterprise',
        description: m.jciJourney?.bio || 'Verified Jaycee-owned business listed on JCI Tirupati Innovations B2B Exchange.',
        address: m.businessAddress || 'Tirupati, AP, India',
        phone: m.phone || '',
        whatsapp: m.whatsapp || (m.phone || '').replace(/[^0-9]/g, ''),
        email: m.email || '',
        logo: m.businessLogo || m.avatar || '',
        hasCustomBusinessLogo: Boolean(m.businessLogo),
        banner: m.businessBanner || '',
        isVerified: true,
        memberOffer: m.memberDiscount || '',
        website: m.website || '',
        socialLinks: m.socialLinks || {},
        productsAndServices: Array.isArray(m.products) ? m.products.filter(isProductPubliclyApproved) : []
      }));
  }, []);

  const filteredBusinesses = useMemo(() => {
    return combinedBusinesses.filter((biz) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        !q ||
        biz.name.toLowerCase().includes(q) ||
        biz.ownerName.toLowerCase().includes(q) ||
        biz.tagline.toLowerCase().includes(q) ||
        biz.description.toLowerCase().includes(q) ||
        biz.category.toLowerCase().includes(q);

      const matchesCategory =
        selectedCategory === 'All' || biz.category === selectedCategory;

      const matchesChapter =
        selectedChapter === 'All' || biz.chapter === selectedChapter;

      return matchesSearch && matchesCategory && matchesChapter;
    });
  }, [searchQuery, selectedCategory, selectedChapter, combinedBusinesses]);

  return (
    <section
      id="directory"
      className="section-padding"
      style={{
        background: 'linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%)',
        position: 'relative'
      }}
    >
      <div id="business-network" data-nav-anchor style={{ position: 'absolute', top: 0 }} />
      <div className="container">
        {/* Section Header */}
        <div className="section-header">
          <div className="badge-tag">
            <Building2 size={14} />
            <span>Verified Jaycee Enterprise Index</span>
          </div>
          <h2 className="section-title">Explore Member-Owned Businesses</h2>
          <p className="section-subtitle">
            Discover verified enterprises across Tirupati owned and operated by active Jaycees. Connect directly by call, WhatsApp, or storefront page.
          </p>
        </div>

        {/* Search & Filter Controls */}
        <div
          style={{
            background: '#ffffff',
            borderRadius: '22px',
            padding: '22px',
            boxShadow: '0 10px 30px rgba(15, 23, 42, 0.05)',
            marginBottom: '34px',
            border: '1px solid #e2e8f0'
          }}
        >
          <div className="responsive-split-search" style={{ marginBottom: '18px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                background: '#f8fafc',
                borderRadius: '12px',
                padding: '11px 16px',
                gap: '12px',
                border: '1px solid #e2e8f0'
              }}
            >
              <Search size={19} color="#64748b" />
              <input
                type="text"
                placeholder="Search by business name, services, keywords, or Jaycee founder..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  width: '100%',
                  background: 'transparent',
                  border: 'none',
                  outline: 'none',
                  fontSize: '0.94rem',
                  fontFamily: 'inherit',
                  color: '#0f172a'
                }}
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: '600', cursor: 'pointer', background: 'none', border: 'none' }}
                >
                  Clear
                </button>
              )}
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                background: '#f8fafc',
                borderRadius: '12px',
                padding: '0 16px',
                border: '1px solid #e2e8f0'
              }}
            >
              <Filter size={17} color="#64748b" style={{ marginRight: '8px' }} />
              <select
                value={selectedChapter}
                onChange={(e) => setSelectedChapter(e.target.value)}
                style={{
                  width: '100%',
                  padding: '13px 0',
                  background: 'transparent',
                  border: 'none',
                  outline: 'none',
                  fontSize: '0.92rem',
                  fontWeight: '600',
                  color: '#0f172a',
                  cursor: 'pointer'
                }}
              >
                <option value="All">All Tirupati Chapters</option>
                {TIRUPATI_CHAPTERS.map((chap) => (
                  <option key={chap.id} value={chap.name}>
                    {chap.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Horizontal Category Pills */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              overflowX: 'auto',
              paddingBottom: '4px'
            }}
          >
            {BUSINESS_CATEGORIES.map((category) => {
              const isSelected = selectedCategory === category;
              return (
                <button
                  key={category}
                  onClick={() => setSelectedCategory(category)}
                  style={{
                    padding: '7px 14px',
                    borderRadius: '99px',
                    fontSize: '0.8rem',
                    fontWeight: '700',
                    whiteSpace: 'nowrap',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    background: isSelected ? '#0b1f44' : '#f1f5f9',
                    color: isSelected ? '#ffffff' : '#475569',
                    border: isSelected ? '1px solid #0b1f44' : '1px solid #e2e8f0'
                  }}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>

        {/* Results Meta */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '22px',
            flexWrap: 'wrap',
            gap: '10px',
            fontSize: '0.88rem',
            color: '#64748b'
          }}
        >
          <span>
            Showing <strong style={{ color: '#0b1f44' }}>{filteredBusinesses.length}</strong> verified member{' '}
            {filteredBusinesses.length === 1 ? 'enterprise' : 'enterprises'}
          </span>
          {onOpenRegister && (
            <span>
              Want your business featured?{' '}
              <button
                onClick={onOpenRegister}
                style={{ color: '#005696', fontWeight: '800', textDecoration: 'underline', background: 'none', border: 'none', cursor: 'pointer' }}
              >
                List your enterprise
              </button>
            </span>
          )}
        </div>

        {/* Redesigned Enterprise Grid */}
        {filteredBusinesses.length > 0 ? (
          <div className="grid-3">
            {filteredBusinesses.map((biz) => (
              <div
                key={biz.id}
                onClick={() => onSelectBusiness(biz)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectBusiness(biz);
                  }
                }}
                className="biz-showcase-card"
                style={{
                  background: '#ffffff',
                  borderRadius: '22px',
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 12px 30px -12px rgba(11, 31, 68, 0.1)',
                  display: 'flex',
                  flexDirection: 'column',
                  overflow: 'hidden',
                  cursor: 'pointer',
                  transition: 'transform 0.22s ease, box-shadow 0.22s ease'
                }}
              >
                {/* Cover Banner (Uploaded Banner OR Clean Navy/Gold Architectural Header) */}
                <div
                  style={{
                    position: 'relative',
                    height: '154px',
                    background: biz.banner
                      ? `url('${biz.banner}') center/cover no-repeat`
                      : 'linear-gradient(135deg, #06122c 0%, #0b2454 55%, #0284c7 100%)',
                    overflow: 'hidden'
                  }}
                >
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background: biz.banner
                        ? 'linear-gradient(180deg, rgba(6,18,44,0.35) 0%, rgba(6,18,44,0.65) 100%)'
                        : 'radial-gradient(circle at top right, rgba(245, 158, 11, 0.25), transparent 55%)'
                    }}
                  />

                  <div
                    style={{
                      position: 'absolute',
                      top: '12px',
                      left: '12px',
                      right: '12px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                      zIndex: 2
                    }}
                  >
                    <span
                      style={{
                        background: 'rgba(6, 18, 44, 0.82)',
                        backdropFilter: 'blur(8px)',
                        color: '#e0f2fe',
                        border: '1px solid rgba(255,255,255,0.2)',
                        fontSize: '0.71rem',
                        fontWeight: '700',
                        padding: '4px 10px',
                        borderRadius: '999px'
                      }}
                    >
                      {biz.category}
                    </span>

                    <span
                      style={{
                        background: '#10b981',
                        color: '#ffffff',
                        fontSize: '0.68rem',
                        fontWeight: '800',
                        padding: '4px 9px',
                        borderRadius: '999px',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.2)'
                      }}
                    >
                      <ShieldCheck size={12} />
                      <span>JCI VERIFIED</span>
                    </span>
                  </div>
                </div>

                {/* Body */}
                <div style={{ padding: '0 20px 20px', display: 'flex', flexDirection: 'column', flex: 1 }}>
                  {/* Overlapping Business Logo + Title */}
                  <div style={{ display: 'flex', gap: '14px', alignItems: 'flex-end', marginTop: '-34px', marginBottom: '14px', position: 'relative', zIndex: 3, flexWrap: 'wrap' }}>
                    <div
                      style={{
                        minWidth: '68px',
                        maxWidth: biz.hasCustomBusinessLogo ? '168px' : '68px',
                        height: '68px',
                        borderRadius: '16px',
                        background: '#ffffff',
                        padding: biz.hasCustomBusinessLogo ? '6px 10px' : '3px',
                        border: '3px solid #ffffff',
                        boxShadow: '0 8px 20px rgba(6, 18, 44, 0.16)',
                        flexShrink: 0,
                        overflow: 'hidden',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      {biz.logo ? (
                        <img
                          src={biz.logo}
                          alt={biz.name}
                          style={
                            biz.hasCustomBusinessLogo
                              ? { width: 'auto', height: 'auto', maxWidth: '144px', maxHeight: '52px', objectFit: 'contain' }
                              : { width: '60px', height: '60px', objectFit: 'cover', borderRadius: '12px' }
                          }
                        />
                      ) : (
                        <Building2 size={28} color="#005696" />
                      )}
                    </div>
                    <div style={{ paddingTop: '36px', minWidth: '140px', flex: 1 }}>
                      <h3
                        style={{
                          fontSize: '1.14rem',
                          fontWeight: '800',
                          color: '#0b1f44',
                          lineHeight: '1.22',
                          margin: '0 0 3px 0',
                          wordBreak: 'break-word'
                        }}
                      >
                        {biz.name}
                      </h3>
                      <div style={{ fontSize: '0.74rem', fontWeight: '700', color: biz.affiliationType === 'OTHER_LO' ? '#4338ca' : '#0284c7' }}>
                        {biz.chapter}
                      </div>
                    </div>
                  </div>

                  {/* Owner Chip */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      background: '#f8fafc',
                      border: '1px solid #f1f5f9',
                      padding: '9px 12px',
                      borderRadius: '12px',
                      marginBottom: '12px'
                    }}
                  >
                    {biz.ownerAvatar && (
                      <img
                        src={biz.ownerAvatar}
                        alt={biz.ownerName}
                        style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover', border: '1.5px solid #cbd5e1', flexShrink: 0 }}
                      />
                    )}
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '0.82rem', fontWeight: '800', color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {biz.ownerName}
                      </div>
                      <div style={{ fontSize: '0.71rem', color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {biz.ownerDesignation}
                      </div>
                    </div>
                  </div>

                  {/* Tagline & Meta */}
                  <p
                    style={{
                      fontSize: '0.85rem',
                      color: '#475569',
                      marginBottom: '12px',
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                      lineHeight: '1.5'
                    }}
                  >
                    {biz.tagline}
                  </p>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap', fontSize: '0.74rem', color: '#64748b', marginBottom: '12px' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <MapPin size={12} color="#0284c7" />
                      {biz.address}
                    </span>
                    {biz.website && (
                      <a
                        href={biz.website.startsWith('http') ? biz.website : `https://${biz.website}`}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#0369a1', fontWeight: '600' }}
                      >
                        <Globe size={12} />
                        Website
                      </a>
                    )}
                  </div>

                  {biz.socialLinks && Object.values(biz.socialLinks).some((v) => String(v || '').trim()) && (
                    <div style={{ marginBottom: '12px' }}>
                      <MemberSocialLinks links={biz.socialLinks} size="sm" theme="light" />
                    </div>
                  )}

                  {/* Member Privilege Banner */}
                  {biz.memberOffer && (
                    <div
                      style={{
                        background: 'rgba(245, 158, 11, 0.1)',
                        border: '1px dashed #f59e0b',
                        borderRadius: '10px',
                        padding: '8px 10px',
                        fontSize: '0.76rem',
                        fontWeight: '700',
                        color: '#b45309',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        marginBottom: '14px'
                      }}
                    >
                      <BadgePercent size={15} style={{ flexShrink: 0 }} />
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {biz.memberOffer}
                      </span>
                    </div>
                  )}

                  {/* Footer Actions: Storefront + Click-to-Call + WhatsApp */}
                  <div
                    onClick={(e) => e.stopPropagation()}
                    style={{ marginTop: 'auto', paddingTop: '12px', borderTop: '1px solid #f1f5f9', display: 'flex', gap: '8px', alignItems: 'center' }}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectBusiness(biz)}
                      className="btn btn-primary btn-sm"
                      style={{ flex: 1, borderRadius: '10px' }}
                    >
                      <span>Showcase</span>
                      <ArrowUpRight size={14} />
                    </button>

                    {biz.phone && (
                      <a
                        href={`tel:${biz.phone}`}
                        className="btn btn-outline btn-sm"
                        title={`Call ${biz.phone}`}
                        style={{ borderRadius: '10px', padding: '8px 12px', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                      >
                        <Phone size={14} />
                        <span>Call</span>
                      </a>
                    )}

                    {biz.whatsapp && (
                      <a
                        href={`https://wa.me/${biz.whatsapp}?text=${encodeURIComponent(
                          `Hi ${biz.ownerName}, I found ${biz.name} on the JCI Tirupati Innovations portal. I would like to connect.`
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-whatsapp btn-sm"
                        title="Quick WhatsApp Chat"
                        style={{ borderRadius: '10px', padding: '8px 11px' }}
                      >
                        <MessageCircle size={15} />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div
            style={{
              textAlign: 'center',
              padding: '54px 20px',
              background: '#ffffff',
              borderRadius: '20px',
              border: '1px dashed #cbd5e1'
            }}
          >
            <Building2 size={46} color="#94a3b8" style={{ margin: '0 auto 14px auto' }} />
            <h4 style={{ fontSize: '1.2rem', color: '#1e293b', marginBottom: '8px' }}>
              {combinedBusinesses.length === 0
                ? 'Founding Jaycee Enterprises Launching Soon'
                : 'No businesses found matching your filter'}
            </h4>
            <p style={{ fontSize: '0.9rem', color: '#64748b', marginBottom: '20px', maxWidth: '520px', margin: '0 auto 20px' }}>
              {combinedBusinesses.length === 0
                ? 'Verified JCI Tirupati Innovations & Partner LO member enterprises will appear live here as applications are approved.'
                : 'Try searching with another keyword or resetting the category filter.'}
            </p>
            {combinedBusinesses.length === 0 ? (
              onOpenRegister && (
                <button onClick={onOpenRegister} className="btn btn-gold btn-sm" style={{ borderRadius: '999px' }}>
                  <Sparkles size={14} />
                  <span>Join &amp; List Your Business</span>
                </button>
              )
            ) : (
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('All');
                  setSelectedChapter('All');
                }}
                className="btn btn-outline btn-sm"
              >
                Reset Filters
              </button>
            )}
          </div>
        )}

        {!hidePageCta && onOpenBusinessNetworkPage && (
          <div style={{ textAlign: 'center', marginTop: '36px' }}>
            <button
              onClick={onOpenBusinessNetworkPage}
              className="btn btn-primary"
              style={{ borderRadius: '999px', padding: '13px 28px' }}
            >
              <span>Explore Full Business Network, Trade Feed &amp; Perks</span>
              <ArrowUpRight size={17} />
            </button>
          </div>
        )}
      </div>

      <style>{`
        .biz-showcase-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 22px 44px -12px rgba(11, 31, 68, 0.16) !important;
        }
      `}</style>
    </section>
  );
}
