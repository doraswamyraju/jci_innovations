import React, { useState } from 'react';
import {
  Rocket,
  ShieldCheck,
  Sparkles,
  QrCode,
  Layers,
  Smartphone,
  ArrowUpRight,
  Globe,
  Building2,
  CheckCircle2,
  Download,
  UserPlus,
  Lock
} from 'lucide-react';
import JciLogo from './JciLogo';

const SHOWCASE_MODES = [
  {
    id: 'command',
    label: 'Web, Android & iOS Command Suite',
    tag: 'Cross-Platform',
    icon: Smartphone,
    headline: 'One Command Center Across Every Screen',
    summary:
      'Chapter Presidents and 2027 Officers run operations from Web (lead.jcitirupatiinnovations.com) plus native Android and iOS apps.',
    highlights: ['Live Presidential & Officer Login', 'Offline-ready Mobile Storage', 'Instant Chapter Branding']
  },
  {
    id: 'logo',
    label: 'Official JCI Logo Studio',
    tag: 'Brand Identity',
    icon: Layers,
    headline: 'Pixel-Accurate JCI Chapter Crests in Seconds',
    summary:
      'Generate corporate Blue, Monochrome, Light-on-Navy, and circular social badges preserving authentic JCI typography and proportions.',
    highlights: ['7 Official Crest Variants', 'Circular Social Clipping', 'Custom LO Text Preserved']
  },
  {
    id: 'flyer',
    label: 'Dynamic Flyer & Frame Studio',
    tag: 'Auto-Design',
    icon: Sparkles,
    headline: 'Ready-to-Share Event Posters & Greeting Frames',
    summary:
      'Auto-compose installation invites, birthday milestones, and GB meeting flyers stamped with live chapter logos and officer portraits.',
    highlights: ['1-Click Event Posters', 'Automated Officer Stamp', 'Zero Graphic Designer Wait']
  },
  {
    id: 'qr',
    label: 'QR Digital Card & Contact Exchange',
    tag: 'Reciprocal CRM',
    icon: QrCode,
    headline: 'Scan, Save .vCard & Capture Visitor Details',
    summary:
      'Every JCI leader gets a public QR link that downloads their .vcf contact card and saves the visitor right back into their LEAD360 rolodex.',
    highlights: ['Instant .vcf Phone Save', 'Reciprocal Lead Capture', 'Event-Tagged Scans']
  }
];

export default function FlagshipProjectsSection({ onOpenMembers, onOpenBusinessNetwork }) {
  const [activeModeId, setActiveModeId] = useState('command');
  const [logoStyle, setLogoStyle] = useState('BLUE'); // 'BLUE' | 'NAVY' | 'GOLD'

  const activeMode = SHOWCASE_MODES.find((m) => m.id === activeModeId) || SHOWCASE_MODES[0];

  const qrDemoUrl = 'https://lead.jcitirupatiinnovations.com';
  const qrImg = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(
    qrDemoUrl
  )}&color=005696&bgcolor=ffffff&qzone=1`;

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
        {/* Editorial Section Header */}
        <div className="section-header" style={{ marginBottom: '42px' }}>
          <div className="badge-tag">
            <Rocket size={14} />
            <span>Digital Innovation Flagship • Incubated by JCI Tirupati Innovations</span>
          </div>
          <h2 className="section-title">Built In-House: JCI LEAD360 Platform</h2>
          <p className="section-subtitle">
            Not just a website — our chapter engineered a full leadership software suite running live at{' '}
            <a
              href="https://lead.jcitirupatiinnovations.com"
              target="_blank"
              rel="noreferrer"
              style={{ color: '#005696', fontWeight: '800', textDecoration: 'underline' }}
            >
              lead.jcitirupatiinnovations.com
            </a>{' '}
            with native Android &amp; iOS companion apps.
          </p>
        </div>

        {/* Interactive Dual-Panel Stage */}
        <div
          style={{
            background: 'radial-gradient(ellipse at top right, #0f3470 0%, #07193b 52%, #040d21 100%)',
            borderRadius: '30px',
            border: '1px solid rgba(56, 189, 248, 0.28)',
            boxShadow: '0 28px 64px -16px rgba(6, 18, 44, 0.38)',
            padding: 'clamp(22px, 4vw, 40px)',
            color: '#ffffff',
            position: 'relative',
            overflow: 'hidden'
          }}
        >
          {/* Background Subtle Architectural Grid */}
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              backgroundImage:
                'linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)',
              backgroundSize: '36px 36px',
              pointerEvents: 'none'
            }}
          />

          <div
            className="responsive-split-wide"
            style={{ position: 'relative', zIndex: 2, alignItems: 'center', gap: '32px' }}
          >
            {/* LEFT COLUMN: Interactive Feature Selector & Storytelling */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span
                  style={{
                    background: '#10b981',
                    color: '#ffffff',
                    fontSize: '0.68rem',
                    fontWeight: '800',
                    padding: '4px 10px',
                    borderRadius: '999px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    letterSpacing: '0.04em'
                  }}
                >
                  <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#ffffff' }} />
                  LIVE PRODUCTION SUITE
                </span>
                <span
                  style={{
                    background: 'rgba(245, 158, 11, 0.16)',
                    border: '1px solid rgba(251, 191, 36, 0.4)',
                    color: '#fde68a',
                    fontSize: '0.7rem',
                    fontWeight: '800',
                    padding: '4px 10px',
                    borderRadius: '999px'
                  }}
                >
                  Web • Android • iOS
                </span>
              </div>

              <div>
                <h3 style={{ fontSize: 'clamp(1.6rem, 3vw, 2.25rem)', fontWeight: '900', color: '#ffffff', margin: '0 0 8px 0', lineHeight: '1.14' }}>
                  JCI LEAD360
                </h3>
                <p style={{ fontSize: '0.92rem', color: '#bae6fd', fontWeight: '600', margin: '0 0 10px 0' }}>
                  Official Command Suite for JCI 2027 Leaders
                </p>
                <p style={{ fontSize: '0.88rem', color: '#cbd5e1', lineHeight: '1.6', margin: 0 }}>
                  Explore each live module below — click any tab to inspect the interactive preview on screen.
                </p>
              </div>

              {/* Interactive Module Switcher Tabs */}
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
                          ? 'linear-gradient(135deg, rgba(2, 132, 199, 0.36) 0%, rgba(56, 189, 248, 0.16) 100%)'
                          : 'rgba(255, 255, 255, 0.04)',
                        border: isActive
                          ? '1.5px solid rgba(56, 189, 248, 0.7)'
                          : '1px solid rgba(255, 255, 255, 0.1)',
                        borderRadius: '14px',
                        padding: '12px 14px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '12px',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                        <div
                          style={{
                            width: '36px',
                            height: '36px',
                            borderRadius: '10px',
                            background: isActive ? '#38bdf8' : 'rgba(255, 255, 255, 0.08)',
                            color: isActive ? '#06122c' : '#93c5fd',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0
                          }}
                        >
                          <Icon size={18} />
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: '0.88rem', fontWeight: '800', color: isActive ? '#ffffff' : '#e2e8f0' }}>
                            {mode.label}
                          </div>
                          {isActive && (
                            <div style={{ fontSize: '0.75rem', color: '#bae6fd', marginTop: '2px', lineHeight: '1.4' }}>
                              {mode.summary}
                            </div>
                          )}
                        </div>
                      </div>
                      <span
                        style={{
                          fontSize: '0.66rem',
                          fontWeight: '800',
                          color: isActive ? '#fde68a' : '#94a3b8',
                          background: isActive ? 'rgba(245, 158, 11, 0.2)' : 'rgba(255, 255, 255, 0.06)',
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
                  <span>Open JCI LEAD360</span>
                  <ArrowUpRight size={17} />
                </a>
                {onOpenBusinessNetwork && (
                  <button
                    type="button"
                    onClick={onOpenBusinessNetwork}
                    className="btn btn-outline-white"
                    style={{ borderRadius: '999px', padding: '12px 20px' }}
                  >
                    <Building2 size={15} />
                    <span>Explore B2B Hub</span>
                  </button>
                )}
              </div>
            </div>

            {/* RIGHT COLUMN: Interactive Browser + Floating Mobile Visual Stage */}
            <div style={{ position: 'relative', paddingBottom: '26px' }}>
              {/* Desktop Browser Window Frame */}
              <div
                style={{
                  background: '#081838',
                  border: '1px solid rgba(148, 163, 184, 0.28)',
                  borderRadius: '20px',
                  boxShadow: '0 24px 48px rgba(2, 6, 23, 0.65)',
                  overflow: 'hidden'
                }}
              >
                {/* Browser Top Chrome */}
                <div
                  style={{
                    background: 'rgba(15, 23, 42, 0.92)',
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
                  <span style={{ fontSize: '0.66rem', fontWeight: '800', color: '#34d399' }}>LIVE</span>
                </div>

                {/* Live Interactive Stage Canvas Based on Active Tab */}
                <div
                  style={{
                    minHeight: '340px',
                    background: 'radial-gradient(circle at top center, #0d3a7a 0%, #071e46 58%, #041028 100%)',
                    padding: '24px 20px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    alignItems: 'center',
                    position: 'relative'
                  }}
                >
                  {/* TAB 1 PREVIEW: Command Suite Portal (Mirrors user's real screenshot!) */}
                  {activeModeId === 'command' && (
                    <div style={{ width: '100%', maxWidth: '300px', textAlign: 'center' }}>
                      <div
                        style={{
                          width: '42px',
                          height: '42px',
                          margin: '0 auto 10px',
                          borderRadius: '12px',
                          background: 'linear-gradient(135deg, #38bdf8 0%, #0284c7 100%)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          boxShadow: '0 8px 20px rgba(56, 189, 248, 0.35)'
                        }}
                      >
                        <ShieldCheck size={22} color="#ffffff" />
                      </div>
                      <div style={{ fontSize: '1.1rem', fontWeight: '900', letterSpacing: '0.04em', color: '#ffffff' }}>
                        JCI LEAD360
                      </div>
                      <div style={{ fontSize: '0.68rem', color: '#93c5fd', marginBottom: '14px' }}>
                        Official Command Suite for JCI 2027 Leaders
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
                        <div style={{ fontWeight: '800', fontSize: '0.86rem', marginBottom: '10px' }}>
                          Sign In to Portal
                        </div>
                        <div style={{ background: '#f0f9ff', border: '1px solid #38bdf8', borderRadius: '8px', padding: '7px 10px', fontSize: '0.72rem', color: '#64748b', marginBottom: '8px' }}>
                          president@jcitirupati.com
                        </div>
                        <div style={{ background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '7px 10px', fontSize: '0.72rem', color: '#94a3b8', marginBottom: '10px' }}>
                          ••••••••••••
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
                          Sign In to Command Suite →
                        </a>
                      </div>
                    </div>
                  )}

                  {/* TAB 2 PREVIEW: Official JCI Logo Studio */}
                  {activeModeId === 'logo' && (
                    <div style={{ width: '100%', maxWidth: '350px', textAlign: 'center' }}>
                      <div style={{ fontSize: '0.7rem', fontWeight: '800', color: '#fbbf24', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '10px' }}>
                        Interactive Crest Generator Preview
                      </div>
                      <div
                        style={{
                          background:
                            logoStyle === 'NAVY'
                              ? '#0b1f44'
                              : logoStyle === 'GOLD'
                              ? 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)'
                              : '#ffffff',
                          borderRadius: '18px',
                          padding: '22px 18px',
                          border: logoStyle === 'NAVY' ? '1px solid rgba(56,189,248,0.4)' : '1px solid #e2e8f0',
                          marginBottom: '12px',
                          boxShadow: '0 14px 32px rgba(0, 0, 0, 0.35)'
                        }}
                      >
                        <div style={{ display: 'inline-flex', padding: '10px 18px', borderRadius: '14px', background: '#ffffff', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}>
                          <JciLogo height={48} />
                        </div>
                        <div style={{ marginTop: '10px', fontSize: '0.8rem', fontWeight: '800', color: logoStyle === 'NAVY' ? '#ffffff' : '#0b1f44' }}>
                          JCI Tirupati Innovations • Zone XXVI
                        </div>
                        <div style={{ fontSize: '0.68rem', color: logoStyle === 'NAVY' ? '#bae6fd' : '#64748b' }}>
                          Casing-Preserved Corporate Typography
                        </div>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'center', gap: '8px' }}>
                        {[
                          { id: 'BLUE', label: 'Corporate Blue' },
                          { id: 'NAVY', label: 'Social Dark' },
                          { id: 'GOLD', label: 'Chapter Gold' }
                        ].map((preset) => (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => setLogoStyle(preset.id)}
                            style={{
                              padding: '5px 10px',
                              borderRadius: '999px',
                              border: logoStyle === preset.id ? '1.5px solid #38bdf8' : '1px solid rgba(255,255,255,0.2)',
                              background: logoStyle === preset.id ? 'rgba(56, 189, 248, 0.25)' : 'rgba(255,255,255,0.06)',
                              color: '#ffffff',
                              fontSize: '0.7rem',
                              fontWeight: '700',
                              cursor: 'pointer'
                            }}
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* TAB 3 PREVIEW: Dynamic Flyer & Frame Engine */}
                  {activeModeId === 'flyer' && (
                    <div style={{ width: '100%', maxWidth: '330px' }}>
                      <div
                        style={{
                          background: 'linear-gradient(135deg, #1e1b4b 0%, #005696 60%, #0284c7 100%)',
                          border: '2px solid rgba(251, 191, 36, 0.6)',
                          borderRadius: '18px',
                          padding: '18px',
                          position: 'relative',
                          boxShadow: '0 18px 40px rgba(0, 0, 0, 0.45)'
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                          <div style={{ background: '#ffffff', padding: '4px 8px', borderRadius: '8px' }}>
                            <JciLogo height={24} />
                          </div>
                          <span style={{ background: '#f59e0b', color: '#06122c', fontSize: '0.64rem', fontWeight: '900', padding: '3px 8px', borderRadius: '999px' }}>
                            AUTO-FRAME STUDIO
                          </span>
                        </div>
                        <div style={{ fontSize: '0.68rem', fontWeight: '800', color: '#fde68a', letterSpacing: '0.06em' }}>
                          JCI INDIA • ZONE XXVI (26)
                        </div>
                        <div style={{ fontSize: '1.15rem', fontWeight: '900', color: '#ffffff', margin: '4px 0 8px', lineHeight: '1.2' }}>
                          Leadership Conclave &amp; Business Exchange 2027
                        </div>
                        <div style={{ background: 'rgba(255, 255, 255, 0.12)', borderRadius: '10px', padding: '9px 12px', fontSize: '0.72rem', color: '#e0f2fe', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span>Dynamic Officer Badge</span>
                          <span style={{ color: '#fbbf24', fontWeight: '800' }}>PNG Ready ↓</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 4 PREVIEW: QR Card & Contact Exchange */}
                  {activeModeId === 'qr' && (
                    <div
                      style={{
                        width: '100%',
                        maxWidth: '340px',
                        background: '#ffffff',
                        borderRadius: '18px',
                        padding: '18px',
                        color: '#0f172a',
                        boxShadow: '0 18px 38px rgba(0, 0, 0, 0.45)'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '12px' }}>
                        <img
                          src={qrImg}
                          alt="LEAD360 Exchange QR"
                          style={{ width: '82px', height: '82px', borderRadius: '10px', border: '1px solid #cbd5e1', flexShrink: 0 }}
                        />
                        <div>
                          <div style={{ fontSize: '0.68rem', fontWeight: '800', color: '#0284c7', textTransform: 'uppercase' }}>
                            Digital Visiting Card
                          </div>
                          <div style={{ fontSize: '0.96rem', fontWeight: '900', color: '#0b1f44' }}>
                            Instant Leader Exchange
                          </div>
                          <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '2px' }}>
                            Visitor scans QR → saves .vcf → auto-adds lead to Rolodex
                          </div>
                        </div>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                        <div style={{ background: '#eff6ff', borderRadius: '8px', padding: '7px 10px', fontSize: '0.72rem', fontWeight: '700', color: '#005696', display: 'flex', alignItems: 'center', gap: '5px', justifyContent: 'center' }}>
                          <Download size={13} /> Save Contact
                        </div>
                        <div style={{ background: '#ecfdf5', borderRadius: '8px', padding: '7px 10px', fontSize: '0.72rem', fontWeight: '700', color: '#059669', display: 'flex', alignItems: 'center', gap: '5px', justifyContent: 'center' }}>
                          <UserPlus size={13} /> Share Back
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Active Mode Check Highlights Bar */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '8px', marginTop: '18px' }}>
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

              {/* Floating Companion Mobile App Badge Card (Bottom-Right Corner) */}
              <div
                style={{
                  position: 'relative',
                  marginTop: '-22px',
                  marginLeft: 'auto',
                  marginRight: '14px',
                  maxWidth: '280px',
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
                    Android &amp; iOS Companion
                  </div>
                  <div style={{ fontSize: '0.68rem', color: '#64748b' }}>
                    Synced with lead.jcitirupatiinnovations.com
                  </div>
                </div>
                <a
                  href="https://lead.jcitirupatiinnovations.com"
                  target="_blank"
                  rel="noreferrer"
                  title="Launch JCI LEAD360"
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

        {/* Bottom Slim Bar Linking Both Ecosystems */}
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
              <strong style={{ color: '#0b1f44' }}>One Chapter Ecosystem:</strong> Leader Operations on{' '}
              <span style={{ color: '#005696', fontWeight: '800' }}>lead.jcitirupatiinnovations.com</span> + Member Storefronts &amp; B2B Hub on{' '}
              <span style={{ color: '#005696', fontWeight: '800' }}>jcitirupatiinnovations.com</span>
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
