import React, { useState } from 'react';
import {
  Rocket,
  Sparkles,
  QrCode,
  Smartphone,
  ArrowUpRight,
  Globe,
  CheckCircle2,
  Download,
  UserPlus,
  Lock,
  ShoppingBag,
  Calendar,
  FileText,
  ScanLine,
  Award
} from 'lucide-react';
import lead360Logo from '../assets/lead360-logo.png';

const SHOWCASE_MODES = [
  {
    id: 'command',
    label: 'Command Suite (Web, Android & iOS)',
    tag: '3 Roles',
    icon: Smartphone,
    headline: 'President, Admin & Vendor Workspaces',
    summary:
      'Unified multi-chapter platform for Presidents, Executive Officers, and Merchandise Vendors across any club, chamber, or organization.',
    highlights: ['Multi-Organization Support', 'Executive & Staff RBAC', 'Native Android & iOS Apps']
  },
  {
    id: 'flyer',
    label: 'AI Flyer & Photo Frame Studio',
    tag: 'Interactive Demo',
    icon: Sparkles,
    headline: 'Customize 20+ Chapter Posters Live',
    summary:
      'Pick a template, customize the event title or milestone wish, stamp your chapter logo automatically, and export 300 DPI PNG flyers.',
    highlights: ['20 Ready-to-Use Templates', 'Auto Chapter Logo Stamp', '1-Tap Export & Share']
  },
  {
    id: 'qr',
    label: 'QR Card & OCR Business Card Scanner',
    tag: 'Interactive Demo',
    icon: QrCode,
    headline: 'Scan Paper Cards & Exchange Digital Cards',
    summary:
      'Camera OCR extracts phone numbers cleanly with deduplication while reciprocal QR links let visitors save your .vcf and share back their contact.',
    highlights: ['Camera OCR Card Scanner', 'Instant .vcf Phone Save', 'Event-Tagged Leads']
  },
  {
    id: 'store',
    label: 'Chapter Merch & Vendor Store',
    tag: 'Live Catalog',
    icon: ShoppingBag,
    headline: 'Mementoes, Standees, Brochures & Apparel',
    summary:
      'Browse custom chapter merchandise, configure print specifications for any club or association, and send instant RFQ orders with live tracking.',
    highlights: ['Crystal Mementoes & Shields', 'Event Standees & Apparel', 'Custom Chapter RFQs']
  },
  {
    id: 'resources',
    label: 'Chapter Website Builder, Calendar & Vault',
    tag: 'Governance',
    icon: FileText,
    headline: 'Instant Micro-Site, Calendar & Policy Vault',
    summary:
      'Publish a public chapter web link, coordinate regional and club schedules on a monthly grid, and store official handbooks in one hub.',
    highlights: ['Public Chapter Micro-Site', 'Multi-Tier Event Calendar', 'Brand & Policy Handbooks']
  }
];

const DEMO_VENDOR_ITEMS = [
  { id: 'cat_01', name: 'Chapter Crystal Memento', category: 'Mementoes', price: '₹ 1,250', unit: 'piece', eta: '3–4 Days' },
  { id: 'cat_02', name: 'Roll-Up Standee (6×3 ft)', category: 'Banners', price: '₹ 1,450', unit: 'unit', eta: '24 Hours' },
  { id: 'cat_03', name: 'Embroidered Chapter Polo', category: 'Merchandise', price: '₹ 450', unit: 'piece', eta: '5 Days' },
  { id: 'cat_04', name: '170 GSM Tri-Fold Brochures', category: 'Brochures', price: '₹ 8.50', unit: 'piece', eta: '2 Days' }
];

const FLYER_THEMES = {
  ROYAL: {
    label: 'Royal Blue Expo',
    bg: 'linear-gradient(135deg, #0b1f44 0%, #005696 60%, #0284c7 100%)',
    border: 'rgba(56, 189, 248, 0.75)',
    pill: '#38bdf8',
    pillText: '#06122c'
  },
  GOLD: {
    label: 'Golden Installation',
    bg: 'linear-gradient(135deg, #271502 0%, #78350f 55%, #b45309 100%)',
    border: 'rgba(251, 191, 36, 0.8)',
    pill: '#fbbf24',
    pillText: '#1a0e00'
  },
  CRIMSON: {
    label: 'Community Gala',
    bg: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 55%, #4f46e5 100%)',
    border: 'rgba(165, 180, 252, 0.75)',
    pill: '#c7d2fe',
    pillText: '#1e1b4b'
  }
};

export default function FlagshipProjectsSection({ onOpenMembers, onOpenBusinessNetwork }) {
  const [activeModeId, setActiveModeId] = useState('flyer');
  const [flyerTheme, setFlyerTheme] = useState('ROYAL');
  const [flyerTitle, setFlyerTitle] = useState('Leadership Conclave & Business Expo');
  const [flyerDate, setFlyerDate] = useState('Sunday • 10:00 AM • Tirupati');
  const [qrViewTab, setQrViewTab] = useState('EXCHANGE'); // 'EXCHANGE' | 'OCR'
  const [storeCat, setStoreCat] = useState('All');
  const [commandRole, setCommandRole] = useState('PRESIDENT'); // 'PRESIDENT' | 'ADMIN' | 'VENDOR'

  const activeMode = SHOWCASE_MODES.find((m) => m.id === activeModeId) || SHOWCASE_MODES[0];
  const currentFlyerTheme = FLYER_THEMES[flyerTheme] || FLYER_THEMES.ROYAL;

  const qrImg = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(
    'https://lead.jcitirupatiinnovations.com'
  )}&color=005696&bgcolor=ffffff&qzone=1`;

  const filteredMerch = DEMO_VENDOR_ITEMS.filter(
    (item) => storeCat === 'All' || item.category === storeCat
  );

  return (
    <section
      id="projects"
      className="section-padding"
      style={{
        background: 'linear-gradient(180deg, #f8fafc 0%, #eff6ff 55%, #ffffff 100%)',
        position: 'relative',
        overflow: 'hidden'
      }}
    >
      <div className="container" style={{ position: 'relative', zIndex: 2 }}>
        {/* Editorial Section Header with Real Lead 360 Logo */}
        <div className="section-header" style={{ marginBottom: '38px' }}>
          <div className="badge-tag">
            <Rocket size={14} />
            <span>Universal Chapter SaaS • Incubated in Tirupati</span>
          </div>
          <h2 className="section-title">Featured Product: Lead 360</h2>
          <p className="section-subtitle">
            An organization-agnostic <strong style={{ color: '#0b1f44' }}>Chapter Command Center</strong> built for
            chambers, business clubs, service organizations, and professional associations — live at{' '}
            <a
              href="https://lead.jcitirupatiinnovations.com"
              target="_blank"
              rel="noreferrer"
              style={{ color: '#005696', fontWeight: '800', textDecoration: 'underline' }}
            >
              lead.jcitirupatiinnovations.com
            </a>{' '}
            with native Android &amp; iOS apps.
          </p>
        </div>

        {/* Interactive Showcase Container */}
        <div
          style={{
            background: 'radial-gradient(ellipse at top right, #0f3470 0%, #07193b 55%, #040d21 100%)',
            borderRadius: '30px',
            border: '1px solid rgba(56, 189, 248, 0.28)',
            boxShadow: '0 28px 64px -16px rgba(6, 18, 44, 0.36)',
            padding: 'clamp(22px, 4vw, 40px)',
            color: '#ffffff',
            position: 'relative',
            overflow: 'hidden'
          }}
        >
          {/* Architectural Grid Backdrop */}
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              backgroundImage:
                'linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)',
              backgroundSize: '34px 34px',
              pointerEvents: 'none'
            }}
          />

          <div
            className="responsive-split-wide"
            style={{ position: 'relative', zIndex: 2, alignItems: 'center', gap: '32px' }}
          >
            {/* LEFT COLUMN: Real Brand Lockup + Interactive Capability Tabs */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                <div
                  style={{
                    background: '#ffffff',
                    borderRadius: '14px',
                    padding: '8px 14px',
                    boxShadow: '0 10px 24px rgba(0, 0, 0, 0.28)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    maxWidth: '215px'
                  }}
                >
                  <img
                    src={lead360Logo}
                    alt="Lead 360 — Chapter Command Center"
                    style={{ width: '100%', maxHeight: '58px', objectFit: 'contain', display: 'block' }}
                  />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <span
                    style={{
                      background: '#10b981',
                      color: '#ffffff',
                      fontSize: '0.68rem',
                      fontWeight: '800',
                      padding: '3px 10px',
                      borderRadius: '999px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      alignSelf: 'flex-start'
                    }}
                  >
                    <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#ffffff' }} />
                    LIVE • WEB, ANDROID &amp; iOS
                  </span>
                  <span style={{ fontSize: '0.78rem', color: '#bae6fd', fontWeight: '700' }}>
                    Try the interactive preview on the right →
                  </span>
                </div>
              </div>

              {/* Interactive Capability Switcher Tabs */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {SHOWCASE_MODES.map((mode) => {
                  const Icon = mode.icon;
                  const isActive = mode.id === activeModeId;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setActiveModeId(mode.id)}
                      style={{
                        width: '100%',
                        textAlign: 'left',
                        background: isActive
                          ? 'linear-gradient(135deg, rgba(2, 132, 199, 0.42) 0%, rgba(56, 189, 248, 0.16) 100%)'
                          : 'rgba(255, 255, 255, 0.04)',
                        border: isActive
                          ? '1.5px solid rgba(56, 189, 248, 0.78)'
                          : '1px solid rgba(255, 255, 255, 0.1)',
                        borderRadius: '14px',
                        padding: '11px 14px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '10px',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '11px', minWidth: 0 }}>
                        <div
                          style={{
                            width: '34px',
                            height: '34px',
                            borderRadius: '10px',
                            background: isActive ? '#38bdf8' : 'rgba(255, 255, 255, 0.08)',
                            color: isActive ? '#06122c' : '#93c5fd',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0
                          }}
                        >
                          <Icon size={17} />
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: '0.86rem', fontWeight: '800', color: isActive ? '#ffffff' : '#e2e8f0' }}>
                            {mode.label}
                          </div>
                          {isActive && (
                            <div style={{ fontSize: '0.74rem', color: '#bae6fd', marginTop: '2px', lineHeight: '1.4' }}>
                              {mode.summary}
                            </div>
                          )}
                        </div>
                      </div>
                      <span
                        style={{
                          fontSize: '0.65rem',
                          fontWeight: '800',
                          color: isActive ? '#fde68a' : '#94a3b8',
                          background: isActive ? 'rgba(245, 158, 11, 0.22)' : 'rgba(255, 255, 255, 0.06)',
                          padding: '3px 8px',
                          borderRadius: '999px',
                          flexShrink: 0
                        }}
                      >
                        {mode.tag}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Action CTAs */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', paddingTop: '4px' }}>
                <a
                  href="https://lead.jcitirupatiinnovations.com"
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-gold"
                  style={{ borderRadius: '999px', padding: '12px 24px', fontWeight: '800', textDecoration: 'none' }}
                >
                  <span>Open Lead 360 Portal</span>
                  <ArrowUpRight size={17} />
                </a>
                {onOpenBusinessNetwork && (
                  <button
                    type="button"
                    onClick={onOpenBusinessNetwork}
                    className="btn btn-outline-white"
                    style={{ borderRadius: '999px', padding: '12px 20px' }}
                  >
                    <span>Explore Innovations Hub</span>
                  </button>
                )}
              </div>
            </div>

            {/* RIGHT COLUMN: Live Hands-On Interactive Simulator Frame */}
            <div style={{ position: 'relative', paddingBottom: '22px' }}>
              <div
                style={{
                  background: '#081838',
                  border: '1px solid rgba(148, 163, 184, 0.3)',
                  borderRadius: '22px',
                  boxShadow: '0 24px 52px rgba(2, 6, 23, 0.65)',
                  overflow: 'hidden'
                }}
              >
                {/* Browser Top Bar */}
                <div
                  style={{
                    background: 'rgba(15, 23, 42, 0.94)',
                    borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
                    padding: '10px 14px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px'
                  }}
                >
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#ef4444' }} />
                    <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#f59e0b' }} />
                    <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#10b981' }} />
                  </div>
                  <div
                    style={{
                      flex: 1,
                      maxWidth: '280px',
                      background: 'rgba(255, 255, 255, 0.08)',
                      borderRadius: '999px',
                      padding: '4px 12px',
                      fontSize: '0.7rem',
                      color: '#bae6fd',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '5px',
                      fontWeight: '600'
                    }}
                  >
                    <Lock size={10} color="#34d399" />
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      lead.jcitirupatiinnovations.com
                    </span>
                  </div>
                  <span style={{ fontSize: '0.66rem', fontWeight: '800', color: '#34d399' }}>INTERACTIVE</span>
                </div>

                {/* Stage Area */}
                <div
                  style={{
                    minHeight: '380px',
                    background: 'radial-gradient(circle at top center, #0d3a7a 0%, #071e46 58%, #041028 100%)',
                    padding: '22px 20px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    alignItems: 'center',
                    gap: '14px'
                  }}
                >
                  {/* 1. LIVE INTERACTIVE AI FLYER STUDIO */}
                  {activeModeId === 'flyer' && (
                    <div style={{ width: '100%', maxWidth: '370px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', justifyContent: 'center' }}>
                        {Object.entries(FLYER_THEMES).map(([key, th]) => (
                          <button
                            key={key}
                            type="button"
                            onClick={() => setFlyerTheme(key)}
                            style={{
                              padding: '4px 10px',
                              borderRadius: '999px',
                              border: flyerTheme === key ? '1.5px solid #fbbf24' : '1px solid rgba(255,255,255,0.2)',
                              background: flyerTheme === key ? 'rgba(251, 191, 36, 0.22)' : 'rgba(255,255,255,0.06)',
                              color: '#ffffff',
                              fontSize: '0.68rem',
                              fontWeight: '700',
                              cursor: 'pointer'
                            }}
                          >
                            {th.label}
                          </button>
                        ))}
                      </div>

                      {/* Rendered Live Poster Preview */}
                      <div
                        style={{
                          background: currentFlyerTheme.bg,
                          border: `2px solid ${currentFlyerTheme.border}`,
                          borderRadius: '18px',
                          padding: '18px',
                          boxShadow: '0 18px 40px rgba(0, 0, 0, 0.45)',
                          transition: 'all 0.25s ease'
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                          <div style={{ background: '#ffffff', padding: '4px 9px', borderRadius: '8px' }}>
                            <img src={lead360Logo} alt="Lead 360" style={{ height: '30px', width: 'auto', objectFit: 'contain', display: 'block' }} />
                          </div>
                          <span
                            style={{
                              background: currentFlyerTheme.pill,
                              color: currentFlyerTheme.pillText,
                              fontSize: '0.62rem',
                              fontWeight: '900',
                              padding: '3px 8px',
                              borderRadius: '999px'
                            }}
                          >
                            LEAD 360 STUDIO
                          </span>
                        </div>

                        <div style={{ fontSize: '0.66rem', fontWeight: '800', color: '#fde68a', letterSpacing: '0.06em' }}>
                          PARTNER CHAPTER • EXECUTIVE SUMMIT
                        </div>
                        <div style={{ fontSize: '1.1rem', fontWeight: '900', color: '#ffffff', margin: '4px 0 6px', lineHeight: '1.2', wordBreak: 'break-word' }}>
                          {flyerTitle || 'Chapter Official Event'}
                        </div>
                        <div style={{ fontSize: '0.74rem', color: '#e2e8f0', marginBottom: '12px' }}>
                          {flyerDate || 'Sunday • 10:00 AM • Chapter Hall'}
                        </div>

                        <div style={{ background: 'rgba(0, 0, 0, 0.25)', borderRadius: '10px', padding: '8px 10px', fontSize: '0.7rem', color: '#bae6fd', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span>Auto Officer &amp; Crest Stamp</span>
                          <span style={{ color: '#34d399', fontWeight: '800' }}>300 DPI Ready</span>
                        </div>
                      </div>

                      {/* Visitor Interactive Text Controls */}
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                        <input
                          type="text"
                          value={flyerTitle}
                          onChange={(e) => setFlyerTitle(e.target.value)}
                          placeholder="Type event title..."
                          aria-label="Try editing flyer event title"
                          style={{
                            width: '100%',
                            padding: '7px 10px',
                            borderRadius: '8px',
                            border: '1px solid rgba(56, 189, 248, 0.45)',
                            background: 'rgba(255, 255, 255, 0.1)',
                            color: '#ffffff',
                            fontSize: '0.73rem',
                            outline: 'none'
                          }}
                        />
                        <input
                          type="text"
                          value={flyerDate}
                          onChange={(e) => setFlyerDate(e.target.value)}
                          placeholder="Date & venue..."
                          aria-label="Try editing flyer date and venue"
                          style={{
                            width: '100%',
                            padding: '7px 10px',
                            borderRadius: '8px',
                            border: '1px solid rgba(56, 189, 248, 0.45)',
                            background: 'rgba(255, 255, 255, 0.1)',
                            color: '#ffffff',
                            fontSize: '0.73rem',
                            outline: 'none'
                          }}
                        />
                      </div>
                    </div>
                  )}

                  {/* 2. INTERACTIVE COMMAND SUITE & ROLE SWITCHER */}
                  {activeModeId === 'command' && (
                    <div style={{ width: '100%', maxWidth: '340px', textAlign: 'center' }}>
                      <div style={{ display: 'flex', justifyContent: 'center', gap: '6px', marginBottom: '12px', flexWrap: 'wrap' }}>
                        {[
                          { id: 'PRESIDENT', label: 'President Portal' },
                          { id: 'ADMIN', label: 'Super Admin' },
                          { id: 'VENDOR', label: 'Vendor Portal' }
                        ].map((r) => (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => setCommandRole(r.id)}
                            style={{
                              padding: '4px 10px',
                              borderRadius: '999px',
                              border: commandRole === r.id ? '1.5px solid #fbbf24' : '1px solid rgba(255,255,255,0.2)',
                              background: commandRole === r.id ? 'rgba(251, 191, 36, 0.22)' : 'rgba(255,255,255,0.06)',
                              color: '#ffffff',
                              fontSize: '0.68rem',
                              fontWeight: '700',
                              cursor: 'pointer'
                            }}
                          >
                            {r.label}
                          </button>
                        ))}
                      </div>

                      <div
                        style={{
                          background: '#ffffff',
                          borderRadius: '14px',
                          padding: '8px 14px',
                          display: 'inline-flex',
                          marginBottom: '8px',
                          boxShadow: '0 8px 20px rgba(0,0,0,0.3)'
                        }}
                      >
                        <img
                          src={lead360Logo}
                          alt="Lead 360"
                          style={{ height: '38px', width: 'auto', objectFit: 'contain' }}
                        />
                      </div>

                      <div
                        style={{
                          background: '#ffffff',
                          borderRadius: '16px',
                          padding: '16px',
                          color: '#0f172a',
                          textAlign: 'left',
                          boxShadow: '0 16px 36px rgba(0, 0, 0, 0.4)'
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                          <span style={{ fontWeight: '800', fontSize: '0.86rem' }}>Sign In to Lead 360</span>
                          <span style={{ fontSize: '0.66rem', fontWeight: '800', background: '#e0f2fe', color: '#0369a1', padding: '2px 7px', borderRadius: '999px' }}>
                            {commandRole}
                          </span>
                        </div>
                        <div style={{ background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 10px', fontSize: '0.73rem', color: '#334155', marginBottom: '10px', lineHeight: '1.45' }}>
                          {commandRole === 'PRESIDENT' && 'Modules: Projects, Members, OCR Scanner, AI Flyer Studio, Merch Store & Chapter Website'}
                          {commandRole === 'ADMIN' && 'Modules: Vendors & Catalog Approval, Multi-Chapter Leaders DB, Flyer Template Publisher'}
                          {commandRole === 'VENDOR' && 'Modules: Product Catalog, Chapter Orders, Custom Quote RFQs & Payout Ledger'}
                        </div>
                        <a
                          href="https://lead.jcitirupatiinnovations.com"
                          target="_blank"
                          rel="noreferrer"
                          style={{
                            display: 'block',
                            textAlign: 'center',
                            background: 'linear-gradient(135deg, #0284c7 0%, #005696 100%)',
                            color: '#ffffff',
                            borderRadius: '8px',
                            padding: '8px',
                            fontSize: '0.76rem',
                            fontWeight: '800',
                            textDecoration: 'none'
                          }}
                        >
                          Sign In at lead.jcitirupatiinnovations.com →
                        </a>
                      </div>
                    </div>
                  )}

                  {/* 3. INTERACTIVE QR CARD & OCR SCANNER */}
                  {activeModeId === 'qr' && (
                    <div style={{ width: '100%', maxWidth: '350px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      <div style={{ display: 'flex', justifyContent: 'center', gap: '8px' }}>
                        {[
                          { id: 'EXCHANGE', label: 'Reciprocal QR Card' },
                          { id: 'OCR', label: 'OCR Card Scanner' }
                        ].map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => setQrViewTab(t.id)}
                            style={{
                              padding: '5px 12px',
                              borderRadius: '999px',
                              border: qrViewTab === t.id ? '1.5px solid #38bdf8' : '1px solid rgba(255,255,255,0.2)',
                              background: qrViewTab === t.id ? 'rgba(56, 189, 248, 0.22)' : 'rgba(255,255,255,0.06)',
                              color: '#ffffff',
                              fontSize: '0.7rem',
                              fontWeight: '700',
                              cursor: 'pointer'
                            }}
                          >
                            {t.label}
                          </button>
                        ))}
                      </div>

                      {qrViewTab === 'EXCHANGE' ? (
                        <div style={{ background: '#ffffff', borderRadius: '18px', padding: '18px', color: '#0f172a', boxShadow: '0 18px 38px rgba(0, 0, 0, 0.45)' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '12px' }}>
                            <img src={qrImg} alt="Lead 360 QR" style={{ width: '82px', height: '82px', borderRadius: '10px', border: '1px solid #cbd5e1', flexShrink: 0 }} />
                            <div>
                              <div style={{ fontSize: '0.68rem', fontWeight: '800', color: '#0284c7', textTransform: 'uppercase' }}>
                                Lead 360 Contact Exchange
                              </div>
                              <div style={{ fontSize: '0.96rem', fontWeight: '900', color: '#0b1f44' }}>
                                Scan → Save .vcf → Sync
                              </div>
                              <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '2px' }}>
                                Visitor gets leader&apos;s phone card &amp; exchanges theirs into the event-tagged rolodex.
                              </div>
                            </div>
                          </div>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                            <div style={{ background: '#eff6ff', borderRadius: '8px', padding: '7px 10px', fontSize: '0.72rem', fontWeight: '700', color: '#005696', display: 'flex', alignItems: 'center', gap: '5px', justifyContent: 'center' }}>
                              <Download size={13} /> Save .vcf
                            </div>
                            <div style={{ background: '#ecfdf5', borderRadius: '8px', padding: '7px 10px', fontSize: '0.72rem', fontWeight: '700', color: '#059669', display: 'flex', alignItems: 'center', gap: '5px', justifyContent: 'center' }}>
                              <UserPlus size={13} /> Auto-Save Lead
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div style={{ background: '#ffffff', borderRadius: '18px', padding: '18px', color: '#0f172a', boxShadow: '0 18px 38px rgba(0, 0, 0, 0.45)' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                            <ScanLine size={18} color="#0284c7" />
                            <span style={{ fontWeight: '800', fontSize: '0.88rem', color: '#0b1f44' }}>
                              Auto-Extracted Business Card (OCR)
                            </span>
                          </div>
                          <div style={{ background: '#f8fafc', border: '1px dashed #38bdf8', borderRadius: '12px', padding: '12px', fontSize: '0.76rem', lineHeight: '1.6', color: '#334155' }}>
                            <div><strong>Name:</strong> Alex / Business Delegate</div>
                            <div><strong>Company:</strong> Summit Infra &amp; Solar</div>
                            <div><strong>Phone:</strong> +91 98490 XXXXX <span style={{ color: '#059669', fontWeight: '700' }}>✓ Deduplicated</span></div>
                            <div><strong>Event Tag:</strong> Annual Chapter Business Expo</div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* 4. INTERACTIVE VENDOR MERCH STORE */}
                  {activeModeId === 'store' && (
                    <div style={{ width: '100%', maxWidth: '370px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', justifyContent: 'center' }}>
                        {['All', 'Mementoes', 'Banners', 'Merchandise', 'Brochures'].map((cat) => (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => setStoreCat(cat)}
                            style={{
                              padding: '4px 9px',
                              borderRadius: '999px',
                              border: storeCat === cat ? '1.5px solid #fbbf24' : '1px solid rgba(255,255,255,0.2)',
                              background: storeCat === cat ? 'rgba(251, 191, 36, 0.22)' : 'rgba(255,255,255,0.06)',
                              color: '#ffffff',
                              fontSize: '0.68rem',
                              fontWeight: '700',
                              cursor: 'pointer'
                            }}
                          >
                            {cat}
                          </button>
                        ))}
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                        {filteredMerch.map((item) => (
                          <div
                            key={item.id}
                            style={{
                              background: '#ffffff',
                              color: '#0f172a',
                              borderRadius: '12px',
                              padding: '12px',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '4px'
                            }}
                          >
                            <span style={{ fontSize: '0.62rem', fontWeight: '800', color: '#0284c7', textTransform: 'uppercase' }}>
                              {item.category}
                            </span>
                            <div style={{ fontSize: '0.8rem', fontWeight: '800', color: '#0b1f44', lineHeight: '1.25' }}>
                              {item.name}
                            </div>
                            <div style={{ fontSize: '0.84rem', fontWeight: '900', color: '#059669', marginTop: '4px' }}>
                              {item.price} <span style={{ fontSize: '0.66rem', color: '#64748b', fontWeight: '600' }}>/ {item.unit}</span>
                            </div>
                            <div style={{ fontSize: '0.65rem', color: '#64748b' }}>Dispatch: {item.eta}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 5. CHAPTER PORTAL, CALENDAR & GOVERNANCE VAULT */}
                  {activeModeId === 'resources' && (
                    <div style={{ width: '100%', maxWidth: '360px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      <div style={{ background: '#ffffff', borderRadius: '14px', padding: '14px', color: '#0f172a' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                          <Globe size={16} color="#005696" />
                          <span style={{ fontSize: '0.82rem', fontWeight: '800' }}>Public Chapter Website Portal</span>
                        </div>
                        <div style={{ background: '#f0f9ff', padding: '6px 10px', borderRadius: '8px', fontSize: '0.72rem', fontWeight: '700', color: '#0369a1' }}>
                          lead.jcitirupatiinnovations.com/join
                        </div>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                        <div style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)', borderRadius: '12px', padding: '12px' }}>
                          <Calendar size={16} color="#fbbf24" style={{ marginBottom: '6px' }} />
                          <div style={{ fontSize: '0.78rem', fontWeight: '800' }}>Chapter Calendar</div>
                          <div style={{ fontSize: '0.68rem', color: '#cbd5e1', marginTop: '2px' }}>National, Regional &amp; Local meets + 1-tap flyer</div>
                        </div>
                        <div style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)', borderRadius: '12px', padding: '12px' }}>
                          <Award size={16} color="#34d399" style={{ marginBottom: '6px' }} />
                          <div style={{ fontSize: '0.78rem', fontWeight: '800' }}>Brand Vault &amp; Board</div>
                          <div style={{ fontSize: '0.68rem', color: '#cbd5e1', marginTop: '2px' }}>Bylaws, Brand Kit &amp; Officer Roster</div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Active Mode Check Highlights Bar */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '8px', marginTop: '4px' }}>
                    {activeMode.highlights.map((h) => (
                      <span
                        key={h}
                        style={{
                          background: 'rgba(255, 255, 255, 0.1)',
                          border: '1px solid rgba(255, 255, 255, 0.18)',
                          color: '#e0f2fe',
                          fontSize: '0.7rem',
                          fontWeight: '700',
                          padding: '4px 10px',
                          borderRadius: '999px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px'
                        }}
                      >
                        <CheckCircle2 size={11} color="#34d399" />
                        <span>{h}</span>
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Floating Android & iOS Badge Card */}
              <div
                style={{
                  position: 'relative',
                  marginTop: '-20px',
                  marginLeft: 'auto',
                  marginRight: '14px',
                  maxWidth: '285px',
                  background: '#ffffff',
                  color: '#0b1f44',
                  borderRadius: '16px',
                  padding: '12px 15px',
                  boxShadow: '0 16px 36px rgba(4, 10, 23, 0.45)',
                  border: '1px solid #e2e8f0',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  zIndex: 4
                }}
              >
                <div
                  style={{
                    width: '38px',
                    height: '38px',
                    borderRadius: '10px',
                    background: 'linear-gradient(135deg, #005696 0%, #0284c7 100%)',
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}
                >
                  <Smartphone size={18} />
                </div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontSize: '0.76rem', fontWeight: '800', color: '#0b1f44' }}>
                    Lead 360 Mobile Apps
                  </div>
                  <div style={{ fontSize: '0.68rem', color: '#64748b' }}>
                    Android &amp; iOS Chapter Command Center
                  </div>
                </div>
                <a
                  href="https://lead.jcitirupatiinnovations.com"
                  target="_blank"
                  rel="noreferrer"
                  title="Launch Lead 360"
                  style={{
                    width: '30px',
                    height: '30px',
                    borderRadius: '999px',
                    background: '#f59e0b',
                    color: '#06122c',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    textDecoration: 'none'
                  }}
                >
                  <ArrowUpRight size={15} />
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Slim Ecosystem Link Bar */}
        <div
          style={{
            marginTop: '22px',
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '18px',
            padding: '16px 22px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '14px',
            boxShadow: '0 6px 20px rgba(15, 23, 42, 0.04)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Globe size={20} color="#005696" />
            <span style={{ fontSize: '0.86rem', color: '#334155', fontWeight: '600' }}>
              <strong style={{ color: '#0b1f44' }}>One Innovations Ecosystem:</strong>{' '}
              <span style={{ color: '#005696', fontWeight: '800' }}>Lead 360</span> (lead.jcitirupatiinnovations.com) +{' '}
              <span style={{ color: '#005696', fontWeight: '800' }}>Member Storefronts &amp; B2B Hub</span> (jcitirupatiinnovations.com)
            </span>
          </div>
          {onOpenMembers && (
            <button
              type="button"
              onClick={onOpenMembers}
              className="btn btn-outline btn-sm"
              style={{ borderRadius: '999px' }}
            >
              <span>Browse Member Storefronts</span>
              <ArrowUpRight size={14} />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
