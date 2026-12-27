import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Heart,
  MapPin,
  Users,
  Phone,
  Upload,
  CheckCircle2,
  Share2,
  Check,
  Navigation,
  AlertTriangle,
  Copy
} from 'lucide-react';
import dogFeedersPoster from '../assets/dog-feeders-poster.jpg';
import TirupatiFeederMap from './TirupatiFeederMap';
import { DatabaseService } from '../services/databaseService';
import { readAndCompressImageFile } from '../utils/siteSettings';

export default function DogFeedersPage({ siteSettings, onBackHome }) {
  const [locations, setLocations] = useState([]);
  const [donors, setDonors] = useState([]);
  const [stats, setStats] = useState({ activeLocations: 0, totalLocations: 0, approvedDonors: 0, approvedVolunteers: 0 });
  const [settings, setSettings] = useState({ unitCostINR: 1500, feedBagCostINR: 800, contactPhone: '7997991101' });
  const [activeFormTab, setActiveFormTab] = useState('donate'); // 'donate' | 'suggest' | 'volunteer'
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [donorForm, setDonorForm] = useState({
    name: '',
    email: '',
    phone: '',
    contributionType: 'FEEDER',
    quantity: 1,
    amountINR: '',
    anonymous: false,
    utr: '',
    receiptImage: '',
    message: ''
  });

  const [suggestForm, setSuggestForm] = useState({
    name: '',
    email: '',
    phone: '',
    areaName: '',
    landmark: '',
    dogCount: '',
    notes: '',
    photoUrl: '',
    coords: { lat: 13.6288, lng: 79.4192 }
  });

  const [volForm, setVolForm] = useState({
    name: '',
    email: '',
    phone: '',
    area: '',
    role: 'Refilling & Water Care',
    availability: 'Weekends / Mornings',
    notes: ''
  });

  const qrConfig = siteSettings?.membershipPaymentQR || {};

  const loadData = async () => {
    const res = await DatabaseService.getDogFeeders(null);
    if (res?.ok && res.data) {
      setLocations(Array.isArray(res.data.locations) ? res.data.locations : []);
      setDonors(Array.isArray(res.data.publicDonors) ? res.data.publicDonors : (res.data.donors || []));
      if (res.data.stats) setStats(res.data.stats);
      if (res.data.settings) setSettings(res.data.settings);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleShare = async () => {
    const url = `${window.location.origin}/#projects/dog-feeders`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2200);
    } catch {
      // ignore
    }
  };

  const handleImagePick = async (e, target) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await readAndCompressImageFile(file, 900, false);
      if (target === 'receipt') setDonorForm((p) => ({ ...p, receiptImage: dataUrl }));
      else setSuggestForm((p) => ({ ...p, photoUrl: dataUrl }));
    } catch (err) {
      setErrorMsg(err.message || 'Could not process image.');
    }
  };

  const handleSubmitDonate = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setSubmitting(true);
    try {
      const calcAmount =
        donorForm.amountINR
          ? Number(donorForm.amountINR)
          : donorForm.contributionType === 'FEEDER'
          ? (Number(donorForm.quantity) || 1) * (settings.unitCostINR || 1500)
          : donorForm.contributionType === 'FEED'
          ? (Number(donorForm.quantity) || 1) * (settings.feedBagCostINR || 800)
          : 0;
      const res = await DatabaseService.submitDogFeederRequest({
        action: 'donate',
        ...donorForm,
        amountINR: calcAmount
      });
      if (res?.ok) {
        setSuccessMsg('Thank you! Your contribution details were sent to the project team. Once verified, your name will appear on the Donors Wall below.');
        setDonorForm({ name: '', email: '', phone: '', contributionType: 'FEEDER', quantity: 1, amountINR: '', anonymous: false, utr: '', receiptImage: '', message: '' });
      } else {
        setErrorMsg(res?.error || 'Submission failed. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitSuggest = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setSubmitting(true);
    try {
      const res = await DatabaseService.submitDogFeederRequest({
        action: 'suggest_location',
        name: suggestForm.name,
        email: suggestForm.email,
        phone: suggestForm.phone,
        areaName: suggestForm.areaName,
        landmark: suggestForm.landmark,
        dogCount: suggestForm.dogCount,
        notes: suggestForm.notes,
        photoUrl: suggestForm.photoUrl,
        lat: suggestForm.coords.lat,
        lng: suggestForm.coords.lng
      });
      if (res?.ok) {
        setSuccessMsg('Thank you! Your suggested location has been sent to our volunteers & Admin team to inspect and add to the map.');
        setSuggestForm({ name: '', email: '', phone: '', areaName: '', landmark: '', dogCount: '', notes: '', photoUrl: '', coords: { lat: 13.6288, lng: 79.4192 } });
      } else {
        setErrorMsg(res?.error || 'Could not submit location.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitVolunteer = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setSubmitting(true);
    try {
      const res = await DatabaseService.submitDogFeederRequest({
        action: 'volunteer',
        ...volForm
      });
      if (res?.ok) {
        setSuccessMsg('Welcome to the team! Our Dog Feeders coordinator will reach out on WhatsApp / phone soon.');
        setVolForm({ name: '', email: '', phone: '', area: '', role: 'Refilling & Water Care', availability: 'Weekends / Mornings', notes: '' });
      } else {
        setErrorMsg(res?.error || 'Could not submit volunteer registration.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleReportRefill = async (locId) => {
    const res = await DatabaseService.submitDogFeederRequest({ action: 'report_refill', locationId: locId });
    if (res?.ok) {
      loadData();
      alert('Thank you! Refill alert sent to the local volunteer team.');
    }
  };

  const scrollToSection = (id, tab) => {
    if (tab) setActiveFormTab(tab);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', paddingBottom: '80px' }}>
      {/* Hero Banner */}
      <section style={{ background: 'radial-gradient(ellipse at top, #0f2b5c 0%, #08162f 65%, #040a17 100%)', color: '#ffffff', padding: '140px 0 64px' }}>
        <div className="container">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '22px' }}>
            <button onClick={onBackHome} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.24)', color: '#e0f2fe', padding: '7px 14px', borderRadius: '999px', fontSize: '0.8rem', fontWeight: '700', cursor: 'pointer' }}>
              <ArrowLeft size={14} /> Back to Home
            </button>
            <button onClick={handleShare} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.24)', color: '#ffffff', padding: '7px 14px', borderRadius: '999px', fontSize: '0.78rem', fontWeight: '700', cursor: 'pointer' }}>
              {copiedUrl ? <Check size={14} color="#4ade80" /> : <Share2 size={14} />}
              {copiedUrl ? 'Page Link Copied!' : 'Share Project Page'}
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '32px', alignItems: 'center' }}>
            <div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'rgba(251,191,36,0.2)', border: '1px solid rgba(251,191,36,0.45)', color: '#fef3c7', padding: '5px 12px', borderRadius: '999px', fontSize: '0.72rem', fontWeight: '800', marginBottom: '12px' }}>
                <Heart size={13} /> PERMANENT COMMUNITY PROJECT • JCI TIRUPATI INNOVATIONS
              </div>
              <h1 style={{ fontSize: 'clamp(2rem, 4.2vw, 3.1rem)', fontWeight: '900', margin: '0 0 10px', lineHeight: '1.12' }}>
                Dog Feeders for Tirupati
              </h1>
              <p style={{ fontSize: '1.04rem', color: '#dbeafe', lineHeight: '1.65', marginBottom: '22px' }}>
                Let’s build a kinder Tirupati for animals. We install durable food &amp; water dispenser stations across the city maintained by sponsors, residents, and JCI volunteers.
              </p>

              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '24px' }}>
                <button onClick={() => scrollToSection('df-participate', 'donate')} className="btn btn-gold" style={{ borderRadius: '999px', padding: '12px 22px' }}>
                  <Heart size={15} /> Sponsor Feed / Feeder
                </button>
                <button onClick={() => scrollToSection('df-map-section')} className="btn btn-outline-white" style={{ borderRadius: '999px', padding: '12px 18px' }}>
                  <MapPin size={15} /> Live Feeder Map
                </button>
                <button onClick={() => scrollToSection('df-participate', 'suggest')} className="btn btn-outline-white" style={{ borderRadius: '999px', padding: '12px 18px' }}>
                  Suggest Location
                </button>
                <button onClick={() => scrollToSection('df-participate', 'volunteer')} className="btn btn-outline-white" style={{ borderRadius: '999px', padding: '12px 18px' }}>
                  <Users size={15} /> Volunteer
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', maxWidth: '460px' }}>
                <div style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.16)', borderRadius: '14px', padding: '12px', textAlign: 'center' }}>
                  <div style={{ fontSize: '1.5rem', fontWeight: '900', color: '#34d399' }}>{stats.activeLocations}</div>
                  <div style={{ fontSize: '0.7rem', color: '#cbd5e1' }}>Active Feeders</div>
                </div>
                <div style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.16)', borderRadius: '14px', padding: '12px', textAlign: 'center' }}>
                  <div style={{ fontSize: '1.5rem', fontWeight: '900', color: '#fbbf24' }}>{stats.approvedDonors}</div>
                  <div style={{ fontSize: '0.7rem', color: '#cbd5e1' }}>Donors</div>
                </div>
                <div style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.16)', borderRadius: '14px', padding: '12px', textAlign: 'center' }}>
                  <div style={{ fontSize: '1.5rem', fontWeight: '900', color: '#7dd3fc' }}>{stats.approvedVolunteers}</div>
                  <div style={{ fontSize: '0.7rem', color: '#cbd5e1' }}>Volunteers</div>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <img
                src={dogFeedersPoster}
                alt="Dog Feeders for Tirupati"
                style={{ width: '100%', maxWidth: '420px', borderRadius: '22px', boxShadow: '0 24px 60px rgba(0,0,0,0.45)', border: '2px solid rgba(255,255,255,0.18)' }}
              />
            </div>
          </div>
        </div>
      </section>

      <div className="container" style={{ marginTop: '42px', display: 'flex', flexDirection: 'column', gap: '42px' }}>
        {/* 1. LIVE INTERACTIVE TIRUPATI MAP */}
        <section id="df-map-section" style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '22px', padding: '26px', boxShadow: '0 10px 30px rgba(15,23,42,0.05)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
            <div>
              <div className="badge-tag" style={{ marginBottom: '6px' }}>
                <MapPin size={13} /> Live Installation Map
              </div>
              <h2 style={{ fontSize: '1.55rem', fontWeight: '900', color: '#0b1f44', margin: 0 }}>
                Feeder Locations Across Tirupati ({locations.length})
              </h2>
            </div>
            <button onClick={() => scrollToSection('df-participate', 'suggest')} className="btn btn-primary btn-sm" style={{ borderRadius: '999px' }}>
              + Suggest a Location
            </button>
          </div>

          <TirupatiFeederMap locations={locations} height="430px" />

          {locations.length > 0 && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '12px', marginTop: '20px' }}>
              {locations.map((loc) => (
                <div key={loc.id} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '14px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.68rem', fontWeight: '800', color: '#0369a1' }}>{loc.unitCode}</span>
                    <span style={{
                      fontSize: '0.66rem',
                      fontWeight: '800',
                      padding: '2px 8px',
                      borderRadius: '999px',
                      background: loc.status === 'ACTIVE' ? '#dcfce7' : loc.status === 'NEEDS_REFILL' ? '#fef3c7' : loc.status === 'PLANNED' ? '#e0f2fe' : '#fee2e2',
                      color: loc.status === 'ACTIVE' ? '#166534' : loc.status === 'NEEDS_REFILL' ? '#92400e' : loc.status === 'PLANNED' ? '#0369a1' : '#b91c1c'
                    }}>
                      {String(loc.status || 'ACTIVE').replace(/_/g, ' ')}
                    </span>
                  </div>
                  <div style={{ fontWeight: '800', fontSize: '0.94rem', color: '#0f172a' }}>{loc.areaName}</div>
                  {loc.landmark && <div style={{ fontSize: '0.76rem', color: '#64748b' }}>{loc.landmark}</div>}
                  {loc.sponsorName && <div style={{ fontSize: '0.74rem', color: '#047857', fontWeight: '700' }}>Sponsored by: {loc.sponsorName}</div>}
                  {loc.lastRefilledAt && <div style={{ fontSize: '0.72rem', color: '#64748b' }}>Last refilled: {loc.lastRefilledAt}</div>}
                  <div style={{ display: 'flex', gap: '8px', marginTop: '6px', flexWrap: 'wrap' }}>
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${loc.lat},${loc.lng}`}
                      target="_blank"
                      rel="noreferrer"
                      style={{ fontSize: '0.72rem', fontWeight: '700', color: '#005696', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '3px' }}
                    >
                      <Navigation size={12} /> Directions
                    </a>
                    {loc.status === 'ACTIVE' && (
                      <button
                        type="button"
                        onClick={() => handleReportRefill(loc.id)}
                        style={{ background: '#fffbeb', border: '1px solid #fcd34d', color: '#92400e', fontSize: '0.7rem', fontWeight: '700', padding: '2px 8px', borderRadius: '6px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '3px' }}
                      >
                        <AlertTriangle size={11} /> Report Empty
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 2. DONORS & SUPPORTERS WALL */}
        <section style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '22px', padding: '26px', boxShadow: '0 10px 30px rgba(15,23,42,0.05)' }}>
          <div style={{ marginBottom: '18px' }}>
            <div className="badge-tag badge-gold" style={{ marginBottom: '6px' }}>
              <Heart size={13} /> Donors &amp; Sponsors Wall
            </div>
            <h2 style={{ fontSize: '1.55rem', fontWeight: '900', color: '#0b1f44', margin: 0 }}>
              Kind Hearts Powering This Initiative ({donors.length})
            </h2>
          </div>

          {donors.length === 0 ? (
            <div style={{ background: '#fffbeb', border: '1px dashed #fcd34d', borderRadius: '14px', padding: '28px', textAlign: 'center', color: '#92400e', fontSize: '0.88rem' }}>
              Be among the first sponsors to appear on the Dog Feeders for Tirupati Donors Wall!
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '12px' }}>
              {donors.map((d) => (
                <div key={d.id} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderTop: '3px solid #f59e0b', borderRadius: '14px', padding: '14px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                    <span style={{ background: '#fef3c7', color: '#92400e', fontSize: '0.66rem', fontWeight: '800', padding: '2px 8px', borderRadius: '999px' }}>
                      {d.contributionType === 'FEEDER' ? `SPONSORED ${d.quantity || 1} FEEDER` : d.contributionType === 'FEED' ? `DONATED FEED` : 'CASH SUPPORT'}
                    </span>
                    {d.amountINR > 0 && (
                      <span style={{ fontSize: '0.78rem', fontWeight: '800', color: '#047857' }}>₹ {Number(d.amountINR).toLocaleString('en-IN')}</span>
                    )}
                  </div>
                  <div style={{ fontWeight: '800', fontSize: '0.96rem', color: '#0f172a' }}>{d.name}</div>
                  {d.message && <div style={{ fontSize: '0.76rem', color: '#475569', marginTop: '4px', fontStyle: 'italic' }}>"{d.message}"</div>}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 3. PARTICIPATE FORMS: DONATE / SUGGEST LOCATION / VOLUNTEER */}
        <section id="df-participate" style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '22px', padding: '28px', boxShadow: '0 10px 30px rgba(15,23,42,0.05)' }}>
          <h2 style={{ fontSize: '1.55rem', fontWeight: '900', color: '#0b1f44', margin: '0 0 6px' }}>
            Join the Impact in Tirupati
          </h2>
          <p style={{ fontSize: '0.88rem', color: '#64748b', margin: '0 0 18px' }}>
            Share your contact details to donate feed or sponsor a feeder, suggest a location on the map, or register as a volunteer.
          </p>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '20px' }}>
            {[
              { id: 'donate', label: 'Sponsor Feeder / Donate Feed' },
              { id: 'suggest', label: 'Suggest Feeder Location' },
              { id: 'volunteer', label: 'Become a Volunteer' }
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setActiveFormTab(t.id);
                  setSuccessMsg('');
                  setErrorMsg('');
                }}
                style={{
                  padding: '9px 16px',
                  borderRadius: '999px',
                  fontSize: '0.82rem',
                  fontWeight: '800',
                  cursor: 'pointer',
                  border: `1.5px solid ${activeFormTab === t.id ? '#005696' : '#cbd5e1'}`,
                  background: activeFormTab === t.id ? '#005696' : '#f8fafc',
                  color: activeFormTab === t.id ? '#ffffff' : '#334155'
                }}
              >
                {t.label}
              </button>
            ))}
          </div>

          {successMsg && (
            <div style={{ background: '#ecfdf5', border: '1px solid #86efac', color: '#065f46', borderRadius: '12px', padding: '12px 16px', marginBottom: '16px', fontSize: '0.86rem', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <CheckCircle2 size={18} /> <span>{successMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', borderRadius: '12px', padding: '12px 16px', marginBottom: '16px', fontSize: '0.84rem', fontWeight: '600' }}>
              {errorMsg}
            </div>
          )}

          {activeFormTab === 'donate' && (
            <form onSubmit={handleSubmitDonate} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '11px' }}>
                <input required type="text" placeholder="Your Full Name *" value={donorForm.name} onChange={(e) => setDonorForm({ ...donorForm, name: e.target.value })} style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.88rem' }} />
                <input required type="tel" placeholder="Phone / WhatsApp Number *" value={donorForm.phone} onChange={(e) => setDonorForm({ ...donorForm, phone: e.target.value })} style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.88rem' }} />
                <input required type="email" placeholder="Email Address *" value={donorForm.email} onChange={(e) => setDonorForm({ ...donorForm, email: e.target.value })} style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.88rem' }} />
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <select value={donorForm.contributionType} onChange={(e) => setDonorForm({ ...donorForm, contributionType: e.target.value })} style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.84rem' }}>
                    <option value="FEEDER">Sponsor a Feeder (₹ {settings.unitCostINR}/unit)</option>
                    <option value="FEED">Donate Dog Feed (₹ {settings.feedBagCostINR}/bag)</option>
                    <option value="CASH">Cash Contribution</option>
                  </select>
                  <input type="number" min="1" placeholder="Quantity" value={donorForm.quantity} onChange={(e) => setDonorForm({ ...donorForm, quantity: e.target.value })} style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.86rem' }} />
                </div>
                <input type="number" placeholder="Custom Amount in ₹ (Optional)" value={donorForm.amountINR} onChange={(e) => setDonorForm({ ...donorForm, amountINR: e.target.value })} style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.86rem' }} />
                <input type="text" placeholder="Dedication / Support Message (Optional)" value={donorForm.message} onChange={(e) => setDonorForm({ ...donorForm, message: e.target.value })} style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.86rem' }} />
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', color: '#475569' }}>
                  <input type="checkbox" checked={donorForm.anonymous} onChange={(e) => setDonorForm({ ...donorForm, anonymous: e.target.checked })} />
                  <span>Display as "Anonymous Well-Wisher" on public Donors Wall</span>
                </label>
              </div>

              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: '800', color: '#0369a1', textTransform: 'uppercase' }}>Optional Payment Proof (For Cash / Sponsorship)</div>
                {qrConfig.qrImageDataUrl && (
                  <img src={qrConfig.qrImageDataUrl} alt="Chapter Payment QR" style={{ width: '140px', height: '140px', objectFit: 'contain', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#fff', padding: '4px', margin: '0 auto' }} />
                )}
                {qrConfig.upiId && (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', fontSize: '0.78rem', fontWeight: '700' }}>
                    <span>UPI: {qrConfig.upiId}</span>
                    <button type="button" onClick={() => { navigator.clipboard.writeText(qrConfig.upiId); setCopiedUpi(true); setTimeout(() => setCopiedUpi(false), 1800); }} style={{ background: '#e0f2fe', color: '#0369a1', border: 'none', borderRadius: '6px', padding: '3px 7px', fontSize: '0.68rem', fontWeight: '700', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                      {copiedUpi ? <Check size={11} /> : <Copy size={11} />} {copiedUpi ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                )}
                <input type="text" placeholder="UTR / Transaction Ref (Optional)" value={donorForm.utr} onChange={(e) => setDonorForm({ ...donorForm, utr: e.target.value })} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem', background: '#fff' }} />
                <label style={{ background: '#fff', border: '1px dashed #38bdf8', color: '#0369a1', padding: '8px 12px', borderRadius: '8px', fontSize: '0.76rem', fontWeight: '700', cursor: 'pointer', textAlign: 'center', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '5px' }}>
                  <Upload size={14} /> {donorForm.receiptImage ? 'Receipt Attached ✓' : 'Attach Payment Screenshot'}
                  <input type="file" accept="image/*" onChange={(e) => handleImagePick(e, 'receipt')} style={{ display: 'none' }} />
                </label>
                <button type="submit" disabled={submitting} className="btn btn-gold" style={{ marginTop: 'auto', borderRadius: '10px', fontWeight: '800' }}>
                  {submitting ? 'Submitting...' : 'Submit Donor Pledge'}
                </button>
              </div>
            </form>
          )}

          {activeFormTab === 'suggest' && (
            <form onSubmit={handleSubmitSuggest} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <TirupatiFeederMap
                locations={locations}
                height="320px"
                pickMode
                pickedCoords={suggestForm.coords}
                onPickCoords={(coords) => setSuggestForm((p) => ({ ...p, coords }))}
              />
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
                <input required type="text" placeholder="Area / Street Name *" value={suggestForm.areaName} onChange={(e) => setSuggestForm({ ...suggestForm, areaName: e.target.value })} style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.86rem' }} />
                <input type="text" placeholder="Nearby Landmark" value={suggestForm.landmark} onChange={(e) => setSuggestForm({ ...suggestForm, landmark: e.target.value })} style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.86rem' }} />
                <input type="text" placeholder="Approx. No. of Dogs (e.g. 6-8)" value={suggestForm.dogCount} onChange={(e) => setSuggestForm({ ...suggestForm, dogCount: e.target.value })} style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.86rem' }} />
                <input required type="text" placeholder="Your Name *" value={suggestForm.name} onChange={(e) => setSuggestForm({ ...suggestForm, name: e.target.value })} style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.86rem' }} />
                <input required type="tel" placeholder="Your Phone / WhatsApp *" value={suggestForm.phone} onChange={(e) => setSuggestForm({ ...suggestForm, phone: e.target.value })} style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.86rem' }} />
                <input type="email" placeholder="Your Email (Optional)" value={suggestForm.email} onChange={(e) => setSuggestForm({ ...suggestForm, email: e.target.value })} style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.86rem' }} />
              </div>
              <textarea rows={2} placeholder="Why this spot needs a feeder / wall permission info..." value={suggestForm.notes} onChange={(e) => setSuggestForm({ ...suggestForm, notes: e.target.value })} style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.86rem' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                <label style={{ background: '#eff6ff', border: '1px dashed #38bdf8', color: '#0369a1', padding: '8px 14px', borderRadius: '8px', fontSize: '0.78rem', fontWeight: '700', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <Upload size={14} /> {suggestForm.photoUrl ? 'Spot Photo Attached ✓' : 'Upload Spot Photo (Optional)'}
                  <input type="file" accept="image/*" onChange={(e) => handleImagePick(e, 'spot')} style={{ display: 'none' }} />
                </label>
                <button type="submit" disabled={submitting} className="btn btn-primary" style={{ borderRadius: '10px', padding: '11px 24px' }}>
                  {submitting ? 'Submitting...' : 'Submit Suggested Location'}
                </button>
              </div>
            </form>
          )}

          {activeFormTab === 'volunteer' && (
            <form onSubmit={handleSubmitVolunteer} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
              <input required type="text" placeholder="Your Full Name *" value={volForm.name} onChange={(e) => setVolForm({ ...volForm, name: e.target.value })} style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.86rem' }} />
              <input required type="tel" placeholder="Phone / WhatsApp *" value={volForm.phone} onChange={(e) => setVolForm({ ...volForm, phone: e.target.value })} style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.86rem' }} />
              <input required type="email" placeholder="Email Address *" value={volForm.email} onChange={(e) => setVolForm({ ...volForm, email: e.target.value })} style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.86rem' }} />
              <input required type="text" placeholder="Preferred Area in Tirupati *" value={volForm.area} onChange={(e) => setVolForm({ ...volForm, area: e.target.value })} style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.86rem' }} />
              <select value={volForm.role} onChange={(e) => setVolForm({ ...volForm, role: e.target.value })} style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.84rem' }}>
                <option value="Refilling & Water Care">Refilling &amp; Water Care</option>
                <option value="Feeder Installation & Mounting">Feeder Installation &amp; Mounting</option>
                <option value="Cleaning & Maintenance">Cleaning &amp; Maintenance</option>
                <option value="Feed Collection & Donor Pickup">Feed Collection &amp; Donor Pickup</option>
              </select>
              <input type="text" placeholder="Availability (e.g. Daily morning / Weekends)" value={volForm.availability} onChange={(e) => setVolForm({ ...volForm, availability: e.target.value })} style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.86rem' }} />
              <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                <a href={`tel:${settings.contactPhone || '7997991101'}`} style={{ color: '#005696', fontWeight: '700', fontSize: '0.85rem', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <Phone size={15} /> Need help? Call / WhatsApp {settings.contactPhone || '7997991101'}
                </a>
                <button type="submit" disabled={submitting} className="btn btn-gold" style={{ borderRadius: '10px', padding: '11px 26px', fontWeight: '800' }}>
                  {submitting ? 'Registering...' : 'Register as Volunteer'}
                </button>
              </div>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
