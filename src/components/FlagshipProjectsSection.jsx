import React from 'react';
import {
  Rocket,
  ShieldCheck,
  Sparkles,
  QrCode,
  Layers,
  Smartphone,
  ArrowUpRight,
  Globe,
  Building2
} from 'lucide-react';

export default function FlagshipProjectsSection({ onOpenMembers, onOpenBusinessNetwork }) {
  return (
    <section
      id="projects"
      className="section-padding"
      style={{
        background: 'linear-gradient(180deg, #06122c 0%, #0a1b3f 60%, #0d2350 100%)',
        color: '#ffffff',
        position: 'relative',
        overflow: 'hidden'
      }}
    >
      {/* Ambient Radial Accents */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          top: '-100px',
          right: '6%',
          width: '380px',
          height: '380px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(56, 189, 248, 0.16) 0%, transparent 65%)',
          pointerEvents: 'none'
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          bottom: '-120px',
          left: '4%',
          width: '340px',
          height: '340px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(245, 158, 11, 0.14) 0%, transparent 65%)',
          pointerEvents: 'none'
        }}
      />

      <div className="container" style={{ position: 'relative', zIndex: 2 }}>
        {/* Header */}
        <div className="section-header">
          <div className="badge-tag badge-gold">
            <Rocket size={14} />
            <span>Technology &amp; Innovation Pillar • Chapter Projects</span>
          </div>
          <h2 className="section-title" style={{ color: '#ffffff' }}>
            Flagship Digital Projects by JCI Tirupati Innovations
          </h2>
          <p className="section-subtitle" style={{ color: '#cbd5e1' }}>
            Pioneering practical software platforms, mobile apps, and digital leadership suites built for JCI Zone XXVI (26) and Tirupati entrepreneurs.
          </p>
        </div>

        {/* Flagship Highlight Card: JCI LEAD360 */}
        <div
          style={{
            background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.08) 0%, rgba(2, 132, 199, 0.14) 100%)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            border: '1.5px solid rgba(56, 189, 248, 0.35)',
            borderRadius: '26px',
            padding: 'clamp(22px, 4vw, 36px)',
            boxShadow: '0 24px 56px rgba(4, 10, 23, 0.45)',
            marginBottom: '26px'
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between', gap: '20px', marginBottom: '24px' }}>
            <div style={{ maxWidth: '680px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '12px' }}>
                <span
                  style={{
                    background: '#10b981',
                    color: '#ffffff',
                    fontSize: '0.7rem',
                    fontWeight: '800',
                    padding: '4px 10px',
                    borderRadius: '999px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    letterSpacing: '0.04em'
                  }}
                >
                  <ShieldCheck size={12} />
                  <span>LIVE FLAGSHIP PROJECT</span>
                </span>
                <span
                  style={{
                    background: 'rgba(255, 255, 255, 0.1)',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    color: '#7dd3fc',
                    fontSize: '0.72rem',
                    fontWeight: '700',
                    padding: '4px 11px',
                    borderRadius: '999px'
                  }}
                >
                  lead.jcitirupatiinnovations.com
                </span>
              </div>

              <h3 style={{ fontSize: 'clamp(1.5rem, 3vw, 2.15rem)', fontWeight: '900', color: '#ffffff', margin: '0 0 8px 0', lineHeight: '1.15' }}>
                JCI LEAD360 — Command Suite for JCI Leaders
              </h3>
              <p style={{ fontSize: '0.96rem', color: '#cbd5e1', lineHeight: '1.65', margin: 0 }}>
                Dedicated leadership productivity &amp; branding platform incubated under JCI Tirupati Innovations — equipping chapter presidents and officers with instant brand generators, automated event flyers, and QR reciprocal contact exchange across Web, Android, and iOS.
              </p>
            </div>

            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
              <a
                href="https://lead.jcitirupatiinnovations.com"
                target="_blank"
                rel="noreferrer"
                className="btn btn-gold"
                style={{ borderRadius: '999px', padding: '12px 24px', fontWeight: '800', textDecoration: 'none' }}
              >
                <span>Launch JCI LEAD360</span>
                <ArrowUpRight size={17} />
              </a>
            </div>
          </div>

          {/* 4 Modules Strip */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(215px, 1fr))', gap: '14px' }}>
            {[
              {
                icon: Layers,
                title: 'Official JCI Logo Studio',
                desc: 'Generate authentic Color, Monochrome, and circular social LO crests with JCI-compliant typography.'
              },
              {
                icon: Sparkles,
                title: 'Dynamic Flyer & Frame Engine',
                desc: 'Automated campaign posters, chapter announcements, and leader spotlight frames in seconds.'
              },
              {
                icon: QrCode,
                title: 'QR Card & Contact Exchange',
                desc: 'Scannable leader profiles with reciprocal lead capture and instant phone .vcf contact downloads.'
              },
              {
                icon: Smartphone,
                title: 'Web, Android & iOS Apps',
                desc: 'Unified command portal synced seamlessly at lead.jcitirupatiinnovations.com.'
              }
            ].map((mod) => {
              const Icon = mod.icon;
              return (
                <div
                  key={mod.title}
                  style={{
                    background: 'rgba(6, 18, 44, 0.55)',
                    border: '1px solid rgba(255, 255, 255, 0.12)',
                    borderRadius: '16px',
                    padding: '16px'
                  }}
                >
                  <div
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '10px',
                      background: 'rgba(56, 189, 248, 0.16)',
                      color: '#38bdf8',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: '10px'
                    }}
                  >
                    <Icon size={18} />
                  </div>
                  <div style={{ fontSize: '0.92rem', fontWeight: '800', color: '#ffffff', marginBottom: '4px' }}>
                    {mod.title}
                  </div>
                  <div style={{ fontSize: '0.79rem', color: '#94a3b8', lineHeight: '1.5' }}>
                    {mod.desc}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Companion Ecosystem Strip: Main Hub */}
        <div
          style={{
            background: 'rgba(255, 255, 255, 0.05)',
            border: '1px solid rgba(255, 255, 255, 0.12)',
            borderRadius: '20px',
            padding: '20px 24px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '16px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', maxWidth: '640px' }}>
            <div
              style={{
                width: '46px',
                height: '46px',
                borderRadius: '12px',
                background: 'rgba(245, 158, 11, 0.16)',
                color: '#fbbf24',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
            >
              <Globe size={22} />
            </div>
            <div>
              <div style={{ fontSize: '0.98rem', fontWeight: '800', color: '#ffffff' }}>
                JCI Tirupati Innovations — Member Storefronts &amp; B2B Hub (jcitirupatiinnovations.com)
              </div>
              <div style={{ fontSize: '0.82rem', color: '#cbd5e1', lineHeight: '1.45', marginTop: '2px' }}>
                Dedicated multi-page member business websites, Pass-a-Connect CRM with real-time alerts, and 24-hour rotating Business of the Day.
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            {onOpenMembers && (
              <button
                type="button"
                onClick={onOpenMembers}
                className="btn btn-outline-white btn-sm"
                style={{ borderRadius: '999px' }}
              >
                <Building2 size={14} />
                <span>View Member Directory</span>
              </button>
            )}
            {onOpenBusinessNetwork && (
              <button
                type="button"
                onClick={onOpenBusinessNetwork}
                className="btn btn-primary btn-sm"
                style={{ borderRadius: '999px' }}
              >
                <span>Open Business Network</span>
                <ArrowUpRight size={14} />
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
