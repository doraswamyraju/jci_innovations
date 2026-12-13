import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  MessageCircle,
  Phone,
  Share2,
  Check,
  ShieldCheck,
  Tag,
  Send,
  Building2
} from 'lucide-react';
import { resolveMemberProducts } from '../utils/memberData';
import ProductOfferingCard from './ProductOfferingCard';
import { DatabaseService } from '../services/databaseService';

export default function MemberProductDetailPage({
  member,
  product,
  onBackToProfile,
  onBackToAllProducts,
  onOpenProductDetail
}) {
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [quoteForm, setQuoteForm] = useState({
    name: '',
    phone: '',
    notes: product ? `Hi, I would like more details / a quote for "${product.name}".` : ''
  });
  const [quoteSubmitted, setQuoteSubmitted] = useState(false);

  if (!member || !product) {
    return (
      <div style={{ minHeight: '70vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '160px 20px', background: '#f8fafc' }}>
        <div style={{ background: '#ffffff', padding: '36px', borderRadius: '20px', border: '1px solid #e2e8f0', textAlign: 'center', maxWidth: '460px' }}>
          <h2 style={{ fontSize: '1.35rem', fontWeight: '800', color: '#0b1f44', marginBottom: '10px' }}>
            Product / Service Not Found
          </h2>
          <p style={{ fontSize: '0.9rem', color: '#64748b', marginBottom: '20px' }}>
            This offering may have been updated or removed by the member.
          </p>
          {member && (
            <button onClick={() => onBackToAllProducts(member)} className="btn btn-primary">
              Browse All Offerings
            </button>
          )}
        </div>
      </div>
    );
  }

  const allProducts = resolveMemberProducts(member);
  const relatedProducts = allProducts.filter((p) => p.slug !== product.slug).slice(0, 3);
  const isPriceMode = product.displayMode === 'PRICE' && product.price;
  const whatsappNum = member.whatsapp || (member.phone ? member.phone.replace(/[^0-9]/g, '') : '917997991101');
  const shareUrl = `${window.location.origin}/#profile/${encodeURIComponent(member.id)}/products/${encodeURIComponent(product.slug)}`;

  const handleCopyShare = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2500);
  };

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', paddingBottom: '80px' }}>
      {/* Top Dark Header Bar & Breadcrumb */}
      <section
        style={{
          background: 'radial-gradient(ellipse at top, #0f2b5c 0%, #08162f 60%, #040a17 100%)',
          color: '#ffffff',
          padding: '148px 0 54px'
        }}
      >
        <div className="container">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '20px' }}>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button
                onClick={() => onBackToAllProducts(member)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: 'rgba(255, 255, 255, 0.12)',
                  border: '1px solid rgba(255, 255, 255, 0.24)',
                  color: '#e0f2fe',
                  padding: '7px 14px',
                  borderRadius: '999px',
                  fontSize: '0.8rem',
                  fontWeight: '700',
                  cursor: 'pointer'
                }}
              >
                <ArrowLeft size={14} />
                <span>All Products ({allProducts.length})</span>
              </button>

              <button
                onClick={() => onBackToProfile(member)}
                style={{
                  background: 'transparent',
                  border: '1px solid rgba(255, 255, 255, 0.18)',
                  color: '#cbd5e1',
                  padding: '7px 14px',
                  borderRadius: '999px',
                  fontSize: '0.8rem',
                  fontWeight: '600',
                  cursor: 'pointer'
                }}
              >
                {member.businessName} Home
              </button>
            </div>

            <button
              onClick={handleCopyShare}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                background: 'rgba(255, 255, 255, 0.14)',
                border: '1px solid rgba(255, 255, 255, 0.25)',
                color: '#ffffff',
                padding: '7px 14px',
                borderRadius: '999px',
                fontSize: '0.78rem',
                fontWeight: '700',
                cursor: 'pointer'
              }}
            >
              {copiedUrl ? <Check size={14} color="#4ade80" /> : <Share2 size={14} />}
              <span>{copiedUrl ? 'Product Link Copied!' : 'Share Product Page'}</span>
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
            <span style={{ background: 'rgba(56, 189, 248, 0.2)', border: '1px solid rgba(56, 189, 248, 0.4)', color: '#bae6fd', padding: '4px 12px', borderRadius: '999px', fontSize: '0.72rem', fontWeight: '800' }}>
              {product.category}
            </span>
            <span style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
              Offered by <strong style={{ color: '#ffffff' }}>{member.businessName}</strong>
            </span>
          </div>

          <h1 style={{ fontSize: 'clamp(1.85rem, 3.8vw, 2.75rem)', fontWeight: '900', color: '#ffffff', margin: 0, lineHeight: '1.15' }}>
            {product.name}
          </h1>
        </div>
      </section>

      {/* Main Detail 2-Column Content */}
      <div className="container" style={{ marginTop: '36px' }}>
        <div className="responsive-split-wide" style={{ marginBottom: '54px' }}>
          {/* LEFT: Visual Showcase + Specifications & Highlights */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div style={{ background: '#ffffff', borderRadius: '22px', overflow: 'hidden', border: '1px solid #e2e8f0', boxShadow: '0 8px 28px rgba(15, 23, 42, 0.05)' }}>
              <img
                src={product.image}
                alt={product.name}
                style={{ width: '100%', maxHeight: '420px', objectFit: 'cover', display: 'block' }}
              />
            </div>

            <div style={{ background: '#ffffff', borderRadius: '22px', border: '1px solid #e2e8f0', padding: '28px' }}>
              <h2 style={{ fontSize: '1.3rem', fontWeight: '800', color: '#0b1f44', marginBottom: '12px' }}>
                Overview & Deliverables
              </h2>
              <p style={{ fontSize: '0.96rem', color: '#475569', lineHeight: '1.7', marginBottom: '20px' }}>
                {product.fullDesc}
              </p>

              <h3 style={{ fontSize: '0.92rem', fontWeight: '800', color: '#005696', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '12px' }}>
                Key Highlights
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {(product.highlights || []).map((hl, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.9rem', color: '#334155', fontWeight: '600' }}>
                    <CheckCircle2 size={17} color="#10b981" style={{ flexShrink: 0 }} />
                    <span>{hl}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT: Pricing OR Enquiry Action Card + Seller Card */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div
              style={{
                background: '#ffffff',
                borderRadius: '22px',
                border: isPriceMode ? '1.5px solid #bae6fd' : '1.5px solid #fcd34d',
                padding: '28px',
                boxShadow: '0 14px 32px rgba(15, 23, 42, 0.06)'
              }}
            >
              {isPriceMode ? (
                <>
                  <div style={{ fontSize: '0.74rem', fontWeight: '800', color: '#0284c7', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '6px' }}>
                    INDICATIVE OFFERING PRICE
                  </div>
                  <div style={{ fontSize: '2rem', fontWeight: '900', color: '#0b1f44', marginBottom: '14px' }}>
                    {product.price}
                  </div>
                  {member.memberDiscount && (
                    <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '10px', padding: '10px 12px', fontSize: '0.8rem', fontWeight: '700', color: '#005696', marginBottom: '18px' }}>
                      ★ Jaycee Privilege: {member.memberDiscount}
                    </div>
                  )}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <a
                      href={`https://wa.me/${whatsappNum}?text=${encodeURIComponent(`Hi ${member.fullName}, I want to proceed with "${product.name}" (${product.price}) listed on ${member.businessName}.`)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-whatsapp"
                      style={{ width: '100%', borderRadius: '12px' }}
                    >
                      <MessageCircle size={17} />
                      <span>Book / Chat on WhatsApp</span>
                    </a>
                    {member.phone && (
                      <a href={`tel:${member.phone}`} className="btn btn-primary" style={{ width: '100%', borderRadius: '12px' }}>
                        <Phone size={16} />
                        <span>Call {member.phone}</span>
                      </a>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#fef3c7', color: '#92400e', padding: '4px 12px', borderRadius: '999px', fontSize: '0.72rem', fontWeight: '800', marginBottom: '10px' }}>
                    <Tag size={13} />
                    <span>CUSTOM QUOTATION & ENQUIRY</span>
                  </div>
                  <h3 style={{ fontSize: '1.3rem', fontWeight: '800', color: '#0b1f44', marginBottom: '8px' }}>
                    Request Proposal / Enquiry
                  </h3>
                  <p style={{ fontSize: '0.85rem', color: '#64748b', marginBottom: '16px', lineHeight: '1.5' }}>
                    Pricing is customized to your exact scope. Submit your details below for a fast estimate from {member.fullName}.
                  </p>

                  {quoteSubmitted ? (
                    <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '14px', padding: '18px', textAlign: 'center' }}>
                      <CheckCircle2 size={32} color="#10b981" style={{ marginBottom: '8px' }} />
                      <div style={{ fontWeight: '800', color: '#065f46', marginBottom: '6px' }}>Proposal Request Delivered!</div>
                      <div style={{ fontSize: '0.8rem', color: '#047857', marginBottom: '12px' }}>
                        Saved straight into {member.fullName}&apos;s CRM &amp; Email alert desk.
                      </div>
                      {member.phone && (
                        <a href={`tel:${member.phone}`} className="btn btn-primary btn-sm" style={{ width: '100%' }}>
                          <Phone size={15} />
                          <span>Call {member.phone}</span>
                        </a>
                      )}
                    </div>
                  ) : (
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        await DatabaseService.submitIncomingLead({
                          targetMember: member,
                          title: `Proposal Request: ${product.name}`,
                          clientName: quoteForm.name,
                          clientPhone: quoteForm.phone,
                          source: 'Product Detail Page',
                          temperature: 'Quote / Proposal Requested',
                          notes: quoteForm.notes
                        });
                        setQuoteSubmitted(true);
                      }}
                      style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}
                    >
                      <input
                        type="text"
                        required
                        placeholder="Your Full Name *"
                        value={quoteForm.name}
                        onChange={(e) => setQuoteForm({ ...quoteForm, name: e.target.value })}
                        style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.86rem' }}
                      />
                      <input
                        type="text"
                        required
                        placeholder="Your Phone / WhatsApp *"
                        value={quoteForm.phone}
                        onChange={(e) => setQuoteForm({ ...quoteForm, phone: e.target.value })}
                        style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.86rem' }}
                      />
                      <textarea
                        rows={3}
                        required
                        value={quoteForm.notes}
                        onChange={(e) => setQuoteForm({ ...quoteForm, notes: e.target.value })}
                        style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.86rem' }}
                      />
                      <button type="submit" className="btn btn-gold" style={{ width: '100%', borderRadius: '12px' }}>
                        <Send size={15} />
                        <span>Enquire Now</span>
                      </button>
                    </form>
                  )}
                </>
              )}
            </div>

            {/* Seller Summary Card */}
            <div style={{ background: '#ffffff', borderRadius: '20px', border: '1px solid #e2e8f0', padding: '22px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '14px' }}>
                <img src={member.avatar} alt={member.fullName} style={{ width: '52px', height: '52px', borderRadius: '14px', objectFit: 'cover', border: '2px solid #005696' }} />
                <div>
                  <div style={{ fontWeight: '800', fontSize: '0.96rem', color: '#0b1f44' }}>{member.fullName}</div>
                  <div style={{ fontSize: '0.78rem', fontWeight: '700', color: '#0284c7' }}>{member.businessName}</div>
                  <div style={{ fontSize: '0.72rem', color: '#64748b', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    <ShieldCheck size={12} color="#10b981" /> Verified JCI Zone XXVI Member
                  </div>
                </div>
              </div>
              <button
                onClick={() => onBackToProfile(member)}
                style={{
                  width: '100%',
                  background: '#f1f5f9',
                  border: '1px solid #cbd5e1',
                  color: '#0f172a',
                  padding: '9px 14px',
                  borderRadius: '10px',
                  fontSize: '0.8rem',
                  fontWeight: '700',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  cursor: 'pointer'
                }}
              >
                <Building2 size={14} />
                <span>Visit Member’s Full Website</span>
                <ArrowRight size={14} />
              </button>
            </div>
          </div>
        </div>

        {/* More Products / Services from this Member */}
        {relatedProducts.length > 0 && (
          <section>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '20px' }}>
              <h2 style={{ fontSize: '1.45rem', fontWeight: '900', color: '#0b1f44', margin: 0 }}>
                More Offerings from {member.businessName}
              </h2>
              <button onClick={() => onBackToAllProducts(member)} className="btn btn-outline btn-sm" style={{ borderRadius: '999px', borderWidth: '1.5px' }}>
                <span>View All ({allProducts.length})</span>
                <ArrowRight size={14} />
              </button>
            </div>
            <div className="grid-3">
              {relatedProducts.map((rel) => (
                <ProductOfferingCard
                  key={rel.slug}
                  product={rel}
                  whatsappNum={whatsappNum}
                  onOpenDetail={(p) => onOpenProductDetail(member, p)}
                />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
