import React from 'react';
import { ArrowLeft, Calendar, MapPin, Clock, Sparkles } from 'lucide-react';
import EventsSection from './EventsSection';
import PartnerBenefits from './PartnerBenefits';
import FlagshipProjectsSection from './FlagshipProjectsSection';
import { getSiteSettings } from '../utils/siteSettings';

export default function ActivitiesPage({ siteSettings, onBackHome, onOpenRegister, onSelectMember }) {
  const liveSettings = siteSettings || getSiteSettings();
  const scheduleItems = Array.isArray(liveSettings?.publicEvents) ? liveSettings.publicEvents : [];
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
            <div style={{ maxWidth: '740px' }}>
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
                <Calendar size={14} color="#fbbf24" />
                <span>Chapter Programs & Conclaves • Zone XXVI (26)</span>
              </div>

              <h1 style={{ fontSize: 'clamp(2rem, 4vw, 2.95rem)', fontWeight: '900', color: '#ffffff', marginBottom: '12px' }}>
                Chapter Activities, Events & Calendar
              </h1>
              <p style={{ fontSize: '1.02rem', color: '#cbd5e1', lineHeight: '1.65', margin: 0 }}>
                RSVP for upcoming trade expos, Walk the Talk 5K runs, training masterclasses, and General Body Meetings across Tirupati.
              </p>
            </div>

            <button onClick={onOpenRegister} className="btn btn-gold" style={{ borderRadius: '999px' }}>
              <Sparkles size={16} />
              <span>Join Jaycee to Participate</span>
            </button>
          </div>
        </div>
      </section>

      {/* Upcoming Events with Digital Pass RSVP */}
      <EventsSection siteSettings={liveSettings} onOpenRegister={onOpenRegister} hidePageCta={true} />

      {/* Chapter Official Calendar Schedule */}
      <section className="section-padding" style={{ background: '#ffffff' }}>
        <div className="container">
          <div className="section-header">
            <div className="badge-tag">
              <Calendar size={14} />
              <span>Official LO Schedule</span>
            </div>
            <h2 className="section-title">Upcoming Chapter Meetings & Initiatives</h2>
            <p className="section-subtitle">
              Scheduled General Body Meetings (GBMs), Zone XXVI leadership clinics, and community welfare drives.
            </p>
          </div>

          {scheduleItems.length > 0 ? (
            <div className="grid-2">
              {scheduleItems.map((item) => (
                <div
                  key={item.id}
                  className="glass-card"
                  style={{ padding: '24px', background: '#f8fafc', border: '1px solid #e2e8f0' }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
                    <span style={{ background: '#e0f2fe', color: '#0369a1', fontSize: '0.74rem', fontWeight: '800', padding: '4px 10px', borderRadius: '999px' }}>
                      {item.category || item.type || 'CHAPTER EVENT'}
                    </span>
                    <span style={{ fontSize: '0.78rem', fontWeight: '700', color: '#059669' }}>
                      {item.rsvpStatus || 'RSVP OPEN'}
                    </span>
                  </div>

                  <h3 style={{ fontSize: '1.15rem', fontWeight: '800', color: '#0b1f44', marginBottom: '10px' }}>
                    {item.title}
                  </h3>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '14px', fontSize: '0.82rem', color: '#475569', marginBottom: '10px' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                      <Calendar size={14} color="#005696" /> {item.date}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                      <Clock size={14} color="#005696" /> {item.time}
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '6px', fontSize: '0.82rem', color: '#64748b', marginBottom: '10px' }}>
                    <MapPin size={14} color="#0284c7" style={{ marginTop: '3px', flexShrink: 0 }} />
                    <span>{item.venue}</span>
                  </div>

                  <p style={{ fontSize: '0.85rem', color: '#475569', margin: 0, lineHeight: '1.5' }}>
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ background: '#f8fafc', borderRadius: '18px', border: '1px dashed #cbd5e1', padding: '32px', textAlign: 'center', color: '#64748b', fontSize: '0.9rem' }}>
              Official LO Chapter Calendar items will appear here as scheduled by Chapter Administration.
            </div>
          )}
        </div>
      </section>

      {/* Partner Benefits */}
      <PartnerBenefits siteSettings={liveSettings} onSelectMember={onSelectMember} onOpenRegister={onOpenRegister} />

      {/* Chapter Technology Projects (JCI LEAD360) */}
      <FlagshipProjectsSection />
    </div>
  );
}
