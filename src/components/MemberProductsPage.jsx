import React, { useState, useMemo } from 'react';
import {
  ArrowLeft,
  Search,
  Briefcase,
  MessageCircle,
  Phone,
  CheckCircle2,
  Send,
  X
} from 'lucide-react';
import { resolveMemberProducts } from '../utils/memberData';
import ProductOfferingCard from './ProductOfferingCard';

export default function MemberProductsPage({
  member,
  onBackToProfile,
  onBackToMembers,
  onOpenProductDetail
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [enquiryProduct, setEnquiryProduct] = useState(null);
  const [enquiryForm, setEnquiryForm] = useState({ name: '', phone: '', message: '' });
  const [enquirySent, setEnquirySent] = useState(false);

  const allProducts = useMemo(() => resolveMemberProducts(member), [member]);

  const categories = useMemo(() => {
    const set = new Set(['All']);
    allProducts.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return Array.from(set);
  }, [allProducts]);

  const filteredProducts = useMemo(() => {
    return allProducts.filter((p) => {
      const matchesCat = selectedCategory === 'All' || p.category === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.desc.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [allProducts, selectedCategory, searchQuery]);

  if (!member) {
    return (
      <div style={{ minHeight: '70vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '160px 20px', background: '#f8fafc' }}>
        <div style={{ textAlign: 'center', background: '#fff', padding: '36px', borderRadius: '20px', border: '1px solid #e2e8f0' }}>
          <h2>Member Catalog Unavailable</h2>
          <button onClick={onBackToMembers} className="btn btn-primary" style={{ marginTop: '12px' }}>
            Back to Our Members
          </button>
        </div>
      </div>
    );
  }

  const whatsappNum = member.whatsapp || (member.phone ? member.phone.replace(/[^0-9]/g, '') : '917997991101');

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', paddingBottom: '80px' }}>
      {/* Hero Banner */}
      <section
        style={{
          background: 'radial-gradient(ellipse at top, #0f2b5c 0%, #08162f 60%, #040a17 100%)',
          color: '#ffffff',
          padding: '150px 0 60px'
        }}
      >
        <div className="container">
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '20px' }}>
            <button
              onClick={() => onBackToProfile(member)}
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
              <span>Back to {member.businessName || member.fullName}</span>
            </button>

            <button
              onClick={onBackToMembers}
              style={{
                background: 'transparent',
                border: '1px solid rgba(255, 255, 255, 0.18)',
                color: '#94a3b8',
                padding: '7px 14px',
                borderRadius: '999px',
                fontSize: '0.8rem',
                fontWeight: '600',
                cursor: 'pointer'
              }}
            >
              All Chapter Members
            </button>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '20px' }}>
            <div>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '7px',
                  background: 'rgba(56, 189, 248, 0.18)',
                  border: '1px solid rgba(56, 189, 248, 0.38)',
                  color: '#bae6fd',
                  padding: '4px 12px',
                  borderRadius: '999px',
                  fontSize: '0.74rem',
                  fontWeight: '800',
                  marginBottom: '12px'
                }}
              >
                <Briefcase size={13} />
                <span>COMPLETE CATALOG ({allProducts.length} ITEMS)</span>
              </div>

              <h1 style={{ fontSize: 'clamp(1.9rem, 3.8vw, 2.75rem)', fontWeight: '900', color: '#ffffff', marginBottom: '8px' }}>
                All Products & Services — {member.businessName}
              </h1>
              <p style={{ fontSize: '0.98rem', color: '#cbd5e1', margin: 0 }}>
                Curated offerings by <strong>{member.fullName}</strong> ({member.designation})
              </p>
            </div>

            {member.phone && (
              <a href={`tel:${member.phone}`} className="btn btn-gold" style={{ borderRadius: '999px' }}>
                <Phone size={16} />
                <span>Call {member.phone}</span>
              </a>
            )}
          </div>
        </div>
      </section>

      {/* Search & Category Filter */}
      <div className="container" style={{ marginTop: '-26px', position: 'relative', zIndex: 5, marginBottom: '36px' }}>
        <div
          style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '20px',
            padding: '16px 20px',
            boxShadow: '0 14px 32px rgba(15, 23, 42, 0.08)',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', background: '#f1f5f9', padding: '10px 14px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
            <Search size={18} color="#64748b" />
            <input
              type="text"
              placeholder={`Search products & services in ${member.businessName}...`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ width: '100%', border: 'none', background: 'transparent', outline: 'none', fontSize: '0.92rem' }}
            />
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                style={{
                  padding: '6px 14px',
                  borderRadius: '999px',
                  fontSize: '0.78rem',
                  fontWeight: '700',
                  background: selectedCategory === cat ? '#005696' : '#f8fafc',
                  color: selectedCategory === cat ? '#ffffff' : '#475569',
                  border: selectedCategory === cat ? '1px solid #005696' : '1px solid #e2e8f0',
                  cursor: 'pointer'
                }}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Catalog Grid */}
      <div className="container">
        {filteredProducts.length > 0 ? (
          <div className="grid-3">
            {filteredProducts.map((prod) => (
              <ProductOfferingCard
                key={prod.slug}
                product={prod}
                whatsappNum={whatsappNum}
                onOpenDetail={(p) => onOpenProductDetail(member, p)}
                onEnquire={(p) => {
                  setEnquiryProduct(p);
                  setEnquirySent(false);
                  setEnquiryForm({ name: '', phone: '', message: `Please share pricing & details for "${p.name}".` });
                }}
              />
            ))}
          </div>
        ) : (
          <div style={{ background: '#ffffff', borderRadius: '18px', padding: '40px', textAlign: 'center', border: '1px solid #e2e8f0', color: '#64748b' }}>
            No offerings match your filter.
          </div>
        )}
      </div>

      {/* Enquiry Modal */}
      {enquiryProduct && (
        <div className="modal-overlay" onClick={() => setEnquiryProduct(null)}>
          <div className="modal-container" style={{ maxWidth: '460px', padding: '28px' }} onClick={(e) => e.stopPropagation()}>
            <button className="modal-close-btn" onClick={() => setEnquiryProduct(null)}>
              <X size={18} />
            </button>
            {enquirySent ? (
              <div style={{ textAlign: 'center', padding: '16px 0' }}>
                <CheckCircle2 size={42} color="#10b981" style={{ marginBottom: '10px' }} />
                <h3 style={{ fontSize: '1.25rem', fontWeight: '800', color: '#0b1f44', marginBottom: '8px' }}>
                  Enquiry Prepared!
                </h3>
                <p style={{ fontSize: '0.86rem', color: '#64748b', marginBottom: '16px' }}>
                  Send directly via WhatsApp to <strong>{member.fullName}</strong>.
                </p>
                <a
                  href={`https://wa.me/${whatsappNum}?text=${encodeURIComponent(`Hi ${member.fullName}, I am ${enquiryForm.name} (${enquiryForm.phone}). Enquiry for "${enquiryProduct.name}": ${enquiryForm.message}`)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-whatsapp"
                  style={{ width: '100%' }}
                >
                  <MessageCircle size={16} />
                  <span>Open WhatsApp Chat</span>
                </a>
              </div>
            ) : (
              <>
                <div className="badge-tag badge-gold" style={{ marginBottom: '8px' }}>Request Quote / Enquiry</div>
                <h3 style={{ fontSize: '1.2rem', fontWeight: '800', color: '#0b1f44', marginBottom: '12px' }}>
                  {enquiryProduct.name}
                </h3>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setEnquirySent(true);
                  }}
                  style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
                >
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
