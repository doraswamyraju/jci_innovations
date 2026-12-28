import React, { useState } from 'react';
import {
  PlusCircle,
  Upload,
  Trash2,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  Link2,
  ExternalLink,
  Image as ImageIcon,
  Download,
  X,
  Edit3
} from 'lucide-react';
import { DatabaseService } from '../services/databaseService';
import { DEFAULT_CHAPTERS } from '../utils/chapters';
import { DEFAULT_DP_FRAME, readTransparentFramePng } from '../utils/dpFrameRenderer';

export default function SuperAdminDpFramesTab({
  frames = [],
  currentUser,
  onFramesChange,
  showToast
}) {
  const [showModal, setShowModal] = useState(false);
  const [editingFrame, setEditingFrame] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: '',
    campaignTag: 'JCI Pride',
    shape: 'circle',
    scope: 'ALL_TIRUPATI_LOS',
    imageUrl: '',
    allowLoName: true,
    allowUserText: true,
    loNameTopPct: 16.5,
    infoBottomPct: 22.5,
    active: true
  });

  const openCreate = () => {
    setEditingFrame(null);
    setForm({
      title: '',
      campaignTag: 'JCI Pride',
      shape: 'circle',
      scope: 'ALL_TIRUPATI_LOS',
      imageUrl: '',
      allowLoName: true,
      allowUserText: true,
      loNameTopPct: 16.5,
      infoBottomPct: 22.5,
      active: true
    });
    setShowModal(true);
  };

  const openEdit = (f) => {
    setEditingFrame(f);
    setForm({
      title: f.title || '',
      campaignTag: f.campaignTag || '',
      shape: f.shape || 'circle',
      scope: f.scope || 'ALL_TIRUPATI_LOS',
      imageUrl: f.imageUrl || '',
      allowLoName: f.allowLoName !== false,
      allowUserText: f.allowUserText !== false,
      loNameTopPct: Number.isFinite(Number(f.loNameTopPct)) ? Number(f.loNameTopPct) : 16.5,
      infoBottomPct: Number.isFinite(Number(f.infoBottomPct)) ? Number(f.infoBottomPct) : 22.5,
      active: f.active !== false
    });
    setShowModal(true);
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await readTransparentFramePng(file, 1080);
      setForm((prev) => ({ ...prev, imageUrl: dataUrl }));
      showToast?.('✓ Transparent PNG frame loaded!');
    } catch (err) {
      showToast?.(err.message || 'Upload a transparent PNG or WebP image.');
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    if (!editingFrame && !form.imageUrl) {
      showToast?.('Please upload a transparent PNG frame image.');
      return;
    }
    setSaving(true);
    const res = await DatabaseService.manageDpFrame(
      {
        action: 'save',
        frame: {
          ...(editingFrame ? { id: editingFrame.id } : {}),
          ...form
        }
      },
      currentUser
    );
    setSaving(false);
    if (!res?.ok) {
      showToast?.(res?.data?.error || res?.error || 'Could not save frame.');
      return;
    }
    if (Array.isArray(res.data?.frames)) {
      onFramesChange?.(res.data.frames);
    }
    setShowModal(false);
    showToast?.('✓ DP Frame saved & live for everyone!');
  };

  const handleToggle = async (frameId) => {
    const res = await DatabaseService.manageDpFrame({ action: 'toggle_active', frameId }, currentUser);
    if (res?.ok && Array.isArray(res.data?.frames)) {
      onFramesChange?.(res.data.frames);
      showToast?.('✓ Frame visibility updated');
    }
  };

  const handleDelete = async (frameId) => {
    if (!window.confirm('Delete this DP frame?')) return;
    const res = await DatabaseService.manageDpFrame({ action: 'delete', frameId }, currentUser);
    if (res?.ok && Array.isArray(res.data?.frames)) {
      onFramesChange?.(res.data.frames);
      showToast?.('Frame deleted.');
    }
  };

  const handleMove = async (idx, dir) => {
    const next = [...frames];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    onFramesChange?.(next);
    const res = await DatabaseService.manageDpFrame(
      { action: 'reorder', orderedIds: next.map((f) => f.id) },
      currentUser
    );
    if (res?.ok && Array.isArray(res.data?.frames)) onFramesChange?.(res.data.frames);
  };

  const copyShareUrl = (frameId = '') => {
    const url = `${window.location.origin}/#dp-frame${frameId ? `?frame=${encodeURIComponent(frameId)}` : ''}`;
    navigator.clipboard.writeText(url);
    showToast?.('✓ Public DP Frame link copied!');
  };

  const allDisplayFrames = frames.length > 0 ? frames : [DEFAULT_DP_FRAME];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Banner */}
      <div
        style={{
          background: 'linear-gradient(135deg, #0b1f44 0%, #1d4ed8 65%, #0284c7 100%)',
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
          <div style={{ fontSize: '0.7rem', fontWeight: '800', color: '#fbbf24', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: '4px' }}>
            Super Admin Exclusive • Public DP Studio
          </div>
          <h2 style={{ margin: '0 0 6px', fontSize: '1.28rem', fontWeight: '900', color: '#ffffff' }}>
            DP Frame Studio Manager
          </h2>
          <p style={{ margin: 0, fontSize: '0.82rem', color: '#dbeafe', maxWidth: '620px', lineHeight: 1.5 }}>
            Upload transparent PNG frames for JCI campaigns, festivals, or Tirupati LOs. Anyone (even without login) can open the link, swipe frames, add their LO / Name / Trade / Phone, and download an HD 1080×1080 DP!
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => copyShareUrl('')}
            style={{
              background: 'rgba(255,255,255,0.16)',
              color: '#ffffff',
              border: '1px solid rgba(255,255,255,0.35)',
              padding: '9px 14px',
              borderRadius: '10px',
              fontSize: '0.8rem',
              fontWeight: '700',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <Link2 size={15} /> Copy Public Link
          </button>
          <a
            href="/#dp-frame"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              background: 'rgba(255,255,255,0.16)',
              color: '#ffffff',
              border: '1px solid rgba(255,255,255,0.35)',
              padding: '9px 14px',
              borderRadius: '10px',
              fontSize: '0.8rem',
              fontWeight: '700',
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <ExternalLink size={15} /> Open Studio
          </a>
          <button
            type="button"
            onClick={openCreate}
            style={{
              background: '#f59e0b',
              color: '#0b1f44',
              border: 'none',
              padding: '10px 16px',
              borderRadius: '10px',
              fontSize: '0.82rem',
              fontWeight: '800',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <PlusCircle size={16} /> Upload Frame PNG
          </button>
        </div>
      </div>

      {/* Frames Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(265px, 1fr))', gap: '16px' }}>
        {allDisplayFrames.map((f, idx) => {
          const isBuiltIn = Boolean(f.isBuiltIn);
          const scopeLabel =
            f.scope === 'ALL_TIRUPATI_LOS' || !f.scope
              ? 'All Tirupati LOs'
              : (DEFAULT_CHAPTERS.find((c) => c.id === f.scope)?.name || f.scope);
          return (
            <div
              key={f.id}
              style={{
                background: '#ffffff',
                border: f.active === false ? '1px dashed #cbd5e1' : '1px solid #e2e8f0',
                borderRadius: '16px',
                overflow: 'hidden',
                opacity: f.active === false ? 0.65 : 1,
                display: 'flex',
                flexDirection: 'column',
                boxShadow: '0 2px 10px rgba(15,23,42,0.04)'
              }}
            >
              <div
                style={{
                  background: 'repeating-conic-gradient(#e2e8f0 0% 25%, #f8fafc 0% 50%) 50% / 16px 16px',
                  padding: '16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  position: 'relative',
                  height: '205px'
                }}
              >
                <img
                  src={f.imageUrl}
                  alt={f.title}
                  style={{
                    maxWidth: '100%',
                    maxHeight: '100%',
                    objectFit: 'contain',
                    borderRadius: f.shape === 'circle' ? '50%' : '10px'
                  }}
                />
                <span
                  style={{
                    position: 'absolute',
                    top: '10px',
                    left: '10px',
                    background: f.active === false ? '#64748b' : '#16a34a',
                    color: '#fff',
                    fontSize: '0.64rem',
                    fontWeight: '800',
                    padding: '3px 8px',
                    borderRadius: '999px'
                  }}
                >
                  {isBuiltIn ? 'BUILT-IN SAMPLE' : f.active === false ? 'HIDDEN' : 'LIVE'}
                </span>
                <span
                  style={{
                    position: 'absolute',
                    top: '10px',
                    right: '10px',
                    background: 'rgba(11,31,68,0.85)',
                    color: '#fbbf24',
                    fontSize: '0.64rem',
                    fontWeight: '800',
                    padding: '3px 8px',
                    borderRadius: '999px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  <Download size={10} /> {f.downloadsCount || 0}
                </span>
              </div>

              <div style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '8px', flex: 1 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '0.96rem', fontWeight: '800', color: '#0b1f44' }}>
                    {f.title}
                  </h3>
                  <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '2px' }}>
                    {f.campaignTag || 'JCI'} • {scopeLabel} • {f.shape === 'square' ? 'Square' : 'Circle'}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap', marginTop: 'auto', paddingTop: '8px', borderTop: '1px solid #f1f5f9' }}>
                  <button
                    type="button"
                    onClick={() => copyShareUrl(f.id)}
                    style={{ flex: 1, background: '#eff6ff', color: '#0369a1', border: '1px solid #bae6fd', borderRadius: '8px', padding: '6px 8px', fontSize: '0.72rem', fontWeight: '700', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}
                  >
                    <Link2 size={12} /> Link
                  </button>

                  {!isBuiltIn && (
                    <>
                      <button type="button" onClick={() => handleMove(idx, -1)} disabled={idx === 0} title="Move Up" style={{ background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '6px', cursor: 'pointer' }}>
                        <ArrowUp size={13} />
                      </button>
                      <button type="button" onClick={() => handleMove(idx, 1)} disabled={idx === frames.length - 1} title="Move Down" style={{ background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '6px', cursor: 'pointer' }}>
                        <ArrowDown size={13} />
                      </button>
                      <button type="button" onClick={() => handleToggle(f.id)} title={f.active === false ? 'Show' : 'Hide'} style={{ background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '6px', cursor: 'pointer' }}>
                        {f.active === false ? <Eye size={13} /> : <EyeOff size={13} />}
                      </button>
                      <button type="button" onClick={() => openEdit(f)} title="Edit" style={{ background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '6px', cursor: 'pointer' }}>
                        <Edit3 size={13} />
                      </button>
                      <button type="button" onClick={() => handleDelete(f.id)} title="Delete" style={{ background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca', borderRadius: '8px', padding: '6px', cursor: 'pointer' }}>
                        <Trash2 size={13} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Upload / Edit Modal */}
      {showModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1360,
            background: 'rgba(15, 23, 42, 0.72)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px'
          }}
        >
          <div style={{ background: '#fff', borderRadius: '18px', width: '100%', maxWidth: '500px', maxHeight: '92vh', overflowY: 'auto', padding: '22px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: '800', color: '#0b1f44' }}>
                {editingFrame ? 'Edit DP Frame' : 'Upload New Transparent DP Frame'}
              </h3>
              <button type="button" onClick={() => setShowModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '11px' }}>
              <label
                style={{
                  border: '2px dashed #0284c7',
                  borderRadius: '14px',
                  padding: '16px',
                  textAlign: 'center',
                  cursor: 'pointer',
                  background: form.imageUrl ? '#f0fdf4' : '#f0f9ff',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '0.8rem',
                  fontWeight: '700',
                  color: '#005696'
                }}
              >
                {form.imageUrl ? (
                  <img
                    src={form.imageUrl}
                    alt="Preview"
                    style={{ width: '140px', height: '140px', objectFit: 'contain', background: 'repeating-conic-gradient(#e2e8f0 0% 25%, #f8fafc 0% 50%) 50% / 14px 14px', borderRadius: form.shape === 'circle' ? '50%' : '10px' }}
                  />
                ) : (
                  <ImageIcon size={28} />
                )}
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                  <Upload size={14} /> {form.imageUrl ? 'Replace Frame PNG' : 'Upload Transparent PNG / WebP Frame *'}
                </span>
                <input type="file" accept="image/png,image/webp" onChange={handleFileUpload} style={{ display: 'none' }} />
              </label>

              <input
                type="text"
                required
                placeholder="Frame Title (e.g. Proud Jaycee 2027)"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.84rem' }}
              />

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <input
                  type="text"
                  placeholder="Campaign Tag (e.g. Zone XXVI)"
                  value={form.campaignTag}
                  onChange={(e) => setForm({ ...form, campaignTag: e.target.value })}
                  style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.84rem' }}
                />
                <select
                  value={form.shape}
                  onChange={(e) => setForm({ ...form, shape: e.target.value })}
                  style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.84rem' }}
                >
                  <option value="circle">Circle Frame (WhatsApp / IG)</option>
                  <option value="square">Square Frame</option>
                </select>
              </div>

              <select
                value={form.scope}
                onChange={(e) => setForm({ ...form, scope: e.target.value })}
                style={{ width: '100%', padding: '9px 12px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.84rem' }}
              >
                <option value="ALL_TIRUPATI_LOS">Visible to All Tirupati LOs</option>
                {DEFAULT_CHAPTERS.map((c) => (
                  <option key={c.id} value={c.id}>{c.name} Only</option>
                ))}
              </select>

              <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', fontSize: '0.79rem', fontWeight: '700', color: '#334155' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                  <input type="checkbox" checked={form.allowLoName} onChange={(e) => setForm({ ...form, allowLoName: e.target.checked })} />
                  Allow LO Name badge
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                  <input type="checkbox" checked={form.allowUserText} onChange={(e) => setForm({ ...form, allowUserText: e.target.checked })} />
                  Allow Name / Trade / Phone
                </label>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '0.7rem', fontWeight: '700', color: '#64748b' }}>Default LO Badge Top (%)</label>
                  <input type="number" step="0.5" min="5" max="45" value={form.loNameTopPct} onChange={(e) => setForm({ ...form, loNameTopPct: Number(e.target.value) })} style={{ width: '100%', padding: '7px 10px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.82rem' }} />
                </div>
                <div>
                  <label style={{ fontSize: '0.7rem', fontWeight: '700', color: '#64748b' }}>Default Info Bottom (%)</label>
                  <input type="number" step="0.5" min="5" max="45" value={form.infoBottomPct} onChange={(e) => setForm({ ...form, infoBottomPct: Number(e.target.value) })} style={{ width: '100%', padding: '7px 10px', border: '1px solid #cbd5e1', borderRadius: '8px', fontSize: '0.82rem' }} />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '8px', marginTop: '6px' }}>
                <button type="button" onClick={() => setShowModal(false)} style={{ flex: 1, background: '#f1f5f9', border: 'none', padding: '10px', borderRadius: '8px', fontWeight: '700', cursor: 'pointer' }}>
                  Cancel
                </button>
                <button type="submit" disabled={saving} style={{ flex: 1.5, background: '#005696', color: '#fff', border: 'none', padding: '10px', borderRadius: '8px', fontWeight: '800', cursor: 'pointer' }}>
                  {saving ? 'Saving Frame...' : editingFrame ? 'Save Changes' : 'Publish Frame'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
