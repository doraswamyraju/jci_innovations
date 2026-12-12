import React from 'react';
import { ArrowRight, MessageCircle, Tag } from 'lucide-react';

export default function ProductOfferingCard({
  product,
  onOpenDetail,
  onEnquire,
  whatsappNum
}) {
  const isPriceMode = product.displayMode === 'PRICE' && product.price;

  return (
    <div
      className="glass-card"
      style={{
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '18px',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        height: '100%'
      }}
    >
      {/* Product Image */}
      <div
        onClick={() => onOpenDetail(product)}
        style={{
          position: 'relative',
          height: '170px',
          overflow: 'hidden',
          cursor: 'pointer',
          background: '#0f172a'
        }}
      >
        <img
          src={product.image}
          alt={product.name}
          style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.35s ease' }}
        />
        <span
          style={{
            position: 'absolute',
            top: '12px',
            left: '12px',
            background: 'rgba(11, 31, 68, 0.85)',
            backdropFilter: 'blur(8px)',
            color: '#ffffff',
            fontSize: '0.7rem',
            fontWeight: '700',
            padding: '4px 10px',
            borderRadius: '999px'
          }}
        >
          {product.category}
        </span>

        <span
          style={{
            position: 'absolute',
            top: '12px',
            right: '12px',
            background: isPriceMode ? 'rgba(16, 185, 129, 0.92)' : 'rgba(245, 158, 11, 0.94)',
            color: isPriceMode ? '#ffffff' : '#1a0e00',
            fontSize: '0.68rem',
            fontWeight: '800',
            padding: '4px 10px',
            borderRadius: '999px'
          }}
        >
          {isPriceMode ? 'TRANSPARENT PRICING' : 'CUSTOM QUOTE'}
        </span>
      </div>

      {/* Body */}
      <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '10px', flex: 1 }}>
        <h3
          onClick={() => onOpenDetail(product)}
          style={{
            fontSize: '1.08rem',
            fontWeight: '800',
            color: '#0b1f44',
            margin: 0,
            lineHeight: '1.3',
            cursor: 'pointer'
          }}
        >
          {product.name}
        </h3>

        <p
          style={{
            fontSize: '0.84rem',
            color: '#64748b',
            margin: 0,
            lineHeight: '1.5',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden'
          }}
        >
          {product.desc}
        </p>

        {/* Price OR Enquiry Display Row */}
        <div
          style={{
            marginTop: 'auto',
            paddingTop: '12px',
            borderTop: '1px solid #f1f5f9',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px'
          }}
        >
          {isPriceMode ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
              <div>
                <div style={{ fontSize: '0.68rem', fontWeight: '700', color: '#64748b', textTransform: 'uppercase' }}>
                  Indicative Price
                </div>
                <div style={{ fontSize: '1.15rem', fontWeight: '900', color: '#005696' }}>
                  {product.price}
                </div>
              </div>
              <a
                href={`https://wa.me/${whatsappNum}?text=${encodeURIComponent(`Hi, I am interested in "${product.name}" (${product.price}).`)}`}
                target="_blank"
                rel="noreferrer"
                className="btn btn-whatsapp btn-sm"
                style={{ borderRadius: '999px', padding: '7px 12px', fontSize: '0.76rem' }}
                onClick={(e) => e.stopPropagation()}
              >
                <MessageCircle size={14} />
                <span>Order / Chat</span>
              </a>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '0.78rem', fontWeight: '700', color: '#b45309' }}>
                <Tag size={13} />
                <span>Custom / Project Quote</span>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  if (onEnquire) {
                    onEnquire(product);
                  } else {
                    onOpenDetail(product);
                  }
                }}
                className="btn btn-gold btn-sm"
                style={{ borderRadius: '999px', padding: '7px 14px', fontSize: '0.78rem', fontWeight: '800' }}
              >
                <MessageCircle size={14} />
                <span>Enquire Now</span>
              </button>
            </div>
          )}

          <button
            onClick={() => onOpenDetail(product)}
            style={{
              width: '100%',
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              color: '#005696',
              padding: '9px 12px',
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
            <span>View Full Details</span>
            <ArrowRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
