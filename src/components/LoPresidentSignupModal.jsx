import React, { useState } from 'react';
import {
  X,
  Building2,
  ShieldCheck,
  Upload,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Lock,
  Mail,
  Phone,
  UserCheck
} from 'lucide-react';
import { DEFAULT_CHAPTERS } from '../utils/chapters';
import { readAndCompressImageFile } from '../utils/siteSettings';
import { DatabaseService } from '../services/databaseService';

export default function LoPresidentSignupModal({ chapters = DEFAULT_CHAPTERS, onClose, onGoToLogin }) {
  const selectableChapters = (Array.isArray(chapters) && chapters.length > 0 ? chapters : DEFAULT_CHAPTERS).filter(
    (c) => c && !c.isHost
  );

  const [form, setForm] = useState({
    chapterId: selectableChapters[0]?.id || '__custom__',
    customChapterName: '',
    zone: 'Zone XXVI (26)',
    city: 'Tirupati',
    tagline: '',
    presidentName: '',
    presidentEmail: '',
    presidentPhone: '',
    password: '',
    membershipId: '',
    businessName: '',
    logoUrl: '',
    jciIdProof: null
  });
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedChapter, setSubmittedChapter] = useState(null);

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await readAndCompressImageFile(file, 480, false);
      setForm((prev) => ({ ...prev, logoUrl: dataUrl }));
    } catch (err) {
      setErrorMsg(err.message || 'Could not process LO logo image.');
    }
  };

  const handleProofUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await readAndCompressImageFile(file, 960, false);
      setForm((prev) => ({
        ...prev,
        jciIdProof: {
          name: file.name,
          image: dataUrl,
          uploadedAt: new Date().toISOString()
        }
      }));
    } catch (err) {
      setErrorMsg(err.message || 'Could not process proof document.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const selectedObj = selectableChapters.find((c) => c.id === form.chapterId);
    const resolvedName =
      form.chapterId === '__custom__'
        ? form.customChapterName.trim()
        : (selectedObj?.name || form.customChapterName.trim());

    if (!resolvedName) {
      setErrorMsg('Please select or enter your JCI Local Organization (LO) name.');
      return;
    }
    if (!form.presidentName.trim() || !form.presidentEmail.trim() || !form.password.trim()) {
      setErrorMsg('President name, email, and password are required.');
      return;
    }
    if (form.password.trim().length < 6) {
      setErrorMsg('Please set a password of at least 6 characters.');
      return;
    }

    setSubmitting(true);
    const res = await DatabaseService.registerLoPresident({
      chapterId: form.chapterId,
      chapterName: resolvedName,
      zone: form.zone,
      city: form.city,
      tagline: form.tagline,
      presidentName: form.presidentName.trim(),
      presidentEmail: form.presidentEmail.trim().toLowerCase(),
      presidentPhone: form.presidentPhone.trim(),
      password: form.password.trim(),
      membershipId: form.membershipId.trim(),
      businessName: form.businessName.trim(),
      logoUrl: form.logoUrl,
      jciIdProof: form.jciIdProof
    });
    setSubmitting(false);

    if (!res?.ok) {
      setErrorMsg(res?.data?.error || res?.error || 'Could not submit LO President registration.');
      return;
    }

    setSubmittedChapter({
      name: resolvedName,
      email: form.presidentEmail.trim().toLowerCase(),
      presidentName: form.presidentName.trim()
    });
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1350,
        background: 'rgba(15, 23, 42, 0.72)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px'
      }}
    >
      <div
        style={{
          background: '#ffffff',
          borderRadius: '22px',
          width: '100%',
          maxWidth: '560px',
          maxHeight: '92vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: '0 25px 60px rgba(15, 23, 42, 0.35)',
          border: '1px solid #e2e8f0'
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '20px 24px',
            background: 'linear-gradient(135deg, #0b1f44 0%, #1e3a8a 100%)',
            color: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '12px',
                background: 'rgba(251, 191, 36, 0.2)',
                border: '1px solid rgba(251, 191, 36, 0.45)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <Building2 size={22} color="#fbbf24" />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.08rem', fontWeight: '800', color: '#ffffff' }}>
                Register Your Tirupati JCI LO
              </h2>
              <span style={{ fontSize: '0.75rem', color: '#cbd5e1' }}>
                For Local Organization Presidents • Dedicated LO Workspace
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'rgba(255,255,255,0.12)',
              border: 'none',
              color: '#ffffff',
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: '20px 24px 24px', overflowY: 'auto', flex: 1 }}>
          {submittedChapter ? (
            <div style={{ textAlign: 'center', padding: '16px 8px' }}>
              <div
                style={{
                  width: '62px',
                  height: '62px',
                  borderRadius: '50%',
                  background: '#dcfce7',
                  color: '#16a34a',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 14px'
                }}
              >
                <CheckCircle2 size={34} />
              </div>
              <h3 style={{ margin: '0 0 8px', fontSize: '1.18rem', fontWeight: '800', color: '#0b1f44' }}>
                LO Registration Submitted!
              </h3>
              <p style={{ fontSize: '0.86rem', color: '#475569', lineHeight: 1.6, margin: '0 0 16px' }}>
                Thank you, <strong>{submittedChapter.presidentName}</strong>! Your request to launch the dedicated workspace for{' '}
                <strong>{submittedChapter.name}</strong> has been sent to the <strong>Super Admin</strong> for verification.
              </p>
              <div
                style={{
                  background: '#fffbeb',
                  border: '1px solid #fde68a',
                  borderRadius: '12px',
                  padding: '12px 14px',
                  fontSize: '0.78rem',
                  color: '#92400e',
                  textAlign: 'left',
                  marginBottom: '18px'
                }}
              >
                Once approved, sign in using <strong>{submittedChapter.email}</strong> to manage your own LO members, officers, digital/physical assets, payment QR, and programs (LO-only or shared across all Tirupati LOs).
              </div>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => onGoToLogin && onGoToLogin(submittedChapter.email)}
                  style={{
                    flex: 1,
                    background: '#005696',
                    color: '#ffffff',
                    border: 'none',
                    padding: '10px',
                    borderRadius: '10px',
                    fontSize: '0.84rem',
                    fontWeight: '700',
                    cursor: 'pointer'
                  }}
                >
                  Back to Sign In
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  style={{
                    flex: 1,
                    background: '#f1f5f9',
                    color: '#334155',
                    border: '1px solid #cbd5e1',
                    padding: '10px',
                    borderRadius: '10px',
                    fontSize: '0.84rem',
                    fontWeight: '700',
                    cursor: 'pointer'
                  }}
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div
                style={{
                  background: '#eff6ff',
                  border: '1px solid #bae6fd',
                  borderRadius: '10px',
                  padding: '10px 12px',
                  fontSize: '0.77rem',
                  color: '#0369a1',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '8px',
                  lineHeight: 1.45
                }}
              >
                <ShieldCheck size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
                <span>
                  Each approved Tirupati LO gets its own <strong>isolated workspace</strong> for members, officers, digital vault &amp; physical assets, plus the option to share programs across <strong>All Tirupati LOs</strong>.
                </span>
              </div>

              {errorMsg && (
                <div
                  style={{
                    background: '#fee2e2',
                    border: '1px solid #fca5a5',
                    color: '#b91c1c',
                    padding: '10px 12px',
                    borderRadius: '10px',
                    fontSize: '0.8rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}
                >
                  <AlertCircle size={16} />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div>
                <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#334155', display: 'block', marginBottom: '4px' }}>
                  Select Your JCI Chapter (LO) *
                </label>
                <select
                  value={form.chapterId}
                  onChange={(e) => setForm({ ...form, chapterId: e.target.value })}
                  style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '9px', fontSize: '0.84rem' }}
                >
                  {selectableChapters.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.zone || 'Zone XXVI'})
                    </option>
                  ))}
                  <option value="__custom__">+ Other / New Tirupati LO</option>
                </select>
              </div>

              {form.chapterId === '__custom__' && (
                <div>
                  <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#334155', display: 'block', marginBottom: '4px' }}>
                    Enter LO Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. JCI Tirupati Golden"
                    value={form.customChapterName}
                    onChange={(e) => setForm({ ...form, customChapterName: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '9px', fontSize: '0.84rem' }}
                  />
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#334155', display: 'block', marginBottom: '4px' }}>
                    President Full Name *
                  </label>
                  <div style={{ position: 'relative' }}>
                    <UserCheck size={14} color="#94a3b8" style={{ position: 'absolute', left: '10px', top: '11px' }} />
                    <input
                      type="text"
                      required
                      placeholder="e.g. Rajesh Reddy"
                      value={form.presidentName}
                      onChange={(e) => setForm({ ...form, presidentName: e.target.value })}
                      style={{ width: '100%', padding: '9px 10px 9px 32px', border: '1px solid #cbd5e1', borderRadius: '9px', fontSize: '0.84rem' }}
                    />
                  </div>
                </div>
                <div>
                  <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#334155', display: 'block', marginBottom: '4px' }}>
                    Phone / WhatsApp *
                  </label>
                  <div style={{ position: 'relative' }}>
                    <Phone size={14} color="#94a3b8" style={{ position: 'absolute', left: '10px', top: '11px' }} />
                    <input
                      type="text"
                      required
                      placeholder="+91 98490 12345"
                      value={form.presidentPhone}
                      onChange={(e) => setForm({ ...form, presidentPhone: e.target.value })}
                      style={{ width: '100%', padding: '9px 10px 9px 32px', border: '1px solid #cbd5e1', borderRadius: '9px', fontSize: '0.84rem' }}
                    />
                  </div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#334155', display: 'block', marginBottom: '4px' }}>
                    Official Email (Login ID) *
                  </label>
                  <div style={{ position: 'relative' }}>
                    <Mail size={14} color="#94a3b8" style={{ position: 'absolute', left: '10px', top: '11px' }} />
                    <input
                      type="email"
                      required
                      placeholder="president@lo.org"
                      value={form.presidentEmail}
                      onChange={(e) => setForm({ ...form, presidentEmail: e.target.value })}
                      style={{ width: '100%', padding: '9px 10px 9px 32px', border: '1px solid #cbd5e1', borderRadius: '9px', fontSize: '0.84rem' }}
                    />
                  </div>
                </div>
                <div>
                  <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#334155', display: 'block', marginBottom: '4px' }}>
                    Portal Password *
                  </label>
                  <div style={{ position: 'relative' }}>
                    <Lock size={14} color="#94a3b8" style={{ position: 'absolute', left: '10px', top: '11px' }} />
                    <input
                      type="password"
                      required
                      placeholder="Min 6 characters"
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      style={{ width: '100%', padding: '9px 10px 9px 32px', border: '1px solid #cbd5e1', borderRadius: '9px', fontSize: '0.84rem' }}
                    />
                  </div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#334155', display: 'block', marginBottom: '4px' }}>
                    JCI Membership ID (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. JCI-TPT-2026-001"
                    value={form.membershipId}
                    onChange={(e) => setForm({ ...form, membershipId: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: '9px', fontSize: '0.83rem' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#334155', display: 'block', marginBottom: '4px' }}>
                    Business / Profession (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="Your company name"
                    value={form.businessName}
                    onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                    style={{ width: '100%', padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: '9px', fontSize: '0.83rem' }}
                  />
                </div>
              </div>

              {/* Uploads */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <label
                  style={{
                    border: '1px dashed #94a3b8',
                    borderRadius: '10px',
                    padding: '10px',
                    textAlign: 'center',
                    cursor: 'pointer',
                    background: form.logoUrl ? '#f0fdf4' : '#f8fafc',
                    fontSize: '0.75rem',
                    fontWeight: '700',
                    color: form.logoUrl ? '#166534' : '#334155',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  <Upload size={15} />
                  <span>{form.logoUrl ? '✓ LO Logo Uploaded' : 'Upload LO Logo'}</span>
                  <input type="file" accept="image/*" onChange={handleLogoUpload} style={{ display: 'none' }} />
                </label>

                <label
                  style={{
                    border: '1px dashed #94a3b8',
                    borderRadius: '10px',
                    padding: '10px',
                    textAlign: 'center',
                    cursor: 'pointer',
                    background: form.jciIdProof ? '#f0fdf4' : '#f8fafc',
                    fontSize: '0.75rem',
                    fontWeight: '700',
                    color: form.jciIdProof ? '#166534' : '#334155',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  <Upload size={15} />
                  <span>{form.jciIdProof ? '✓ JCI ID / Proof Added' : 'Upload JCI ID / Appointment Proof'}</span>
                  <input type="file" accept="image/*" onChange={handleProofUpload} style={{ display: 'none' }} />
                </label>
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
                <button
                  type="button"
                  onClick={() => onGoToLogin && onGoToLogin('')}
                  style={{
                    flex: 0.7,
                    background: '#f1f5f9',
                    color: '#334155',
                    border: '1px solid #cbd5e1',
                    padding: '11px',
                    borderRadius: '10px',
                    fontSize: '0.83rem',
                    fontWeight: '700',
                    cursor: 'pointer'
                  }}
                >
                  Back to Login
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  style={{
                    flex: 1.4,
                    background: 'linear-gradient(135deg, #005696, #1e3a8a)',
                    color: '#ffffff',
                    border: 'none',
                    padding: '11px',
                    borderRadius: '10px',
                    fontSize: '0.86rem',
                    fontWeight: '800',
                    cursor: submitting ? 'wait' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '7px'
                  }}
                >
                  <span>{submitting ? 'Submitting Request...' : 'Submit LO President Request'}</span>
                  <ArrowRight size={16} />
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
