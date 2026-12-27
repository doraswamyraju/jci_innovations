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
  Copy,
  ShieldCheck,
  Droplets,
  Sparkles,
  Award,
  Camera,
  ChevronDown,
  MessageCircle,
  ArrowRight,
  Star
} from 'lucide-react';
import dogFeedersPoster from '../assets/dog-feeders-poster.jpg';
import TirupatiFeederMap from './TirupatiFeederMap';
import { DatabaseService } from '../services/databaseService';
import { readAndCompressImageFile } from '../utils/siteSettings';

const CITY_GOAL_UNITS = 100;

const FAQS = [
  {
    q: 'Will I receive proof / photo of the feeder I sponsor?',
    a: 'Yes! Once your sponsored unit is mounted in Tirupati, our team pins its exact GPS location on the live map above and displays your name (or Anonymous, if you prefer) on both the Donors Wall and the map pin.'
  },
  {
    q: 'Who cleans and refills the feeders regularly?',
    a: 'Every unit is installed only after assigning a local Tirupati resident, shop owner, or registered JCI volunteer who checks food & clean drinking water regularly. Visitors can also tap "Report Empty" on any map pin.'
  },
  {
    q: 'Can I sponsor a feeder in memory of a loved one or for a birthday?',
    a: 'Absolutely! Add your dedication message in the sponsorship form (for example, "In loving memory of..." or "Celebrating Aarav\'s Birthday") and we will feature it proudly on the Supporters Wall.'
  },
  {
    q: 'Can I donate dog food bags instead of cash?',
    a: 'Yes! Select "Donate Dog Feed" in the form below and our volunteer team will coordinate pickup or drop-off in Tirupati.'
  }
];

export default function DogFeedersPage({ siteSettings, onBackHome }) {
  const [locations, setLocations] = useState([]);
  const [donors, setDonors] = useState([]);
  const [stats, setStats] = useState({ activeLocations: 0, totalLocations: 0, approvedDonors: 0, approvedVolunteers: 0 });
  const [settings, setSettings] = useState({ unitCostINR: 1500, feedBagCostINR: 800, contactPhone: '7997991101' });
  const [activeFormTab, setActiveFormTab] = useState('donate'); // 'donate' | 'suggest' | 'volunteer'
  const [mapFilter, setMapFilter] = useState('ALL');
  const [openFaq, setOpenFaq] = useState(0);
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
  const unitCost = Number(settings.unitCostINR) || 1500;
  const feedCost = Number(settings.feedBagCostINR) || 800;
  const helpline = settings.contactPhone || '7997991101';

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

  const progressUnits = Math.max(0, Number(stats.totalLocations) || locations.length);
  const progressPct = Math.min(100, Math.round((progressUnits / CITY_GOAL_UNITS) * 100));
  const filteredLocations = locations.filter((l) => mapFilter === 'ALL' || l.status === mapFilter);
  const totalRaisedINR = donors.reduce((s, d) => s + (Number(d.amountINR) || 0), 0);

  const computedDonateTotal =
    donorForm.amountINR
      ? Number(donorForm.amountINR)
      : donorForm.contributionType === 'FEEDER'
      ? (Number(donorForm.quantity) || 1) * unitCost
      : donorForm.contributionType === 'FEED'
      ? (Number(donorForm.quantity) || 1) * feedCost
      : 0;

  const scrollToSection = (id, tab) => {
    if (tab) {
      setActiveFormTab(tab);
      setSuccessMsg('');
      setErrorMsg('');
    }
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const chooseTier = (type, qty = 1, amount = '') => {
    setDonorForm((prev) => ({
      ...prev,
      contributionType: type,
      quantity: qty,
      amountINR: amount ? String(amount) : ''
    }));
    scrollToSection('df-participate', 'donate');
  };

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
      const res = await DatabaseService.submitDogFeederRequest({
        action: 'donate',
        ...donorForm,
        amountINR: computedDonateTotal
      });
      if (res?.ok) {
        setSuccessMsg('Thank you for your kindness! Our project team received your pledge and will verify & feature your name on the Supporters Wall shortly.');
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
    if (!suggestForm.photoUrl) {
      setErrorMsg('Please upload a clear photo of the proposed spot before submitting.');
      return;
    }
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
        setSuccessMsg('Spot received! Our volunteers will visit this Tirupati location, confirm wall access, and pin it on the live map.');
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
      const res = await DatabaseService.submitDogFeederRequest({ action: 'volunteer', ...volForm });
      if (res?.ok) {
        setSuccessMsg('Welcome to the kindness crew! Our Dog Feeders coordinator will reach out on WhatsApp / phone soon.');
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

  return (
    <div style={{ minHeight: '100vh', background: '#fffdf7', paddingBottom: '72px' }}>
      {/* ===================================================================
          1. EMOTIONAL, HIGH-CONVERTING HERO
         =================================================================== */}
      <section
        style={{
          position: 'relative',
          overflow: 'hidden',
          background: 'linear-gradient(135deg, #061833 0%, #0b3559 52%, #0d5c63 100%)',
          color: '#ffffff',
          padding: '136px 0 74px'
        }}
      >
        {/* Warm Radial Glow Orbs */}
        <div aria-hidden="true" style={{ position: 'absolute', top: '-120px', right: '-80px', width: '420px', height: '420px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(251,191,36,0.28) 0%, rgba(251,191,36,0) 70%)' }} />
        <div aria-hidden="true" style={{ position: 'absolute', bottom: '-140px', left: '-100px', width: '460px', height: '460px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(56,189,248,0.25) 0%, rgba(56,189,248,0) 70%)' }} />

        <div className="container" style={{ position: 'relative', zIndex: 2 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '26px' }}>
            <button onClick={onBackHome} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.24)', color: '#e0f2fe', padding: '7px 14px', borderRadius: '999px', fontSize: '0.8rem', fontWeight: '700', cursor: 'pointer', backdropFilter: 'blur(8px)' }}>
              <ArrowLeft size={14} /> Back to Home
            </button>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <a
                href={`https://wa.me/91${helpline.replace(/\D/g, '')}?text=${encodeURIComponent('Hi! I want to support Dog Feeders for Tirupati.')}`}
                target="_blank"
                rel="noreferrer"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'rgba(34,197,94,0.2)', border: '1px solid rgba(74,222,128,0.45)', color: '#dcfce7', padding: '7px 14px', borderRadius: '999px', fontSize: '0.78rem', fontWeight: '700', textDecoration: 'none' }}
              >
                <MessageCircle size={14} /> WhatsApp {helpline}
              </a>
              <button onClick={handleShare} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'rgba(255,255,255,0.14)', border: '1px solid rgba(255,255,255,0.25)', color: '#ffffff', padding: '7px 14px', borderRadius: '999px', fontSize: '0.78rem', fontWeight: '700', cursor: 'pointer' }}>
                {copiedUrl ? <Check size={14} color="#4ade80" /> : <Share2 size={14} />}
                {copiedUrl ? 'Copied!' : 'Share'}
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: '40px', alignItems: 'center' }}>
            <div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', background: 'rgba(251,191,36,0.2)', border: '1px solid rgba(251,191,36,0.55)', color: '#fef3c7', padding: '6px 14px', borderRadius: '999px', fontSize: '0.72rem', fontWeight: '800', letterSpacing: '0.04em', marginBottom: '16px' }}>
                <Sparkles size={13} /> JCI TIRUPATI INNOVATIONS • PERMANENT MISSION
              </div>

              <h1 style={{ fontSize: 'clamp(2.3rem, 5vw, 3.6rem)', fontWeight: '900', margin: '0 0 14px', lineHeight: '1.08', letterSpacing: '-0.02em' }}>
                No Street Dog in <span style={{ color: '#fbbf24' }}>Tirupati</span> Should Sleep Hungry.
              </h1>

              <p style={{ fontSize: '1.08rem', color: '#e0f2fe', lineHeight: '1.68', marginBottom: '24px', maxWidth: '580px' }}>
                For the price of one family dinner (<strong>₹{unitCost.toLocaleString('en-IN')}</strong>), you can put a permanent yellow food &amp; blue water station on a Tirupati street — pinned live on our city map with your name on it.
              </p>

              {/* Mission Goal Progress Card */}
              <div style={{ background: 'rgba(255,255,255,0.1)', backdropFilter: 'blur(12px)', border: '1px solid rgba(255,255,255,0.2)', borderRadius: '18px', padding: '16px 18px', marginBottom: '24px', maxWidth: '520px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '8px' }}>
                  <span style={{ fontSize: '0.78rem', fontWeight: '800', color: '#fef3c7', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    City Goal: {CITY_GOAL_UNITS} Feeder Stations
                  </span>
                  <span style={{ fontSize: '0.92rem', fontWeight: '900', color: '#ffffff' }}>
                    {progressUnits} / {CITY_GOAL_UNITS} <span style={{ color: '#fbbf24' }}>({progressPct}%)</span>
                  </span>
                </div>
                <div style={{ height: '12px', background: 'rgba(255,255,255,0.18)', borderRadius: '999px', overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${Math.max(progressUnits > 0 ? 6 : 2, progressPct)}%`, background: 'linear-gradient(90deg, #fbbf24 0%, #34d399 100%)', borderRadius: '999px', transition: 'width 0.6s ease' }} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.74rem', color: '#cbd5e1', marginTop: '8px', flexWrap: 'wrap', gap: '8px' }}>
                  <span>🐾 <strong>{stats.approvedDonors}</strong> kind donors</span>
                  <span>🤝 <strong>{stats.approvedVolunteers}</strong> volunteers</span>
                  {totalRaisedINR > 0 && <span>💛 <strong>₹{totalRaisedINR.toLocaleString('en-IN')}</strong> raised</span>}
                </div>
              </div>

              {/* Primary CTAs */}
              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                <button
                  onClick={() => chooseTier('FEEDER', 1)}
                  className="btn-df-pulse"
                  style={{
                    background: 'linear-gradient(90deg, #f59e0b 0%, #fbbf24 100%)',
                    color: '#1a0e00',
                    border: 'none',
                    padding: '15px 28px',
                    borderRadius: '999px',
                    fontSize: '0.98rem',
                    fontWeight: '900',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    boxShadow: '0 12px 28px rgba(245, 158, 11, 0.42)'
                  }}
                >
                  <Heart size={18} fill="#1a0e00" />
                  <span>Sponsor a Feeder (₹{unitCost.toLocaleString('en-IN')})</span>
                </button>
                <button
                  onClick={() => scrollToSection('df-tiers')}
                  style={{
                    background: 'rgba(255,255,255,0.14)',
                    color: '#ffffff',
                    border: '1.5px solid rgba(255,255,255,0.38)',
                    padding: '14px 22px',
                    borderRadius: '999px',
                    fontSize: '0.92rem',
                    fontWeight: '700',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <span>All Ways to Help</span>
                  <ArrowRight size={16} />
                </button>
              </div>
            </div>

            {/* Framed Poster with Floating Impact Badge */}
            <div style={{ display: 'flex', justifyContent: 'center', position: 'relative' }}>
              <div style={{ position: 'relative', maxWidth: '410px', width: '100%' }}>
                <div aria-hidden="true" style={{ position: 'absolute', inset: '-14px', borderRadius: '30px', background: 'linear-gradient(135deg, rgba(251,191,36,0.45), rgba(56,189,248,0.45))', filter: 'blur(26px)', opacity: 0.7 }} />
                <img
                  src={dogFeedersPoster}
                  alt="Dog Feeders for Tirupati"
                  style={{ position: 'relative', width: '100%', borderRadius: '24px', boxShadow: '0 26px 60px rgba(0,0,0,0.45)', border: '3px solid rgba(255,255,255,0.28)', display: 'block' }}
                />
                <div style={{ position: 'absolute', bottom: '-16px', left: '16px', right: '16px', background: '#ffffff', color: '#0b1f44', borderRadius: '14px', padding: '10px 14px', boxShadow: '0 14px 32px rgba(0,0,0,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{ width: '34px', height: '34px', borderRadius: '10px', background: '#fef3c7', color: '#b45309', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Droplets size={18} />
                    </div>
                    <div>
                      <div style={{ fontSize: '0.78rem', fontWeight: '900' }}>Food + Water Twin Unit</div>
                      <div style={{ fontSize: '0.68rem', color: '#64748b' }}>Weather-proof • Wall-mounted • Clean</div>
                    </div>
                  </div>
                  <span style={{ background: '#dcfce7', color: '#166534', fontSize: '0.68rem', fontWeight: '900', padding: '4px 8px', borderRadius: '999px' }}>100% OPEN</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================
          2. WHY THIS MATTERS (EMOTIONAL TRUST STRIP)
         =================================================================== */}
      <section className="container" style={{ marginTop: '48px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '18px' }}>
          {[
            { icon: Droplets, color: '#0284c7', bg: '#e0f2fe', title: 'Beat Tirupati Summers', desc: 'Clean drinking water & dry kibble dispensers prevent dehydration, garbage-eating, and conflict on busy streets.' },
            { icon: MapPin, color: '#059669', bg: '#dcfce7', title: 'Every Rupee Mapped', desc: 'Every sponsored feeder gets a unit code (DF-TPT-001) and a live pin on our public Tirupati map with your name.' },
            { icon: ShieldCheck, color: '#b45309', bg: '#fef3c7', title: 'Community-Cared Forever', desc: 'Not a one-day drive. Local shop owners, residents & JCI volunteers refill and report empty stations year-round.' }
          ].map((item, i) => {
            const Icon = item.icon;
            return (
              <div key={i} className="df-card-hover" style={{ background: '#ffffff', border: '1px solid #f1e8d3', borderRadius: '20px', padding: '24px', boxShadow: '0 8px 24px rgba(15,23,42,0.04)' }}>
                <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: item.bg, color: item.color, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '14px' }}>
                  <Icon size={24} />
                </div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: '800', color: '#0b1f44', margin: '0 0 6px' }}>{item.title}</h3>
                <p style={{ fontSize: '0.88rem', color: '#475569', margin: 0, lineHeight: '1.6' }}>{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* ===================================================================
          3. CHOOSE YOUR IMPACT — VISUAL TIER CARDS
         =================================================================== */}
      <section id="df-tiers" className="container" style={{ marginTop: '62px' }}>
        <div style={{ textAlign: 'center', maxWidth: '640px', margin: '0 auto 32px' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#fef3c7', color: '#92400e', padding: '5px 14px', borderRadius: '999px', fontSize: '0.72rem', fontWeight: '800', marginBottom: '10px' }}>
            <Star size={13} fill="#92400e" /> SMALL ACT, LIFELONG IMPACT
          </div>
          <h2 style={{ fontSize: 'clamp(1.8rem, 3.6vw, 2.5rem)', fontWeight: '900', color: '#0b1f44', margin: '0 0 8px' }}>
            Choose How You’d Like to Help
          </h2>
          <p style={{ fontSize: '0.96rem', color: '#475569', margin: 0 }}>
            Whether it’s ₹{feedCost} for dog food, ₹{unitCost} for a permanent feeder, or 15 minutes a week — every hand counts.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(245px, 1fr))', gap: '18px', alignItems: 'stretch' }}>
          {/* Tier 1: Feed */}
          <div className="df-card-hover" style={{ background: '#ffffff', border: '1.5px solid #e2e8f0', borderRadius: '22px', padding: '26px', display: 'flex', flexDirection: 'column' }}>
            <div style={{ fontSize: '0.72rem', fontWeight: '800', color: '#0284c7', textTransform: 'uppercase', marginBottom: '6px' }}>Nourish a Pack</div>
            <div style={{ fontSize: '2.1rem', fontWeight: '900', color: '#0b1f44' }}>₹{feedCost.toLocaleString('en-IN')}</div>
            <div style={{ fontSize: '0.78rem', color: '#64748b', marginBottom: '16px' }}>per large dog feed bag</div>
            <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 22px', fontSize: '0.84rem', color: '#334155', display: 'flex', flexDirection: 'column', gap: '9px', flex: 1 }}>
              <li>✓ Fills multiple street feeders</li>
              <li>✓ Nutritious, safe dry kibble</li>
              <li>✓ Featured on Donors Wall</li>
            </ul>
            <button onClick={() => chooseTier('FEED', 1)} style={{ width: '100%', padding: '12px', borderRadius: '12px', border: '1.5px solid #0284c7', background: '#eff6ff', color: '#005696', fontWeight: '800', fontSize: '0.86rem', cursor: 'pointer' }}>
              Donate Feed Bag
            </button>
          </div>

          {/* Tier 2: Sponsor 1 Feeder (MOST POPULAR) */}
          <div className="df-card-hover" style={{ background: 'linear-gradient(160deg, #0b1f44 0%, #004e89 100%)', color: '#ffffff', border: '2px solid #fbbf24', borderRadius: '24px', padding: '28px', display: 'flex', flexDirection: 'column', position: 'relative', boxShadow: '0 22px 44px rgba(11,31,68,0.28)', transform: 'translateY(-4px)' }}>
            <div style={{ position: 'absolute', top: '-12px', left: '50%', transform: 'translateX(-50%)', background: 'linear-gradient(90deg, #f59e0b, #fbbf24)', color: '#1a0e00', padding: '4px 14px', borderRadius: '999px', fontSize: '0.68rem', fontWeight: '900', letterSpacing: '0.05em', whiteSpace: 'nowrap' }}>
              ★ MOST IMPACTFUL
            </div>
            <div style={{ fontSize: '0.72rem', fontWeight: '800', color: '#fde68a', textTransform: 'uppercase', marginBottom: '6px' }}>Sponsor 1 Feeder Station</div>
            <div style={{ fontSize: '2.3rem', fontWeight: '900', color: '#ffffff' }}>₹{unitCost.toLocaleString('en-IN')}</div>
            <div style={{ fontSize: '0.78rem', color: '#bae6fd', marginBottom: '16px' }}>one-time • lasts for years</div>
            <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 22px', fontSize: '0.86rem', color: '#e0f2fe', display: 'flex', flexDirection: 'column', gap: '9px', flex: 1 }}>
              <li>✓ Full Food + Water twin dispenser</li>
              <li>✓ Wall mounting &amp; clamps included</li>
              <li>✓ Live GPS pin with your name</li>
              <li>✓ Great for birthdays &amp; memorials</li>
            </ul>
            <button onClick={() => chooseTier('FEEDER', 1)} style={{ width: '100%', padding: '13px', borderRadius: '12px', border: 'none', background: 'linear-gradient(90deg, #f59e0b, #fbbf24)', color: '#1a0e00', fontWeight: '900', fontSize: '0.92rem', cursor: 'pointer', boxShadow: '0 8px 20px rgba(245,158,11,0.35)' }}>
              Sponsor a Feeder Now →
            </button>
          </div>

          {/* Tier 3: Adopt a Street */}
          <div className="df-card-hover" style={{ background: '#ffffff', border: '1.5px solid #e2e8f0', borderRadius: '22px', padding: '26px', display: 'flex', flexDirection: 'column' }}>
            <div style={{ fontSize: '0.72rem', fontWeight: '800', color: '#059669', textTransform: 'uppercase', marginBottom: '6px' }}>Adopt a Street (5 Units)</div>
            <div style={{ fontSize: '2.1rem', fontWeight: '900', color: '#0b1f44' }}>₹{(unitCost * 5).toLocaleString('en-IN')}</div>
            <div style={{ fontSize: '0.78rem', color: '#64748b', marginBottom: '16px' }}>ideal for families &amp; businesses</div>
            <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 22px', fontSize: '0.84rem', color: '#334155', display: 'flex', flexDirection: 'column', gap: '9px', flex: 1 }}>
              <li>✓ 5 twin stations in one zone</li>
              <li>✓ First starter feed refill included</li>
              <li>✓ Highlighted as Zone Champion</li>
            </ul>
            <button onClick={() => chooseTier('FEEDER', 5)} style={{ width: '100%', padding: '12px', borderRadius: '12px', border: '1.5px solid #059669', background: '#ecfdf5', color: '#047857', fontWeight: '800', fontSize: '0.86rem', cursor: 'pointer' }}>
              Adopt 5 Feeders
            </button>
          </div>

          {/* Tier 4: Volunteer */}
          <div className="df-card-hover" style={{ background: '#ffffff', border: '1.5px solid #e2e8f0', borderRadius: '22px', padding: '26px', display: 'flex', flexDirection: 'column' }}>
            <div style={{ fontSize: '0.72rem', fontWeight: '800', color: '#7c3aed', textTransform: 'uppercase', marginBottom: '6px' }}>Become a Care Volunteer</div>
            <div style={{ fontSize: '2.1rem', fontWeight: '900', color: '#0b1f44' }}>₹0</div>
            <div style={{ fontSize: '0.78rem', color: '#64748b', marginBottom: '16px' }}>15 min • huge real-world impact</div>
            <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 22px', fontSize: '0.84rem', color: '#334155', display: 'flex', flexDirection: 'column', gap: '9px', flex: 1 }}>
              <li>✓ Refill water &amp; kibble near you</li>
              <li>✓ Help mount new units</li>
              <li>✓ Join Tirupati animal-care crew</li>
            </ul>
            <button onClick={() => scrollToSection('df-participate', 'volunteer')} style={{ width: '100%', padding: '12px', borderRadius: '12px', border: '1.5px solid #7c3aed', background: '#f5f3ff', color: '#5b21b6', fontWeight: '800', fontSize: '0.86rem', cursor: 'pointer' }}>
              Join as Volunteer
            </button>
          </div>
        </div>
      </section>

      {/* ===================================================================
          4. HOW IT WORKS (4 VISUAL STEPS)
         =================================================================== */}
      <section className="container" style={{ marginTop: '62px' }}>
        <div style={{ background: 'linear-gradient(135deg, #0b1f44 0%, #0f3a60 100%)', borderRadius: '26px', padding: '36px 28px', color: '#ffffff' }}>
          <div style={{ textAlign: 'center', marginBottom: '26px' }}>
            <div style={{ fontSize: '0.72rem', fontWeight: '800', color: '#fbbf24', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '6px' }}>Transparent From Day One</div>
            <h2 style={{ fontSize: '1.75rem', fontWeight: '900', margin: 0 }}>How Your Kindness Reaches a Street Dog</h2>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
            {[
              { step: '01', icon: Heart, title: 'You Pledge or Donate', desc: 'Pick a feeder, feed bag, or volunteer role in 30 seconds.' },
              { step: '02', icon: MapPin, title: 'We Install & Pin', desc: 'Volunteers mount the twin unit at a verified high-need Tirupati spot.' },
              { step: '03', icon: Camera, title: 'Photo & Attribution', desc: 'Your name & dedication appear on the live map pin & Donors Wall.' },
              { step: '04', icon: Award, title: 'Ongoing Care', desc: 'Local volunteers keep it clean and stocked week after week.' }
            ].map((s) => {
              const Icon = s.icon;
              return (
                <div key={s.step} style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.14)', borderRadius: '18px', padding: '20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <span style={{ fontSize: '1.5rem', fontWeight: '900', color: 'rgba(251,191,36,0.9)' }}>{s.step}</span>
                    <Icon size={20} color="#7dd3fc" />
                  </div>
                  <div style={{ fontWeight: '800', fontSize: '0.98rem', marginBottom: '4px' }}>{s.title}</div>
                  <div style={{ fontSize: '0.82rem', color: '#cbd5e1', lineHeight: '1.5' }}>{s.desc}</div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <div className="container" style={{ marginTop: '62px', display: 'flex', flexDirection: 'column', gap: '54px' }}>
        {/* ===================================================================
            5. LIVE INTERACTIVE TIRUPATI MAP
           =================================================================== */}
        <section id="df-map-section" style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '24px', padding: '28px', boxShadow: '0 14px 36px rgba(15,23,42,0.06)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '14px', marginBottom: '16px' }}>
            <div>
              <div style={{ fontSize: '0.72rem', fontWeight: '800', color: '#059669', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px' }}>
                📍 Live City Tracker
              </div>
              <h2 style={{ fontSize: '1.65rem', fontWeight: '900', color: '#0b1f44', margin: 0 }}>
                Feeder Locations Across Tirupati ({locations.length})
              </h2>
            </div>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {[
                { id: 'ALL', label: 'All Pins' },
                { id: 'ACTIVE', label: 'Active' },
                { id: 'NEEDS_REFILL', label: 'Needs Refill' },
                { id: 'PLANNED', label: 'Planned' }
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setMapFilter(f.id)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '999px',
                    fontSize: '0.74rem',
                    fontWeight: '700',
                    cursor: 'pointer',
                    border: `1px solid ${mapFilter === f.id ? '#005696' : '#cbd5e1'}`,
                    background: mapFilter === f.id ? '#005696' : '#f8fafc',
                    color: mapFilter === f.id ? '#ffffff' : '#334155'
                  }}
                >
                  {f.label}
                </button>
              ))}
              <button onClick={() => scrollToSection('df-participate', 'suggest')} style={{ background: '#fef3c7', border: '1px solid #fbbf24', color: '#92400e', padding: '6px 12px', borderRadius: '999px', fontSize: '0.74rem', fontWeight: '800', cursor: 'pointer' }}>
                + Suggest Spot
              </button>
            </div>
          </div>

          <TirupatiFeederMap locations={filteredLocations} height="430px" />

          {filteredLocations.length > 0 && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '12px', marginTop: '20px' }}>
              {filteredLocations.map((loc) => (
                <div key={loc.id} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '14px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {loc.photoUrl && (
                    <img src={loc.photoUrl} alt={loc.areaName} style={{ width: '100%', height: '140px', objectFit: 'cover', borderRadius: '10px', marginBottom: '4px', border: '1px solid #e2e8f0' }} />
                  )}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.68rem', fontWeight: '800', color: '#0369a1' }}>{loc.unitCode}</span>
                    <span style={{ fontSize: '0.66rem', fontWeight: '800', padding: '2px 8px', borderRadius: '999px', background: loc.status === 'ACTIVE' ? '#dcfce7' : loc.status === 'NEEDS_REFILL' ? '#fef3c7' : loc.status === 'PLANNED' ? '#e0f2fe' : '#fee2e2', color: loc.status === 'ACTIVE' ? '#166534' : loc.status === 'NEEDS_REFILL' ? '#92400e' : loc.status === 'PLANNED' ? '#0369a1' : '#b91c1c' }}>
                      {String(loc.status || 'ACTIVE').replace(/_/g, ' ')}
                    </span>
                  </div>
                  <div style={{ fontWeight: '800', fontSize: '0.96rem', color: '#0f172a' }}>{loc.areaName}</div>
                  {loc.landmark && <div style={{ fontSize: '0.76rem', color: '#64748b' }}>{loc.landmark}</div>}
                  {loc.sponsorName && <div style={{ fontSize: '0.75rem', color: '#047857', fontWeight: '700' }}>💛 Sponsored by {loc.sponsorName}</div>}
                  {loc.lastRefilledAt && <div style={{ fontSize: '0.72rem', color: '#64748b' }}>Last refilled: {loc.lastRefilledAt}</div>}
                  <div style={{ display: 'flex', gap: '8px', marginTop: '6px', flexWrap: 'wrap' }}>
                    <a href={`https://www.google.com/maps/search/?api=1&query=${loc.lat},${loc.lng}`} target="_blank" rel="noreferrer" style={{ fontSize: '0.72rem', fontWeight: '700', color: '#005696', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                      <Navigation size={12} /> Directions
                    </a>
                    {loc.status === 'ACTIVE' && (
                      <button type="button" onClick={() => handleReportRefill(loc.id)} style={{ background: '#fffbeb', border: '1px solid #fcd34d', color: '#92400e', fontSize: '0.7rem', fontWeight: '700', padding: '2px 8px', borderRadius: '6px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                        <AlertTriangle size={11} /> Report Empty
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* ===================================================================
            6. DONORS & FOUNDING SUPPORTERS WALL
           =================================================================== */}
        <section>
          <div style={{ textAlign: 'center', marginBottom: '24px' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#fef3c7', color: '#92400e', padding: '5px 14px', borderRadius: '999px', fontSize: '0.72rem', fontWeight: '800', marginBottom: '8px' }}>
              <Heart size={13} fill="#92400e" /> HALL OF KINDNESS
            </div>
            <h2 style={{ fontSize: '1.85rem', fontWeight: '900', color: '#0b1f44', margin: 0 }}>
              Our Supporters &amp; Donors ({donors.length})
            </h2>
          </div>

          {donors.length === 0 ? (
            <div style={{ background: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)', border: '2px solid #f59e0b', borderRadius: '24px', padding: '38px 24px', textAlign: 'center', boxShadow: '0 14px 36px rgba(245,158,11,0.16)' }}>
              <div style={{ width: '58px', height: '58px', borderRadius: '50%', background: '#ffffff', color: '#d97706', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px', boxShadow: '0 6px 16px rgba(245,158,11,0.22)' }}>
                <Award size={30} />
              </div>
              <h3 style={{ fontSize: '1.4rem', fontWeight: '900', color: '#78350f', margin: '0 0 8px' }}>
                Claim Spot #1 — Become a Founding Sponsor!
              </h3>
              <p style={{ fontSize: '0.94rem', color: '#92400e', maxWidth: '520px', margin: '0 auto 20px', lineHeight: '1.6' }}>
                The very first feeders in Tirupati are being installed right now. Sponsor our first unit and inspire hundreds of citizens to follow your lead.
              </p>
              <button onClick={() => chooseTier('FEEDER', 1)} style={{ background: '#0b1f44', color: '#ffffff', border: 'none', padding: '13px 28px', borderRadius: '999px', fontSize: '0.92rem', fontWeight: '800', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                <Heart size={16} fill="#fbbf24" color="#fbbf24" />
                <span>Be Our First Sponsor (₹{unitCost.toLocaleString('en-IN')})</span>
              </button>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '14px' }}>
              {donors.map((d) => (
                <div key={d.id} className="df-card-hover" style={{ background: '#ffffff', border: '1px solid #fde68a', borderTop: '4px solid #f59e0b', borderRadius: '18px', padding: '18px', boxShadow: '0 6px 20px rgba(15,23,42,0.04)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <span style={{ background: '#fef3c7', color: '#92400e', fontSize: '0.68rem', fontWeight: '800', padding: '3px 9px', borderRadius: '999px' }}>
                      {d.contributionType === 'FEEDER' ? `SPONSORED ${d.quantity || 1} FEEDER` : d.contributionType === 'FEED' ? 'DONATED FEED' : 'SUPPORTER'}
                    </span>
                    {d.amountINR > 0 && <span style={{ fontSize: '0.82rem', fontWeight: '900', color: '#047857' }}>₹{Number(d.amountINR).toLocaleString('en-IN')}</span>}
                  </div>
                  <div style={{ fontWeight: '900', fontSize: '1.02rem', color: '#0b1f44' }}>{d.name}</div>
                  {d.message && <div style={{ fontSize: '0.8rem', color: '#475569', marginTop: '6px', fontStyle: 'italic', lineHeight: '1.45' }}>"{d.message}"</div>}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* ===================================================================
            7. PARTICIPATE HUB (DONATE / SUGGEST / VOLUNTEER)
           =================================================================== */}
        <section id="df-participate" style={{ background: '#ffffff', border: '2px solid #bae6fd', borderRadius: '26px', padding: '32px', boxShadow: '0 18px 46px rgba(0,86,150,0.08)' }}>
          <div style={{ textAlign: 'center', marginBottom: '22px' }}>
            <h2 style={{ fontSize: '1.85rem', fontWeight: '900', color: '#0b1f44', margin: '0 0 6px' }}>
              Be the Reason a Dog Eats Today
            </h2>
            <p style={{ fontSize: '0.92rem', color: '#64748b', margin: 0 }}>
              Takes less than a minute. We’ll share updates &amp; photos on WhatsApp or Email.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'center', marginBottom: '24px' }}>
            {[
              { id: 'donate', label: '💛 Sponsor / Donate' },
              { id: 'suggest', label: '📍 Suggest Location' },
              { id: 'volunteer', label: '🤝 Become a Volunteer' }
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
                  padding: '10px 20px',
                  borderRadius: '999px',
                  fontSize: '0.86rem',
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
            <div style={{ background: '#ecfdf5', border: '1.5px solid #34d399', color: '#065f46', borderRadius: '14px', padding: '14px 18px', marginBottom: '18px', fontSize: '0.88rem', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <CheckCircle2 size={22} /> <span>{successMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', borderRadius: '12px', padding: '12px 16px', marginBottom: '16px', fontSize: '0.84rem', fontWeight: '600' }}>
              {errorMsg}
            </div>
          )}

          {activeFormTab === 'donate' && (
            <form onSubmit={handleSubmitDonate} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))', gap: '20px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <input required type="text" placeholder="Your Full Name *" value={donorForm.name} onChange={(e) => setDonorForm({ ...donorForm, name: e.target.value })} style={{ padding: '11px 14px', borderRadius: '12px', border: '1.5px solid #cbd5e1', fontSize: '0.9rem' }} />
                <input required type="tel" placeholder="Phone / WhatsApp Number *" value={donorForm.phone} onChange={(e) => setDonorForm({ ...donorForm, phone: e.target.value })} style={{ padding: '11px 14px', borderRadius: '12px', border: '1.5px solid #cbd5e1', fontSize: '0.9rem' }} />
                <input required type="email" placeholder="Email Address *" value={donorForm.email} onChange={(e) => setDonorForm({ ...donorForm, email: e.target.value })} style={{ padding: '11px 14px', borderRadius: '12px', border: '1.5px solid #cbd5e1', fontSize: '0.9rem' }} />
                <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 0.6fr', gap: '10px' }}>
                  <select value={donorForm.contributionType} onChange={(e) => setDonorForm({ ...donorForm, contributionType: e.target.value })} style={{ padding: '11px 12px', borderRadius: '12px', border: '1.5px solid #cbd5e1', fontSize: '0.86rem' }}>
                    <option value="FEEDER">Sponsor Feeder (₹{unitCost}/unit)</option>
                    <option value="FEED">Donate Feed (₹{feedCost}/bag)</option>
                    <option value="CASH">Cash Support</option>
                  </select>
                  <input type="number" min="1" placeholder="Qty" value={donorForm.quantity} onChange={(e) => setDonorForm({ ...donorForm, quantity: e.target.value })} style={{ padding: '11px 12px', borderRadius: '12px', border: '1.5px solid #cbd5e1', fontSize: '0.88rem' }} />
                </div>
                <input type="number" placeholder="Custom Amount in ₹ (Optional)" value={donorForm.amountINR} onChange={(e) => setDonorForm({ ...donorForm, amountINR: e.target.value })} style={{ padding: '11px 14px', borderRadius: '12px', border: '1.5px solid #cbd5e1', fontSize: '0.88rem' }} />
                <input type="text" placeholder="Dedication (e.g. In memory of / Birthday wish)" value={donorForm.message} onChange={(e) => setDonorForm({ ...donorForm, message: e.target.value })} style={{ padding: '11px 14px', borderRadius: '12px', border: '1.5px solid #cbd5e1', fontSize: '0.88rem' }} />
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', color: '#475569' }}>
                  <input type="checkbox" checked={donorForm.anonymous} onChange={(e) => setDonorForm({ ...donorForm, anonymous: e.target.checked })} />
                  <span>Show as "Anonymous Well-Wisher" on Donors Wall</span>
                </label>
              </div>

              <div style={{ background: 'linear-gradient(180deg, #f8fafc 0%, #eff6ff 100%)', border: '1.5px solid #bfdbfe', borderRadius: '18px', padding: '18px', display: 'flex', flexDirection: 'column', gap: '11px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.72rem', fontWeight: '800', color: '#0369a1', textTransform: 'uppercase' }}>Contribution Summary</span>
                  <span style={{ fontSize: '1.35rem', fontWeight: '900', color: '#0b1f44' }}>
                    {computedDonateTotal > 0 ? `₹${computedDonateTotal.toLocaleString('en-IN')}` : 'Custom'}
                  </span>
                </div>
                {qrConfig.qrImageDataUrl && (
                  <img src={qrConfig.qrImageDataUrl} alt="Chapter Payment QR" style={{ width: '150px', height: '150px', objectFit: 'contain', borderRadius: '12px', border: '1px solid #cbd5e1', background: '#fff', padding: '6px', margin: '0 auto' }} />
                )}
                {qrConfig.upiId && (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', fontSize: '0.8rem', fontWeight: '700' }}>
                    <span>UPI: {qrConfig.upiId}</span>
                    <button type="button" onClick={() => { navigator.clipboard.writeText(qrConfig.upiId); setCopiedUpi(true); setTimeout(() => setCopiedUpi(false), 1800); }} style={{ background: '#ffffff', color: '#005696', border: '1px solid #bfdbfe', borderRadius: '6px', padding: '3px 8px', fontSize: '0.68rem', fontWeight: '700', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                      {copiedUpi ? <Check size={11} /> : <Copy size={11} />} {copiedUpi ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                )}
                <input type="text" placeholder="UTR / Ref No. (Optional if paying later)" value={donorForm.utr} onChange={(e) => setDonorForm({ ...donorForm, utr: e.target.value })} style={{ padding: '9px 11px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '0.82rem', background: '#fff' }} />
                <label style={{ background: '#fff', border: '1.5px dashed #38bdf8', color: '#0369a1', padding: '8px 12px', borderRadius: '10px', fontSize: '0.78rem', fontWeight: '700', cursor: 'pointer', textAlign: 'center', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '5px' }}>
                  <Upload size={14} /> {donorForm.receiptImage ? 'Screenshot Attached ✓' : 'Attach Payment Screenshot'}
                  <input type="file" accept="image/*" onChange={(e) => handleImagePick(e, 'receipt')} style={{ display: 'none' }} />
                </label>
                {donorForm.receiptImage && (
                  <img src={donorForm.receiptImage} alt="Receipt preview" style={{ maxHeight: '90px', margin: '0 auto', borderRadius: '8px', border: '1px solid #bae6fd' }} />
                )}
                <button type="submit" disabled={submitting} style={{ marginTop: 'auto', background: 'linear-gradient(90deg, #f59e0b 0%, #fbbf24 100%)', color: '#1a0e00', border: 'none', padding: '13px', borderRadius: '12px', fontSize: '0.94rem', fontWeight: '900', cursor: 'pointer', boxShadow: '0 8px 20px rgba(245,158,11,0.3)' }}>
                  {submitting ? 'Submitting Pledge...' : 'Confirm My Contribution →'}
                </button>
                <div style={{ fontSize: '0.7rem', color: '#64748b', textAlign: 'center' }}>
                  No payment yet? You can still submit your pledge and our team will contact you.
                </div>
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
                <input required type="text" placeholder="Area / Street Name *" value={suggestForm.areaName} onChange={(e) => setSuggestForm({ ...suggestForm, areaName: e.target.value })} style={{ padding: '10px 12px', borderRadius: '10px', border: '1.5px solid #cbd5e1', fontSize: '0.86rem' }} />
                <input type="text" placeholder="Nearby Landmark" value={suggestForm.landmark} onChange={(e) => setSuggestForm({ ...suggestForm, landmark: e.target.value })} style={{ padding: '10px 12px', borderRadius: '10px', border: '1.5px solid #cbd5e1', fontSize: '0.86rem' }} />
                <input type="text" placeholder="Approx. No. of Dogs (e.g. 6–8)" value={suggestForm.dogCount} onChange={(e) => setSuggestForm({ ...suggestForm, dogCount: e.target.value })} style={{ padding: '10px 12px', borderRadius: '10px', border: '1.5px solid #cbd5e1', fontSize: '0.86rem' }} />
                <input required type="text" placeholder="Your Name *" value={suggestForm.name} onChange={(e) => setSuggestForm({ ...suggestForm, name: e.target.value })} style={{ padding: '10px 12px', borderRadius: '10px', border: '1.5px solid #cbd5e1', fontSize: '0.86rem' }} />
                <input required type="tel" placeholder="Your Phone / WhatsApp *" value={suggestForm.phone} onChange={(e) => setSuggestForm({ ...suggestForm, phone: e.target.value })} style={{ padding: '10px 12px', borderRadius: '10px', border: '1.5px solid #cbd5e1', fontSize: '0.86rem' }} />
                <input type="email" placeholder="Your Email (Optional)" value={suggestForm.email} onChange={(e) => setSuggestForm({ ...suggestForm, email: e.target.value })} style={{ padding: '10px 12px', borderRadius: '10px', border: '1.5px solid #cbd5e1', fontSize: '0.86rem' }} />
              </div>
              <textarea rows={2} placeholder="Why this spot needs a feeder / wall permission info..." value={suggestForm.notes} onChange={(e) => setSuggestForm({ ...suggestForm, notes: e.target.value })} style={{ padding: '10px 12px', borderRadius: '10px', border: '1.5px solid #cbd5e1', fontSize: '0.86rem' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', background: '#f8fafc', border: `1.5px dashed ${suggestForm.photoUrl ? '#10b981' : '#f59e0b'}`, borderRadius: '12px', padding: '12px 14px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                  <label style={{ background: suggestForm.photoUrl ? '#ecfdf5' : '#fffbeb', border: `1px solid ${suggestForm.photoUrl ? '#86efac' : '#fcd34d'}`, color: suggestForm.photoUrl ? '#065f46' : '#92400e', padding: '9px 14px', borderRadius: '10px', fontSize: '0.8rem', fontWeight: '800', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <Upload size={14} /> {suggestForm.photoUrl ? 'Replace Spot Photo ✓' : 'Upload Spot Photo * (Mandatory)'}
                    <input type="file" accept="image/*" capture="environment" onChange={(e) => handleImagePick(e, 'spot')} style={{ display: 'none' }} />
                  </label>
                  {suggestForm.photoUrl ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <img src={suggestForm.photoUrl} alt="Spot preview" style={{ width: '58px', height: '44px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #86efac' }} />
                      <button type="button" onClick={() => setSuggestForm((p) => ({ ...p, photoUrl: '' }))} style={{ background: '#fee2e2', color: '#dc2626', border: 'none', borderRadius: '6px', padding: '4px 8px', fontSize: '0.7rem', fontWeight: '700', cursor: 'pointer' }}>Remove</button>
                    </div>
                  ) : (
                    <span style={{ fontSize: '0.74rem', color: '#92400e', fontWeight: '600' }}>Please snap or upload a clear photo of the wall / spot.</span>
                  )}
                </div>
                <button type="submit" disabled={submitting} className="btn btn-primary" style={{ borderRadius: '10px', padding: '12px 26px' }}>
                  {submitting ? 'Submitting...' : 'Submit Suggested Location'}
                </button>
              </div>
            </form>
          )}

          {activeFormTab === 'volunteer' && (
            <form onSubmit={handleSubmitVolunteer} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
              <input required type="text" placeholder="Your Full Name *" value={volForm.name} onChange={(e) => setVolForm({ ...volForm, name: e.target.value })} style={{ padding: '11px 12px', borderRadius: '10px', border: '1.5px solid #cbd5e1', fontSize: '0.88rem' }} />
              <input required type="tel" placeholder="Phone / WhatsApp *" value={volForm.phone} onChange={(e) => setVolForm({ ...volForm, phone: e.target.value })} style={{ padding: '11px 12px', borderRadius: '10px', border: '1.5px solid #cbd5e1', fontSize: '0.88rem' }} />
              <input required type="email" placeholder="Email Address *" value={volForm.email} onChange={(e) => setVolForm({ ...volForm, email: e.target.value })} style={{ padding: '11px 12px', borderRadius: '10px', border: '1.5px solid #cbd5e1', fontSize: '0.88rem' }} />
              <input required type="text" placeholder="Preferred Area in Tirupati *" value={volForm.area} onChange={(e) => setVolForm({ ...volForm, area: e.target.value })} style={{ padding: '11px 12px', borderRadius: '10px', border: '1.5px solid #cbd5e1', fontSize: '0.88rem' }} />
              <select value={volForm.role} onChange={(e) => setVolForm({ ...volForm, role: e.target.value })} style={{ padding: '11px 12px', borderRadius: '10px', border: '1.5px solid #cbd5e1', fontSize: '0.86rem' }}>
                <option value="Refilling & Water Care">Refilling &amp; Water Care</option>
                <option value="Feeder Installation & Mounting">Feeder Installation &amp; Mounting</option>
                <option value="Cleaning & Maintenance">Cleaning &amp; Maintenance</option>
                <option value="Feed Collection & Donor Pickup">Feed Collection &amp; Donor Pickup</option>
              </select>
              <input type="text" placeholder="Availability (e.g. Daily morning / Weekends)" value={volForm.availability} onChange={(e) => setVolForm({ ...volForm, availability: e.target.value })} style={{ padding: '11px 12px', borderRadius: '10px', border: '1.5px solid #cbd5e1', fontSize: '0.88rem' }} />
              <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                <a href={`tel:${helpline}`} style={{ color: '#005696', fontWeight: '700', fontSize: '0.85rem', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <Phone size={15} /> Need help? Call / WhatsApp {helpline}
                </a>
                <button type="submit" disabled={submitting} className="btn btn-gold" style={{ borderRadius: '10px', padding: '12px 28px', fontWeight: '900' }}>
                  {submitting ? 'Registering...' : 'Join as Volunteer →'}
                </button>
              </div>
            </form>
          )}
        </section>

        {/* ===================================================================
            8. FAQ ACCORDION
           =================================================================== */}
        <section style={{ maxWidth: '820px', width: '100%', margin: '0 auto' }}>
          <h2 style={{ textAlign: 'center', fontSize: '1.6rem', fontWeight: '900', color: '#0b1f44', marginBottom: '18px' }}>
            Common Questions
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={idx} style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', overflow: 'hidden' }}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    style={{ width: '100%', padding: '16px 18px', border: 'none', background: 'transparent', display: 'flex', justifyContent: 'space-between', alignItems: 'center', textAlign: 'left', fontSize: '0.94rem', fontWeight: '800', color: '#0b1f44', cursor: 'pointer', gap: '10px' }}
                  >
                    <span>{item.q}</span>
                    <ChevronDown size={18} style={{ transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s', flexShrink: 0 }} />
                  </button>
                  {isOpen && (
                    <div style={{ padding: '0 18px 16px', fontSize: '0.88rem', color: '#475569', lineHeight: '1.6' }}>
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <style>{`
        .df-card-hover {
          transition: transform 0.22s ease, box-shadow 0.22s ease;
        }
        .df-card-hover:hover {
          transform: translateY(-4px);
          box-shadow: 0 18px 36px rgba(15, 23, 42, 0.1) !important;
        }
        .btn-df-pulse:hover {
          filter: brightness(1.05);
          transform: translateY(-1px);
        }
      `}</style>
    </div>
  );
}
