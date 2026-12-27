import React, { useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  XCircle,
  PauseCircle,
  PlayCircle,
  PlusCircle,
  Users,
  ShieldCheck,
  Calendar,
  Sparkles,
  Eye,
  X,
  ArrowRightLeft,
  Edit3,
  Upload
} from 'lucide-react';
import { DatabaseService } from '../services/databaseService';
import { readAndCompressImageFile } from '../utils/siteSettings';

export default function SuperAdminChaptersTab({
  chapters = [],
  currentUser,
  onChaptersChange,
  onSwitchChapter,
  showToast
}) {
  const [filter, setFilter] = useState('ALL');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingChapter, setEditingChapter] = useState(null);
  const [previewProof, setPreviewProof] = useState(null);
  const [busyId, setBusyId] = useState('');

  const [form, setForm] = useState({
    name: '',
    shortName: '',
    zone: 'Zone XXVI (26)',
    city: 'Tirupati',
    tagline: '',
    contactPhone: '',
    contactEmail: '',
    logoUrl: ''
  });

  const stats = useMemo(() => {
    const list = Array.isArray(chapters) ? chapters : [];
    return {
      total: list.length,
      approved: list.filter((c) => c.status === 'APPROVED').length,
      pending: list.filter((c) => c.status === 'PENDING_APPROVAL').length,
      suspended: list.filter((c) => c.status === 'SUSPENDED').length,
      totalMembers: list.reduce((s, c) => s + (c.stats?.memberCount || 0), 0),
      totalAssets: list.reduce((s, c) => s + (c.stats?.assetCount || 0), 0)
    };
  }, [chapters]);

  const filteredChapters = useMemo(() => {
    const list = Array.isArray(chapters) ? chapters : [];
    if (filter === 'ALL') return list;
    return list.filter((c) => c.status === filter);
  }, [chapters, filter]);

  const handleAction = async (action, chapterId, extra = {}) => {
    setBusyId(chapterId || 'new');
    const res = await DatabaseService.manageChapter({ action, chapterId, ...extra }, currentUser);
    setBusyId('');
    if (!res?.ok) {
      showToast?.(res?.data?.error || res?.error || 'Action failed');
      return false;
    }
    if (Array.isArray(res.data?.chapters)) {
      onChaptersChange?.(res.data.chapters);
    }
    const labels = {
      approve_lo: '✓ LO & President approved!',
      reject_lo: 'LO request rejected.',
      suspend_lo: 'LO suspended.',
      activate_lo: '✓ LO reactivated!',
      create_lo: '✓ New Tirupati LO created!',
      update_lo: '✓ LO details updated!'
    };
    showToast?.(labels[action] || '✓ Saved');
    return true;
  };

  const openCreate = () => {
    setEditingChapter(null);
    setForm({
      name: '',
      shortName: '',
      zone: 'Zone XXVI (26)',
      city: 'Tirupati',
      tagline: 'Tirupati Local Organization',
      contactPhone: '',
      contactEmail: '',
      logoUrl: ''
    });
    setShowCreateModal(true);
  };

  const openEdit = (ch) => {
    setEditingChapter(ch);
    setForm({
      name: ch.name || '',
      shortName: ch.shortName || '',
      zone: ch.zone || 'Zone XXVI (26)',
      city: ch.city || 'Tirupati',
      tagline: ch.tagline || '',
      contactPhone: ch.contactPhone || '',
      contactEmail: ch.contactEmail || '',
      logoUrl: ch.logoUrl || ''
    });
    setShowCreateModal(true);
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await readAndCompressImageFile(file, 480, false);
      setForm((prev) => ({ ...prev, logoUrl: dataUrl }));
    } catch (err) {
      showToast?.(err.message || 'Could not process image.');
    }
  };

  const handleSaveForm = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const ok = editingChapter
      ? await handleAction('update_lo', editingChapter.id, { patch: form })
      : await handleAction('create_lo', null, form);
    if (ok) setShowCreateModal(false);
  };

  const statusPill = (status) => {
    if (status === 'APPROVED') return { label: 'ACTIVE', bg: '#dcfce7', color: '#166534', border: '#86efac' };
    if (status === 'PENDING_APPROVAL') return { label: 'PENDING APPROVAL', bg: '#fef3c7', color: '#92400e', border: '#fcd34d' };
    if (status === 'SUSPENDED') return { label: 'SUSPENDED', bg: '#fee2e2', color: '#991b1b', border: '#fca5a5' };
    return { label: status || 'UNKNOWN', bg: '#f1f5f9', color: '#475569', border: '#cbd5e1' };
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Banner */}
      <div
        style={{
          background: 'linear-gradient(135deg, #0b1f44 0%, #1e3a8a 60%, #7c2d12 100%)',
          borderRadius: '18px',
          padding: '22px 24px',
          color: '#ffffff',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '16px'
        }}
      >
        <div>
          <div style={{ fontSize: '0.72rem', fontWeight: '800', color: '#fbbf24', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: '4px' }}>
            Super Admin Command Center • Multi-LO Network
          </div>
          <h2 style={{ margin: '0 0 6px', fontSize: '1.3rem', fontWeight: '900', color: '#ffffff' }}>
            Tirupati Local Organizations (LOs) &amp; Presidents
          </h2>
          <p style={{ margin: 0, fontSize: '0.82rem', color: '#cbd5e1', maxWidth: '640px', lineHeight: 1.5 }}>
            Approve other Tirupati LO President signups, monitor isolated LO member &amp; asset counts, suspend or edit chapters, and switch into any LO workspace with one click.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          style={{
            background: '#f59e0b',
            color: '#0b1f44',
            border: 'none',
            padding: '10px 18px',
            borderRadius: '10px',
            fontSize: '0.84rem',
            fontWeight: '800',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '7px'
          }}
        >
          <PlusCircle size={17} />
          <span>Add Tirupati LO</span>
        </button>
      </div>

      {/* KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '12px' }}>
        {[
          { label: 'Active LOs', value: stats.approved, color: '#166534', bg: '#f0fdf4', border: '#bbf7d0' },
          { label: 'Pending Approval', value: stats.pending, color: '#92400e', bg: '#fffbeb', border: '#fde68a' },
          { label: 'Total Members (All LOs)', value: stats.totalMembers, color: '#0369a1', bg: '#f0f9ff', border: '#bae6fd' },
          { label: 'Total Chapter Assets', value: stats.totalAssets, color: '#6b21a8', bg: '#faf5ff', border: '#e9d5ff' }
        ].map((kpi) => (
          <div
            key={kpi.label}
            style={{
              background: kpi.bg,
              border: `1px solid ${kpi.border}`,
              borderRadius: '14px',
              padding: '14px 16px'
            }}
          >
            <div style={{ fontSize: '0.7rem', fontWeight: '800', color: kpi.color, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              {kpi.label}
            </div>
            <div style={{ fontSize: '1.55rem', fontWeight: '900', color: '#0b1f44', marginTop: '4px' }}>
              {kpi.value}
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        {[
          { id: 'ALL', label: `All LOs (${stats.total})` },
          { id: 'PENDING_APPROVAL', label: `Pending (${stats.pending})` },
          { id: 'APPROVED', label: `Active (${stats.approved})` },
          { id: 'SUSPENDED', label: `Suspended (${stats.suspended})` }
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            style={{
              background: filter === tab.id ? '#005696' : '#ffffff',
              color: filter === tab.id ? '#ffffff' : '#334155',
              border: `1px solid ${filter === tab.id ? '#005696' : '#cbd5e1'}`,
              padding: '6px 14px',
              borderRadius: '999px',
              fontSize: '0.77rem',
              fontWeight: '700',
              cursor: 'pointer'
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* LO Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '16px' }}>
        {filteredChapters.map((ch) => {
          const pill = statusPill(ch.status);
          const isBusy = busyId === ch.id;
          return (
            <div
              key={ch.id}
              style={{
                background: '#ffffff',
                border: ch.status === 'PENDING_APPROVAL' ? '1.5px solid #f59e0b' : '1px solid #e2e8f0',
                borderRadius: '16px',
                padding: '18px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
                boxShadow: '0 2px 10px rgba(15, 23, 42, 0.04)'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                  {ch.logoUrl ? (
                    <img
                      src={ch.logoUrl}
                      alt={ch.name}
                      style={{ width: '46px', height: '46px', borderRadius: '12px', objectFit: 'cover', border: '1px solid #e2e8f0', flexShrink: 0 }}
                    />
                  ) : (
                    <div
                      style={{
                        width: '46px',
                        height: '46px',
                        borderRadius: '12px',
                        background: ch.isHost ? '#005696' : '#1e293b',
                        color: '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0
                      }}
                    >
                      <Building2 size={22} />
                    </div>
                  )}
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                      <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: '800', color: '#0b1f44' }}>
                        {ch.name}
                      </h3>
                      {ch.isHost && (
                        <span style={{ fontSize: '0.62rem', fontWeight: '800', background: '#dbeafe', color: '#1d4ed8', padding: '2px 7px', borderRadius: '999px' }}>
                          HOST LO
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: '0.73rem', color: '#64748b' }}>
                      {ch.zone || 'Zone XXVI (26)'} • {ch.city || 'Tirupati'}
                    </div>
                  </div>
                </div>

                <span
                  style={{
                    background: pill.bg,
                    color: pill.color,
                    border: `1px solid ${pill.border}`,
                    fontSize: '0.65rem',
                    fontWeight: '800',
                    padding: '3px 8px',
                    borderRadius: '999px',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {pill.label}
                </span>
              </div>

              {/* President Info */}
              <div style={{ background: '#f8fafc', borderRadius: '10px', padding: '10px 12px', fontSize: '0.76rem', color: '#334155' }}>
                <div>
                  <strong>President:</strong>{' '}
                  {ch.stats?.presidentName || ch.pendingPresidentName || 'Not assigned yet'}
                </div>
                {(ch.stats?.presidentEmail || ch.pendingPresidentEmail) && (
                  <div style={{ color: '#64748b', marginTop: '2px' }}>
                    {ch.stats?.presidentEmail || ch.pendingPresidentEmail}
                    {ch.contactPhone ? ` • ${ch.contactPhone}` : ''}
                  </div>
                )}
              </div>

              {/* Metrics */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px', textAlign: 'center' }}>
                {[
                  { icon: Users, val: ch.stats?.memberCount || 0, label: 'Members' },
                  { icon: ShieldCheck, val: ch.stats?.assetCount || 0, label: 'Assets' },
                  { icon: Calendar, val: ch.stats?.eventCount || 0, label: 'Events' },
                  { icon: Sparkles, val: ch.stats?.projectCount || 0, label: 'Projects' }
                ].map((m) => (
                  <div key={m.label} style={{ background: '#f8fafc', borderRadius: '8px', padding: '7px 4px', border: '1px solid #f1f5f9' }}>
                    <div style={{ fontSize: '0.92rem', fontWeight: '800', color: '#0b1f44' }}>{m.val}</div>
                    <div style={{ fontSize: '0.62rem', color: '#64748b', fontWeight: '700' }}>{m.label}</div>
                  </div>
                ))}
              </div>

              {/* Actions */}
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: 'auto', paddingTop: '8px', borderTop: '1px solid #f1f5f9' }}>
                {ch.status === 'PENDING_APPROVAL' && (
                  <>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleAction('approve_lo', ch.id)}
                      style={{
                        flex: 1,
                        background: '#16a34a',
                        color: '#ffffff',
                        border: 'none',
                        padding: '7px 10px',
                        borderRadius: '8px',
                        fontSize: '0.74rem',
                        fontWeight: '700',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '5px'
                      }}
                    >
                      <CheckCircle2 size={14} /> Approve LO
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleAction('reject_lo', ch.id)}
                      style={{
                        background: '#fee2e2',
                        color: '#b91c1c',
                        border: '1px solid #fca5a5',
                        padding: '7px 10px',
                        borderRadius: '8px',
                        fontSize: '0.74rem',
                        fontWeight: '700',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}
                    >
                      <XCircle size={14} /> Reject
                    </button>
                  </>
                )}

                {ch.jciIdProof?.image && (
                  <button
                    type="button"
                    onClick={() => setPreviewProof(ch)}
                    style={{
                      background: '#eff6ff',
                      color: '#0369a1',
                      border: '1px solid #bae6fd',
                      padding: '7px 10px',
                      borderRadius: '8px',
                      fontSize: '0.74rem',
                      fontWeight: '700',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}
                  >
                    <Eye size={13} /> Proof
                  </button>
                )}

                {ch.status === 'APPROVED' && (
                  <button
                    type="button"
                    onClick={() => onSwitchChapter?.(ch.id)}
                    style={{
                      flex: 1,
                      background: '#005696',
                      color: '#ffffff',
                      border: 'none',
                      padding: '7px 10px',
                      borderRadius: '8px',
                      fontSize: '0.74rem',
                      fontWeight: '700',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '5px'
                    }}
                  >
                    <ArrowRightLeft size={13} /> Switch Into LO
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => openEdit(ch)}
                  title="Edit LO"
                  style={{
                    background: '#f8fafc',
                    color: '#334155',
                    border: '1px solid #cbd5e1',
                    padding: '7px 9px',
                    borderRadius: '8px',
                    cursor: 'pointer'
                  }}
                >
                  <Edit3 size={13} />
                </button>

                {!ch.isHost && ch.status === 'APPROVED' && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleAction('suspend_lo', ch.id)}
                    title="Suspend LO"
                    style={{
                      background: '#fef2f2',
                      color: '#dc2626',
                      border: '1px solid #fecaca',
                      padding: '7px 9px',
                      borderRadius: '8px',
                      cursor: 'pointer'
                    }}
                  >
                    <PauseCircle size={13} />
                  </button>
                )}

                {ch.status === 'SUSPENDED' && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleAction('activate_lo', ch.id)}
                    style={{
                      flex: 1,
                      background: '#16a34a',
                      color: '#ffffff',
                      border: 'none',
                      padding: '7px 10px',
                      borderRadius: '8px',
                      fontSize: '0.74rem',
                      fontWeight: '700',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '5px'
                    }}
                  >
                    <PlayCircle size={13} /> Reactivate
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Create / Edit LO Modal */}
      {showCreateModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1350,
            background: 'rgba(15, 23, 42, 0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px'
          }}
        >
          <div style={{ background: '#ffffff', borderRadius: '18px', width: '100%', maxWidth: '480px', padding: '22px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: '800', color: '#0b1f44' }}>
                {editingChapter ? `Edit ${editingChapter.name}` : 'Add New Tirupati LO'}
              </h3>
              <button type="button" onClick={() => setShowCreateModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveForm} style={{ display: 'flex', flexDirection: 'column', gap: '11px' }}>
              <input
                type="text"
                required
                placeholder="LO Full Name (e.g. JCI Tirupati Golden)"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.84rem' }}
              />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <input
                  type="text"
                  placeholder="Short Name (e.g. Golden)"
                  value={form.shortName}
                  onChange={(e) => setForm({ ...form, shortName: e.target.value })}
                  style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.84rem' }}
                />
                <input
                  type="text"
                  placeholder="Zone XXVI (26)"
                  value={form.zone}
                  onChange={(e) => setForm({ ...form, zone: e.target.value })}
                  style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.84rem' }}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <input
                  type="text"
                  placeholder="Contact Phone"
                  value={form.contactPhone}
                  onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                  style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.84rem' }}
                />
                <input
                  type="email"
                  placeholder="Contact Email"
                  value={form.contactEmail}
                  onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                  style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.84rem' }}
                />
              </div>
              <input
                type="text"
                placeholder="Tagline"
                value={form.tagline}
                onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.84rem' }}
              />
              <label
                style={{
                  border: '1px dashed #94a3b8',
                  borderRadius: '10px',
                  padding: '9px',
                  textAlign: 'center',
                  cursor: 'pointer',
                  fontSize: '0.78rem',
                  fontWeight: '700',
                  color: '#334155',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px'
                }}
              >
                <Upload size={14} />
                <span>{form.logoUrl ? '✓ Change LO Logo' : 'Upload LO Logo'}</span>
                <input type="file" accept="image/*" onChange={handleLogoUpload} style={{ display: 'none' }} />
              </label>
              <div style={{ display: 'flex', gap: '8px', marginTop: '6px' }}>
                <button type="button" onClick={() => setShowCreateModal(false)} style={{ flex: 1, background: '#f1f5f9', border: 'none', padding: '10px', borderRadius: '8px', fontWeight: '700', cursor: 'pointer' }}>
                  Cancel
                </button>
                <button type="submit" style={{ flex: 1.4, background: '#005696', color: '#fff', border: 'none', padding: '10px', borderRadius: '8px', fontWeight: '700', cursor: 'pointer' }}>
                  {editingChapter ? 'Save LO Changes' : 'Create LO'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Proof Preview Modal */}
      {previewProof && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1360,
            background: 'rgba(15, 23, 42, 0.78)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px'
          }}
        >
          <div style={{ background: '#fff', borderRadius: '16px', padding: '18px', maxWidth: '520px', width: '100%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: '800', color: '#0b1f44' }}>
                Verification Proof — {previewProof.name}
              </h3>
              <button type="button" onClick={() => setPreviewProof(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>
            <img
              src={previewProof.jciIdProof?.image}
              alt="JCI ID Proof"
              style={{ width: '100%', maxHeight: '65vh', objectFit: 'contain', borderRadius: '10px', border: '1px solid #e2e8f0' }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
