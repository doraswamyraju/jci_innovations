import React, { useMemo, useState } from 'react';
import { X, Bell, Mail, Search, Upload, Users, CheckSquare, Square } from 'lucide-react';
import { isMemberSuspended } from '../utils/memberData';
import { readAndCompressImageFile } from '../utils/siteSettings';
import {
  DEFAULT_CHAPTERS,
  VISIBILITY_SCOPES,
  slugifyChapterId,
  resolveChapterId
} from '../utils/chapters';

export default function ProgramEventModal({
  mode = 'create', // 'create' | 'edit' | 'notify'
  initialEvent = null,
  prefillDate = '',
  chapters = DEFAULT_CHAPTERS,
  currentUser,
  members = [],
  onClose,
  onSubmit
}) {
  const activeMembers = useMemo(
    () =>
      (Array.isArray(members) ? members : []).filter(
        (m) => m && m.id && m.role !== 'super_admin' && !isMemberSuspended(m)
      ),
    [members]
  );

  const defaultChapter = currentUser?.homeChapter || currentUser?.chapter || 'JCI Tirupati Innovations';
  const approvedChapters = useMemo(
    () => (Array.isArray(chapters) && chapters.length > 0 ? chapters : DEFAULT_CHAPTERS).filter((c) => c && c.status !== 'SUSPENDED' && c.status !== 'REJECTED'),
    [chapters]
  );

  const [form, setForm] = useState({
    title: initialEvent?.title || '',
    category: initialEvent?.category || initialEvent?.type || 'GBM',
    chapter: initialEvent?.chapter || defaultChapter,
    visibilityScope: initialEvent?.visibilityScope || 'ALL_TIRUPATI_LOS',
    targetChapterIds: Array.isArray(initialEvent?.targetChapterIds) ? initialEvent.targetChapterIds : [],
    date: initialEvent?.date || prefillDate || new Date().toISOString().slice(0, 10),
    time: initialEvent?.time || '06:30 PM - 08:30 PM',
    venue: initialEvent?.venue || 'Hotel Bliss / Minerva Grand, Tirupati',
    dressCode: initialEvent?.dressCode || 'Jaycee Formal (with Lapel Pin)',
    organizerName: initialEvent?.organizerName || currentUser?.fullName || '',
    contactPhone: initialEvent?.contactPhone || currentUser?.phone || '',
    description: initialEvent?.description || '',
    image: initialEvent?.image || '',
    publishToPublic: initialEvent ? initialEvent.publishToPublic !== false : true
  });

  const [sendPush, setSendPush] = useState(mode !== 'edit');
  const [sendEmail, setSendEmail] = useState(mode !== 'edit');
  const [recipientSearch, setRecipientSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState(() => activeMembers.map((m) => m.id));
  const [submitting, setSubmitting] = useState(false);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const filteredRecipients = useMemo(() => {
    const q = recipientSearch.trim().toLowerCase();
    if (!q) return activeMembers;
    return activeMembers.filter(
      (m) =>
        (m.fullName || '').toLowerCase().includes(q) ||
        (m.email || '').toLowerCase().includes(q) ||
        (m.designation || '').toLowerCase().includes(q) ||
        (m.chapter || '').toLowerCase().includes(q) ||
        (m.businessName || '').toLowerCase().includes(q)
    );
  }, [activeMembers, recipientSearch]);

  const applyPreset = (preset) => {
    if (preset === 'ALL') {
      setSelectedIds(activeMembers.map((m) => m.id));
    } else if (preset === 'HOST_LO') {
      setSelectedIds(activeMembers.filter((m) => m.affiliationType !== 'OTHER_LO').map((m) => m.id));
    } else if (preset === 'OFFICERS') {
      setSelectedIds(
        activeMembers
          .filter((m) => ['president', 'officer'].includes(m.role) || /president|secretary|treasurer|vp|director/i.test(m.designation || ''))
          .map((m) => m.id)
      );
    } else if (preset === 'PARTNER_LO') {
      setSelectedIds(
        activeMembers
          .filter((m) => m.affiliationType === 'OTHER_LO' || m.role === 'partner_leader')
          .map((m) => m.id)
      );
    } else if (preset === 'NONE') {
      setSelectedIds([]);
    }
  };

  const toggleUser = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readAndCompressImageFile(file, 960, false);
      setForm((prev) => ({ ...prev, image: dataUrl }));
    } catch {
      // ignore
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (mode !== 'notify' && (!form.title.trim() || !form.date)) return;
    setSubmitting(true);
    try {
      const eventChapterName = form.chapter.trim() || defaultChapter;
      const hostChapterId = slugifyChapterId(eventChapterName);
      const eventPayload = {
        ...(initialEvent || {}),
        id: initialEvent?.id || `cal-${Date.now()}`,
        title: form.title.trim(),
        category: form.category,
        type: form.category,
        chapter: eventChapterName,
        chapterId: hostChapterId,
        hostChapterId,
        visibilityScope: form.visibilityScope || 'ALL_TIRUPATI_LOS',
        targetChapterIds: form.visibilityScope === 'SELECTED_LOS' ? form.targetChapterIds : [],
        date: form.date,
        time: form.time.trim() || '06:30 PM - 08:30 PM',
        venue: form.venue.trim() || 'Tirupati',
        dressCode: form.dressCode.trim(),
        organizerName: form.organizerName.trim() || currentUser?.fullName || '',
        contactPhone: form.contactPhone.trim(),
        description: form.description.trim() || 'Chapter official program / activity',
        image: form.image,
        publishToPublic: Boolean(form.publishToPublic),
        rsvpStatus: initialEvent?.rsvpStatus || 'RSVP OPEN',
        createdById: initialEvent?.createdById || currentUser?.id || ''
      };

      await onSubmit({
        mode,
        event: eventPayload,
        sendPush: Boolean(sendPush && selectedIds.length > 0),
        sendEmail: Boolean(sendEmail && selectedIds.length > 0),
        notifyUserIds: selectedIds
      });
    } finally {
      setSubmitting(false);
    }
  };

  const isNotifyOnly = mode === 'notify';

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1300,
        background: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px'
      }}
    >
      <div
        style={{
          background: '#ffffff',
          borderRadius: '18px',
          width: '100%',
          maxWidth: '620px',
          maxHeight: '92vh',
          overflowY: 'auto',
          padding: '24px',
          boxShadow: '0 24px 50px rgba(0,0,0,0.2)'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div>
            <h3 style={{ fontSize: '1.15rem', fontWeight: '800', color: '#0b1f44', margin: 0 }}>
              {isNotifyOnly
                ? `Send Push & Email Alert — ${initialEvent?.title || 'Program'}`
                : mode === 'edit'
                ? 'Edit Program / Chapter Activity'
                : 'Create Program / Chapter Activity'}
            </h3>
            <span style={{ fontSize: '0.74rem', color: '#64748b' }}>
              {isNotifyOnly
                ? 'Select recipients below to dispatch instant in-app/browser Push Notification and SMTP Email.'
                : 'Synced live to Chapter Calendar, Public Events, Push Alerts, and Member Emails.'}
            </span>
          </div>
          <button type="button" onClick={onClose} style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer' }}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleFormSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {!isNotifyOnly && (
            <>
              <div>
                <label style={{ fontSize: '0.74rem', color: '#475569', display: 'block', marginBottom: '4px', fontWeight: '700' }}>
                  Program / Activity Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 10th General Body Meeting & B2B Trade Conclave"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 12px', fontSize: '0.84rem' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '0.74rem', color: '#475569', display: 'block', marginBottom: '4px', fontWeight: '700' }}>
                    Category
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 10px', fontSize: '0.84rem' }}
                  >
                    <option value="GBM">GBM (General Body Meeting)</option>
                    <option value="BOARD_MEETING">Board of Directors Meeting</option>
                    <option value="TRAINING">Training / Workshop</option>
                    <option value="FELLOWSHIP">Fellowship &amp; Family Night</option>
                    <option value="COMMUNITY">Community Impact Project</option>
                    <option value="PROJECT">Chapter Flagship Project</option>
                    <option value="CONCLAVE">Zone / Trade Conclave</option>
                    <option value="PARTNER_LO">Partner LO Program</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '0.74rem', color: '#475569', display: 'block', marginBottom: '4px', fontWeight: '700' }}>
                    Organizing Chapter / LO
                  </label>
                  <input
                    type="text"
                    value={form.chapter}
                    onChange={(e) => setForm({ ...form, chapter: e.target.value })}
                    placeholder="JCI Tirupati Innovations"
                    style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 10px', fontSize: '0.84rem' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '0.74rem', color: '#475569', display: 'block', marginBottom: '4px', fontWeight: '700' }}>
                    Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 10px', fontSize: '0.84rem' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.74rem', color: '#475569', display: 'block', marginBottom: '4px', fontWeight: '700' }}>
                    Time
                  </label>
                  <input
                    type="text"
                    placeholder="06:30 PM - 08:30 PM"
                    value={form.time}
                    onChange={(e) => setForm({ ...form, time: e.target.value })}
                    style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 10px', fontSize: '0.84rem' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '0.74rem', color: '#475569', display: 'block', marginBottom: '4px', fontWeight: '700' }}>
                    Venue
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Hotel Bliss, Renigunta Road, Tirupati"
                    value={form.venue}
                    onChange={(e) => setForm({ ...form, venue: e.target.value })}
                    style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 10px', fontSize: '0.84rem' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.74rem', color: '#475569', display: 'block', marginBottom: '4px', fontWeight: '700' }}>
                    Dress Code
                  </label>
                  <input
                    type="text"
                    placeholder="Jaycee Formal with Pin"
                    value={form.dressCode}
                    onChange={(e) => setForm({ ...form, dressCode: e.target.value })}
                    style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 10px', fontSize: '0.84rem' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.74rem', color: '#475569', display: 'block', marginBottom: '4px', fontWeight: '700' }}>
                  Agenda / Program Details
                </label>
                <textarea
                  rows={2}
                  placeholder="Key agenda points, speakers, or activity instructions..."
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 12px', fontSize: '0.84rem' }}
                />
              </div>

              {/* Share With / LO Visibility Scope */}
              <div style={{ background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: '12px', padding: '11px', display: 'flex', flexDirection: 'column', gap: '7px' }}>
                <div style={{ fontSize: '0.74rem', fontWeight: '800', color: '#0c4a6e' }}>
                  Program Audience / Share Across LOs
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }}>
                  {VISIBILITY_SCOPES.map((sc) => {
                    const active = form.visibilityScope === sc.id;
                    return (
                      <button
                        key={sc.id}
                        type="button"
                        onClick={() => {
                          setForm((prev) => ({
                            ...prev,
                            visibilityScope: sc.id,
                            publishToPublic: sc.id === 'MY_LO' ? false : prev.publishToPublic
                          }));
                          if (sc.id === 'MY_LO') {
                            const hostId = slugifyChapterId(form.chapter || defaultChapter);
                            setSelectedIds(activeMembers.filter((m) => resolveChapterId(m) === hostId).map((m) => m.id));
                          } else if (sc.id === 'ALL_TIRUPATI_LOS') {
                            setSelectedIds(activeMembers.map((m) => m.id));
                          }
                        }}
                        style={{
                          padding: '7px 8px',
                          borderRadius: '8px',
                          border: active ? '2px solid #005696' : '1px solid #cbd5e1',
                          background: active ? '#e0f2fe' : '#ffffff',
                          color: active ? '#005696' : '#334155',
                          fontSize: '0.71rem',
                          fontWeight: '800',
                          cursor: 'pointer'
                        }}
                      >
                        {sc.shortLabel}
                      </button>
                    );
                  })}
                </div>
                {form.visibilityScope === 'SELECTED_LOS' && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {approvedChapters
                      .filter((c) => c.id !== slugifyChapterId(form.chapter || defaultChapter))
                      .map((c) => {
                        const checked = form.targetChapterIds.includes(c.id);
                        return (
                          <label
                            key={c.id}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              padding: '4px 9px',
                              borderRadius: '999px',
                              background: checked ? '#005696' : '#ffffff',
                              color: checked ? '#ffffff' : '#334155',
                              border: `1px solid ${checked ? '#005696' : '#cbd5e1'}`,
                              fontSize: '0.7rem',
                              fontWeight: '700',
                              cursor: 'pointer'
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setForm((prev) => ({
                                  ...prev,
                                  targetChapterIds: checked
                                    ? prev.targetChapterIds.filter((id) => id !== c.id)
                                    : [...prev.targetChapterIds, c.id]
                                }))
                              }
                              style={{ display: 'none' }}
                            />
                            <span>{c.name}</span>
                          </label>
                        );
                      })}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '0.78rem', fontWeight: '700', color: '#334155', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={form.publishToPublic}
                    onChange={(e) => setForm({ ...form, publishToPublic: e.target.checked })}
                  />
                  <span>Show on Public Website &amp; Activities Page</span>
                </label>

                <label
                  style={{
                    background: '#eff6ff',
                    color: '#005696',
                    border: '1px solid #bae6fd',
                    padding: '6px 11px',
                    borderRadius: '8px',
                    fontSize: '0.75rem',
                    fontWeight: '700',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px'
                  }}
                >
                  <Upload size={13} />
                  <span>{form.image ? 'Change Flyer' : 'Attach Event Banner'}</span>
                  <input type="file" accept="image/*" onChange={handleImageUpload} style={{ display: 'none' }} />
                </label>
              </div>
            </>
          )}

          {/* Push + Email Delivery & User Recipient Picker */}
          <div
            style={{
              background: '#f8fafc',
              border: '1px solid #cbd5e1',
              borderRadius: '14px',
              padding: '14px',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.82rem', fontWeight: '800', color: '#0b1f44' }}>
                <Users size={15} color="#005696" />
                <span>Notify Selected Users ({selectedIds.length} / {activeMembers.length})</span>
              </div>

              <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.78rem', fontWeight: '700', color: '#92400e', cursor: 'pointer' }}>
                  <input type="checkbox" checked={sendPush} onChange={(e) => setSendPush(e.target.checked)} />
                  <Bell size={14} color="#d97706" />
                  <span>Push Notification</span>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.78rem', fontWeight: '700', color: '#0369a1', cursor: 'pointer' }}>
                  <input type="checkbox" checked={sendEmail} onChange={(e) => setSendEmail(e.target.checked)} />
                  <Mail size={14} color="#005696" />
                  <span>Email Alert</span>
                </label>
              </div>
            </div>

            {(sendPush || sendEmail) && (
              <>
                {/* Audience Presets */}
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  {[
                    { id: 'ALL', label: `All Active (${activeMembers.length})` },
                    { id: 'HOST_LO', label: 'Host LO Only' },
                    { id: 'OFFICERS', label: 'Officers & PST' },
                    { id: 'PARTNER_LO', label: 'Partner LO Leaders' },
                    { id: 'NONE', label: 'Clear All' }
                  ].map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => applyPreset(p.id)}
                      style={{
                        background: '#ffffff',
                        border: '1px solid #cbd5e1',
                        borderRadius: '999px',
                        padding: '4px 10px',
                        fontSize: '0.7rem',
                        fontWeight: '700',
                        color: p.id === 'NONE' ? '#dc2626' : '#005696',
                        cursor: 'pointer'
                      }}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>

                {/* Search Users */}
                <div style={{ position: 'relative' }}>
                  <Search size={14} color="#94a3b8" style={{ position: 'absolute', left: '10px', top: '9px' }} />
                  <input
                    type="text"
                    value={recipientSearch}
                    onChange={(e) => setRecipientSearch(e.target.value)}
                    placeholder="Filter recipients by name, email, role, or chapter..."
                    style={{
                      width: '100%',
                      padding: '6px 10px 6px 30px',
                      border: '1px solid #cbd5e1',
                      borderRadius: '8px',
                      fontSize: '0.78rem',
                      background: '#ffffff'
                    }}
                  />
                </div>

                {/* Scrollable Checkboxes */}
                <div
                  style={{
                    maxHeight: '165px',
                    overflowY: 'auto',
                    background: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '10px',
                    padding: '6px',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))',
                    gap: '4px'
                  }}
                >
                  {filteredRecipients.map((m) => {
                    const checked = selectedSet.has(m.id);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => toggleUser(m.id)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          padding: '6px 8px',
                          borderRadius: '8px',
                          border: checked ? '1px solid #bae6fd' : '1px solid transparent',
                          background: checked ? '#eff6ff' : 'transparent',
                          textAlign: 'left',
                          cursor: 'pointer'
                        }}
                      >
                        {checked ? (
                          <CheckSquare size={15} color="#005696" style={{ flexShrink: 0 }} />
                        ) : (
                          <Square size={15} color="#94a3b8" style={{ flexShrink: 0 }} />
                        )}
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ fontSize: '0.76rem', fontWeight: '700', color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {m.fullName}
                          </div>
                          <div style={{ fontSize: '0.67rem', color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {m.email || 'No email'} • {m.designation || m.role}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
            <button
              type="button"
              onClick={onClose}
              style={{ flex: 1, background: '#f1f5f9', border: 'none', color: '#475569', padding: '10px', borderRadius: '8px', fontSize: '0.84rem', fontWeight: '600', cursor: 'pointer' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || (isNotifyOnly && selectedIds.length === 0)}
              style={{
                flex: 1.4,
                background: '#005696',
                border: 'none',
                color: '#ffffff',
                padding: '10px',
                borderRadius: '8px',
                fontSize: '0.84rem',
                fontWeight: '700',
                cursor: submitting ? 'wait' : 'pointer'
              }}
            >
              {submitting
                ? 'Saving & Dispatching Alerts...'
                : isNotifyOnly
                ? `Send Alerts to ${selectedIds.length} Selected User${selectedIds.length === 1 ? '' : 's'}`
                : mode === 'edit'
                ? 'Save Program Changes'
                : `Publish Program${(sendPush || sendEmail) && selectedIds.length > 0 ? ` & Alert (${selectedIds.length})` : ''}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
