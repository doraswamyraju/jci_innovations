import React from 'react';
import { ArrowLeft, Calendar, MapPin, Clock, Sparkles, ExternalLink, Building2 } from 'lucide-react';
import EventsSection from './EventsSection';
import PartnerBenefits from './PartnerBenefits';
import FlagshipProjectsSection from './FlagshipProjectsSection';
import MonthlyCalendarView from './MonthlyCalendarView';
import { getSiteSettings } from '../utils/siteSettings';
import { getVisibilityScopeBadge } from '../utils/chapters';

export default function ActivitiesPage({
  siteSettings,
  calendarEvents = [],
  projects = [],
  onBackHome,
  onOpenRegister,
  onSelectMember
}) {
  const liveSettings = siteSettings || getSiteSettings();
  const fallbackEvents = Array.isArray(liveSettings?.publicEvents) ? liveSettings.publicEvents : [];
  const scheduleItems =
    Array.isArray(calendarEvents) && calendarEvents.length > 0
      ? calendarEvents.filter((e) => e && e.publishToPublic !== false)
      : fallbackEvents;
  const publishedProjects = Array.isArray(projects)
    ? projects.filter((p) => p && String(p.visibilityScope || 'ALL_TIRUPATI_LOS').toUpperCase() !== 'MY_LO')
    : [];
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

      {/* Chapter Official Calendar Schedule (Interactive Monthly Calendar + Month Events) */}
      <section className="section-padding" style={{ background: '#ffffff' }}>
        <div className="container">
          <div className="section-header">
            <div className="badge-tag">
              <Calendar size={14} />
              <span>Official LO Calendar &amp; Schedule</span>
            </div>
            <h2 className="section-title">Monthly Chapter Calendar &amp; Programs</h2>
            <p className="section-subtitle">
              Browse any month to see scheduled General Body Meetings (GBMs), Zone XXVI leadership clinics, Tirupati Partner LO events, and community welfare drives.
            </p>
          </div>

          <MonthlyCalendarView events={scheduleItems} readOnlyPublic={true} />
        </div>
      </section>

      {/* Tirupati JCI Projects & Partner LO Promotions */}
      {publishedProjects.length > 0 && (
        <section className="section-padding" style={{ background: '#f8fafc' }}>
          <div className="container">
            <div className="section-header">
              <div className="badge-tag">
                <Sparkles size={14} />
                <span>Tirupati Inter-LO Projects &amp; Promotions</span>
              </div>
              <h2 className="section-title">Projects by Tirupati JCI Chapters</h2>
              <p className="section-subtitle">
                Flagship projects and community initiatives promoted by Presidents &amp; Secretaries across JCI Tirupati LOs.
              </p>
            </div>

            <div className="grid-3">
              {publishedProjects.map((proj) => {
                const isOtherLo = proj.chapter && proj.chapter !== 'JCI Tirupati Innovations';
                return (
                  <div
                    key={proj.id}
                    className="glass-card"
                    style={{ borderRadius: '20px', overflow: 'hidden', background: '#ffffff', display: 'flex', flexDirection: 'column' }}
                  >
                    <div
                      style={{
                        height: '170px',
                        position: 'relative',
                        background: isOtherLo
                          ? 'linear-gradient(135deg, #312e81 0%, #4f46e5 100%)'
                          : 'linear-gradient(135deg, #0b1f44 0%, #005696 100%)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      {proj.bannerImage ? (
                        <img src={proj.bannerImage} alt={proj.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        <Sparkles size={40} color="rgba(255,255,255,0.3)" />
                      )}
                      <span
                        style={{
                          position: 'absolute',
                          top: '12px',
                          left: '12px',
                          background: isOtherLo ? '#4f46e5' : '#005696',
                          color: '#ffffff',
                          fontSize: '0.72rem',
                          fontWeight: '800',
                          padding: '4px 10px',
                          borderRadius: '999px'
                        }}
                      >
                        {proj.chapter || 'JCI Tirupati Innovations'}
                      </span>
                    </div>

                    <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '10px', flex: 1 }}>
                      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', fontSize: '0.8rem', color: '#005696', fontWeight: '700' }}>
                        {proj.date && (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                            <Calendar size={14} /> {proj.date}
                          </span>
                        )}
                        {proj.time && (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                            <Clock size={14} /> {proj.time}
                          </span>
                        )}
                      </div>

                      <h3 style={{ fontSize: '1.15rem', fontWeight: '800', color: '#0b1f44', margin: 0 }}>
                        {proj.title}
                      </h3>
                      {(() => {
                        const badge = getVisibilityScopeBadge(proj);
                        return (
                          <span style={{ alignSelf: 'flex-start', background: badge.bg, color: badge.color, border: `1px solid ${badge.border}`, fontSize: '0.67rem', fontWeight: '800', padding: '2px 8px', borderRadius: '999px' }}>
                            {badge.label}
                          </span>
                        );
                      })()}

                      {proj.venue && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', color: '#64748b' }}>
                          <MapPin size={14} color="#d97706" />
                          <span>{proj.venue}</span>
                        </div>
                      )}

                      {proj.createdByName && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.75rem', color: '#475569' }}>
                          <Building2 size={13} />
                          <span>{proj.createdByName} ({proj.createdByDesignation || 'LO Leader'})</span>
                        </div>
                      )}

                      <p style={{ fontSize: '0.84rem', color: '#475569', lineHeight: 1.5, margin: 0, flex: 1 }}>
                        {proj.description}
                      </p>

                      {proj.registrationUrl && (
                        <a
                          href={proj.registrationUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-primary btn-sm"
                          style={{ marginTop: '8px', textDecoration: 'none', justifyContent: 'center' }}
                        >
                          <ExternalLink size={14} />
                          <span>Register / Learn More</span>
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Partner Benefits */}
      <PartnerBenefits siteSettings={liveSettings} onSelectMember={onSelectMember} onOpenRegister={onOpenRegister} />

      {/* Chapter Technology Projects (JCI LEAD360) */}
      <FlagshipProjectsSection />
    </div>
  );
}
