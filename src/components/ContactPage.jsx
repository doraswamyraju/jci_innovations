import React, { useState } from 'react';
import {
  ArrowLeft,
  MapPin,
  Phone,
  Mail,
  MessageCircle,
  Send,
  CheckCircle2,
  Award,
  Users
} from 'lucide-react';
import { getCategorizedMembers } from '../utils/memberData';

export default function ContactPage({ onBackHome, onNavigateMembers }) {
  const { pst } = getCategorizedMembers();
  const [form, setForm] = useState({ name: '', phone: '', email: '', topic: 'Membership Inquiry', message: '' });
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
  };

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

          <div style={{ maxWidth: '720px' }}>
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
              <span>Chapter Secretariat • Zone XXVI (26)</span>
            </div>

            <h1 style={{ fontSize: 'clamp(2rem, 4vw, 2.95rem)', fontWeight: '900', color: '#ffffff', marginBottom: '12px' }}>
              Contact JCI Tirupati Innovations
            </h1>
            <p style={{ fontSize: '1.02rem', color: '#cbd5e1', lineHeight: '1.65', margin: 0 }}>
              Reach out to our Chapter Secretariat or PST leadership for membership induction, sponsorship partnerships, and Zone XXVI event collaborations.
            </p>
          </div>
        </div>
      </section>

      {/* Contact Split Content */}
      <section className="section-padding">
        <div className="container">
          <div className="responsive-split-wide">
            {/* Left: Secretariat & PST Desk */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '22px', padding: '28px' }}>
                <h2 style={{ fontSize: '1.35rem', fontWeight: '800', color: '#0b1f44', marginBottom: '16px' }}>
                  Secretariat & Chapter Office
                </h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', fontSize: '0.92rem', color: '#334155' }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                    <MapPin size={18} color="#005696" style={{ marginTop: '3px', flexShrink: 0 }} />
                    <span>JCI Innovations Secretariat, Air Bypass Road, Tirupati, Andhra Pradesh - 517501</span>
                  </div>
                  <a href="tel:+919849012345" style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#005696', fontWeight: '700' }}>
                    <Phone size={17} />
                    <span>+91 98490 12345 / +91 94400 56789</span>
                  </a>
                  <a href="mailto:connect@jcitirupatiinnovations.org" style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#005696', fontWeight: '700', wordBreak: 'break-word' }}>
                    <Mail size={17} />
                    <span>connect@jcitirupatiinnovations.org</span>
                  </a>
                </div>

                <div style={{ marginTop: '20px', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <a
                    href="https://wa.me/919849012345?text=Hello%20JCI%20Tirupati%20Innovations%20Secretariat"
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-whatsapp btn-sm"
                    style={{ borderRadius: '999px' }}
                  >
                    <MessageCircle size={15} />
                    <span>WhatsApp Desk</span>
                  </a>
                  <button onClick={onNavigateMembers} className="btn btn-outline btn-sm" style={{ borderRadius: '999px', borderWidth: '1.5px' }}>
                    <Users size={15} />
                    <span>View PST & Roster</span>
                  </button>
                </div>
              </div>

              {/* PST Direct Cards */}
              <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '22px', padding: '24px' }}>
                <h3 style={{ fontSize: '1.1rem', fontWeight: '800', color: '#0b1f44', marginBottom: '14px' }}>
                  2026 PST Leadership Cabinet
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {pst.map((leader) => (
                    <div
                      key={leader.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: '10px',
                        padding: '12px',
                        background: '#f8fafc',
                        borderRadius: '14px',
                        border: '1px solid #e2e8f0'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <img src={leader.avatar} alt={leader.fullName} style={{ width: '44px', height: '44px', borderRadius: '50%', objectFit: 'cover' }} />
                        <div>
                          <div style={{ fontWeight: '800', fontSize: '0.92rem', color: '#0f172a' }}>{leader.fullName}</div>
                          <div style={{ fontSize: '0.76rem', fontWeight: '700', color: '#005696' }}>{leader.designation}</div>
                        </div>
                      </div>
                      <a href={`tel:${leader.phone}`} style={{ fontSize: '0.8rem', fontWeight: '700', color: '#059669' }}>
                        {leader.phone}
                      </a>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right: Interactive Inquiry Form */}
            <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '22px', padding: '28px', boxShadow: '0 8px 30px rgba(15, 23, 42, 0.05)' }}>
              {submitted ? (
                <div style={{ textAlign: 'center', padding: '32px 12px' }}>
                  <CheckCircle2 size={46} color="#10b981" style={{ marginBottom: '12px' }} />
                  <h3 style={{ fontSize: '1.35rem', fontWeight: '800', color: '#0b1f44', marginBottom: '8px' }}>
                    Message Received by Chapter Desk
                  </h3>
                  <p style={{ fontSize: '0.92rem', color: '#64748b', lineHeight: '1.6', marginBottom: '20px' }}>
                    Thank you, <strong>{form.name}</strong>! Our Chapter Secretary will respond to you on <strong>{form.phone}</strong> shortly.
                  </p>
                  <button
                    onClick={() => {
                      setSubmitted(false);
                      setForm({ name: '', phone: '', email: '', topic: 'Membership Inquiry', message: '' });
                    }}
                    className="btn btn-primary btn-sm"
                  >
                    Send Another Inquiry
                  </button>
                </div>
              ) : (
                <>
                  <h2 style={{ fontSize: '1.35rem', fontWeight: '800', color: '#0b1f44', marginBottom: '6px' }}>
                    Send a Message / Request Callback
                  </h2>
                  <p style={{ fontSize: '0.86rem', color: '#64748b', marginBottom: '20px' }}>
                    Interested in joining JCI Tirupati Innovations, partnering on an event, or connecting with a member business?
                  </p>

                  <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    <div className="responsive-grid-2">
                      <div>
                        <label style={{ fontSize: '0.76rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '4px' }}>
                          Your Name *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="Full name"
                          value={form.name}
                          onChange={(e) => setForm({ ...form, name: e.target.value })}
                          style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.88rem' }}
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: '0.76rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '4px' }}>
                          Phone / WhatsApp *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="+91 98490 00000"
                          value={form.phone}
                          onChange={(e) => setForm({ ...form, phone: e.target.value })}
                          style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.88rem' }}
                        />
                      </div>
                    </div>

                    <div className="responsive-grid-2">
                      <div>
                        <label style={{ fontSize: '0.76rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '4px' }}>
                          Email Address
                        </label>
                        <input
                          type="email"
                          placeholder="you@company.com"
                          value={form.email}
                          onChange={(e) => setForm({ ...form, email: e.target.value })}
                          style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.88rem' }}
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: '0.76rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '4px' }}>
                          Inquiry Topic
                        </label>
                        <select
                          value={form.topic}
                          onChange={(e) => setForm({ ...form, topic: e.target.value })}
                          style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.88rem', background: '#ffffff' }}
                        >
                          <option value="Membership Inquiry">Membership Inquiry</option>
                          <option value="B2B Trade & Directory">B2B Trade & Directory</option>
                          <option value="Event Sponsorship">Event Sponsorship</option>
                          <option value="Zone XXVI Collaboration">Zone XXVI Collaboration</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label style={{ fontSize: '0.76rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '4px' }}>
                        Message *
                      </label>
                      <textarea
                        rows={4}
                        required
                        placeholder="How can JCI Tirupati Innovations help you?"
                        value={form.message}
                        onChange={(e) => setForm({ ...form, message: e.target.value })}
                        style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.88rem', resize: 'vertical' }}
                      />
                    </div>

                    <button type="submit" className="btn btn-primary" style={{ borderRadius: '12px', padding: '12px' }}>
                      <Send size={16} />
                      <span>Submit Inquiry to Secretariat</span>
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
