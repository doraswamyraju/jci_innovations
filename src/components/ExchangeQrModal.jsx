import React, { useState, useEffect } from 'react';
import { X, Copy, Check, Download, ExternalLink, QrCode, Plus, Contact } from 'lucide-react';

const DEFAULT_EVENT_PRESETS = [
  'Installation 2027',
  'Zonecon 2027',
  'GBM #1',
  'B2B Networking Expo'
];

export function buildExchangeUrl(memberId, eventName = '') {
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://jcitirupatiinnovations.com';
  const base = `${origin}/#exchange/${encodeURIComponent(memberId || '')}`;
  const trimmed = String(eventName || '').trim();
  if (!trimmed) return base;
  return `${base}?event=${encodeURIComponent(trimmed)}`;
}

export default function ExchangeQrModal({ user, onClose, onOpenRolodex }) {
  const storageKey = `jci_custom_qr_events_${user?.id || 'default'}`;
  const [savedCustomEvents, setSavedCustomEvents] = useState(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(storageKey) || '[]');
      return Array.isArray(raw) ? raw : [];
    } catch {
      return [];
    }
  });
  const [selectedEventName, setSelectedEventName] = useState('');
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [customDraft, setCustomDraft] = useState('');
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && onClose) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const eventOptions = [];
  [...savedCustomEvents, ...DEFAULT_EVENT_PRESETS].forEach((ev) => {
    if (ev && !eventOptions.some((x) => x.toLowerCase() === ev.toLowerCase())) {
      eventOptions.push(ev);
    }
  });

  const exchangeUrl = buildExchangeUrl(user?.id, selectedEventName);
  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=480x480&data=${encodeURIComponent(exchangeUrl)}&color=0b1f44&bgcolor=ffffff&qzone=2`;

  const handleAddCustomEvent = () => {
    const val = customDraft.trim();
    if (!val) return;
    if (!savedCustomEvents.some((x) => x.toLowerCase() === val.toLowerCase())) {
      const next = [val, ...savedCustomEvents].slice(0, 12);
      setSavedCustomEvents(next);
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // ignore storage error
      }
    }
    setSelectedEventName(val);
    setCustomDraft('');
    setShowCustomInput(false);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(exchangeUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // fallback ignored
    }
  };

  const handleDownloadPng = async () => {
    setDownloading(true);
    const slug = (selectedEventName || 'digital_card').replace(/[^a-z0-9]+/gi, '_').toLowerCase();
    try {
      const res = await fetch(qrImageUrl);
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = `JCI_Exchange_QR_${slug}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
    } catch {
      window.open(qrImageUrl, '_blank');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1300,
        background: 'rgba(6, 18, 44, 0.72)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px'
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        style={{
          background: '#ffffff',
          borderRadius: '22px',
          width: '100%',
          maxWidth: '480px',
          maxHeight: '92vh',
          overflowY: 'auto',
          padding: '22px',
          boxShadow: '0 24px 60px rgba(4, 10, 23, 0.35)'
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '42px',
              height: '42px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, #005696 0%, #0284c7 100%)',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}>
              <QrCode size={22} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.05rem', fontWeight: '800', color: '#0b1f44', margin: 0 }}>
                Reciprocal Contact Exchange
              </h3>
              <div style={{ fontSize: '0.76rem', color: '#64748b' }}>
                {user?.fullName} • {user?.businessName || user?.chapter || 'JCI Tirupati Innovations'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: '#f1f5f9',
              border: 'none',
              width: '34px',
              height: '34px',
              borderRadius: '50%',
              color: '#475569',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Event Tag Selector */}
        <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '14px', marginBottom: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <span style={{ fontSize: '0.68rem', fontWeight: '800', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Event / Program Tag (Optional)
            </span>
            <button
              type="button"
              onClick={() => setShowCustomInput((v) => !v)}
              style={{
                background: 'none',
                border: 'none',
                color: '#0284c7',
                fontSize: '0.74rem',
                fontWeight: '700',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '3px'
              }}
            >
              <Plus size={13} />
              <span>Custom Event</span>
            </button>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            <button
              type="button"
              onClick={() => setSelectedEventName('')}
              style={{
                padding: '5px 11px',
                borderRadius: '999px',
                fontSize: '0.73rem',
                fontWeight: '700',
                border: `1px solid ${selectedEventName === '' ? '#005696' : '#cbd5e1'}`,
                background: selectedEventName === '' ? '#005696' : '#ffffff',
                color: selectedEventName === '' ? '#ffffff' : '#334155',
                cursor: 'pointer'
              }}
            >
              General Card
            </button>
            {eventOptions.map((ev) => {
              const active = selectedEventName === ev;
              return (
                <button
                  key={ev}
                  type="button"
                  onClick={() => setSelectedEventName(ev)}
                  style={{
                    padding: '5px 11px',
                    borderRadius: '999px',
                    fontSize: '0.73rem',
                    fontWeight: '700',
                    border: `1px solid ${active ? '#005696' : '#cbd5e1'}`,
                    background: active ? '#005696' : '#ffffff',
                    color: active ? '#ffffff' : '#334155',
                    cursor: 'pointer'
                  }}
                >
                  {ev}
                </button>
              );
            })}
          </div>

          {showCustomInput && (
            <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
              <input
                type="text"
                placeholder="e.g. Tirupati Business Expo 2027"
                value={customDraft}
                onChange={(e) => setCustomDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCustomEvent();
                  }
                }}
                style={{ flex: 1, padding: '8px 11px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.8rem' }}
              />
              <button
                type="button"
                onClick={handleAddCustomEvent}
                style={{ background: '#005696', color: '#ffffff', border: 'none', borderRadius: '10px', padding: '0 14px', fontSize: '0.78rem', fontWeight: '700', cursor: 'pointer' }}
              >
                Add
              </button>
            </div>
          )}
        </div>

        {/* QR Code Box */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '18px',
          padding: '18px',
          marginBottom: '16px'
        }}>
          {selectedEventName && (
            <span style={{
              background: '#e6f8f5',
              color: '#0f766e',
              border: '1px solid #99f6e4',
              padding: '4px 12px',
              borderRadius: '999px',
              fontSize: '0.72rem',
              fontWeight: '800',
              marginBottom: '10px'
            }}>
              Auto-Tag: {selectedEventName}
            </span>
          )}
          <img
            src={qrImageUrl}
            alt="Contact Exchange QR"
            style={{ width: '216px', height: '216px', borderRadius: '10px', display: 'block' }}
          />
          <div style={{
            fontSize: '0.7rem',
            color: '#64748b',
            wordBreak: 'break-all',
            textAlign: 'center',
            marginTop: '10px',
            background: '#f8fafc',
            padding: '7px 10px',
            borderRadius: '8px',
            width: '100%'
          }}>
            {exchangeUrl}
          </div>
        </div>

        {/* Actions */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '10px' }}>
          <button
            type="button"
            onClick={handleCopy}
            style={{
              padding: '10px',
              borderRadius: '11px',
              border: '1px solid #cbd5e1',
              background: copied ? '#ecfdf5' : '#f8fafc',
              color: copied ? '#047857' : '#0f172a',
              fontSize: '0.8rem',
              fontWeight: '700',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px'
            }}
          >
            {copied ? <Check size={15} /> : <Copy size={15} />}
            <span>{copied ? 'Link Copied!' : 'Copy Link'}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadPng}
            disabled={downloading}
            style={{
              padding: '10px',
              borderRadius: '11px',
              border: 'none',
              background: '#005696',
              color: '#ffffff',
              fontSize: '0.8rem',
              fontWeight: '700',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px'
            }}
          >
            <Download size={15} />
            <span>{downloading ? 'Saving...' : 'Save PNG'}</span>
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: onOpenRolodex ? '1fr 1fr' : '1fr', gap: '10px' }}>
          <a
            href={exchangeUrl}
            target="_blank"
            rel="noreferrer"
            style={{
              textAlign: 'center',
              textDecoration: 'none',
              padding: '10px',
              borderRadius: '11px',
              border: '1px solid #bae6fd',
              background: '#f0f9ff',
              color: '#0369a1',
              fontSize: '0.8rem',
              fontWeight: '700',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px'
            }}
          >
            <ExternalLink size={14} />
            <span>Preview Exchange Page</span>
          </a>
          {onOpenRolodex && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenRolodex();
              }}
              style={{
                padding: '10px',
                borderRadius: '11px',
                border: 'none',
                background: 'linear-gradient(90deg, #0097d8 0%, #0f766e 100%)',
                color: '#ffffff',
                fontSize: '0.8rem',
                fontWeight: '700',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px'
              }}
            >
              <Contact size={14} />
              <span>Open Rolodex</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
