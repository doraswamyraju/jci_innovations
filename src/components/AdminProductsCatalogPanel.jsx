import React, { useMemo, useState } from 'react';
import {
  Package,
  Search,
  ExternalLink,
  Edit3,
  Trash2,
  PlusCircle,
  Star,
  User,
  Building2,
  Filter
} from 'lucide-react';
import { slugifyProductName, isMemberSuspended } from '../utils/memberData';

export default function AdminProductsCatalogPanel({
  members = [],
  onOpenAddForMember,
  onEditMemberProduct,
  onDeleteMemberProduct,
  onToggleFeaturedMemberProduct,
  onVisitUrl
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [memberFilter, setMemberFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [modeFilter, setModeFilter] = useState('ALL');

  const allItems = useMemo(() => {
    const rows = [];
    for (const member of members) {
      if (!member || member.role === 'super_admin') continue;
      const prods = Array.isArray(member.products) ? member.products : [];
      prods.forEach((prod, idx) => {
        if (!prod) return;
        const slug = prod.slug || slugifyProductName(prod.name, idx);
        const isEnquiryMode = prod.displayMode === 'ENQUIRY' || (!prod.displayMode && !prod.price);
        rows.push({
          key: `${member.id}-${idx}-${slug}`,
          member,
          product: prod,
          productIndex: idx,
          slug,
          category: prod.category || member.businessCategory || 'General',
          isEnquiryMode,
          featured: prod.featured !== false,
          suspended: isMemberSuspended(member)
        });
      });
    }
    return rows;
  }, [members]);

  const categories = useMemo(() => {
    const set = new Set(allItems.map((r) => r.category).filter(Boolean));
    return ['ALL', ...Array.from(set).sort()];
  }, [allItems]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allItems.filter((item) => {
      if (memberFilter !== 'ALL' && item.member.id !== memberFilter) return false;
      if (categoryFilter !== 'ALL' && item.category !== categoryFilter) return false;
      if (modeFilter === 'PRICE' && item.isEnquiryMode) return false;
      if (modeFilter === 'ENQUIRY' && !item.isEnquiryMode) return false;
      if (modeFilter === 'FEATURED' && !item.featured) return false;
      if (!q) return true;
      return (
        (item.product.name || '').toLowerCase().includes(q) ||
        (item.product.desc || '').toLowerCase().includes(q) ||
        (item.category || '').toLowerCase().includes(q) ||
        (item.member.fullName || '').toLowerCase().includes(q) ||
        (item.member.businessName || '').toLowerCase().includes(q) ||
        (item.member.chapter || '').toLowerCase().includes(q)
      );
    });
  }, [allItems, searchQuery, memberFilter, categoryFilter, modeFilter]);

  const membersWithProductsCount = useMemo(() => {
    return new Set(allItems.map((i) => i.member.id)).size;
  }, [allItems]);

  const activeMembers = useMemo(
    () => members.filter((m) => m && m.role !== 'super_admin' && !isMemberSuspended(m)),
    [members]
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {/* KPI Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '12px' }}>
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '16px' }}>
          <div style={{ fontSize: '0.7rem', fontWeight: '800', color: '#64748b', textTransform: 'uppercase' }}>
            Total Chapter Offerings
          </div>
          <div style={{ fontSize: '1.5rem', fontWeight: '900', color: '#005696', marginTop: '4px' }}>
            {allItems.length}
          </div>
          <div style={{ fontSize: '0.72rem', color: '#059669', fontWeight: '600' }}>
            Across {membersWithProductsCount} member{membersWithProductsCount === 1 ? '' : 's'}
          </div>
        </div>

        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '16px' }}>
          <div style={{ fontSize: '0.7rem', fontWeight: '800', color: '#64748b', textTransform: 'uppercase' }}>
            Price Listed
          </div>
          <div style={{ fontSize: '1.5rem', fontWeight: '900', color: '#059669', marginTop: '4px' }}>
            {allItems.filter((i) => !i.isEnquiryMode).length}
          </div>
          <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: '600' }}>
            Fixed / starting rates shown
          </div>
        </div>

        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '16px' }}>
          <div style={{ fontSize: '0.7rem', fontWeight: '800', color: '#64748b', textTransform: 'uppercase' }}>
            Enquiry CTA Only
          </div>
          <div style={{ fontSize: '1.5rem', fontWeight: '900', color: '#b45309', marginTop: '4px' }}>
            {allItems.filter((i) => i.isEnquiryMode).length}
          </div>
          <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: '600' }}>
            Custom quote lead capture
          </div>
        </div>

        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '16px' }}>
          <div style={{ fontSize: '0.7rem', fontWeight: '800', color: '#64748b', textTransform: 'uppercase' }}>
            Featured Offerings
          </div>
          <div style={{ fontSize: '1.5rem', fontWeight: '900', color: '#1d4ed8', marginTop: '4px' }}>
            {allItems.filter((i) => i.featured).length}
          </div>
          <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: '600' }}>
            Highlighted on member profiles
          </div>
        </div>
      </div>

      {/* Filter & Admin Add Toolbar */}
      <div
        style={{
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '16px',
          padding: '16px 18px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Filter size={16} color="#005696" />
            <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: '800', color: '#0b1f44' }}>
              All Member Products &amp; Services ({filteredItems.length})
            </h3>
          </div>

          {onOpenAddForMember && activeMembers.length > 0 && (
            <button
              type="button"
              onClick={() => onOpenAddForMember(memberFilter !== 'ALL' ? memberFilter : activeMembers[0].id)}
              style={{
                background: '#005696',
                color: '#ffffff',
                border: 'none',
                padding: '8px 14px',
                borderRadius: '8px',
                fontSize: '0.8rem',
                fontWeight: '700',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <PlusCircle size={15} />
              <span>Add Product for Any Member</span>
            </button>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px' }}>
          <div style={{ position: 'relative' }}>
            <Search size={15} color="#94a3b8" style={{ position: 'absolute', left: '11px', top: '10px' }} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search product, member, business..."
              style={{
                width: '100%',
                padding: '8px 10px 8px 34px',
                border: '1px solid #cbd5e1',
                borderRadius: '8px',
                fontSize: '0.82rem'
              }}
            />
          </div>

          <select
            value={memberFilter}
            onChange={(e) => setMemberFilter(e.target.value)}
            style={{ padding: '8px 10px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.82rem', background: '#ffffff' }}
          >
            <option value="ALL">All Members ({members.filter((m) => m.role !== 'super_admin').length})</option>
            {members
              .filter((m) => m && m.role !== 'super_admin')
              .map((m) => (
                <option key={m.id} value={m.id}>
                  {m.fullName} ({Array.isArray(m.products) ? m.products.length : 0})
                </option>
              ))}
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            style={{ padding: '8px 10px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.82rem', background: '#ffffff' }}
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'ALL' ? 'All Categories' : cat}
              </option>
            ))}
          </select>

          <select
            value={modeFilter}
            onChange={(e) => setModeFilter(e.target.value)}
            style={{ padding: '8px 10px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.82rem', background: '#ffffff' }}
          >
            <option value="ALL">All Pricing Modes</option>
            <option value="PRICE">Showing Price</option>
            <option value="ENQUIRY">Enquiry CTA Only</option>
            <option value="FEATURED">Featured Only</option>
          </select>
        </div>
      </div>

      {/* Offerings Grid */}
      {filteredItems.length === 0 ? (
        <div
          style={{
            background: '#ffffff',
            border: '1px dashed #cbd5e1',
            borderRadius: '16px',
            padding: '40px 20px',
            textAlign: 'center',
            color: '#64748b'
          }}
        >
          <Package size={36} color="#94a3b8" style={{ margin: '0 auto 10px' }} />
          <div style={{ fontWeight: '800', color: '#0f172a', marginBottom: '4px' }}>
            No Products or Services Found
          </div>
          <div style={{ fontSize: '0.82rem' }}>
            As chapter members add products/services from their dashboard, every offering will appear live here for admin oversight.
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '16px' }}>
          {filteredItems.map((item) => (
            <div
              key={item.key}
              style={{
                background: '#ffffff',
                border: item.suspended ? '1px solid #fecaca' : '1px solid #e2e8f0',
                borderRadius: '16px',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
                boxShadow: '0 2px 8px rgba(15, 23, 42, 0.03)'
              }}
            >
              {item.product.image && (
                <div style={{ height: '140px', background: '#f1f5f9', overflow: 'hidden', position: 'relative' }}>
                  <img
                    src={item.product.image}
                    alt={item.product.name}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                </div>
              )}

              <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px', flex: 1 }}>
                {/* Owner Header */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    paddingBottom: '10px',
                    borderBottom: '1px solid #f1f5f9'
                  }}
                >
                  {item.member.avatar ? (
                    <img
                      src={item.member.avatar}
                      alt={item.member.fullName}
                      style={{ width: '34px', height: '34px', borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }}
                    />
                  ) : (
                    <div style={{ width: '34px', height: '34px', borderRadius: '50%', background: '#e0f2fe', color: '#005696', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <User size={16} />
                    </div>
                  )}
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontSize: '0.82rem', fontWeight: '800', color: '#0b1f44', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {item.member.fullName}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#64748b', display: 'flex', alignItems: 'center', gap: '4px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      <Building2 size={11} />
                      <span>{item.member.businessName || item.member.chapter || 'Chapter Member'}</span>
                    </div>
                  </div>
                  {item.suspended && (
                    <span style={{ background: '#fee2e2', color: '#991b1b', fontSize: '0.64rem', fontWeight: '800', padding: '2px 7px', borderRadius: '999px' }}>
                      Suspended
                    </span>
                  )}
                </div>

                {/* Badges */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  <span style={{
                    background: item.isEnquiryMode ? '#fef3c7' : '#dcfce7',
                    color: item.isEnquiryMode ? '#92400e' : '#15803d',
                    padding: '2px 8px',
                    borderRadius: '999px',
                    fontSize: '0.67rem',
                    fontWeight: '800'
                  }}>
                    {item.isEnquiryMode ? 'ENQUIRY CTA' : 'SHOWING PRICE'}
                  </span>
                  <span style={{
                    background: '#f1f5f9',
                    color: '#475569',
                    padding: '2px 8px',
                    borderRadius: '999px',
                    fontSize: '0.67rem',
                    fontWeight: '700'
                  }}>
                    {item.category}
                  </span>
                  {item.featured && (
                    <span style={{
                      background: '#dbeafe',
                      color: '#1d4ed8',
                      padding: '2px 8px',
                      borderRadius: '999px',
                      fontSize: '0.67rem',
                      fontWeight: '700'
                    }}>
                      Featured
                    </span>
                  )}
                </div>

                <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: '800', color: '#0f172a' }}>
                  {item.product.name}
                </h4>

                <div style={{ fontSize: '0.86rem', fontWeight: '800', color: item.isEnquiryMode ? '#b45309' : '#005696' }}>
                  {item.isEnquiryMode ? 'Custom Quote / Enquiry Only' : (item.product.price || 'Price not set')}
                </div>

                {item.product.desc && (
                  <p style={{ margin: 0, fontSize: '0.78rem', color: '#64748b', lineHeight: 1.45, flex: 1 }}>
                    {item.product.desc}
                  </p>
                )}

                {/* Actions */}
                <div style={{ display: 'flex', gap: '6px', paddingTop: '10px', borderTop: '1px solid #f1f5f9', marginTop: 'auto', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => onVisitUrl && onVisitUrl(`#profile/${encodeURIComponent(item.member.id)}/products/${encodeURIComponent(item.slug)}`)}
                    style={{
                      flex: 1,
                      background: '#eff6ff',
                      color: '#0369a1',
                      border: '1px solid #bae6fd',
                      borderRadius: '8px',
                      padding: '6px 10px',
                      fontSize: '0.74rem',
                      fontWeight: '700',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '5px'
                    }}
                  >
                    <ExternalLink size={12} />
                    <span>View Page</span>
                  </button>

                  {onToggleFeaturedMemberProduct && (
                    <button
                      type="button"
                      onClick={() => onToggleFeaturedMemberProduct(item.member.id, item.productIndex)}
                      title={item.featured ? 'Remove from Featured' : 'Mark as Featured'}
                      style={{
                        background: item.featured ? '#fef3c7' : '#f8fafc',
                        color: item.featured ? '#b45309' : '#64748b',
                        border: '1px solid #cbd5e1',
                        borderRadius: '8px',
                        padding: '6px 8px',
                        cursor: 'pointer'
                      }}
                    >
                      <Star size={13} fill={item.featured ? '#f59e0b' : 'none'} />
                    </button>
                  )}

                  {onEditMemberProduct && (
                    <button
                      type="button"
                      onClick={() => onEditMemberProduct(item.member.id, item.product, item.productIndex)}
                      title="Edit Member Offering"
                      style={{
                        background: '#ffffff',
                        color: '#005696',
                        border: '1px solid #cbd5e1',
                        borderRadius: '8px',
                        padding: '6px 8px',
                        cursor: 'pointer'
                      }}
                    >
                      <Edit3 size={13} />
                    </button>
                  )}

                  {onDeleteMemberProduct && (
                    <button
                      type="button"
                      onClick={() => onDeleteMemberProduct(item.member.id, item.productIndex, item.product.name)}
                      title="Delete Member Offering"
                      style={{
                        background: '#fef2f2',
                        color: '#dc2626',
                        border: '1px solid #fecaca',
                        borderRadius: '8px',
                        padding: '6px 8px',
                        cursor: 'pointer'
                      }}
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
