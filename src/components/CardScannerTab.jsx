import React, { useState, useMemo } from 'react';
import {
  Camera,
  QrCode,
  Search,
  MessageCircle,
  Phone,
  Download,
  Edit3,
  Trash2,
  X,
  ScanLine,
  TrendingUp,
  MapPin,
  Tag,
  Sparkles,
  CheckCircle2,
  Upload,
  FileText
} from 'lucide-react';
import { DatabaseService } from '../services/databaseService';
import { readAndCompressImageFile } from '../utils/siteSettings';
import { parseBusinessCardText, runBusinessCardOcr } from '../utils/cardOcrParser';

const EVENT_PRESET_TAGS = [
  'Business Card Scan',
  'QR Reciprocal Exchange',
  'Installation 2027',
  'Zonecon 2027',
  'GBM #1',
  'B2B Networking Expo'
];

const EMPTY_CONTACT_FORM = {
  name: '',
  phone: '',
  email: '',
  company: '',
  designation: '',
  city: '',
  website: '',
  address: '',
  eventTag: 'Business Card Scan',
  notes: '',
  photoUrl: '',
  source: 'CARD_SCAN'
};

export default function CardScannerTab({
  currentUser,
  canManageChapter = false,
  contacts = [],
  onContactsChange,
  onOpenExchangeQr,
  onLeadCreated,
  showToast
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEvent, setSelectedEvent] = useState('All Events');
  const [scopeMode, setScopeMode] = useState('MINE'); // 'MINE' | 'ALL'
  const [showModal, setShowModal] = useState(false);
  const [editingContact, setEditingContact] = useState(null);
  const [form, setForm] = useState(EMPTY_CONTACT_FORM);
  const [saving, setSaving] = useState(false);
  const [ocrStatus, setOcrStatus] = useState('');
  const [ocrConfidence, setOcrConfidence] = useState('');
  const [showPasteParser, setShowPasteParser] = useState(false);
  const [pasteRawText, setPasteRawText] = useState('');
  const [previewPhoto, setPreviewPhoto] = useState(null);

  const scopedContacts = useMemo(() => {
    if (canManageChapter && scopeMode === 'ALL') return contacts;
    return contacts.filter((c) => c && c.userId === currentUser?.id);
  }, [contacts, canManageChapter, scopeMode, currentUser?.id]);

  const eventTags = useMemo(() => {
    const tags = Array.from(
      new Set(scopedContacts.map((c) => c?.eventTag || 'QR Reciprocal Exchange').filter(Boolean))
    ).sort();
    return ['All Events', ...tags];
  }, [scopedContacts]);

  const filteredContacts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scopedContacts.filter((c) => {
      const ev = c?.eventTag || 'QR Reciprocal Exchange';
      if (selectedEvent !== 'All Events' && ev !== selectedEvent) return false;
      if (!q) return true;
      return (
        String(c.name || '').toLowerCase().includes(q) ||
        String(c.company || '').toLowerCase().includes(q) ||
        String(c.designation || '').toLowerCase().includes(q) ||
        String(c.phone || '').toLowerCase().includes(q) ||
        String(c.email || '').toLowerCase().includes(q) ||
        String(c.city || '').toLowerCase().includes(q) ||
        ev.toLowerCase().includes(q)
      );
    });
  }, [scopedContacts, selectedEvent, searchQuery]);

  const openAddModal = () => {
    setEditingContact(null);
    setForm(EMPTY_CONTACT_FORM);
    setOcrStatus('');
    setOcrConfidence('');
    setShowPasteParser(false);
    setPasteRawText('');
    setShowModal(true);
  };

  const openEditModal = (contact) => {
    setEditingContact(contact);
    setForm({
      name: contact.name || '',
      phone: contact.phone || '',
      email: contact.email || '',
      company: contact.company || '',
      designation: contact.designation || '',
      city: contact.city || '',
      website: contact.website || '',
      address: contact.address || '',
      eventTag: contact.eventTag || 'Business Card Scan',
      notes: contact.notes || '',
      photoUrl: contact.photoUrl || '',
      source: contact.source || 'CARD_SCAN'
    });
    setOcrStatus('');
    setOcrConfidence('');
    setShowPasteParser(false);
    setPasteRawText('');
    setShowModal(true);
  };

  const applyParsedCard = (parsed) => {
    setForm((prev) => ({
      ...prev,
      name: parsed.name || prev.name,
      phone: parsed.phone || prev.phone,
      email: parsed.email || prev.email,
      company: parsed.company || prev.company,
      designation: parsed.designation || prev.designation,
      city: parsed.city || prev.city,
      website: parsed.website || prev.website,
      address: parsed.address || prev.address
    }));
    setOcrConfidence(parsed.confidence || 'LOW');
  };

  const handleCardPhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await readAndCompressImageFile(file, 900, false);
      setForm((prev) => ({ ...prev, photoUrl: dataUrl }));
      setOcrStatus('Scanning text from business card...');
      setOcrConfidence('');
      try {
        const parsed = await runBusinessCardOcr(dataUrl, (status, pct) => {
          setOcrStatus(`${status.replace(/_/g, ' ')}${pct > 0 ? ` (${pct}%)` : ''}`);
        });
        applyParsedCard(parsed);
        setOcrStatus('✓ Text extracted! Review & verify fields below before saving.');
      } catch (ocrErr) {
        setOcrStatus(`Photo attached (OCR unavailable: ${ocrErr.message}). Fill details manually or paste text.`);
      }
    } catch (err) {
      showToast?.(err.message || 'Could not process card photo.');
    }
  };

  const handleRunOcrOnCurrent = async () => {
    if (!form.photoUrl) return;
    setOcrStatus('Scanning text from card photo...');
    try {
      const parsed = await runBusinessCardOcr(form.photoUrl, (status, pct) => {
        setOcrStatus(`${status.replace(/_/g, ' ')}${pct > 0 ? ` (${pct}%)` : ''}`);
      });
      applyParsedCard(parsed);
      setOcrStatus('✓ Text extracted! Review & verify fields below.');
    } catch (ocrErr) {
      setOcrStatus(`OCR failed: ${ocrErr.message}`);
    }
  };

  const handleParsePastedText = () => {
    if (!pasteRawText.trim()) return;
    const parsed = parseBusinessCardText(pasteRawText);
    applyParsedCard(parsed);
    setOcrStatus('✓ Parsed pasted text into contact fields.');
    setShowPasteParser(false);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim() && !form.phone.trim() && !form.email.trim()) {
      showToast?.('Enter at least a Name, Phone, or Email.');
      return;
    }
    setSaving(true);
    try {
      if (editingContact) {
        const res = await DatabaseService.updateContact(editingContact.id, {
          ...form,
          name: form.name.trim() || 'Contact'
        });
        if (res?.ok && Array.isArray(res.data?.contacts)) {
          onContactsChange?.(res.data.contacts);
        } else {
          const next = contacts.map((c) => (c.id === editingContact.id ? { ...c, ...form } : c));
          onContactsChange?.(next);
        }
        showToast?.('✓ Contact updated in Rolodex!');
      } else {
        const payload = {
          id: `cnt-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          userId: currentUser?.id || '',
          ...form,
          name: form.name.trim() || 'Contact',
          source: form.photoUrl ? 'CARD_SCAN' : 'MANUAL',
          capturedAt: new Date().toISOString()
        };
        const res = await DatabaseService.saveContact(payload);
        if (res?.ok && Array.isArray(res.data?.contacts)) {
          onContactsChange?.(res.data.contacts);
        } else {
          onContactsChange?.([payload, ...contacts]);
        }
        showToast?.('✓ Business card contact saved to Rolodex!');
      }
      setShowModal(false);
      setEditingContact(null);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (contact) => {
    if (!window.confirm(`Delete "${contact.name}" from your Rolodex?`)) return;
    const prev = contacts;
    onContactsChange?.(prev.filter((c) => c.id !== contact.id));
    const res = await DatabaseService.deleteContact(contact.id);
    if (res?.ok && Array.isArray(res.data?.contacts)) {
      onContactsChange?.(res.data.contacts);
    }
    showToast?.('✓ Contact deleted from Rolodex.');
  };

  const handleDownloadVcf = (c) => {
    const vcf = [
      'BEGIN:VCARD',
      'VERSION:3.0',
      `FN:${c.name || 'Contact'}`,
      c.company ? `ORG:${c.company}` : '',
      c.designation ? `TITLE:${c.designation}` : '',
      c.phone ? `TEL;TYPE=CELL:${c.phone}` : '',
      c.email ? `EMAIL:${c.email}` : '',
      c.website ? `URL:${c.website}` : '',
      c.address ? `ADR:;;${c.address};${c.city || ''};;;` : '',
      `NOTE:${c.eventTag ? `Met at ${c.eventTag}` : 'JCI Tirupati Innovations Rolodex'}`,
      'END:VCARD'
    ].filter(Boolean).join('\r\n');
    const blob = new Blob([vcf], { type: 'text/vcard;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${String(c.name || 'Contact').replace(/[^a-zA-Z0-9]+/g, '_')}.vcf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePushToLeads = async (c) => {
    const res = await DatabaseService.submitIncomingLead({
      targetMember: currentUser,
      title: `Follow-up: ${c.company || c.name}`,
      clientName: c.name || 'Rolodex Contact',
      clientPhone: c.phone || '',
      clientEmail: c.email || '',
      source: c.source === 'QR_EXCHANGE' ? 'QR Contact Exchange' : 'Business Card Scan',
      referrerName: c.eventTag || 'Card Scanner Rolodex',
      temperature: 'Warm — Networking Contact',
      notes: [c.designation, c.company, c.city, c.notes].filter(Boolean).join(' • ')
    });
    if (res?.ok) {
      onLeadCreated?.(res.lead);
      showToast?.(`✓ "${c.name}" sent to your Leads CRM pipeline!`);
    }
  };

  const qrExchangeCount = scopedContacts.filter((c) => c.source === 'QR_EXCHANGE').length;
  const scannedCount = scopedContacts.filter((c) => c.source === 'CARD_SCAN').length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {/* Hero Banner */}
      <div style={{
        background: 'linear-gradient(135deg, #06122c 0%, #005696 60%, #0284c7 100%)',
        color: '#ffffff',
        borderRadius: '20px',
        padding: '24px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '16px',
        boxShadow: '0 10px 26px rgba(6, 18, 44, 0.16)'
      }}>
        <div>
          <span style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            background: 'rgba(56, 189, 248, 0.22)',
            color: '#bae6fd',
            padding: '4px 10px',
            borderRadius: '999px',
            fontSize: '0.68rem',
            fontWeight: '800',
            textTransform: 'uppercase',
            letterSpacing: '0.05em'
          }}>
            <ScanLine size={12} />
            <span>CardSnap OCR &amp; Contact Exchange Rolodex</span>
          </span>
          <h2 style={{ fontSize: '1.38rem', fontWeight: '900', color: '#ffffff', margin: '8px 0 4px' }}>
            Business Cards &amp; QR Contacts
          </h2>
          <p style={{ fontSize: '0.82rem', color: '#dbeafe', margin: 0 }}>
            Scan visiting cards with auto-OCR, share your Event-tagged Exchange QR, export .VCF, or send contacts straight to Leads CRM.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={onOpenExchangeQr}
            style={{
              background: 'rgba(255,255,255,0.16)',
              border: '1px solid rgba(255,255,255,0.32)',
              color: '#ffffff',
              padding: '10px 16px',
              borderRadius: '12px',
              fontSize: '0.82rem',
              fontWeight: '700',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px'
            }}
          >
            <QrCode size={16} />
            <span>My Exchange QR</span>
          </button>
          <button
            type="button"
            onClick={openAddModal}
            style={{
              background: 'linear-gradient(90deg, #f59e0b 0%, #fbbf24 100%)',
              border: 'none',
              color: '#1a0e00',
              padding: '10px 18px',
              borderRadius: '12px',
              fontSize: '0.82rem',
              fontWeight: '800',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px'
            }}
          >
            <Camera size={16} />
            <span>Scan / Add Card</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '12px' }}>
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '14px 16px' }}>
          <div style={{ fontSize: '0.7rem', fontWeight: '700', color: '#64748b', textTransform: 'uppercase' }}>Total Contacts</div>
          <div style={{ fontSize: '1.4rem', fontWeight: '900', color: '#005696', marginTop: '2px' }}>{scopedContacts.length}</div>
        </div>
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '14px 16px' }}>
          <div style={{ fontSize: '0.7rem', fontWeight: '700', color: '#64748b', textTransform: 'uppercase' }}>QR Exchanges</div>
          <div style={{ fontSize: '1.4rem', fontWeight: '900', color: '#0f766e', marginTop: '2px' }}>{qrExchangeCount}</div>
        </div>
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '14px 16px' }}>
          <div style={{ fontSize: '0.7rem', fontWeight: '700', color: '#64748b', textTransform: 'uppercase' }}>Scanned Cards</div>
          <div style={{ fontSize: '1.4rem', fontWeight: '900', color: '#b45309', marginTop: '2px' }}>{scannedCount}</div>
        </div>
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '14px 16px' }}>
          <div style={{ fontSize: '0.7rem', fontWeight: '700', color: '#64748b', textTransform: 'uppercase' }}>Event Tags</div>
          <div style={{ fontSize: '1.4rem', fontWeight: '900', color: '#6d28d9', marginTop: '2px' }}>{Math.max(0, eventTags.length - 1)}</div>
        </div>
      </div>

      {/* Search, Scope Toggle & Event Filter Pills */}
      <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ flex: '1 1 260px', display: 'flex', alignItems: 'center', gap: '8px', background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '8px 12px' }}>
            <Search size={16} color="#64748b" />
            <input
              type="text"
              placeholder="Search contacts by name, company, city, phone, or event..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ width: '100%', border: 'none', outline: 'none', background: 'transparent', fontSize: '0.84rem' }}
            />
          </div>

          {canManageChapter && (
            <div style={{ display: 'flex', background: '#f1f5f9', borderRadius: '10px', padding: '3px', border: '1px solid #e2e8f0' }}>
              <button
                type="button"
                onClick={() => setScopeMode('MINE')}
                style={{
                  padding: '6px 12px',
                  borderRadius: '8px',
                  border: 'none',
                  background: scopeMode === 'MINE' ? '#ffffff' : 'transparent',
                  color: scopeMode === 'MINE' ? '#005696' : '#64748b',
                  fontSize: '0.76rem',
                  fontWeight: '700',
                  cursor: 'pointer'
                }}
              >
                My Contacts
              </button>
              <button
                type="button"
                onClick={() => setScopeMode('ALL')}
                style={{
                  padding: '6px 12px',
                  borderRadius: '8px',
                  border: 'none',
                  background: scopeMode === 'ALL' ? '#ffffff' : 'transparent',
                  color: scopeMode === 'ALL' ? '#005696' : '#64748b',
                  fontSize: '0.76rem',
                  fontWeight: '700',
                  cursor: 'pointer'
                }}
              >
                All Chapter ({contacts.length})
              </button>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          {eventTags.map((tag) => {
            const active = selectedEvent === tag;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => setSelectedEvent(tag)}
                style={{
                  padding: '5px 12px',
                  borderRadius: '999px',
                  fontSize: '0.74rem',
                  fontWeight: '700',
                  border: `1px solid ${active ? '#005696' : '#cbd5e1'}`,
                  background: active ? '#005696' : '#f8fafc',
                  color: active ? '#ffffff' : '#475569',
                  cursor: 'pointer'
                }}
              >
                {tag}
              </button>
            );
          })}
        </div>
      </div>

      {/* Contacts Grid */}
      {filteredContacts.length === 0 ? (
        <div style={{ background: '#ffffff', border: '1.5px dashed #cbd5e1', borderRadius: '18px', padding: '44px 20px', textAlign: 'center', color: '#64748b' }}>
          <ScanLine size={38} color="#94a3b8" style={{ marginBottom: '10px' }} />
          <div style={{ fontWeight: '800', color: '#0f172a', marginBottom: '4px' }}>No Rolodex contacts yet</div>
          <div style={{ fontSize: '0.82rem', marginBottom: '16px' }}>
            Scan a physical visiting card or share your Event-tagged Exchange QR to automatically collect contacts here.
          </div>
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={openAddModal}
              style={{ background: '#005696', color: '#ffffff', border: 'none', padding: '9px 16px', borderRadius: '10px', fontSize: '0.8rem', fontWeight: '700', cursor: 'pointer' }}
            >
              + Scan / Add Card
            </button>
            <button
              type="button"
              onClick={onOpenExchangeQr}
              style={{ background: '#eff6ff', color: '#005696', border: '1px solid #bae6fd', padding: '9px 16px', borderRadius: '10px', fontSize: '0.8rem', fontWeight: '700', cursor: 'pointer' }}
            >
              Open My Exchange QR
            </button>
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: '14px' }}>
          {filteredContacts.map((c) => {
            const cleanPhone = String(c.phone || '').replace(/[^0-9]/g, '');
            const waText = encodeURIComponent(
              `Hello ${c.name || ''}! Great connecting with you${c.eventTag ? ` at ${c.eventTag}` : ''}. Warm regards, ${currentUser?.fullName || ''}${currentUser?.businessName ? ` (${currentUser.businessName})` : ''}`
            );
            const isQr = c.source === 'QR_EXCHANGE';
            return (
              <div
                key={c.id}
                style={{
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '16px',
                  padding: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                  boxShadow: '0 2px 8px rgba(15, 23, 42, 0.03)'
                }}
              >
                <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                  <div
                    onClick={() => c.photoUrl && setPreviewPhoto({ url: c.photoUrl, name: c.name })}
                    style={{
                      width: '50px',
                      height: '50px',
                      borderRadius: '12px',
                      background: '#e0f2fe',
                      overflow: 'hidden',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: '800',
                      color: '#005696',
                      fontSize: '1.1rem',
                      flexShrink: 0,
                      cursor: c.photoUrl ? 'pointer' : 'default',
                      border: '1px solid #bae6fd'
                    }}
                    title={c.photoUrl ? 'Click to view card/photo' : undefined}
                  >
                    {c.photoUrl ? (
                      <img src={c.photoUrl} alt={c.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      String(c.name || 'C').charAt(0).toUpperCase()
                    )}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '0.96rem', fontWeight: '800', color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {c.name}
                    </div>
                    <div style={{ fontSize: '0.76rem', color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {[c.designation, c.company].filter(Boolean).join(' • ') || c.email || c.phone}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  <span style={{
                    background: isQr ? '#e6f8f5' : '#eff6ff',
                    color: isQr ? '#0f766e' : '#0369a1',
                    fontSize: '0.66rem',
                    fontWeight: '800',
                    padding: '2px 8px',
                    borderRadius: '999px'
                  }}>
                    {isQr ? 'QR EXCHANGE' : c.source === 'CARD_SCAN' ? 'CARD SCAN' : 'MANUAL'}
                  </span>
                  <span style={{
                    background: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    color: '#334155',
                    fontSize: '0.68rem',
                    fontWeight: '700',
                    padding: '2px 8px',
                    borderRadius: '999px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '3px'
                  }}>
                    <Tag size={10} /> {c.eventTag || 'General'}
                  </span>
                  {c.city && (
                    <span style={{
                      background: '#f1f5f9',
                      color: '#475569',
                      fontSize: '0.68rem',
                      fontWeight: '700',
                      padding: '2px 8px',
                      borderRadius: '999px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '3px'
                    }}>
                      <MapPin size={10} /> {c.city}
                    </span>
                  )}
                </div>

                {(c.phone || c.email) && (
                  <div style={{ fontSize: '0.76rem', color: '#334155', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    {c.phone && <span>📞 {c.phone}</span>}
                    {c.email && <span style={{ wordBreak: 'break-word' }}>✉️ {c.email}</span>}
                  </div>
                )}

                {c.notes && (
                  <div style={{ fontSize: '0.75rem', color: '#475569', background: '#f8fafc', border: '1px solid #f1f5f9', padding: '7px 9px', borderRadius: '8px' }}>
                    {c.notes}
                  </div>
                )}

                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: 'auto', paddingTop: '4px' }}>
                  {cleanPhone && (
                    <>
                      <a
                        href={`https://wa.me/${cleanPhone}?text=${waText}`}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          textDecoration: 'none',
                          background: '#ecfdf5',
                          color: '#15803d',
                          border: '1px solid #bbf7d0',
                          fontSize: '0.71rem',
                          fontWeight: '700',
                          padding: '5px 9px',
                          borderRadius: '8px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px'
                        }}
                      >
                        <MessageCircle size={12} /> WhatsApp
                      </a>
                      <a
                        href={`tel:${c.phone}`}
                        style={{
                          textDecoration: 'none',
                          background: '#eff6ff',
                          color: '#005696',
                          border: '1px solid #bfdbfe',
                          fontSize: '0.71rem',
                          fontWeight: '700',
                          padding: '5px 8px',
                          borderRadius: '8px',
                          display: 'inline-flex',
                          alignItems: 'center'
                        }}
                        title="Call"
                      >
                        <Phone size={12} />
                      </a>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDownloadVcf(c)}
                    style={{
                      background: '#f0f9ff',
                      border: '1px solid #bae6fd',
                      color: '#0369a1',
                      fontSize: '0.71rem',
                      fontWeight: '700',
                      padding: '5px 9px',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}
                  >
                    <Download size={12} /> .VCF
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePushToLeads(c)}
                    style={{
                      background: '#fffbeb',
                      border: '1px solid #fde68a',
                      color: '#b45309',
                      fontSize: '0.71rem',
                      fontWeight: '700',
                      padding: '5px 9px',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}
                    title="Create a follow-up lead in Leads CRM"
                  >
                    <TrendingUp size={12} /> To CRM
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(c)}
                    style={{ background: '#f1f5f9', border: 'none', color: '#334155', padding: '5px 8px', borderRadius: '8px', cursor: 'pointer' }}
                    title="Edit"
                  >
                    <Edit3 size={12} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(c)}
                    style={{ background: '#fee2e2', border: 'none', color: '#dc2626', padding: '5px 8px', borderRadius: '8px', cursor: 'pointer' }}
                    title="Delete"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Photo Lightbox */}
      {previewPhoto && (
        <div
          onClick={() => setPreviewPhoto(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1350,
            background: 'rgba(6, 18, 44, 0.85)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px'
          }}
        >
          <div onClick={(e) => e.stopPropagation()} style={{ position: 'relative', maxWidth: '640px', width: '100%', background: '#ffffff', borderRadius: '16px', padding: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <strong style={{ color: '#0f172a', fontSize: '0.92rem' }}>{previewPhoto.name} — Card / Photo</strong>
              <button type="button" onClick={() => setPreviewPhoto(null)} style={{ background: '#f1f5f9', border: 'none', width: '30px', height: '30px', borderRadius: '50%', cursor: 'pointer' }}>
                <X size={16} />
              </button>
            </div>
            <img src={previewPhoto.url} alt={previewPhoto.name} style={{ width: '100%', maxHeight: '72vh', objectFit: 'contain', borderRadius: '10px' }} />
          </div>
        </div>
      )}

      {/* Add / Scan / Edit Card Modal */}
      {showModal && (
        <div
          onClick={() => setShowModal(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1300,
            background: 'rgba(6, 18, 44, 0.68)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px'
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: '#ffffff',
              borderRadius: '18px',
              width: '100%',
              maxWidth: '560px',
              maxHeight: '92vh',
              overflowY: 'auto',
              padding: '22px',
              boxShadow: '0 24px 50px rgba(0,0,0,0.25)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: '800', color: '#0b1f44', margin: 0 }}>
                {editingContact ? 'Edit Rolodex Contact' : 'Scan / Add Business Card'}
              </h3>
              <button type="button" onClick={() => setShowModal(false)} style={{ background: '#f1f5f9', border: 'none', width: '32px', height: '32px', borderRadius: '50%', cursor: 'pointer' }}>
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {/* Card Capture & OCR Box */}
              <div style={{ background: '#f8fafc', border: '1.5px dashed #38bdf8', borderRadius: '14px', padding: '14px', textAlign: 'center' }}>
                <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', flexWrap: 'wrap' }}>
                  <label style={{
                    background: '#005696',
                    color: '#ffffff',
                    padding: '8px 14px',
                    borderRadius: '10px',
                    fontSize: '0.78rem',
                    fontWeight: '700',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}>
                    <Camera size={15} />
                    <span>{form.photoUrl ? 'Rescan / Replace Card' : 'Snap / Upload Business Card'}</span>
                    <input type="file" accept="image/*" capture="environment" onChange={handleCardPhotoUpload} style={{ display: 'none' }} />
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowPasteParser((v) => !v)}
                    style={{
                      background: '#ffffff',
                      color: '#0369a1',
                      border: '1px solid #bae6fd',
                      padding: '8px 12px',
                      borderRadius: '10px',
                      fontSize: '0.78rem',
                      fontWeight: '700',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px'
                    }}
                  >
                    <FileText size={14} />
                    <span>Paste Text &amp; Parse</span>
                  </button>
                </div>

                {form.photoUrl && (
                  <div style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                    <img src={form.photoUrl} alt="Card preview" style={{ maxHeight: '140px', maxWidth: '100%', borderRadius: '10px', border: '1px solid #cbd5e1', objectFit: 'contain' }} />
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        type="button"
                        onClick={handleRunOcrOnCurrent}
                        style={{ background: '#e0f2fe', color: '#0369a1', border: 'none', padding: '4px 10px', borderRadius: '6px', fontSize: '0.72rem', fontWeight: '700', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                      >
                        <Sparkles size={12} /> Re-run OCR
                      </button>
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, photoUrl: '' })}
                        style={{ background: '#fee2e2', color: '#dc2626', border: 'none', padding: '4px 10px', borderRadius: '6px', fontSize: '0.72rem', fontWeight: '700', cursor: 'pointer' }}
                      >
                        Remove Photo
                      </button>
                    </div>
                  </div>
                )}

                {showPasteParser && (
                  <div style={{ marginTop: '10px', textAlign: 'left', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <textarea
                      rows={3}
                      placeholder="Paste copied card text or email signature here..."
                      value={pasteRawText}
                      onChange={(e) => setPasteRawText(e.target.value)}
                      style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.8rem' }}
                    />
                    <button
                      type="button"
                      onClick={handleParsePastedText}
                      style={{ alignSelf: 'flex-end', background: '#0284c7', color: '#ffffff', border: 'none', padding: '6px 12px', borderRadius: '8px', fontSize: '0.74rem', fontWeight: '700', cursor: 'pointer' }}
                    >
                      Auto-Fill Fields
                    </button>
                  </div>
                )}

                {ocrStatus && (
                  <div style={{ marginTop: '8px', fontSize: '0.74rem', fontWeight: '700', color: ocrStatus.startsWith('✓') ? '#047857' : '#0369a1', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', flexWrap: 'wrap' }}>
                    {ocrStatus.startsWith('✓') && <CheckCircle2 size={14} />}
                    <span>{ocrStatus}</span>
                    {ocrConfidence && (
                      <span style={{
                        fontSize: '0.66rem',
                        padding: '1px 7px',
                        borderRadius: '999px',
                        background: ocrConfidence === 'HIGH' ? '#dcfce7' : ocrConfidence === 'MEDIUM' ? '#fef3c7' : '#f1f5f9',
                        color: ocrConfidence === 'HIGH' ? '#166534' : ocrConfidence === 'MEDIUM' ? '#92400e' : '#475569'
                      }}>
                        {ocrConfidence} CONFIDENCE
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '0.72rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '3px' }}>Full Name *</label>
                  <input type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.84rem' }} />
                </div>
                <div>
                  <label style={{ fontSize: '0.72rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '3px' }}>Phone</label>
                  <input type="text" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.84rem' }} />
                </div>
                <div>
                  <label style={{ fontSize: '0.72rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '3px' }}>Email</label>
                  <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.84rem' }} />
                </div>
                <div>
                  <label style={{ fontSize: '0.72rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '3px' }}>Company</label>
                  <input type="text" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.84rem' }} />
                </div>
                <div>
                  <label style={{ fontSize: '0.72rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '3px' }}>Designation</label>
                  <input type="text" value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.84rem' }} />
                </div>
                <div>
                  <label style={{ fontSize: '0.72rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '3px' }}>City</label>
                  <input type="text" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.84rem' }} />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.72rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '3px' }}>Website</label>
                <input type="text" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} placeholder="https://..." style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.84rem' }} />
              </div>

              <div>
                <label style={{ fontSize: '0.72rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '4px' }}>Event Tag</label>
                <input type="text" value={form.eventTag} onChange={(e) => setForm({ ...form, eventTag: e.target.value })} style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.84rem', marginBottom: '6px' }} />
                <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                  {EVENT_PRESET_TAGS.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setForm({ ...form, eventTag: tag })}
                      style={{
                        fontSize: '0.68rem',
                        fontWeight: '700',
                        padding: '3px 8px',
                        borderRadius: '999px',
                        border: `1px solid ${form.eventTag === tag ? '#005696' : '#cbd5e1'}`,
                        background: form.eventTag === tag ? '#e0f2fe' : '#f8fafc',
                        color: form.eventTag === tag ? '#005696' : '#475569',
                        cursor: 'pointer'
                      }}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.72rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '3px' }}>Notes</label>
                <textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Meeting context, follow-up reminder..." style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.84rem' }} />
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '4px' }}>
                <button type="button" onClick={() => setShowModal(false)} style={{ flex: 1, background: '#f1f5f9', border: 'none', color: '#475569', padding: '10px', borderRadius: '10px', fontSize: '0.84rem', fontWeight: '600', cursor: 'pointer' }}>
                  Cancel
                </button>
                <button type="submit" disabled={saving} style={{ flex: 1.5, background: '#005696', border: 'none', color: '#ffffff', padding: '10px', borderRadius: '10px', fontSize: '0.84rem', fontWeight: '800', cursor: saving ? 'wait' : 'pointer' }}>
                  {saving ? 'Saving...' : (editingContact ? 'Update Contact' : 'Save to Rolodex')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
