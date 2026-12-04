import React, { useState } from 'react';
import {
  ArrowLeft,
  Award,
  Building2,
  Phone,
  Mail,
  Globe,
  MessageCircle,
  Download,
  Share2,
  QrCode,
  Check,
  MapPin,
  Briefcase,
  Sparkles,
  TrendingUp,
  BadgePercent,
  Calendar,
  ShieldCheck,
  Heart
} from 'lucide-react';
import JciLogo from './JciLogo';
import { findMatchingBusiness } from '../utils/memberData';

export default function MemberProfilePage({
  member,
  profileStatus = 'approved',
  onBackToMembers,
  onBackHome,
  onOpenLogConnect
}) {
  const [copiedUrl, setCopiedUrl] = useState(false);

  if (!member) {
    const isPending = profileStatus === 'pending_hidden';
    return (
      <div style={{ minHeight: '75vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '160px 20px 60px', background: '#f8fafc' }}>
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '22px', padding: '40px 28px', textAlign: 'center', maxWidth: '480px', boxShadow: '0 10px 30px rgba(15, 23, 42, 0.06)' }}>
          <div style={{ width: '56px', height: '56px', margin: '0 auto 14px', borderRadius: '50%', background: isPending ? '#fef3c7' : '#e0f2fe', color: isPending ? '#b45309' : '#005696', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <ShieldCheck size={28} />
          </div>
          <h2 style={{ fontSize: '1.4rem', fontWeight: '800', color: '#0b1f44', marginBottom: '10px' }}>
            {isPending ? 'Profile Awaiting Chapter Admin Approval' : 'Member Profile Not Found'}
          </h2>
          <p style={{ color: '#64748b', fontSize: '0.92rem', marginBottom: '24px', lineHeight: '1.6' }}>
            {isPending
              ? 'This Jaycee member has signed up and is preparing their digital profile. It will appear live at this Digital Card URL once accepted by the Chapter Admin / President.'
              : 'The digital card link may have expired or belongs to another chapter roster.'}
          </p>
          <button onClick={onBackToMembers} className="btn btn-primary" style={{ borderRadius: '999px' }}>
            View Approved Chapter Members
          </button>
        </div>
      </div>
    );
  }

  const matchedBiz = findMatchingBusiness(member);
  const profileUrl = `${window.location.origin}/#profile/${member.id}`;
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(profileUrl)}&color=005696&bgcolor=ffffff&qzone=1`;

  const products = Array.isArray(member.products) && member.products.length > 0
    ? member.products
    : (matchedBiz?.productsAndServices || []);

  const journey = member.jciJourney || {
    memberSince: '2026',
    bio: `${member.fullName} is a verified member of ${member.chapter || 'JCI Tirupati Innovations'} in Zone XXVI (26).`,
    milestones: [
      { year: '2026', role: member.designation || 'Active Member', highlight: 'Active participant in JCI Zone XXVI (26) initiatives & B2B networking' }
    ],
    awards: ['Verified Jaycee Member']
  };

  const whatsappNum = member.whatsapp || (member.phone ? member.phone.replace(/[^0-9]/g, '') : '919849012345');

  const handleCopyLink = () => {
    navigator.clipboard.writeText(profileUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2500);
  };

  const handleDownloadVcf = () => {
    const vcardContent = `BEGIN:VCARD
VERSION:3.0
N:${String(member.fullName || '').replace(/^Jc\.\s*/i, '')};;;;
FN:${member.fullName}
ORG:${member.businessName || 'JCI Tirupati Innovations'}
TITLE:${member.designation || 'Jaycee Member'}
TEL;TYPE=CELL,VOICE:${member.phone || '+91 98490 12345'}
EMAIL;TYPE=PREF,INTERNET:${member.email || 'info@jcitirupati.org'}
URL:${profileUrl}
ADR;TYPE=WORK:;;${member.businessAddress || 'Tirupati, AP, India'};;;;
NOTE:JCI Tirupati Innovations (Zone XXVI (26)) • ID: ${member.membershipId || 'MEMBER'}
END:VCARD`;

    const blob = new Blob([vcardContent], { type: 'text/vcard;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${String(member.fullName || 'Jaycee').replace(/[^a-zA-Z0-9]/g, '_')}.vcf`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', paddingBottom: '80px' }}>
      {/* Top Hero Profile Header */}
      <section style={{
        background: 'radial-gradient(ellipse at top right, #0f3469 0%, #08162f 55%, #040a17 100%)',
        color: '#ffffff',
        padding: '150px 0 96px',
        position: 'relative',
        overflow: 'hidden'
      }}>
        <div className="container" style={{ position: 'relative', zIndex: 2 }}>
          {/* Breadcrumb / Action Bar */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '28px' }}>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button
                onClick={onBackToMembers}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 255, 255, 0.22)',
                  backdropFilter: 'blur(10px)',
                  color: '#e0f2fe',
                  padding: '8px 14px',
                  borderRadius: '999px',
                  fontSize: '0.8rem',
                  fontWeight: '700',
                  cursor: 'pointer'
                }}
              >
                <ArrowLeft size={15} />
                <span>All Members (PST & Officers)</span>
              </button>

              <button
                onClick={onBackHome}
                style={{
                  background: 'transparent',
                  border: '1px solid rgba(255, 255, 255, 0.18)',
                  color: '#94a3b8',
                  padding: '8px 14px',
                  borderRadius: '999px',
                  fontSize: '0.8rem',
                  fontWeight: '600',
                  cursor: 'pointer'
                }}
              >
                Homepage
              </button>
            </div>

            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                onClick={handleCopyLink}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: 'rgba(255, 255, 255, 0.12)',
                  border: '1px solid rgba(255, 255, 255, 0.24)',
                  color: '#ffffff',
                  padding: '8px 16px',
                  borderRadius: '999px',
                  fontSize: '0.8rem',
                  fontWeight: '700',
                  cursor: 'pointer'
                }}
              >
                {copiedUrl ? <Check size={14} color="#4ade80" /> : <Share2 size={14} />}
                <span>{copiedUrl ? 'Digital Card Link Copied!' : 'Share Digital Card URL'}</span>
              </button>
            </div>
          </div>

          {/* Profile Identity Grid */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1.5fr) minmax(0, 0.9fr)',
            gap: '32px',
            alignItems: 'center'
          }} className="profile-hero-grid">
            {/* Left: Member Identity */}
            <div style={{ display: 'flex', gap: '24px', alignItems: 'center', flexWrap: 'wrap' }}>
              <img
                src={member.avatar}
                alt={member.fullName}
                style={{
                  width: '124px',
                  height: '124px',
                  borderRadius: '26px',
                  objectFit: 'cover',
                  border: '3px solid #f59e0b',
                  boxShadow: '0 16px 35px rgba(0, 0, 0, 0.45)'
                }}
              />

              <div style={{ flex: 1, minWidth: '240px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
                  <span style={{
                    background: 'rgba(245, 158, 11, 0.2)',
                    border: '1px solid rgba(251, 191, 36, 0.45)',
                    color: '#fef3c7',
                    padding: '4px 12px',
                    borderRadius: '999px',
                    fontSize: '0.72rem',
                    fontWeight: '800',
                    textTransform: 'uppercase'
                  }}>
                    {member.roleTitle || 'Verified Jaycee Member'}
                  </span>
                  <span style={{
                    background: 'rgba(56, 189, 248, 0.16)',
                    border: '1px solid rgba(56, 189, 248, 0.35)',
                    color: '#bae6fd',
                    padding: '4px 10px',
                    borderRadius: '999px',
                    fontSize: '0.72rem',
                    fontWeight: '700'
                  }}>
                    {member.membershipId}
                  </span>
                </div>

                <h1 style={{
                  fontSize: 'clamp(1.8rem, 3.5vw, 2.5rem)',
                  fontWeight: '900',
                  color: '#ffffff',
                  marginBottom: '6px',
                  lineHeight: '1.15'
                }}>
                  {member.fullName}
                </h1>

                <div style={{ fontSize: '1.05rem', fontWeight: '700', color: '#38bdf8', marginBottom: '10px' }}>
                  {member.designation} • {member.chapter || 'JCI Tirupati Innovations'}
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', fontSize: '0.84rem', color: '#cbd5e1' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                    <Award size={15} color="#f59e0b" />
                    Zone XXVI (26) • JCI India
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                    <Calendar size={15} color="#38bdf8" />
                    Member Since {journey.memberSince}
                  </span>
                  {member.bloodGroup && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                      <Heart size={15} color="#f43f5e" />
                      Blood: {member.bloodGroup}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Right: Digital Card Quick Connect Box */}
            <div style={{
              background: 'rgba(255, 255, 255, 0.08)',
              backdropFilter: 'blur(20px)',
              border: '1px solid rgba(255, 255, 255, 0.18)',
              borderRadius: '22px',
              padding: '20px',
              display: 'flex',
              alignItems: 'center',
              gap: '18px'
            }}>
              <div style={{
                background: '#ffffff',
                padding: '8px',
                borderRadius: '14px',
                flexShrink: 0
              }}>
                <img src={qrCodeUrl} alt="Digital Card QR" style={{ width: '92px', height: '92px', display: 'block' }} />
              </div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: '0.7rem', fontWeight: '800', color: '#fbbf24', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '4px' }}>
                  OFFICIAL DIGITAL CARD URL
                </div>
                <div style={{ fontSize: '0.78rem', color: '#e2e8f0', marginBottom: '12px', wordBreak: 'break-all' }}>
                  {profileUrl}
                </div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button
                    onClick={handleDownloadVcf}
                    className="btn btn-gold btn-sm"
                    style={{ borderRadius: '999px', padding: '7px 14px', fontSize: '0.76rem' }}
                  >
                    <Download size={13} />
                    <span>Save Contact (.vcf)</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Cards Overlapping Hero */}
      <div className="container" style={{ marginTop: '-48px', position: 'relative', zIndex: 5 }}>
        {profileStatus === 'pending_preview' && (
          <div style={{
            background: '#fffbeb',
            border: '1.5px solid #f59e0b',
            color: '#92400e',
            borderRadius: '16px',
            padding: '14px 20px',
            marginBottom: '18px',
            fontSize: '0.86rem',
            fontWeight: '700',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            boxShadow: '0 8px 20px rgba(245, 158, 11, 0.14)'
          }}>
            <ShieldCheck size={18} color="#d97706" style={{ flexShrink: 0 }} />
            <span>
              Draft Preview Mode — Your profile is pending Admin/Super Admin approval and is hidden from public visitors until approved.
            </span>
          </div>
        )}
        {/* Contact Quick Actions Ribbon */}
        <div style={{
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '20px',
          padding: '16px 24px',
          boxShadow: '0 14px 32px rgba(15, 23, 42, 0.08)',
          marginBottom: '32px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px'
        }}>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            {member.phone && (
              <a href={`tel:${member.phone}`} className="btn btn-primary btn-sm" style={{ borderRadius: '999px' }}>
                <Phone size={14} />
                <span>Call {member.phone}</span>
              </a>
            )}
            <a
              href={`https://wa.me/${whatsappNum}?text=${encodeURIComponent(`Hello ${member.fullName}, I connected via your JCI Tirupati Innovations Digital Card profile.`)}`}
              target="_blank"
              rel="noreferrer"
              className="btn btn-whatsapp btn-sm"
              style={{ borderRadius: '999px' }}
            >
              <MessageCircle size={14} />
              <span>WhatsApp Connect</span>
            </a>
            {member.email && (
              <a href={`mailto:${member.email}`} className="btn btn-outline btn-sm" style={{ borderRadius: '999px', borderWidth: '1.5px' }}>
                <Mail size={14} />
                <span>{member.email}</span>
              </a>
            )}
            {member.website && (
              <a href={member.website} target="_blank" rel="noreferrer" className="btn btn-sm" style={{ borderRadius: '999px', background: '#f1f5f9', color: '#0f172a' }}>
                <Globe size={14} />
                <span>Website</span>
              </a>
            )}
          </div>

          {onOpenLogConnect && (
            <button
              onClick={() => onOpenLogConnect(matchedBiz)}
              className="btn btn-gold btn-sm"
              style={{ borderRadius: '999px' }}
            >
              <TrendingUp size={14} />
              <span>Pass Business Connect</span>
            </button>
          )}
        </div>

        {/* 2-Column Dedicated Layout: JCI Journey (Left) & Business/Services (Right) */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1.35fr)',
          gap: '28px',
          alignItems: 'start'
        }} className="profile-content-grid">
          {/* LEFT COLUMN: JCI JOURNEY */}
          <div style={{
            background: '#ffffff',
            borderRadius: '22px',
            border: '1px solid #e2e8f0',
            padding: '28px',
            boxShadow: '0 4px 20px rgba(15, 23, 42, 0.04)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
              <div style={{
                width: '40px',
                height: '40px',
                borderRadius: '12px',
                background: '#e0f2fe',
                color: '#005696',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <Award size={20} />
              </div>
              <div>
                <div style={{ fontSize: '0.72rem', fontWeight: '800', color: '#0284c7', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  LEADERSHIP TIMELINE
                </div>
                <h2 style={{ fontSize: '1.3rem', fontWeight: '800', color: '#0b1f44', margin: 0 }}>
                  My JCI Journey
                </h2>
              </div>
            </div>

            <p style={{ fontSize: '0.9rem', color: '#475569', lineHeight: '1.65', marginBottom: '22px' }}>
              {journey.bio}
            </p>

            {/* Timeline Milestones */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '24px' }}>
              {(journey.milestones || []).map((item, index) => (
                <div
                  key={index}
                  style={{
                    paddingLeft: '16px',
                    borderLeft: index === 0 ? '3px solid #f59e0b' : '2px solid #cbd5e1',
                    position: 'relative'
                  }}
                >
                  <div style={{
                    fontSize: '0.72rem',
                    fontWeight: '800',
                    color: index === 0 ? '#b45309' : '#0284c7',
                    textTransform: 'uppercase',
                    marginBottom: '2px'
                  }}>
                    {item.year}
                  </div>
                  <div style={{ fontSize: '0.96rem', fontWeight: '800', color: '#0f172a', marginBottom: '3px' }}>
                    {item.role}
                  </div>
                  <div style={{ fontSize: '0.82rem', color: '#64748b', lineHeight: '1.45' }}>
                    {item.highlight}
                  </div>
                </div>
              ))}
            </div>

            {/* Awards & Recognitions */}
            {Array.isArray(journey.awards) && journey.awards.length > 0 && (
              <div style={{
                background: '#fffbeb',
                border: '1px solid #fde68a',
                borderRadius: '14px',
                padding: '16px'
              }}>
                <div style={{ fontSize: '0.74rem', fontWeight: '800', color: '#b45309', textTransform: 'uppercase', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Sparkles size={14} />
                  <span>Honors & Chapter Recognitions</span>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {journey.awards.map((award, i) => (
                    <span
                      key={i}
                      style={{
                        background: '#ffffff',
                        border: '1px solid #fcd34d',
                        color: '#92400e',
                        padding: '4px 10px',
                        borderRadius: '999px',
                        fontSize: '0.75rem',
                        fontWeight: '700'
                      }}
                    >
                      ★ {award}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* RIGHT COLUMN: BUSINESS / PROFESSION & PRODUCTS/SERVICES */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {/* Business Overview Card */}
            <div style={{
              background: '#ffffff',
              borderRadius: '22px',
              border: '1px solid #e2e8f0',
              padding: '28px',
              boxShadow: '0 4px 20px rgba(15, 23, 42, 0.04)'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px', marginBottom: '14px' }}>
                <div>
                  <span style={{
                    background: '#e0f2fe',
                    color: '#0369a1',
                    padding: '4px 12px',
                    borderRadius: '999px',
                    fontSize: '0.74rem',
                    fontWeight: '800',
                    display: 'inline-block',
                    marginBottom: '8px'
                  }}>
                    {member.businessCategory || 'Business & Profession'}
                  </span>
                  <h2 style={{ fontSize: '1.55rem', fontWeight: '900', color: '#0b1f44', margin: '0 0 6px 0' }}>
                    {member.businessName || `${member.fullName} Enterprise`}
                  </h2>
                  <p style={{ fontSize: '0.94rem', color: '#475569', margin: 0, lineHeight: '1.55' }}>
                    {member.businessTagline || matchedBiz?.description || 'Verified business member of JCI Tirupati Innovations.'}
                  </p>
                </div>
              </div>

              {member.businessAddress && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.84rem', color: '#005696', fontWeight: '600', marginBottom: '16px' }}>
                  <MapPin size={15} />
                  <span>{member.businessAddress}</span>
                </div>
              )}

              {member.memberDiscount && (
                <div style={{
                  background: 'linear-gradient(90deg, #eff6ff 0%, #e0f2fe 100%)',
                  border: '1px solid #bae6fd',
                  borderRadius: '14px',
                  padding: '14px 18px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px'
                }}>
                  <BadgePercent size={22} color="#005696" style={{ flexShrink: 0 }} />
                  <div>
                    <div style={{ fontSize: '0.7rem', fontWeight: '800', color: '#0369a1', textTransform: 'uppercase' }}>
                      Exclusive Jaycee Member Offer
                    </div>
                    <div style={{ fontSize: '0.92rem', fontWeight: '800', color: '#0b1f44' }}>
                      {member.memberDiscount}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Live Products & Services Catalog */}
            <div style={{
              background: '#ffffff',
              borderRadius: '22px',
              border: '1px solid #e2e8f0',
              padding: '28px',
              boxShadow: '0 4px 20px rgba(15, 23, 42, 0.04)'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: '800', color: '#059669', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                    LIVE UPDATED FROM MEMBER PORTAL
                  </div>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: '800', color: '#0b1f44', margin: 0 }}>
                    Products & Services ({products.length})
                  </h3>
                </div>
                <Briefcase size={20} color="#005696" />
              </div>

              {products.length > 0 ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '16px' }}>
                  {products.map((prod, idx) => (
                    <div
                      key={idx}
                      style={{
                        background: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        borderRadius: '16px',
                        padding: '18px',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: '10px'
                      }}
                    >
                      <div>
                        <h4 style={{ fontSize: '1rem', fontWeight: '800', color: '#0b1f44', margin: '0 0 6px 0' }}>
                          {prod.name}
                        </h4>
                        {prod.price && (
                          <div style={{ fontSize: '0.9rem', fontWeight: '800', color: '#005696', marginBottom: '8px' }}>
                            {prod.price}
                          </div>
                        )}
                        <p style={{ fontSize: '0.82rem', color: '#64748b', margin: 0, lineHeight: '1.45' }}>
                          {prod.desc}
                        </p>
                      </div>

                      <a
                        href={`https://wa.me/${whatsappNum}?text=${encodeURIComponent(`Hi ${member.fullName}, I am interested in your offering "${prod.name}" listed on your JCI Tirupati Innovations profile.`)}`}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          fontSize: '0.78rem',
                          fontWeight: '700',
                          color: '#059669',
                          textDecoration: 'none',
                          marginTop: '4px'
                        }}
                      >
                        <MessageCircle size={14} />
                        <span>Inquire on WhatsApp</span>
                      </a>
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ background: '#f8fafc', padding: '20px', borderRadius: '12px', color: '#64748b', fontSize: '0.88rem' }}>
                  No products or services listed yet. Contact {member.fullName} directly via Call or WhatsApp for business inquiries.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @media (max-width: 900px) {
          .profile-hero-grid,
          .profile-content-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}
