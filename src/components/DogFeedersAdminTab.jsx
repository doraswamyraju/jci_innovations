import React, { useState } from 'react';
import {
  MapPin,
  Heart,
  Users,
  Settings,
  PlusCircle,
  Check,
  X,
  Trash2,
  Edit3,
  ExternalLink,
  MessageCircle,
  RefreshCw,
  Upload
} from 'lucide-react';
import TirupatiFeederMap from './TirupatiFeederMap';
import { DatabaseService } from '../services/databaseService';
import { readAndCompressImageFile } from '../utils/siteSettings';

export default function DogFeedersAdminTab({
  data,
  members = [],
  currentUser,
  isTopAdmin = false,
  onRefresh,
  onDataChange,
  showToast
}) {
  const [subTab, setSubTab] = useState('locations'); // 'locations' | 'donors' | 'suggestions' | 'volunteers' | 'settings'
  const [showLocModal, setShowLocModal] = useState(false);
  const [locForm, setLocForm] = useState({
    id: '',
    areaName: '',
    landmark: '',
    lat: 13.6288,
    lng: 79.4192,
    unitType: 'FOOD_AND_WATER',
    status: 'ACTIVE',
    sponsorName: '',
    assignedVolunteer: '',
    photoUrl: '',
    notes: ''
  });
  const [showDonorModal, setShowDonorModal] = useState(false);
  const [donorForm, setDonorForm] = useState({ name: '', phone: '', email: '', contributionType: 'FEEDER', quantity: 1, amountINR: '', anonymous: false, message: '', status: 'APPROVED' });
  const [managerIdsDraft, setManagerIdsDraft] = useState(() => data?.settings?.managerIds || []);
  const [unitCostDraft, setUnitCostDraft] = useState(() => data?.settings?.unitCostINR || 1500);
  const [feedCostDraft, setFeedCostDraft] = useState(() => data?.settings?.feedBagCostINR || 800);
  const [contactPhoneDraft, setContactPhoneDraft] = useState(() => data?.settings?.contactPhone || '7997991101');

  const locations = Array.isArray(data?.locations) ? data.locations : [];
  const donors = Array.isArray(data?.donors) ? data.donors : [];
  const volunteers = Array.isArray(data?.volunteers) ? data.volunteers : [];
  const suggestions = Array.isArray(data?.suggestedLocations) ? data.suggestedLocations : [];
  const pendingDonors = donors.filter((d) => d.status === 'PENDING').length;
  const pendingSuggestions = suggestions.filter((s) => s.status === 'PENDING').length;
  const pendingVolunteers = volunteers.filter((v) => v.status === 'PENDING').length;

  const act = async (payload, okMsg) => {
    const res = await DatabaseService.manageDogFeeders(payload, currentUser);
    if (res?.ok) {
      onDataChange?.(res.data);
      if (okMsg) showToast?.(okMsg);
      return true;
    }
    showToast?.(res?.error || 'Action failed.');
    return false;
  };

  const handleSaveLocation = async (e) => {
    e.preventDefault();
    const ok = await act({ action: 'save_location', location: locForm }, '✓ Feeder location saved to live map!');
    if (ok) setShowLocModal(false);
  };

  const handleSaveDonor = async (e) => {
    e.preventDefault();
    const ok = await act({ action: 'save_donor', donor: donorForm }, '✓ Donor added to Donors Wall!');
    if (ok) {
      setShowDonorModal(false);
      setDonorForm({ name: '', phone: '', email: '', contributionType: 'FEEDER', quantity: 1, amountINR: '', anonymous: false, message: '', status: 'APPROVED' });
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    await act(
      {
        action: 'update_settings',
        managerIds: managerIdsDraft,
        unitCostINR: Number(unitCostDraft) || 1500,
        feedBagCostINR: Number(feedCostDraft) || 800,
        contactPhone: contactPhoneDraft
      },
      '✓ Project settings & delegated member permissions saved!'
    );
  };

  const assignableMembers = members.filter((m) => m && m.role !== 'super_admin' && m.role !== 'president');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {/* Header */}
      <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: '800', color: '#0b1f44', margin: '0 0 3px' }}>
            Dog Feeders for Tirupati — Project Control Center
          </h2>
          <p style={{ fontSize: '0.82rem', color: '#64748b', margin: 0 }}>
            Manage map pins, approve donors, review suggested locations, coordinate volunteers, and delegate access to any Innovations member.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => {
              window.location.hash = '#projects/dog-feeders';
            }}
            style={{ background: '#eff6ff', color: '#005696', border: '1px solid #bfdbfe', padding: '8px 12px', borderRadius: '8px', fontSize: '0.78rem', fontWeight: '700', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
          >
            <ExternalLink size={14} /> Open Public Page
          </button>
          <button
            type="button"
            onClick={onRefresh}
            style={{ background: '#f1f5f9', color: '#334155', border: '1px solid #cbd5e1', padding: '8px 12px', borderRadius: '8px', fontSize: '0.78rem', fontWeight: '700', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
          >
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        {[
          { id: 'locations', label: `Feeder Map (${locations.length})`, icon: MapPin },
          { id: 'donors', label: `Donors (${donors.length})`, badge: pendingDonors, icon: Heart },
          { id: 'suggestions', label: `Suggestions (${suggestions.length})`, badge: pendingSuggestions, icon: MapPin },
          { id: 'volunteers', label: `Volunteers (${volunteers.length})`, badge: pendingVolunteers, icon: Users },
          ...(isTopAdmin ? [{ id: 'settings', label: 'Access & Settings', icon: Settings }] : [])
        ].map((t) => {
          const Icon = t.icon;
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setSubTab(t.id);
                if (t.id === 'settings') {
                  setManagerIdsDraft(data?.settings?.managerIds || []);
                  setUnitCostDraft(data?.settings?.unitCostINR || 1500);
                  setFeedCostDraft(data?.settings?.feedBagCostINR || 800);
                  setContactPhoneDraft(data?.settings?.contactPhone || '7997991101');
                }
              }}
              style={{
                padding: '8px 14px',
                borderRadius: '10px',
                border: `1px solid ${active ? '#005696' : '#cbd5e1'}`,
                background: active ? '#005696' : '#ffffff',
                color: active ? '#ffffff' : '#334155',
                fontSize: '0.78rem',
                fontWeight: '700',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <Icon size={14} />
              <span>{t.label}</span>
              {t.badge > 0 && (
                <span style={{ background: '#f59e0b', color: '#1a0e00', borderRadius: '999px', padding: '1px 6px', fontSize: '0.66rem', fontWeight: '900' }}>
                  {t.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: LOCATIONS & MAP */}
      {subTab === 'locations' && (
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <strong style={{ color: '#0f172a' }}>Live City Map &amp; Installed Units</strong>
            <button
              type="button"
              onClick={() => {
                setLocForm({ id: '', areaName: '', landmark: '', lat: 13.6288, lng: 79.4192, unitType: 'FOOD_AND_WATER', status: 'ACTIVE', sponsorName: '', assignedVolunteer: '', photoUrl: '', notes: '' });
                setShowLocModal(true);
              }}
              style={{ background: '#005696', color: '#fff', border: 'none', padding: '8px 14px', borderRadius: '9px', fontSize: '0.8rem', fontWeight: '700', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
            >
              <PlusCircle size={15} /> Add Feeder Pin
            </button>
          </div>

          <TirupatiFeederMap locations={locations} suggestions={suggestions} height="340px" />

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '12px' }}>
            {locations.map((loc) => (
              <div key={loc.id} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '14px', display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.78rem' }}>
                {loc.photoUrl && (
                  <img src={loc.photoUrl} alt={loc.areaName} style={{ width: '100%', height: '130px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #e2e8f0', marginBottom: '2px' }} />
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ color: '#0369a1' }}>{loc.unitCode}</strong>
                  <span style={{ fontSize: '0.68rem', fontWeight: '800', padding: '2px 8px', borderRadius: '999px', background: loc.status === 'ACTIVE' ? '#dcfce7' : loc.status === 'NEEDS_REFILL' ? '#fef3c7' : '#e0f2fe', color: loc.status === 'ACTIVE' ? '#166534' : loc.status === 'NEEDS_REFILL' ? '#92400e' : '#0369a1' }}>
                    {loc.status}
                  </span>
                </div>
                <div style={{ fontWeight: '800', fontSize: '0.94rem', color: '#0f172a' }}>{loc.areaName}</div>
                {loc.landmark && <div style={{ color: '#64748b' }}>{loc.landmark}</div>}
                <div>Sponsor: <strong>{loc.sponsorName || 'Unassigned'}</strong></div>
                <div>Volunteer: <strong>{loc.assignedVolunteer || 'Unassigned'}</strong></div>
                <div>Last refilled: {loc.lastRefilledAt || 'Not recorded'}</div>
                <div style={{ display: 'flex', gap: '6px', marginTop: '6px', flexWrap: 'wrap' }}>
                  <button type="button" onClick={() => act({ action: 'mark_refilled', locationId: loc.id }, '✓ Marked as refilled & ACTIVE!')} style={{ background: '#dcfce7', color: '#166534', border: 'none', padding: '5px 9px', borderRadius: '7px', fontSize: '0.72rem', fontWeight: '700', cursor: 'pointer' }}>
                    ✓ Mark Refilled
                  </button>
                  <button type="button" onClick={() => { setLocForm(loc); setShowLocModal(true); }} style={{ background: '#eff6ff', color: '#0369a1', border: 'none', padding: '5px 8px', borderRadius: '7px', cursor: 'pointer' }}>
                    <Edit3 size={13} />
                  </button>
                  <button type="button" onClick={() => window.confirm('Delete this feeder pin?') && act({ action: 'delete_location', locationId: loc.id }, 'Deleted.')} style={{ background: '#fee2e2', color: '#dc2626', border: 'none', padding: '5px 8px', borderRadius: '7px', cursor: 'pointer' }}>
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: DONORS */}
      {subTab === 'donors' && (
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong>All Donors &amp; Sponsorship Pledges</strong>
            <button type="button" onClick={() => setShowDonorModal(true)} style={{ background: '#005696', color: '#fff', border: 'none', padding: '7px 12px', borderRadius: '8px', fontSize: '0.78rem', fontWeight: '700', cursor: 'pointer' }}>
              + Add Offline Donor
            </button>
          </div>
          {donors.length === 0 ? <div style={{ color: '#64748b', fontSize: '0.84rem' }}>No donors yet.</div> : donors.map((d) => (
            <div key={d.id} style={{ background: '#f8fafc', border: `1px solid ${d.status === 'PENDING' ? '#fbbf24' : '#e2e8f0'}`, borderRadius: '12px', padding: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <div style={{ fontWeight: '800', color: '#0f172a' }}>{d.name} {d.anonymous ? '(Hidden as Anonymous)' : ''} <span style={{ fontSize: '0.7rem', background: d.status === 'APPROVED' ? '#dcfce7' : '#fef3c7', color: d.status === 'APPROVED' ? '#166534' : '#92400e', padding: '2px 7px', borderRadius: '999px' }}>{d.status}</span></div>
                <div style={{ fontSize: '0.78rem', color: '#475569' }}>{d.contributionType} • Qty {d.quantity} • ₹ {Number(d.amountINR || 0).toLocaleString('en-IN')} • {d.phone} • {d.email}</div>
                {d.utr && <div style={{ fontSize: '0.74rem', color: '#0369a1' }}>UTR: {d.utr}</div>}
                {d.receiptImage && <img src={d.receiptImage} alt="Receipt" style={{ maxHeight: '90px', marginTop: '6px', borderRadius: '6px' }} />}
              </div>
              <div style={{ display: 'flex', gap: '6px' }}>
                {d.status !== 'APPROVED' && (
                  <button type="button" onClick={() => act({ action: 'donor_status', donorId: d.id, status: 'APPROVED' }, '✓ Donor approved & live on public wall!')} style={{ background: '#10b981', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '7px', fontSize: '0.74rem', fontWeight: '700', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    <Check size={13} /> Approve
                  </button>
                )}
                <button type="button" onClick={() => act({ action: 'delete_donor', donorId: d.id }, 'Removed.')} style={{ background: '#fee2e2', color: '#dc2626', border: 'none', padding: '6px 9px', borderRadius: '7px', cursor: 'pointer' }}>
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 3: SUGGESTIONS */}
      {subTab === 'suggestions' && (
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <strong>Visitor Suggested Locations</strong>
          {suggestions.length === 0 ? <div style={{ color: '#64748b', fontSize: '0.84rem' }}>No suggestions yet.</div> : suggestions.map((s) => (
            <div key={s.id} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <div style={{ fontWeight: '800', color: '#0f172a' }}>{s.areaName} {s.landmark ? `(${s.landmark})` : ''} <span style={{ fontSize: '0.68rem', color: '#6d28d9' }}>{s.status}</span></div>
                <div style={{ fontSize: '0.76rem', color: '#475569' }}>By {s.submitterName} • {s.phone} • Dogs: {s.dogCount || 'N/A'} • Pin: {s.lat}, {s.lng}</div>
                {s.notes && <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{s.notes}</div>}
                {s.photoUrl && <img src={s.photoUrl} alt="Spot" style={{ maxHeight: '90px', marginTop: '6px', borderRadius: '6px' }} />}
              </div>
              <div style={{ display: 'flex', gap: '6px' }}>
                {s.status === 'PENDING' && (
                  <button type="button" onClick={() => act({ action: 'approve_suggestion', suggestionId: s.id, installStatus: 'PLANNED' }, '✓ Added to live Tirupati Map as PLANNED!')} style={{ background: '#0284c7', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '7px', fontSize: '0.74rem', fontWeight: '700', cursor: 'pointer' }}>
                    + Approve &amp; Add to Map
                  </button>
                )}
                <button type="button" onClick={() => act({ action: 'delete_suggestion', suggestionId: s.id }, 'Removed.')} style={{ background: '#fee2e2', color: '#dc2626', border: 'none', padding: '6px 9px', borderRadius: '7px', cursor: 'pointer' }}>
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 4: VOLUNTEERS */}
      {subTab === 'volunteers' && (
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <strong>Registered Volunteers</strong>
          {volunteers.length === 0 ? <div style={{ color: '#64748b', fontSize: '0.84rem' }}>No volunteers registered yet.</div> : volunteers.map((v) => (
            <div key={v.id} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <div style={{ fontWeight: '800', color: '#0f172a' }}>{v.name} <span style={{ fontSize: '0.68rem', color: v.status === 'APPROVED' ? '#047857' : '#b45309' }}>({v.status})</span></div>
                <div style={{ fontSize: '0.76rem', color: '#475569' }}>{v.role} • {v.area} • {v.availability} • {v.phone} • {v.email}</div>
              </div>
              <div style={{ display: 'flex', gap: '6px' }}>
                {v.phone && (
                  <a href={`https://wa.me/${String(v.phone).replace(/[^0-9]/g, '')}`} target="_blank" rel="noreferrer" style={{ background: '#dcfce7', color: '#15803d', textDecoration: 'none', padding: '6px 10px', borderRadius: '7px', fontSize: '0.74rem', fontWeight: '700', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    <MessageCircle size={13} /> WhatsApp
                  </a>
                )}
                {v.status !== 'APPROVED' && (
                  <button type="button" onClick={() => act({ action: 'volunteer_status', volunteerId: v.id, status: 'APPROVED' }, '✓ Volunteer approved!')} style={{ background: '#10b981', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '7px', fontSize: '0.74rem', fontWeight: '700', cursor: 'pointer' }}>
                    Approve
                  </button>
                )}
                <button type="button" onClick={() => act({ action: 'delete_volunteer', volunteerId: v.id }, 'Removed.')} style={{ background: '#fee2e2', color: '#dc2626', border: 'none', padding: '6px 9px', borderRadius: '7px', cursor: 'pointer' }}>
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 5: DELEGATED ACCESS & SETTINGS (PRESIDENT / SUPER ADMIN ONLY) */}
      {subTab === 'settings' && isTopAdmin && (
        <form onSubmit={handleSaveSettings} style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <h3 style={{ margin: '0 0 4px', fontSize: '1.04rem', fontWeight: '800', color: '#0b1f44' }}>
              Delegate Project Control to Any Innovations Member(s)
            </h3>
            <p style={{ margin: '0 0 10px', fontSize: '0.78rem', color: '#64748b' }}>
              Selected members will see the <strong>Dog Feeders Project</strong> tab in their portal to manage map pins, approve donors, review suggested locations, and coordinate volunteers.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {assignableMembers.map((m) => {
                const checked = managerIdsDraft.includes(m.id);
                return (
                  <label key={m.id} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: checked ? '#e0f2fe' : '#f8fafc', border: `1px solid ${checked ? '#38bdf8' : '#cbd5e1'}`, padding: '6px 12px', borderRadius: '999px', fontSize: '0.78rem', fontWeight: '700', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => {
                        setManagerIdsDraft((prev) => (e.target.checked ? [...new Set([...prev, m.id])] : prev.filter((x) => x !== m.id)));
                      }}
                    />
                    <span>{m.fullName}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
            <div>
              <label style={{ fontSize: '0.72rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '3px' }}>Feeder Sponsorship Cost (₹)</label>
              <input type="number" value={unitCostDraft} onChange={(e) => setUnitCostDraft(e.target.value)} style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
            </div>
            <div>
              <label style={{ fontSize: '0.72rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '3px' }}>Feed Bag Cost (₹)</label>
              <input type="number" value={feedCostDraft} onChange={(e) => setFeedCostDraft(e.target.value)} style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
            </div>
            <div>
              <label style={{ fontSize: '0.72rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '3px' }}>Project Helpline Phone</label>
              <input type="text" value={contactPhoneDraft} onChange={(e) => setContactPhoneDraft(e.target.value)} style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
            </div>
          </div>

          <button type="submit" style={{ alignSelf: 'flex-start', background: '#005696', color: '#fff', border: 'none', padding: '10px 20px', borderRadius: '10px', fontSize: '0.84rem', fontWeight: '800', cursor: 'pointer' }}>
            Save Delegated Access &amp; Settings
          </button>
        </form>
      )}

      {/* MODAL: ADD / EDIT FEEDER PIN */}
      {showLocModal && (
        <div onClick={() => setShowLocModal(false)} style={{ position: 'fixed', inset: 0, zIndex: 1360, background: 'rgba(6,18,44,0.72)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <form onSubmit={handleSaveLocation} onClick={(e) => e.stopPropagation()} style={{ background: '#fff', borderRadius: '18px', width: '100%', maxWidth: '580px', maxHeight: '92vh', overflowY: 'auto', padding: '22px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: '800' }}>{locForm.id ? 'Edit Feeder Location' : 'Add Feeder Map Pin'}</h3>
              <button type="button" onClick={() => setShowLocModal(false)} style={{ background: '#f1f5f9', border: 'none', width: '30px', height: '30px', borderRadius: '50%', cursor: 'pointer' }}><X size={16} /></button>
            </div>
            <TirupatiFeederMap locations={locations} height="260px" pickMode pickedCoords={{ lat: Number(locForm.lat), lng: Number(locForm.lng) }} onPickCoords={(c) => setLocForm((p) => ({ ...p, lat: c.lat, lng: c.lng }))} />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <input required type="text" placeholder="Area / Street Name *" value={locForm.areaName} onChange={(e) => setLocForm({ ...locForm, areaName: e.target.value })} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }} />
              <input type="text" placeholder="Landmark" value={locForm.landmark} onChange={(e) => setLocForm({ ...locForm, landmark: e.target.value })} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }} />
              <select value={locForm.status} onChange={(e) => setLocForm({ ...locForm, status: e.target.value })} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }}>
                <option value="ACTIVE">Active &amp; Installed</option>
                <option value="PLANNED">Planned Installation</option>
                <option value="NEEDS_REFILL">Needs Refill</option>
                <option value="MAINTENANCE">Under Maintenance</option>
              </select>
              <select value={locForm.unitType} onChange={(e) => setLocForm({ ...locForm, unitType: e.target.value })} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }}>
                <option value="FOOD_AND_WATER">Food + Water Set</option>
                <option value="FOOD_ONLY">Food Only</option>
                <option value="WATER_ONLY">Water Bowl Only</option>
              </select>
              <input type="text" placeholder="Sponsor Name (optional)" value={locForm.sponsorName} onChange={(e) => setLocForm({ ...locForm, sponsorName: e.target.value })} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }} />
              <input type="text" placeholder="Assigned Volunteer" value={locForm.assignedVolunteer} onChange={(e) => setLocForm({ ...locForm, assignedVolunteer: e.target.value })} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }} />
            </div>
            <div style={{ background: '#f8fafc', border: '1.5px dashed #38bdf8', borderRadius: '10px', padding: '10px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
              <label style={{ background: '#eff6ff', border: '1px solid #bae6fd', color: '#0369a1', padding: '7px 12px', borderRadius: '8px', fontSize: '0.78rem', fontWeight: '700', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <Upload size={14} /> {locForm.photoUrl ? 'Replace Spot Photo' : 'Upload Spot / Installed Unit Photo'}
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (!file) return;
                    try {
                      const dataUrl = await readAndCompressImageFile(file, 900, false);
                      setLocForm((p) => ({ ...p, photoUrl: dataUrl }));
                    } catch (err) {
                      showToast?.(err.message || 'Could not process photo.');
                    }
                  }}
                  style={{ display: 'none' }}
                />
              </label>
              {locForm.photoUrl && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <img src={locForm.photoUrl} alt="Spot preview" style={{ width: '58px', height: '42px', objectFit: 'cover', borderRadius: '6px', border: '1px solid #cbd5e1' }} />
                  <button type="button" onClick={() => setLocForm((p) => ({ ...p, photoUrl: '' }))} style={{ background: '#fee2e2', color: '#dc2626', border: 'none', borderRadius: '6px', padding: '4px 8px', fontSize: '0.7rem', fontWeight: '700', cursor: 'pointer' }}>Remove</button>
                </div>
              )}
            </div>
            <textarea rows={2} placeholder="Notes..." value={locForm.notes} onChange={(e) => setLocForm({ ...locForm, notes: e.target.value })} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }} />
            <button type="submit" style={{ background: '#005696', color: '#fff', border: 'none', padding: '10px', borderRadius: '10px', fontWeight: '800', cursor: 'pointer' }}>Save Feeder Pin</button>
          </form>
        </div>
      )}

      {/* MODAL: ADD OFFLINE DONOR */}
      {showDonorModal && (
        <div onClick={() => setShowDonorModal(false)} style={{ position: 'fixed', inset: 0, zIndex: 1360, background: 'rgba(6,18,44,0.72)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <form onSubmit={handleSaveDonor} onClick={(e) => e.stopPropagation()} style={{ background: '#fff', borderRadius: '16px', width: '100%', maxWidth: '440px', padding: '20px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: '800' }}>Add Offline Donor</h3>
            <input required type="text" placeholder="Donor Name *" value={donorForm.name} onChange={(e) => setDonorForm({ ...donorForm, name: e.target.value })} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <input type="tel" placeholder="Phone" value={donorForm.phone} onChange={(e) => setDonorForm({ ...donorForm, phone: e.target.value })} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
              <input type="email" placeholder="Email" value={donorForm.email} onChange={(e) => setDonorForm({ ...donorForm, email: e.target.value })} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
              <select value={donorForm.contributionType} onChange={(e) => setDonorForm({ ...donorForm, contributionType: e.target.value })} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }}>
                <option value="FEEDER">Feeder Unit</option>
                <option value="FEED">Dog Feed</option>
                <option value="CASH">Cash</option>
              </select>
              <input type="number" placeholder="Amount (₹)" value={donorForm.amountINR} onChange={(e) => setDonorForm({ ...donorForm, amountINR: e.target.value })} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
            </div>
            <input type="text" placeholder="Message / Dedication" value={donorForm.message} onChange={(e) => setDonorForm({ ...donorForm, message: e.target.value })} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
            <label style={{ fontSize: '0.78rem', display: 'flex', gap: '6px', alignItems: 'center' }}>
              <input type="checkbox" checked={donorForm.anonymous} onChange={(e) => setDonorForm({ ...donorForm, anonymous: e.target.checked })} /> Display as Anonymous
            </label>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button type="button" onClick={() => setShowDonorModal(false)} style={{ flex: 1, background: '#f1f5f9', border: 'none', padding: '9px', borderRadius: '9px' }}>Cancel</button>
              <button type="submit" style={{ flex: 1.5, background: '#005696', color: '#fff', border: 'none', padding: '9px', borderRadius: '9px', fontWeight: '800' }}>Save Donor</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
