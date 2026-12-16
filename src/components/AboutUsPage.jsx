import React from 'react';
import {
  ArrowLeft,
  Award,
  Sparkles,
  Users,
  Globe,
  ShieldCheck,
  ArrowRight,
  Building2
} from 'lucide-react';
import PillarsSection from './PillarsSection';
import FlagshipProjectsSection from './FlagshipProjectsSection';
import { TIRUPATI_CHAPTERS, PRESIDENTIAL_TENURES } from '../data/mockData';

export default function AboutUsPage({ onBackHome, onNavigateMembers, onOpenRegister }) {
  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc' }}>
      {/* Hero Banner */}
      <section
        style={{
          background: 'radial-gradient(ellipse at top, #0f2b5c 0%, #08162f 60%, #040a17 100%)',
          color: '#ffffff',
          padding: '155px 0 64px'
        }}
      >
        <div className="container">
          <button
            onClick={onBackHome}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              background: 'rgba(255, 255, 255, 0.1)',
              border: '1px solid rgba(255, 255, 255, 0.22)',
              backdropFilter: 'blur(12px)',
              color: '#e0f2fe',
              padding: '7px 14px',
              borderRadius: '999px',
              fontSize: '0.8rem',
              fontWeight: '700',
              cursor: 'pointer',
              marginBottom: '22px'
            }}
          >
            <ArrowLeft size={15} />
            <span>Back to Home</span>
          </button>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '20px' }}>
            <div style={{ maxWidth: '760px' }}>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  background: 'rgba(245, 158, 11, 0.18)',
                  border: '1px solid rgba(251, 191, 36, 0.4)',
                  color: '#fef3c7',
                  padding: '5px 14px',
                  borderRadius: '999px',
                  fontSize: '0.76rem',
                  fontWeight: '800',
                  letterSpacing: '0.05em',
                  textTransform: 'uppercase',
                  marginBottom: '14px'
                }}
              >
                <Award size={14} color="#fbbf24" />
                <span>JCI India • Zone XXVI (26) • 4th LO of Tirupati</span>
              </div>

              <h1 style={{ fontSize: 'clamp(2rem, 4vw, 2.95rem)', fontWeight: '900', color: '#ffffff', marginBottom: '12px' }}>
                About JCI Tirupati Innovations
              </h1>
              <p style={{ fontSize: '1.02rem', color: '#cbd5e1', lineHeight: '1.65', margin: 0 }}>
                A vibrant Local Organization of young active citizens (aged 18–40) in Tirupati dedicated to leadership mastery, community service, and ethical entrepreneurial growth.
              </p>
            </div>

            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button onClick={onNavigateMembers} className="btn btn-primary" style={{ borderRadius: '999px' }}>
                <Users size={16} />
                <span>Meet PST & Members</span>
              </button>
              <button onClick={onOpenRegister} className="btn btn-gold" style={{ borderRadius: '999px' }}>
                <Sparkles size={16} />
                <span>Join Jaycee</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Mission, Vision & JCI Creed */}
      <section className="section-padding" style={{ background: '#f8fafc' }}>
        <div className="container">
          <div className="grid-3" style={{ marginBottom: '48px' }}>
            <div className="glass-card" style={{ padding: '28px', background: '#ffffff' }}>
              <div className="badge-tag">
                <Globe size={14} />
                <span>JCI Mission</span>
              </div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: '800', color: '#0b1f44', marginBottom: '10px' }}>
                Empowering Young Leaders
              </h3>
              <p style={{ fontSize: '0.92rem', color: '#475569', lineHeight: '1.65', margin: 0 }}>
                To provide leadership development opportunities that empower young people across Tirupati & Zone XXVI (26) to create positive economic and social change.
              </p>
            </div>

            <div className="glass-card" style={{ padding: '28px', background: '#ffffff' }}>
              <div className="badge-tag badge-gold">
                <Sparkles size={14} />
                <span>JCI Vision</span>
              </div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: '800', color: '#0b1f44', marginBottom: '10px' }}>
                A Connected Chapter Ecosystem
              </h3>
              <p style={{ fontSize: '0.92rem', color: '#475569', lineHeight: '1.65', margin: 0 }}>
                To be the foremost global network of young leaders — pioneering digital-first B2B trade connects, entrepreneurship clinics, and measurable civic impact in Tirupati.
              </p>
            </div>

            <div className="glass-card" style={{ padding: '28px', background: 'linear-gradient(135deg, #0b1f44 0%, #005696 100%)', color: '#ffffff' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: '800', color: '#fbbf24', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '10px' }}>
                TIRUPATI 4-LO ECOSYSTEM
              </div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: '800', color: '#ffffff', marginBottom: '12px' }}>
                Partner Local Organizations
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {TIRUPATI_CHAPTERS.map((ch) => (
                  <div
                    key={ch.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      background: 'rgba(255, 255, 255, 0.1)',
                      padding: '7px 12px',
                      borderRadius: '10px',
                      fontSize: '0.84rem'
                    }}
                  >
                    <span style={{ fontWeight: ch.isHost ? '800' : '600', color: ch.isHost ? '#fde047' : '#e2e8f0' }}>
                      {ch.name}
                    </span>
                    <span style={{ fontSize: '0.72rem', color: '#bae6fd' }}>{ch.code}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Presidential Continuity & Heritage */}
          <div style={{ background: '#ffffff', borderRadius: '22px', border: '1px solid #e2e8f0', padding: '28px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '18px' }}>
              <ShieldCheck size={22} color="#005696" />
              <h2 style={{ fontSize: '1.45rem', fontWeight: '800', color: '#0b1f44', margin: 0 }}>
                Presidential Governance & Heritage
              </h2>
            </div>

            <div className="grid-2">
              {PRESIDENTIAL_TENURES.map((ten) => (
                <div
                  key={ten.year}
                  style={{
                    background: '#f8fafc',
                    border: ten.status === 'ACTIVE_TENURE' ? '1.5px solid #005696' : '1px solid #e2e8f0',
                    borderRadius: '16px',
                    padding: '20px'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{ fontSize: '0.76rem', fontWeight: '800', color: '#005696' }}>TENURE {ten.year}</span>
                    <span
                      style={{
                        background: ten.status === 'ACTIVE_TENURE' ? '#dcfce7' : '#e0f2fe',
                        color: ten.status === 'ACTIVE_TENURE' ? '#065f46' : '#0369a1',
                        padding: '3px 10px',
                        borderRadius: '999px',
                        fontSize: '0.7rem',
                        fontWeight: '800'
                      }}
                    >
                      {ten.status === 'ACTIVE_TENURE' ? 'ACTIVE CABINET' : 'INCOMING CABINET'}
                    </span>
                  </div>
                  <h4 style={{ fontSize: '1.1rem', fontWeight: '800', color: '#0b1f44', marginBottom: '4px' }}>
                    {ten.theme}
                  </h4>
                  <div style={{ fontSize: '0.88rem', fontWeight: '700', color: '#b45309', marginBottom: '4px' }}>
                    President: {ten.president}
                  </div>
                  <div style={{ fontSize: '0.82rem', color: '#64748b' }}>
                    Secretary: {ten.secretary} • Treasurer: {ten.treasurer}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Full Interactive 10 Organizational Pillars */}
      <PillarsSection hidePageCta={true} />

      {/* Flagship Chapter Digital Projects (JCI LEAD360) */}
      <FlagshipProjectsSection onOpenMembers={onNavigateMembers} />
    </div>
  );
}
