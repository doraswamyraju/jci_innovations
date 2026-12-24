import React, { useState, useEffect } from 'react';
import {
  Phone,
  Mail,
  Globe,
  CheckCircle2,
  Download,
  ShieldCheck,
  ArrowRight,
  Upload,
  Building2,
  Sparkles,
  ArrowLeft
} from 'lucide-react';
import { DatabaseService } from '../services/databaseService';
import { getAllMembersRaw } from '../utils/memberData';
import { readAndCompressImageFile } from '../utils/siteSettings';
import { MemberSocialLinks } from './SocialLinksRow';

export default function ContactExchangePage({
  memberId,
  eventTag = '',
  onBackHome,
  onOpenMemberProfile
}) {
  const [member, setMember] = useState(null);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    company: '',
    designation: '',
    city: '',
    notes: '',
    photoDataUrl: ''
  });
  const [photoPreviewName, setPhotoPreviewName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [result, setResult] = useState(null); // { vcard, vcardUrl, member }

  useEffect(() => {
    let active = true;
    const loadProfile = async () => {
      setLoading(true);
      const res = await DatabaseService.getPublicExchangeProfile(memberId);
      if (!active) return;
      if (res?.ok && res.data?.member) {
        setMember(res.data.member);
      } else {
        const local = getAllMembersRaw().find(
          (u) => u && (u.id === memberId || u.membershipId === memberId) && u.role !== 'super_admin'
        );
        setMember(local || null);
      }
      setLoading(false);
    };
    loadProfile();
    return () => {
      active = false;
    };
  }, [memberId]);

  const handlePhotoSelect = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await readAndCompressImageFile(file, 720, false);
      setForm((prev) => ({ ...prev, photoDataUrl: dataUrl }));
      setPhotoPreviewName(file.name);
    } catch (err) {
      setErrorMsg(err.message || 'Unable to process photo.');
    }
  };

  const buildFallbackVCard = (m) => {
    const fullName = String(m.fullName || 'Jaycee Member').trim();
    const parts = fullName.replace(/^Jc\.\s*/i, '').split(/\s+/).filter(Boolean);
    const lastName = parts.length > 1 ? parts[parts.length - 1] : '';
    const firstName = parts.length > 1 ? parts.slice(0, -1).join(' ') : fullName;
    const profileUrl = `${window.location.origin}/#profile/${encodeURIComponent(m.id)}`;
    return [
      'BEGIN:VCARD',
      'VERSION:3.0',
      `N:${lastName};${firstName};;;`,
      `FN:${fullName}`,
      `ORG:${m.businessName || m.chapter || 'JCI Tirupati Innovations'}`,
      m.designation ? `TITLE:${m.designation}` : '',
      m.phone ? `TEL;TYPE=CELL,VOICE:${m.phone}` : '',
      m.email ? `EMAIL;TYPE=PREF,INTERNET:${m.email}` : '',
      `URL:${m.website || profileUrl}`,
      m.businessAddress ? `ADR;TYPE=WORK:;;${m.businessAddress};;;;` : '',
      `NOTE:${eventTag ? `Met at ${eventTag} • ` : ''}JCI Tirupati Innovations`,
      'END:VCARD'
    ].filter(Boolean).join('\r\n');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!form.name.trim() || (!form.phone.trim() && !form.email.trim())) {
      setErrorMsg('Please enter your Full Name and Mobile Number (or Email).');
      return;
    }
    setSubmitting(true);
    try {
      const res = await DatabaseService.submitContactExchange({
        leaderId: member?.id || memberId,
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        company: form.company.trim(),
        designation: form.designation.trim(),
        city: form.city.trim(),
        notes: form.notes.trim(),
        eventTag: eventTag || '',
        photoDataUrl: form.photoDataUrl || ''
      });

      const vcardText = (res?.ok && res.data?.vcard) ? res.data.vcard : buildFallbackVCard(member);
      const blob = new Blob([vcardText], { type: 'text/vcard;charset=utf-8' });
      const vcardUrl = URL.createObjectURL(blob);
      const fileName = `${String(member?.fullName || 'Contact').replace(/[^a-zA-Z0-9]+/g, '_')}.vcf`;

      if (!res?.ok) {
        setErrorMsg(res?.error || 'Could not reach server to save your contact, but you can still download the member vCard below.');
      }

      const anchor = document.createElement('a');
      anchor.href = vcardUrl;
      anchor.download = fileName;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);

      setResult({ vcardUrl, fileName, savedToServer: Boolean(res?.ok) });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div style={{ minHeight: '80vh', background: '#091322', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#cbd5e1', padding: '140px 20px 60px' }}>
        Loading digital business card...
      </div>
    );
  }

  if (!member) {
    return (
      <div style={{ minHeight: '80vh', background: '#091322', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '140px 20px 60px' }}>
        <div style={{ background: '#ffffff', borderRadius: '20px', padding: '32px', maxWidth: '420px', textAlign: 'center' }}>
          <h2 style={{ fontSize: '1.3rem', fontWeight: '800', color: '#0b1f44', marginBottom: '8px' }}>
            Contact Card Not Found
          </h2>
          <p style={{ fontSize: '0.88rem', color: '#64748b', marginBottom: '20px' }}>
            This exchange QR link may have expired or belongs to an inactive profile.
          </p>
          <button onClick={onBackHome} className="btn btn-primary" style={{ borderRadius: '999px' }}>
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  const initials = String(member.fullName || 'JC').replace(/^Jc\.\s*/i, '').slice(0, 2).toUpperCase();

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(180deg, #06122c 0%, #091836 55%, #06122c 100%)', padding: '116px 16px 70px' }}>
      <div style={{ maxWidth: '500px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button
            type="button"
            onClick={onBackHome}
            style={{
              background: 'rgba(255,255,255,0.1)',
              border: '1px solid rgba(255,255,255,0.2)',
              color: '#e2e8f0',
              borderRadius: '999px',
              padding: '6px 13px',
              fontSize: '0.78rem',
              fontWeight: '700',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px'
            }}
          >
            <ArrowLeft size={14} />
            <span>Home</span>
          </button>
          {onOpenMemberProfile && (
            <button
              type="button"
              onClick={() => onOpenMemberProfile(member)}
              style={{
                background: 'rgba(245,158,11,0.18)',
                border: '1px solid rgba(251,191,36,0.4)',
                color: '#fef3c7',
                borderRadius: '999px',
                padding: '6px 13px',
                fontSize: '0.76rem',
                fontWeight: '700',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px'
              }}
            >
              <Building2 size={13} />
              <span>Full Storefront</span>
            </button>
          )}
        </div>

        {/* Optional Event Tag Banner */}
        {eventTag && (
          <div style={{
            background: 'linear-gradient(90deg, #005696 0%, #0284c7 100%)',
            color: '#ffffff',
            borderRadius: '14px',
            padding: '10px 14px',
            fontSize: '0.82rem',
            fontWeight: '700',
            textAlign: 'center',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '7px',
            boxShadow: '0 8px 20px rgba(2, 132, 199, 0.35)'
          }}>
            <Sparkles size={15} />
            <span>Connecting at: {eventTag}</span>
          </div>
        )}

        {/* Member Digital Business Card */}
        <div style={{ background: '#ffffff', borderRadius: '20px', overflow: 'hidden', boxShadow: '0 18px 40px rgba(0,0,0,0.35)' }}>
          <div style={{ height: '7px', background: 'linear-gradient(90deg, #005696 0%, #f59e0b 50%, #0284c7 100%)' }} />
          <div style={{ padding: '22px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', marginBottom: '18px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                {member.businessLogo && (
                  <img
                    src={member.businessLogo}
                    alt={member.businessName || 'Business Logo'}
                    style={{ height: '36px', maxWidth: '108px', objectFit: 'contain', borderRadius: '6px' }}
                  />
                )}
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '0.96rem', fontWeight: '900', color: '#005696', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {member.businessName || 'JCI Tirupati Innovations'}
                  </div>
                  <div style={{ fontSize: '0.68rem', fontWeight: '700', color: '#64748b', textTransform: 'uppercase' }}>
                    {member.chapter || 'Zone XXVI (26)'}
                  </div>
                </div>
              </div>
              <span style={{
                background: '#e0f2fe',
                color: '#0369a1',
                fontSize: '0.68rem',
                fontWeight: '800',
                padding: '4px 10px',
                borderRadius: '999px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                flexShrink: 0
              }}>
                <ShieldCheck size={12} /> Verified
              </span>
            </div>

            <div style={{ display: 'flex', gap: '14px', alignItems: 'center', marginBottom: '18px' }}>
              <div style={{
                width: '76px',
                height: '76px',
                borderRadius: '50%',
                border: '3px solid #005696',
                overflow: 'hidden',
                background: '#e0f2fe',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: '800',
                fontSize: '1.4rem',
                color: '#005696',
                flexShrink: 0
              }}>
                {member.avatar ? (
                  <img src={member.avatar} alt={member.fullName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : initials}
              </div>
              <div style={{ minWidth: 0 }}>
                <h1 style={{ fontSize: '1.18rem', fontWeight: '900', color: '#0b1f44', margin: 0, lineHeight: '1.2' }}>
                  {member.fullName}
                </h1>
                <div style={{ fontSize: '0.82rem', fontWeight: '700', color: '#0284c7', marginTop: '3px' }}>
                  {member.designation}
                </div>
                {member.businessTagline && (
                  <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '3px', lineHeight: '1.35' }}>
                    {member.businessTagline}
                  </div>
                )}
              </div>
            </div>

            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {member.phone && (
                <a href={`tel:${member.phone}`} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.83rem', fontWeight: '600', color: '#334155', textDecoration: 'none' }}>
                  <Phone size={15} color="#005696" /> {member.phone}
                </a>
              )}
              {member.email && (
                <a href={`mailto:${member.email}`} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.83rem', fontWeight: '600', color: '#334155', textDecoration: 'none', wordBreak: 'break-word' }}>
                  <Mail size={15} color="#005696" /> {member.email}
                </a>
              )}
              {member.website && (
                <a href={member.website.startsWith('http') ? member.website : `https://${member.website}`} target="_blank" rel="noreferrer" style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.83rem', fontWeight: '600', color: '#0284c7', textDecoration: 'none', wordBreak: 'break-word' }}>
                  <Globe size={15} /> {member.website}
                </a>
              )}
            </div>

            {member.socialLinks && Object.values(member.socialLinks).some((v) => String(v || '').trim()) && (
              <div style={{ marginTop: '14px' }}>
                <MemberSocialLinks links={member.socialLinks} size="sm" theme="light" />
              </div>
            )}
          </div>
        </div>

        {/* Reciprocal Contact Exchange Form */}
        <div style={{ background: '#ffffff', borderRadius: '20px', padding: '24px', boxShadow: '0 18px 40px rgba(0,0,0,0.35)' }}>
          {result ? (
            <div style={{ textAlign: 'center', padding: '12px 4px' }}>
              <CheckCircle2 size={52} color="#10b981" style={{ marginBottom: '12px' }} />
              <h2 style={{ fontSize: '1.25rem', fontWeight: '900', color: '#0b1f44', marginBottom: '6px' }}>
                {result.savedToServer ? 'Details Exchanged!' : 'Contact Card Ready!'}
              </h2>
              <p style={{ fontSize: '0.85rem', color: '#64748b', marginBottom: '18px', lineHeight: '1.5' }}>
                {result.savedToServer
                  ? `Your contact was saved directly into ${member.fullName}'s Rolodex. Tap below to add them to your phone contacts.`
                  : (errorMsg || 'Tap below to save this member to your phone contacts.')}
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <a
                  href={result.vcardUrl}
                  download={result.fileName}
                  style={{
                    background: '#10b981',
                    color: '#ffffff',
                    textDecoration: 'none',
                    padding: '13px',
                    borderRadius: '12px',
                    fontSize: '0.9rem',
                    fontWeight: '800',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px'
                  }}
                >
                  <Download size={17} />
                  <span>Save {member.fullName} (.vcf)</span>
                </a>
                {onOpenMemberProfile && (
                  <button
                    type="button"
                    onClick={() => onOpenMemberProfile(member)}
                    style={{
                      background: '#f1f5f9',
                      border: '1px solid #cbd5e1',
                      color: '#005696',
                      padding: '11px',
                      borderRadius: '12px',
                      fontSize: '0.84rem',
                      fontWeight: '700',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px'
                    }}
                  >
                    <span>Explore {member.businessName || member.fullName}</span>
                    <ArrowRight size={15} />
                  </button>
                )}
              </div>
            </div>
          ) : (
            <>
              <div style={{ textAlign: 'center', marginBottom: '18px' }}>
                <h2 style={{ fontSize: '1.15rem', fontWeight: '900', color: '#0b1f44', marginBottom: '4px' }}>
                  Reciprocal Contact Exchange
                </h2>
                <p style={{ fontSize: '0.8rem', color: '#64748b', margin: 0, lineHeight: '1.45' }}>
                  {eventTag
                    ? `Exchanging contacts at "${eventTag}". Share your details to save ${member.fullName}'s contact card.`
                    : `Share your details below to send your card to ${member.fullName} and download their contact (.vcf).`}
                </p>
              </div>

              {errorMsg && (
                <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', borderRadius: '10px', padding: '9px 12px', fontSize: '0.78rem', fontWeight: '600', marginBottom: '12px' }}>
                  {errorMsg}
                </div>
              )}

              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '11px' }}>
                <div>
                  <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#334155', display: 'block', marginBottom: '4px' }}>Your Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Rajesh Kumar"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1.5px solid #cbd5e1', fontSize: '0.88rem' }}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#334155', display: 'block', marginBottom: '4px' }}>Mobile Number *</label>
                    <input
                      type="tel"
                      required
                      placeholder="+91 98490 00000"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1.5px solid #cbd5e1', fontSize: '0.86rem' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#334155', display: 'block', marginBottom: '4px' }}>Email</label>
                    <input
                      type="email"
                      placeholder="name@company.com"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1.5px solid #cbd5e1', fontSize: '0.86rem' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#334155', display: 'block', marginBottom: '4px' }}>Company / Org</label>
                    <input
                      type="text"
                      placeholder="Company name"
                      value={form.company}
                      onChange={(e) => setForm({ ...form, company: e.target.value })}
                      style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1.5px solid #cbd5e1', fontSize: '0.86rem' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#334155', display: 'block', marginBottom: '4px' }}>Designation</label>
                    <input
                      type="text"
                      placeholder="e.g. Director"
                      value={form.designation}
                      onChange={(e) => setForm({ ...form, designation: e.target.value })}
                      style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1.5px solid #cbd5e1', fontSize: '0.86rem' }}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#334155', display: 'block', marginBottom: '4px' }}>City / Location</label>
                  <input
                    type="text"
                    placeholder="e.g. Tirupati"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1.5px solid #cbd5e1', fontSize: '0.86rem' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#334155', display: 'block', marginBottom: '4px' }}>Quick Note (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. Discuss solar project quotation"
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1.5px solid #cbd5e1', fontSize: '0.86rem' }}
                  />
                </div>

                <div style={{ background: '#f8fafc', border: '1.5px dashed #cbd5e1', borderRadius: '12px', padding: '10px 12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
                    <label style={{ color: '#005696', fontSize: '0.78rem', fontWeight: '700', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                      <Upload size={14} />
                      <span>{photoPreviewName ? 'Change Photo / Card' : 'Attach Your Photo / Visiting Card'}</span>
                      <input type="file" accept="image/*" onChange={handlePhotoSelect} style={{ display: 'none' }} />
                    </label>
                    {form.photoDataUrl && (
                      <img src={form.photoDataUrl} alt="Preview" style={{ width: '40px', height: '40px', borderRadius: '8px', objectFit: 'cover', border: '1px solid #cbd5e1' }} />
                    )}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  style={{
                    width: '100%',
                    background: 'linear-gradient(90deg, #005696 0%, #0284c7 100%)',
                    color: '#ffffff',
                    border: 'none',
                    padding: '13px',
                    borderRadius: '12px',
                    fontSize: '0.92rem',
                    fontWeight: '800',
                    cursor: submitting ? 'wait' : 'pointer',
                    marginTop: '4px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px'
                  }}
                >
                  <span>{submitting ? 'Exchanging Details...' : 'Exchange & Save Contact'}</span>
                  <ArrowRight size={16} />
                </button>
              </form>
            </>
          )}
        </div>

        <div style={{ textAlign: 'center', fontSize: '0.72rem', color: '#94a3b8' }}>
          Powered by JCI Tirupati Innovations • Digital Contact Exchange
        </div>
      </div>
    </div>
  );
}
