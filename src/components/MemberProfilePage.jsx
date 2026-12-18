import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Phone,
  Mail,
  Globe,
  MessageCircle,
  Download,
  Share2,
  Check,
  MapPin,
  Briefcase,
  Sparkles,
  TrendingUp,
  BadgePercent,
  Calendar,
  ShieldCheck,
  Heart,
  Send,
  CheckCircle2,
  X
} from 'lucide-react';
import { findMatchingBusiness, resolveMemberProducts } from '../utils/memberData';
import ProductOfferingCard from './ProductOfferingCard';
import { MemberSocialLinks } from './SocialLinksRow';
import { DatabaseService } from '../services/databaseService';

export default function MemberProfilePage({
  member,
  profileStatus = 'approved',
  onBackToMembers,
  onBackHome,
  onOpenAllProducts,
  onOpenProductDetail,
  onOpenLogConnect
}) {
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [enquiryModalProduct, setEnquiryModalProduct] = useState(null);
  const [enquiryForm, setEnquiryForm] = useState({ name: '', phone: '', message: '' });
  const [enquirySent, setEnquirySent] = useState(false);
  const [contactForm, setContactForm] = useState({ name: '', phone: '', message: '' });
  const [contactSent, setContactSent] = useState(false);

  if (!member) {
    const isPending = profileStatus === 'pending_hidden';
    const isSuspended = profileStatus === 'suspended';
    return (
      <div style={{ minHeight: '75vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '160px 20px 60px', background: '#f8fafc' }}>
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '22px', padding: '40px 28px', textAlign: 'center', maxWidth: '480px', boxShadow: '0 10px 30px rgba(15, 23, 42, 0.06)' }}>
          <div style={{ width: '56px', height: '56px', margin: '0 auto 14px', borderRadius: '50%', background: isSuspended ? '#fee2e2' : isPending ? '#fef3c7' : '#e0f2fe', color: isSuspended ? '#dc2626' : isPending ? '#b45309' : '#005696', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <ShieldCheck size={28} />
          </div>
          <h2 style={{ fontSize: '1.4rem', fontWeight: '800', color: '#0b1f44', marginBottom: '10px' }}>
            {isSuspended
              ? 'Member Account Suspended'
              : isPending
              ? 'Profile Awaiting Chapter Admin Approval'
              : 'Member Profile Not Found'}
          </h2>
          <p style={{ color: '#64748b', fontSize: '0.92rem', marginBottom: '24px', lineHeight: '1.6' }}>
            {isSuspended
              ? 'This chapter member profile has been suspended by Chapter Administration and is currently unavailable.'
              : isPending
              ? 'This Jaycee member has signed up and is preparing their dedicated website. It will go live at this URL once approved by the Chapter Admin / President.'
              : 'The member website link may have expired or belongs to another chapter roster.'}
          </p>
          <button onClick={onBackToMembers} className="btn btn-primary" style={{ borderRadius: '999px' }}>
            View Approved Chapter Members
          </button>
        </div>
      </div>
    );
  }

  const matchedBiz = findMatchingBusiness(member);
  const allProducts = resolveMemberProducts(member);
  const featuredProducts = allProducts.filter((p) => p.featured).slice(0, 4);
  const displayProducts = featuredProducts.length > 0 ? featuredProducts : allProducts.slice(0, 4);

  const profileUrl = `${window.location.origin}/#profile/${encodeURIComponent(member.id)}`;
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(profileUrl)}&color=005696&bgcolor=ffffff&qzone=1`;
  const coverImage = member.businessBanner || matchedBiz?.coverImage || '/tirupati-hero.jpg';
  const whatsappNum = member.whatsapp || (member.phone ? member.phone.replace(/[^0-9]/g, '') : '917997991101');

  const journey = member.jciJourney || {
    memberSince: '2026',
    bio: `${member.fullName} is a verified member of ${member.chapter || 'JCI Tirupati Innovations'} in Zone XXVI (26).`,
    milestones: [
      { year: '2026', role: member.designation || 'Active Member', highlight: 'Active participant in JCI Zone XXVI (26) initiatives & B2B networking' }
    ],
    awards: ['Verified Jaycee Member']
  };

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
TEL;TYPE=CELL,VOICE:${member.phone || '+91 7997991101'}
EMAIL;TYPE=PREF,INTERNET:${member.email || 'connect@jcitirupatiinnovations.org'}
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

  const scrollToLocalSection = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleProductEnquirySubmit = async (e) => {
    e.preventDefault();
    await DatabaseService.submitIncomingLead({
      targetMember: member,
      title: enquiryModalProduct?.name
        ? `Product Enquiry: ${enquiryModalProduct.name}`
        : `Product Enquiry for ${member.businessName || member.fullName}`,
      clientName: enquiryForm.name,
      clientPhone: enquiryForm.phone,
      source: 'Member Storefront Product Modal',
      temperature: 'Quote / Proposal Requested',
      notes: enquiryForm.message
    });
    setEnquirySent(true);
  };

  const handleGeneralContactSubmit = async (e) => {
    e.preventDefault();
    await DatabaseService.submitIncomingLead({
      targetMember: member,
      title: `Storefront Enquiry — ${member.businessName || member.fullName}`,
      clientName: contactForm.name,
      clientPhone: contactForm.phone,
      source: 'Member Storefront Contact Form',
      temperature: 'Warm — Website Enquiry',
      notes: contactForm.message
    });
    setContactSent(true);
  };

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', paddingBottom: '80px' }}>
      {/* =====================================================================
          1. DEDICATED MEMBER MINI-WEBSITE HERO BANNER
         ===================================================================== */}
      <section
        style={{
          position: 'relative',
          backgroundColor: '#06122c',
          color: '#ffffff',
          padding: '150px 0 96px',
          overflow: 'hidden'
        }}
      >
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: `url('${coverImage}')`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            opacity: 0.3
          }}
        />
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(110deg, rgba(5, 14, 38, 0.96) 0%, rgba(8, 28, 68, 0.88) 58%, rgba(6, 17, 42, 0.78) 100%)'
          }}
        />

        <div className="container" style={{ position: 'relative', zIndex: 2 }}>
          {/* Breadcrumb & Share Controls */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '26px' }}>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button
                onClick={onBackToMembers}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: 'rgba(255, 255, 255, 0.12)',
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
                <span>Our Members</span>
              </button>

              <button
                onClick={onBackHome}
                style={{
                  background: 'transparent',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  color: '#cbd5e1',
                  padding: '8px 14px',
                  borderRadius: '999px',
                  fontSize: '0.8rem',
                  fontWeight: '600',
                  cursor: 'pointer'
                }}
              >
                Chapter Home
              </button>
            </div>

            <button
              onClick={handleCopyLink}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                background: 'rgba(255, 255, 255, 0.14)',
                border: '1px solid rgba(255, 255, 255, 0.26)',
                color: '#ffffff',
                padding: '8px 16px',
                borderRadius: '999px',
                fontSize: '0.8rem',
                fontWeight: '700',
                cursor: 'pointer'
              }}
            >
              {copiedUrl ? <Check size={14} color="#4ade80" /> : <Share2 size={14} />}
              <span>{copiedUrl ? 'Website URL Copied!' : 'Share Member Website'}</span>
            </button>
          </div>

          {/* Main Storefront Header Grid */}
          <div className="responsive-split-wide" style={{ alignItems: 'center' }}>
            {/* Left: Business & Founder Identity */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '12px' }}>
                <span
                  style={{
                    background: 'rgba(245, 158, 11, 0.22)',
                    border: '1px solid rgba(251, 191, 36, 0.5)',
                    color: '#fef3c7',
                    padding: '4px 12px',
                    borderRadius: '999px',
                    fontSize: '0.72rem',
                    fontWeight: '800',
                    textTransform: 'uppercase'
                  }}
                >
                  {member.roleTitle || 'Verified Jaycee Member'}
                </span>
                <span
                  style={{
                    background: 'rgba(56, 189, 248, 0.18)',
                    border: '1px solid rgba(56, 189, 248, 0.38)',
                    color: '#bae6fd',
                    padding: '4px 10px',
                    borderRadius: '999px',
                    fontSize: '0.72rem',
                    fontWeight: '700'
                  }}
                >
                  {member.businessCategory || 'Enterprise Showcase'}
                </span>
              </div>

              {member.businessLogo && (
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: '#ffffff',
                    padding: '8px 14px',
                    borderRadius: '14px',
                    marginBottom: '14px',
                    boxShadow: '0 8px 24px rgba(4, 10, 23, 0.35)',
                    maxWidth: '220px'
                  }}
                >
                  <img
                    src={member.businessLogo}
                    alt={`${member.businessName || member.fullName} logo`}
                    style={{ width: 'auto', height: 'auto', maxWidth: '190px', maxHeight: '56px', objectFit: 'contain' }}
                  />
                </div>
              )}

              <h1 style={{ fontSize: 'clamp(2rem, 4vw, 3rem)', fontWeight: '900', color: '#ffffff', marginBottom: '8px', lineHeight: '1.12' }}>
                {member.businessName || `${member.fullName} Enterprise`}
              </h1>

              <p style={{ fontSize: '1.05rem', color: '#e2e8f0', lineHeight: '1.6', marginBottom: '20px', maxWidth: '620px' }}>
                {member.businessTagline || matchedBiz?.description || 'Trusted member enterprise serving Tirupati and JCI Zone XXVI (26).'}
              </p>

              {/* Founder Pill */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '24px' }}>
                <img
                  src={member.avatar}
                  alt={member.fullName}
                  style={{ width: '58px', height: '58px', borderRadius: '16px', objectFit: 'cover', border: '2px solid #f59e0b' }}
                />
                <div>
                  <div style={{ fontSize: '1rem', fontWeight: '800', color: '#ffffff' }}>{member.fullName}</div>
                  <div style={{ fontSize: '0.82rem', fontWeight: '700', color: '#38bdf8' }}>
                    {member.designation} • {member.chapter || 'JCI Tirupati Innovations'}
                  </div>
                  <div style={{ fontSize: '0.74rem', color: '#94a3b8' }}>
                    Member Since {journey.memberSince} • Zone XXVI (26) • ID: {member.membershipId}
                  </div>
                </div>
              </div>

              {/* Hero CTAs */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                <button
                  onClick={() => onOpenAllProducts(member)}
                  className="btn btn-gold"
                  style={{ borderRadius: '999px', padding: '12px 24px', fontWeight: '800' }}
                >
                  <Briefcase size={16} />
                  <span>Explore All Products ({allProducts.length})</span>
                  <ArrowRight size={15} />
                </button>

                <a
                  href={`https://wa.me/${whatsappNum}?text=${encodeURIComponent(`Hello ${member.fullName}, I visited your JCI Tirupati Innovations web page for ${member.businessName}.`)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-whatsapp"
                  style={{ borderRadius: '999px', padding: '12px 20px' }}
                >
                  <MessageCircle size={16} />
                  <span>WhatsApp Business</span>
                </a>

                <button
                  onClick={() => scrollToLocalSection('member-contact-desk')}
                  className="btn btn-outline-white"
                  style={{ borderRadius: '999px', padding: '12px 20px' }}
                >
                  <Send size={15} />
                  <span>Send Enquiry</span>
                </button>
              </div>

              {member.socialLinks && Object.values(member.socialLinks).some((v) => String(v || '').trim()) && (
                <div style={{ marginTop: '16px' }}>
                  <MemberSocialLinks links={member.socialLinks} size="sm" theme="dark" showLabels />
                </div>
              )}
            </div>

            {/* Right: Digital Visiting Card + QR Glass Box */}
            <div
              style={{
                background: 'rgba(255, 255, 255, 0.09)',
                backdropFilter: 'blur(22px)',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                borderRadius: '24px',
                padding: '22px',
                boxShadow: '0 24px 48px rgba(4, 10, 23, 0.5)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '16px' }}>
                <div style={{ background: '#ffffff', padding: '8px', borderRadius: '14px', flexShrink: 0 }}>
                  <img src={qrCodeUrl} alt="Digital Card QR" style={{ width: '92px', height: '92px', display: 'block' }} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '0.7rem', fontWeight: '800', color: '#fbbf24', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '4px' }}>
                    OFFICIAL DIGITAL CARD & SITE
                  </div>
                  <div style={{ fontSize: '0.86rem', fontWeight: '800', color: '#ffffff', marginBottom: '4px' }}>
                    Scan QR or Save Contact
                  </div>
                  <div style={{ fontSize: '0.72rem', color: '#cbd5e1', wordBreak: 'break-all' }}>
                    {profileUrl}
                  </div>
                </div>
              </div>

              <div className="responsive-grid-2" style={{ gap: '8px' }}>
                <button
                  onClick={handleDownloadVcf}
                  className="btn btn-gold btn-sm"
                  style={{ borderRadius: '10px', width: '100%' }}
                >
                  <Download size={14} />
                  <span>Save Contact (.vcf)</span>
                </button>
                {onOpenLogConnect && (
                  <button
                    onClick={() => onOpenLogConnect(matchedBiz)}
                    className="btn btn-primary btn-sm"
                    style={{ borderRadius: '10px', width: '100%' }}
                  >
                    <TrendingUp size={14} />
                    <span>Pass B2B Connect</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          2. MINI-WEBSITE SECTION NAVIGATION & QUICK CONTACTS
         ===================================================================== */}
      <div className="container" style={{ marginTop: '-44px', position: 'relative', zIndex: 5 }}>
        {profileStatus === 'pending_preview' && (
          <div style={{
            background: '#fffbeb',
            border: '1.5px solid #f59e0b',
            color: '#92400e',
            borderRadius: '16px',
            padding: '14px 20px',
            marginBottom: '16px',
            fontSize: '0.86rem',
            fontWeight: '700',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            boxShadow: '0 8px 20px rgba(245, 158, 11, 0.14)'
          }}>
            <ShieldCheck size={18} color="#d97706" style={{ flexShrink: 0 }} />
            <span>
              Draft Preview Mode — Your member website is pending Admin/Super Admin approval and is hidden from public visitors until approved.
            </span>
          </div>
        )}

        <div
          style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '20px',
            padding: '14px 22px',
            boxShadow: '0 14px 32px rgba(15, 23, 42, 0.08)',
            marginBottom: '36px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px'
          }}
        >
          {/* In-page single-site nav pills */}
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {[
              { label: 'About & JCI Journey', target: 'member-about-journey' },
              { label: `Featured Products (${displayProducts.length})`, target: 'member-featured-products' },
              { label: 'Contact & Inquiry', target: 'member-contact-desk' }
            ].map((nav) => (
              <button
                key={nav.target}
                onClick={() => scrollToLocalSection(nav.target)}
                style={{
                  background: '#f1f5f9',
                  color: '#0f172a',
                  padding: '8px 14px',
                  borderRadius: '999px',
                  fontSize: '0.8rem',
                  fontWeight: '700',
                  border: '1px solid #e2e8f0'
                }}
              >
                {nav.label}
              </button>
            ))}
            <button
              onClick={() => onOpenAllProducts(member)}
              style={{
                background: '#e0f2fe',
                color: '#005696',
                padding: '8px 14px',
                borderRadius: '999px',
                fontSize: '0.8rem',
                fontWeight: '800',
                border: '1px solid #bae6fd'
              }}
            >
              All Products ({allProducts.length}) →
            </button>
          </div>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            {member.phone && (
              <a href={`tel:${member.phone}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '0.84rem', fontWeight: '700', color: '#005696' }}>
                <Phone size={14} /> {member.phone}
              </a>
            )}
            {member.website && (
              <a href={member.website} target="_blank" rel="noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '0.84rem', fontWeight: '700', color: '#0284c7' }}>
                <Globe size={14} /> Website
              </a>
            )}
          </div>
        </div>

        {/* ===================================================================
            3. FEATURED PRODUCTS & SERVICES SECTION (WITH LINK TO ALL PRODUCTS PAGE)
           =================================================================== */}
        <section id="member-featured-products" data-nav-anchor style={{ marginBottom: '48px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '16px', marginBottom: '22px' }}>
            <div>
              <div className="badge-tag" style={{ marginBottom: '8px' }}>
                <Briefcase size={13} />
                <span>Featured Products & Services</span>
              </div>
              <h2 style={{ fontSize: '1.75rem', fontWeight: '900', color: '#0b1f44', margin: 0 }}>
                Signature Offerings by {member.businessName || member.fullName}
              </h2>
            </div>

            <button
              onClick={() => onOpenAllProducts(member)}
              className="btn btn-primary"
              style={{ borderRadius: '999px', padding: '11px 22px' }}
            >
              <span>View All Products & Services ({allProducts.length})</span>
              <ArrowRight size={16} />
            </button>
          </div>

          {displayProducts.length > 0 ? (
            <div className="grid-3">
              {displayProducts.map((prod) => (
                <ProductOfferingCard
                  key={prod.slug}
                  product={prod}
                  whatsappNum={whatsappNum}
                  onOpenDetail={(p) => onOpenProductDetail(member, p)}
                  onEnquire={(p) => {
                    setEnquiryModalProduct(p);
                    setEnquirySent(false);
                    setEnquiryForm({ name: '', phone: '', message: `I would like an inquiry / quote for "${p.name}".` });
                  }}
                />
              ))}
            </div>
          ) : (
            <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '18px', padding: '28px', color: '#64748b' }}>
              No offerings listed yet. Use the inquiry form below to contact {member.fullName} directly.
            </div>
          )}
        </section>

        {/* ===================================================================
            4. ABOUT ENTERPRISE & JCI JOURNEY SECTION
           =================================================================== */}
        <section id="member-about-journey" data-nav-anchor className="responsive-split-wide" style={{ marginBottom: '48px' }}>
          {/* JCI Journey Card */}
          <div
            style={{
              background: '#ffffff',
              borderRadius: '22px',
              border: '1px solid #e2e8f0',
              padding: '28px',
              boxShadow: '0 4px 20px rgba(15, 23, 42, 0.04)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
              <div style={{ width: '42px', height: '42px', borderRadius: '12px', background: '#e0f2fe', color: '#005696', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Award size={20} />
              </div>
              <div>
                <div style={{ fontSize: '0.72rem', fontWeight: '800', color: '#0284c7', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  JCI ZONE XXVI (26) LEADERSHIP TIMELINE
                </div>
                <h2 style={{ fontSize: '1.35rem', fontWeight: '800', color: '#0b1f44', margin: 0 }}>
                  {member.fullName}’s JCI Journey
                </h2>
              </div>
            </div>

            <p style={{ fontSize: '0.92rem', color: '#475569', lineHeight: '1.65', marginBottom: '20px' }}>
              {journey.bio}
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '15px', marginBottom: '22px' }}>
              {(journey.milestones || []).map((item, idx) => (
                <div key={idx} style={{ paddingLeft: '16px', borderLeft: idx === 0 ? '3px solid #f59e0b' : '2px solid #cbd5e1' }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: '800', color: idx === 0 ? '#b45309' : '#0284c7', textTransform: 'uppercase' }}>
                    {item.year}
                  </div>
                  <div style={{ fontSize: '0.96rem', fontWeight: '800', color: '#0f172a', marginBottom: '2px' }}>
                    {item.role}
                  </div>
                  <div style={{ fontSize: '0.83rem', color: '#64748b', lineHeight: '1.45' }}>
                    {item.highlight}
                  </div>
                </div>
              ))}
            </div>

            {Array.isArray(journey.awards) && journey.awards.length > 0 && (
              <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '14px', padding: '16px' }}>
                <div style={{ fontSize: '0.74rem', fontWeight: '800', color: '#b45309', textTransform: 'uppercase', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Sparkles size={14} />
                  <span>Honors & Recognitions</span>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {journey.awards.map((award, i) => (
                    <span key={i} style={{ background: '#ffffff', border: '1px solid #fcd34d', color: '#92400e', padding: '4px 10px', borderRadius: '999px', fontSize: '0.75rem', fontWeight: '700' }}>
                      ★ {award}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right: About Enterprise + Member Privilege Offer */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div style={{ background: '#ffffff', borderRadius: '22px', border: '1px solid #e2e8f0', padding: '28px' }}>
              <div className="badge-tag badge-green" style={{ marginBottom: '10px' }}>
                <ShieldCheck size={13} />
                <span>Verified Jaycee Enterprise</span>
              </div>
              <h3 style={{ fontSize: '1.35rem', fontWeight: '800', color: '#0b1f44', marginBottom: '10px' }}>
                About {member.businessName}
              </h3>
              <p style={{ fontSize: '0.92rem', color: '#475569', lineHeight: '1.65', marginBottom: '16px' }}>
                {matchedBiz?.description || member.businessTagline || `${member.businessName} delivers high-trust products and professional services across Tirupati and Andhra Pradesh.`}
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.85rem', color: '#334155' }}>
                {member.businessAddress && (
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                    <MapPin size={16} color="#005696" style={{ marginTop: '2px', flexShrink: 0 }} />
                    <span>{member.businessAddress}</span>
                  </div>
                )}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Calendar size={15} color="#005696" />
                  <span>Chapter Affiliation: {member.chapter || 'JCI Tirupati Innovations'} (Zone XXVI)</span>
                </div>
                {member.bloodGroup && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Heart size={15} color="#f43f5e" />
                    <span>Emergency Blood Group: <strong>{member.bloodGroup}</strong></span>
                  </div>
                )}
              </div>
            </div>

            {member.memberDiscount && (
              <div style={{ background: 'linear-gradient(135deg, #0b1f44 0%, #005696 100%)', color: '#ffffff', borderRadius: '22px', padding: '24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                  <BadgePercent size={22} color="#fbbf24" />
                  <span style={{ fontSize: '0.76rem', fontWeight: '800', color: '#fbbf24', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                    Exclusive Jaycee Privilege
                  </span>
                </div>
                <p style={{ fontSize: '1.05rem', fontWeight: '800', color: '#ffffff', margin: '0 0 14px 0', lineHeight: '1.45' }}>
                  {member.memberDiscount}
                </p>
                <button
                  onClick={() => onOpenAllProducts(member)}
                  className="btn btn-gold btn-sm"
                  style={{ borderRadius: '999px' }}
                >
                  <span>Browse Eligible Products</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            )}
          </div>
        </section>

        {/* ===================================================================
            5. CONTACT & DIRECT ENQUIRY SECTION (MINI-SITE FOOTER SECTION)
           =================================================================== */}
        <section
          id="member-contact-desk"
          data-nav-anchor
          style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '24px',
            padding: '32px',
            boxShadow: '0 8px 30px rgba(15, 23, 42, 0.05)'
          }}
        >
          <div className="responsive-split-wide" style={{ alignItems: 'center' }}>
            <div>
              <div className="badge-tag" style={{ marginBottom: '8px' }}>
                <Mail size={13} />
                <span>Direct Business Contact</span>
              </div>
              <h2 style={{ fontSize: '1.55rem', fontWeight: '900', color: '#0b1f44', marginBottom: '10px' }}>
                Connect with {member.fullName}
              </h2>
              <p style={{ fontSize: '0.92rem', color: '#64748b', lineHeight: '1.6', marginBottom: '18px' }}>
                Have a business requirement, quotation request, or Jaycee B2B referral for <strong>{member.businessName}</strong>? Reach out directly below.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.9rem' }}>
                {member.phone && (
                  <a href={`tel:${member.phone}`} style={{ color: '#005696', fontWeight: '700', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                    <Phone size={16} /> {member.phone}
                  </a>
                )}
                {member.email && (
                  <a href={`mailto:${member.email}`} style={{ color: '#005696', fontWeight: '700', display: 'inline-flex', alignItems: 'center', gap: '8px', wordBreak: 'break-word' }}>
                    <Mail size={16} /> {member.email}
                  </a>
                )}
              </div>

              {member.socialLinks && Object.values(member.socialLinks).some((v) => String(v || '').trim()) && (
                <div style={{ marginTop: '16px' }}>
                  <div style={{ fontSize: '0.72rem', fontWeight: '800', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>
                    Social Media &amp; Official Profiles
                  </div>
                  <MemberSocialLinks links={member.socialLinks} size="md" theme="light" showLabels />
                </div>
              )}
            </div>

            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '18px', padding: '22px' }}>
              {contactSent ? (
                <div style={{ textAlign: 'center', padding: '16px 0' }}>
                  <CheckCircle2 size={38} color="#10b981" style={{ marginBottom: '10px' }} />
                  <h4 style={{ fontSize: '1.15rem', fontWeight: '800', color: '#0b1f44', marginBottom: '6px' }}>
                    Enquiry Delivered to Member CRM
                  </h4>
                  <p style={{ fontSize: '0.84rem', color: '#64748b', marginBottom: '14px' }}>
                    Your message has been logged in {member.fullName}&apos;s CRM &amp; Email alert desk.
                  </p>
                  <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', flexWrap: 'wrap' }}>
                    {member.phone && (
                      <a href={`tel:${member.phone}`} className="btn btn-primary btn-sm">
                        <Phone size={14} /> Call Now
                      </a>
                    )}
                    <button onClick={() => setContactSent(false)} className="btn btn-outline btn-sm">
                      New Message
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleGeneralContactSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div className="responsive-grid-2">
                    <input
                      type="text"
                      required
                      placeholder="Your Name *"
                      value={contactForm.name}
                      onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                      style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.86rem' }}
                    />
                    <input
                      type="text"
                      required
                      placeholder="Phone / WhatsApp *"
                      value={contactForm.phone}
                      onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                      style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.86rem' }}
                    />
                  </div>
                  <textarea
                    rows={3}
                    required
                    placeholder={`Message for ${member.businessName}...`}
                    value={contactForm.message}
                    onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.86rem' }}
                  />
                  <button type="submit" className="btn btn-primary" style={{ borderRadius: '10px' }}>
                    <Send size={15} />
                    <span>Send Direct Enquiry</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Product Enquiry Quick Modal */}
      {enquiryModalProduct && (
        <div className="modal-overlay" onClick={() => setEnquiryModalProduct(null)}>
          <div className="modal-container" style={{ maxWidth: '460px', padding: '28px' }} onClick={(e) => e.stopPropagation()}>
            <button className="modal-close-btn" onClick={() => setEnquiryModalProduct(null)}>
              <X size={18} />
            </button>
            {enquirySent ? (
              <div style={{ textAlign: 'center', padding: '16px 0' }}>
                <CheckCircle2 size={42} color="#10b981" style={{ marginBottom: '10px' }} />
                <h3 style={{ fontSize: '1.25rem', fontWeight: '800', color: '#0b1f44', marginBottom: '8px' }}>
                  Enquiry Delivered!
                </h3>
                <p style={{ fontSize: '0.86rem', color: '#64748b', marginBottom: '16px' }}>
                  <strong>{member.fullName}</strong> has been notified in their CRM &amp; Email inbox.
                </p>
                {member.phone && (
                  <a href={`tel:${member.phone}`} className="btn btn-primary" style={{ width: '100%' }}>
                    <Phone size={16} />
                    <span>Call {member.phone}</span>
                  </a>
                )}
              </div>
            ) : (
              <>
                <div className="badge-tag badge-gold" style={{ marginBottom: '8px' }}>Product / Service Enquiry</div>
                <h3 style={{ fontSize: '1.2rem', fontWeight: '800', color: '#0b1f44', marginBottom: '4px' }}>
                  {enquiryModalProduct.name}
                </h3>
                <p style={{ fontSize: '0.82rem', color: '#64748b', marginBottom: '16px' }}>
                  Request pricing, timelines, or a custom proposal from {member.businessName}.
                </p>
                <form onSubmit={handleProductEnquirySubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <input
                    type="text"
                    required
                    placeholder="Your Full Name *"
                    value={enquiryForm.name}
                    onChange={(e) => setEnquiryForm({ ...enquiryForm, name: e.target.value })}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.86rem' }}
                  />
                  <input
                    type="text"
                    required
                    placeholder="Your Phone / WhatsApp *"
                    value={enquiryForm.phone}
                    onChange={(e) => setEnquiryForm({ ...enquiryForm, phone: e.target.value })}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.86rem' }}
                  />
                  <textarea
                    rows={3}
                    required
                    value={enquiryForm.message}
                    onChange={(e) => setEnquiryForm({ ...enquiryForm, message: e.target.value })}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.86rem' }}
                  />
                  <button type="submit" className="btn btn-gold" style={{ width: '100%' }}>
                    <Send size={15} />
                    <span>Submit Enquiry</span>
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
