import React, { useMemo, useState } from 'react';
import {
  Sparkles,
  PlusCircle,
  Calendar,
  MapPin,
  Clock,
  Edit3,
  Trash2,
  MessageCircle,
  ExternalLink,
  Upload,
  X,
  Building2,
  Bell,
  Mail,
  Users
} from 'lucide-react';
import { readAndCompressImageFile } from '../utils/siteSettings';
import { isMemberSuspended } from '../utils/memberData';
import {
  DEFAULT_CHAPTERS,
  VISIBILITY_SCOPES,
  slugifyChapterId,
  resolveChapterId,
  getVisibilityScopeBadge
} from '../utils/chapters';

const TIRUPATI_CHAPTERS = [
  'JCI Tirupati Innovations',
  'JCI Tirupati',
  'JCI Tirupati Odyssey',
  'JCI Tirupati Power',
  'JCI Tirupati Smart City',
  'Other Tirupati / Zone XXVI LO'
];

const PROJECT_CATEGORIES = [
  { id: 'COMMUNITY', label: 'Community Impact' },
  { id: 'BUSINESS_EXPO', label: 'Business / Trade Expo' },
  { id: 'TRAINING', label: 'Leadership & Training' },
  { id: 'YOUTH_SPORTS', label: 'Youth & Sports' },
  { id: 'CONCLAVE', label: 'Zone / Chapter Conclave' },
  { id: 'FELLOWSHIP', label: 'Fellowship & Cultural' }
];

export default function ProjectsPromotionsTab({
  projects = [],
  chapters = DEFAULT_CHAPTERS,
  currentUser,
  members = [],
  canCreateProject = false,
  canManageAllProjects = false,
  onSaveProject,
  onDeleteProject,
  onToast
}) {
  const [chapterFilter, setChapterFilter] = useState('ALL');
  const [showModal, setShowModal] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [saving, setSaving] = useState(false);

  const approvedChapters = useMemo(
    () => (Array.isArray(chapters) && chapters.length > 0 ? chapters : DEFAULT_CHAPTERS).filter((c) => c && c.status !== 'SUSPENDED' && c.status !== 'REJECTED'),
    [chapters]
  );

  const defaultChapter = currentUser?.homeChapter || currentUser?.chapter || 'JCI Tirupati Innovations';

  const buildEmptyForm = () => ({
    title: '',
    chapter: defaultChapter,
    customChapter: '',
    category: 'COMMUNITY',
    visibilityScope: 'ALL_TIRUPATI_LOS',
    targetChapterIds: [],
    date: new Date().toISOString().slice(0, 10),
    time: '09:00 AM - 01:00 PM',
    venue: 'Tirupati',
    description: '',
    highlights: '',
    contactPhone: currentUser?.phone || '',
    registrationUrl: '',
    bannerImage: '',
    addToCalendar: true,
    sendPush: true,
    sendEmail: false
  });

  const [form, setForm] = useState(buildEmptyForm);
  const [notifyAll, setNotifyAll] = useState(true);
  const [selectedUserIds, setSelectedUserIds] = useState([]);

  const activeMembers = useMemo(
    () => (Array.isArray(members) ? members : []).filter((m) => m && m.role !== 'super_admin' && !isMemberSuspended(m)),
    [members]
  );

  const chaptersInList = useMemo(() => {
    const set = new Set(projects.map((p) => p.chapter).filter(Boolean));
    return ['ALL', ...Array.from(set)];
  }, [projects]);

  const filteredProjects = useMemo(() => {
    return (Array.isArray(projects) ? projects : []).filter((p) =>
      chapterFilter === 'ALL' ? true : p.chapter === chapterFilter
    );
  }, [projects, chapterFilter]);

  const openCreateModal = () => {
    setEditingProject(null);
    setForm(buildEmptyForm());
    setNotifyAll(true);
    setSelectedUserIds(activeMembers.map((m) => m.id));
    setShowModal(true);
  };

  const openEditModal = (proj) => {
    const isKnownChapter = TIRUPATI_CHAPTERS.includes(proj.chapter);
    setEditingProject(proj);
    setForm({
      title: proj.title || '',
      chapter: isKnownChapter ? proj.chapter : 'Other Tirupati / Zone XXVI LO',
      customChapter: isKnownChapter ? '' : (proj.chapter || ''),
      category: proj.category || 'COMMUNITY',
      visibilityScope: proj.visibilityScope || 'ALL_TIRUPATI_LOS',
      targetChapterIds: Array.isArray(proj.targetChapterIds) ? proj.targetChapterIds : [],
      date: proj.date || '',
      time: proj.time || '',
      venue: proj.venue || '',
      description: proj.description || '',
      highlights: proj.highlights || '',
      contactPhone: proj.contactPhone || '',
      registrationUrl: proj.registrationUrl || '',
      bannerImage: proj.bannerImage || '',
      addToCalendar: proj.addToCalendar !== false,
      sendPush: false,
      sendEmail: false
    });
    setNotifyAll(true);
    setSelectedUserIds(activeMembers.map((m) => m.id));
    setShowModal(true);
  };

  const handleBannerUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readAndCompressImageFile(file, 960, false);
      setForm((prev) => ({ ...prev, bannerImage: dataUrl }));
      if (onToast) onToast('✓ Project poster uploaded!');
    } catch (err) {
      if (onToast) onToast(err.message || 'Could not process poster image.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setSaving(true);
    const resolvedChapter =
      form.chapter === 'Other Tirupati / Zone XXVI LO'
        ? (form.customChapter.trim() || defaultChapter)
        : form.chapter;

    const hostChapterId = slugifyChapterId(resolvedChapter);
    const projectRecord = {
      ...(editingProject || {}),
      id: editingProject?.id || `proj-${Date.now()}`,
      title: form.title.trim(),
      chapter: resolvedChapter,
      chapterId: hostChapterId,
      hostChapterId,
      visibilityScope: form.visibilityScope || 'ALL_TIRUPATI_LOS',
      targetChapterIds: form.visibilityScope === 'SELECTED_LOS' ? form.targetChapterIds : [],
      affiliationType: resolvedChapter === 'JCI Tirupati Innovations' ? 'HOST_LO' : 'OTHER_LO',
      category: form.category,
      date: form.date,
      time: form.time.trim(),
      venue: form.venue.trim(),
      description: form.description.trim(),
      highlights: form.highlights.trim(),
      contactPhone: form.contactPhone.trim(),
      registrationUrl: form.registrationUrl.trim(),
      bannerImage: form.bannerImage,
      addToCalendar: Boolean(form.addToCalendar),
      createdById: editingProject?.createdById || currentUser?.id || '',
      createdByName: editingProject?.createdByName || currentUser?.fullName || 'Chapter Leader',
      createdByDesignation: editingProject?.createdByDesignation || currentUser?.designation || 'President / Secretary',
      status: 'PUBLISHED'
    };

    const notifyUserIds = notifyAll ? 'ALL' : selectedUserIds;
    await onSaveProject(projectRecord, {
      sendPush: Boolean(form.sendPush),
      sendEmail: Boolean(form.sendEmail),
      notifyUserIds
    });
    setSaving(false);
    setShowModal(false);
  };

  const handleCopyWhatsAppPromo = (proj) => {
    const text =
      `✨ *${(proj.chapter || 'JCI TIRUPATI').toUpperCase()}* ✨\n` +
      `🚀 *${proj.title}*\n\n` +
      (proj.date ? `📅 *Date:* ${proj.date}${proj.time ? ` (${proj.time})` : ''}\n` : '') +
      (proj.venue ? `📍 *Venue:* ${proj.venue}\n` : '') +
      (proj.description ? `\n📝 ${proj.description}\n` : '') +
      (proj.contactPhone ? `\n📞 *Contact:* ${proj.contactPhone}` : '') +
      (proj.registrationUrl ? `\n🔗 *Register:* ${proj.registrationUrl}` : `\n🔗 *Details:* ${window.location.origin}/#activities`);
    navigator.clipboard.writeText(text);
    if (onToast) onToast('✓ WhatsApp promotion text copied!');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div
        style={{
          background: 'linear-gradient(135deg, #0b1f44 0%, #1e3a8a 60%, #4338ca 100%)',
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
        <div style={{ maxWidth: '640px' }}>
          <div style={{ fontSize: '0.72rem', fontWeight: '800', color: '#fbbf24', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '4px' }}>
            Tirupati JCI Inter-LO Collaboration Hub • Zone XXVI (26)
          </div>
          <h2 style={{ margin: '0 0 6px', fontSize: '1.3rem', fontWeight: '900', color: '#ffffff' }}>
            Chapter Projects &amp; Tirupati LO Promotions
          </h2>
          <p style={{ margin: 0, fontSize: '0.82rem', color: '#cbd5e1', lineHeight: 1.55 }}>
            Presidents &amp; Secretaries of JCI Tirupati Innovations and sister Tirupati LOs (JCI Tirupati, JCI Tirupati Odyssey, JCI Tirupati Power, etc.) can publish flagship projects, upload event posters, mirror onto the Tirupati Calendar, and promote directly to all Jaycees.
          </p>
        </div>

        {canCreateProject && (
          <button
            type="button"
            onClick={openCreateModal}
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
              gap: '7px',
              boxShadow: '0 4px 14px rgba(245, 158, 11, 0.35)'
            }}
          >
            <PlusCircle size={17} />
            <span>Create &amp; Promote Project</span>
          </button>
        )}
      </div>

      {/* Chapter Filter Pills */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        {chaptersInList.map((ch) => (
          <button
            key={ch}
            type="button"
            onClick={() => setChapterFilter(ch)}
            style={{
              background: chapterFilter === ch ? '#005696' : '#ffffff',
              color: chapterFilter === ch ? '#ffffff' : '#334155',
              border: '1px solid ' + (chapterFilter === ch ? '#005696' : '#cbd5e1'),
              padding: '6px 13px',
              borderRadius: '999px',
              fontSize: '0.76rem',
              fontWeight: '700',
              cursor: 'pointer'
            }}
          >
            {ch === 'ALL' ? `All Tirupati Chapters (${projects.length})` : ch}
          </button>
        ))}
      </div>

      {/* Projects Grid */}
      {filteredProjects.length === 0 ? (
        <div
          style={{
            background: '#ffffff',
            border: '1px dashed #cbd5e1',
            borderRadius: '16px',
            padding: '44px 24px',
            textAlign: 'center',
            color: '#64748b'
          }}
        >
          <Sparkles size={36} color="#94a3b8" style={{ margin: '0 auto 10px' }} />
          <div style={{ fontWeight: '800', color: '#0f172a', marginBottom: '6px' }}>
            No Projects Promoted Yet
          </div>
          <div style={{ fontSize: '0.84rem', maxWidth: '480px', margin: '0 auto' }}>
            {canCreateProject
              ? 'Click "Create & Promote Project" above to publish your chapter’s upcoming project, trade expo, community drive, or training program.'
              : 'Projects published by Tirupati Chapter Presidents & Secretaries will appear here.'}
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '18px' }}>
          {filteredProjects.map((proj) => {
            const isOwner = proj.createdById === currentUser?.id;
            const canEditThis = canManageAllProjects || (canCreateProject && isOwner);
            const isOtherLo = proj.chapter && proj.chapter !== 'JCI Tirupati Innovations';

            return (
              <div
                key={proj.id}
                style={{
                  background: '#ffffff',
                  border: isOtherLo ? '1px solid #c7d2fe' : '1px solid #e2e8f0',
                  borderRadius: '16px',
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  boxShadow: '0 2px 10px rgba(15, 23, 42, 0.04)'
                }}
              >
                <div
                  style={{
                    height: '165px',
                    background: isOtherLo
                      ? 'linear-gradient(135deg, #312e81 0%, #4f46e5 100%)'
                      : 'linear-gradient(135deg, #0b1f44 0%, #005696 100%)',
                    position: 'relative',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  {proj.bannerImage ? (
                    <img src={proj.bannerImage} alt={proj.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <Sparkles size={40} color="rgba(255,255,255,0.3)" />
                  )}
                  <span
                    style={{
                      position: 'absolute',
                      top: '12px',
                      left: '12px',
                      background: isOtherLo ? '#4f46e5' : '#005696',
                      color: '#ffffff',
                      fontSize: '0.7rem',
                      fontWeight: '800',
                      padding: '4px 10px',
                      borderRadius: '999px',
                      boxShadow: '0 2px 6px rgba(0,0,0,0.25)'
                    }}
                  >
                    {proj.chapter || 'JCI Tirupati Innovations'}
                  </span>
                  <span
                    style={{
                      position: 'absolute',
                      top: '12px',
                      right: '12px',
                      background: 'rgba(15, 23, 42, 0.78)',
                      color: '#fbbf24',
                      fontSize: '0.66rem',
                      fontWeight: '800',
                      padding: '4px 9px',
                      borderRadius: '8px',
                      textTransform: 'uppercase'
                    }}
                  >
                    {String(proj.category || 'PROJECT').replace(/_/g, ' ')}
                  </span>
                </div>

                <div style={{ padding: '18px', display: 'flex', flexDirection: 'column', gap: '10px', flex: 1 }}>
                  <h3 style={{ margin: 0, fontSize: '1.06rem', fontWeight: '800', color: '#0b1f44' }}>
                    {proj.title}
                  </h3>
                  {(() => {
                    const scopeBadge = getVisibilityScopeBadge(proj);
                    return (
                      <span
                        style={{
                          alignSelf: 'flex-start',
                          background: scopeBadge.bg,
                          color: scopeBadge.color,
                          border: `1px solid ${scopeBadge.border}`,
                          fontSize: '0.67rem',
                          fontWeight: '800',
                          padding: '2px 8px',
                          borderRadius: '999px'
                        }}
                      >
                        {scopeBadge.label}
                      </span>
                    );
                  })()}

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '0.79rem', color: '#475569' }}>
                    {proj.date && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Calendar size={14} color="#005696" />
                        <strong>{proj.date}</strong>
                        {proj.time && (
                          <>
                            <span>•</span>
                            <Clock size={13} color="#005696" />
                            <span>{proj.time}</span>
                          </>
                        )}
                      </div>
                    )}
                    {proj.venue && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <MapPin size={14} color="#d97706" />
                        <span>{proj.venue}</span>
                      </div>
                    )}
                    {proj.createdByName && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.74rem', color: '#64748b' }}>
                        <Building2 size={13} />
                        <span>
                          Promoted by <strong>{proj.createdByName}</strong> ({proj.createdByDesignation || 'LO Leader'})
                        </span>
                      </div>
                    )}
                  </div>

                  {proj.description && (
                    <p style={{ margin: 0, fontSize: '0.8rem', color: '#64748b', lineHeight: 1.5, flex: 1 }}>
                      {proj.description}
                    </p>
                  )}

                  <div style={{ marginTop: 'auto', paddingTop: '12px', borderTop: '1px solid #f1f5f9', display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => handleCopyWhatsAppPromo(proj)}
                      style={{
                        flex: 1,
                        background: '#22c55e',
                        color: '#ffffff',
                        border: 'none',
                        padding: '7px 10px',
                        borderRadius: '8px',
                        fontSize: '0.75rem',
                        fontWeight: '700',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '5px'
                      }}
                    >
                      <MessageCircle size={13} />
                      <span>Promote on WhatsApp</span>
                    </button>

                    {proj.registrationUrl && (
                      <a
                        href={proj.registrationUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          background: '#eff6ff',
                          color: '#0369a1',
                          border: '1px solid #bae6fd',
                          padding: '7px 10px',
                          borderRadius: '8px',
                          fontSize: '0.75rem',
                          fontWeight: '700',
                          textDecoration: 'none',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px'
                        }}
                      >
                        <ExternalLink size={13} />
                        <span>Link</span>
                      </a>
                    )}

                    {canEditThis && (
                      <>
                        <button
                          type="button"
                          onClick={() => openEditModal(proj)}
                          title="Edit Project"
                          style={{ background: '#f8fafc', color: '#005696', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '7px 9px', cursor: 'pointer' }}
                        >
                          <Edit3 size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteProject && onDeleteProject(proj.id)}
                          title="Delete Project"
                          style={{ background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca', borderRadius: '8px', padding: '7px 9px', cursor: 'pointer' }}
                        >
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
      )}

      {/* Create / Edit Project Modal */}
      {showModal && (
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
              maxWidth: '580px',
              maxHeight: '90vh',
              overflowY: 'auto',
              padding: '24px',
              boxShadow: '0 24px 50px rgba(0,0,0,0.2)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: '800', color: '#0b1f44' }}>
                  {editingProject ? 'Edit Project & Promotion' : 'Create & Promote Chapter Project'}
                </h3>
                <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                  Published live on JCI Tirupati Activities &amp; Partner Showcase
                </span>
              </div>
              <button type="button" onClick={() => setShowModal(false)} style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '4px' }}>
                  Project / Program Title *
                </label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. Tirupati Mega Mega Blood Donation & Health Camp 2026"
                  style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 12px', fontSize: '0.84rem' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '4px' }}>
                    Organizing JCI Chapter (LO) *
                  </label>
                  <select
                    value={form.chapter}
                    onChange={(e) => setForm({ ...form, chapter: e.target.value })}
                    style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 10px', fontSize: '0.84rem' }}
                  >
                    {TIRUPATI_CHAPTERS.map((ch) => (
                      <option key={ch} value={ch}>{ch}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '4px' }}>
                    Project Category
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 10px', fontSize: '0.84rem' }}
                  >
                    {PROJECT_CATEGORIES.map((cat) => (
                      <option key={cat.id} value={cat.id}>{cat.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              {form.chapter === 'Other Tirupati / Zone XXVI LO' && (
                <div>
                  <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '4px' }}>
                    Specify Chapter Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.customChapter}
                    onChange={(e) => setForm({ ...form, customChapter: e.target.value })}
                    placeholder="e.g. JCI Tirupati Golden"
                    style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 12px', fontSize: '0.84rem' }}
                  />
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '4px' }}>
                    Event / Launch Date *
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
                  <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '4px' }}>
                    Time
                  </label>
                  <input
                    type="text"
                    value={form.time}
                    onChange={(e) => setForm({ ...form, time: e.target.value })}
                    placeholder="09:00 AM - 01:00 PM"
                    style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 10px', fontSize: '0.84rem' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '4px' }}>
                    Venue / Location *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.venue}
                    onChange={(e) => setForm({ ...form, venue: e.target.value })}
                    placeholder="e.g. SVU Auditorium, Tirupati"
                    style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 10px', fontSize: '0.84rem' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '4px' }}>
                    Coordinator Phone / WhatsApp
                  </label>
                  <input
                    type="text"
                    value={form.contactPhone}
                    onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                    placeholder="+91 98490..."
                    style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 10px', fontSize: '0.84rem' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '4px' }}>
                  Registration / Google Form / Info URL (Optional)
                </label>
                <input
                  type="url"
                  value={form.registrationUrl}
                  onChange={(e) => setForm({ ...form, registrationUrl: e.target.value })}
                  placeholder="https://..."
                  style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 10px', fontSize: '0.84rem' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '4px' }}>
                  Project Poster / Flyer Image (Optional)
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <label
                    style={{
                      background: '#eff6ff',
                      color: '#005696',
                      border: '1px solid #bae6fd',
                      padding: '7px 12px',
                      borderRadius: '8px',
                      fontSize: '0.78rem',
                      fontWeight: '700',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}
                  >
                    <Upload size={14} />
                    <span>{form.bannerImage ? 'Change Poster' : 'Upload Poster / Banner'}</span>
                    <input type="file" accept="image/*" onChange={handleBannerUpload} style={{ display: 'none' }} />
                  </label>
                  {form.bannerImage && (
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, bannerImage: '' })}
                      style={{ background: '#fee2e2', color: '#dc2626', border: 'none', padding: '6px 10px', borderRadius: '8px', fontSize: '0.74rem', fontWeight: '700', cursor: 'pointer' }}
                    >
                      Remove Poster
                    </button>
                  )}
                </div>
                {form.bannerImage && (
                  <img
                    src={form.bannerImage}
                    alt="Preview"
                    style={{ marginTop: '8px', width: '100%', maxHeight: '140px', objectFit: 'cover', borderRadius: '10px', border: '1px solid #e2e8f0' }}
                  />
                )}
              </div>

              <div>
                <label style={{ fontSize: '0.74rem', fontWeight: '700', color: '#475569', display: 'block', marginBottom: '4px' }}>
                  Project Details &amp; Promotion Pitch *
                </label>
                <textarea
                  rows={3}
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Describe the initiative, impact goal, chief guests, and how Jaycees across Tirupati can participate..."
                  style={{ width: '100%', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '8px 12px', fontSize: '0.84rem' }}
                />
              </div>

              {/* Share With / LO Visibility Scope */}
              <div style={{ background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: '12px', padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ fontSize: '0.75rem', fontWeight: '800', color: '#0c4a6e' }}>
                  Who Can See &amp; Receive This Program?
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))', gap: '6px' }}>
                  {VISIBILITY_SCOPES.map((sc) => {
                    const active = form.visibilityScope === sc.id;
                    return (
                      <button
                        key={sc.id}
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, visibilityScope: sc.id }))}
                        style={{
                          padding: '8px 10px',
                          borderRadius: '9px',
                          border: active ? '2px solid #005696' : '1px solid #cbd5e1',
                          background: active ? '#e0f2fe' : '#ffffff',
                          color: active ? '#005696' : '#334155',
                          fontSize: '0.74rem',
                          fontWeight: '800',
                          cursor: 'pointer',
                          textAlign: 'left'
                        }}
                      >
                        <div>{sc.label}</div>
                      </button>
                    );
                  })}
                </div>
                {form.visibilityScope === 'SELECTED_LOS' && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '4px' }}>
                    {approvedChapters
                      .filter((c) => c.id !== slugifyChapterId(form.chapter === 'Other Tirupati / Zone XXVI LO' ? form.customChapter : form.chapter))
                      .map((c) => {
                        const checked = form.targetChapterIds.includes(c.id);
                        return (
                          <label
                            key={c.id}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '5px',
                              padding: '4px 10px',
                              borderRadius: '999px',
                              background: checked ? '#005696' : '#ffffff',
                              color: checked ? '#ffffff' : '#334155',
                              border: `1px solid ${checked ? '#005696' : '#cbd5e1'}`,
                              fontSize: '0.72rem',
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

              {/* Calendar & Notification Options */}
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8rem', fontWeight: '700', color: '#0f172a', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={form.addToCalendar}
                    onChange={(e) => setForm({ ...form, addToCalendar: e.target.checked })}
                  />
                  <Calendar size={14} color="#005696" />
                  <span>Also list on the Tirupati Chapter Calendar &amp; Public Events page</span>
                </label>

                <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '0.78rem', fontWeight: '700', color: '#334155', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={form.sendPush}
                      onChange={(e) => setForm({ ...form, sendPush: e.target.checked })}
                    />
                    <Bell size={14} color="#d97706" />
                    <span>Send Push Notification</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '0.78rem', fontWeight: '700', color: '#334155', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={form.sendEmail}
                      onChange={(e) => setForm({ ...form, sendEmail: e.target.checked })}
                    />
                    <Mail size={14} color="#005696" />
                    <span>Send Email Blast</span>
                  </label>
                </div>

                {(form.sendPush || form.sendEmail) && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.75rem', color: '#475569' }}>
                    <Users size={14} />
                    <label style={{ display: 'flex', alignItems: 'center', gap: '5px', cursor: 'pointer', fontWeight: '700' }}>
                      <input type="checkbox" checked={notifyAll} onChange={(e) => setNotifyAll(e.target.checked)} />
                      <span>Notify all active platform members ({activeMembers.length})</span>
                    </label>
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  style={{ flex: 1, background: '#f1f5f9', border: 'none', color: '#475569', padding: '10px', borderRadius: '8px', fontSize: '0.84rem', fontWeight: '600', cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  style={{ flex: 1, background: '#005696', border: 'none', color: '#ffffff', padding: '10px', borderRadius: '8px', fontSize: '0.84rem', fontWeight: '700', cursor: saving ? 'wait' : 'pointer' }}
                >
                  {saving ? 'Publishing...' : editingProject ? 'Save Project Changes' : 'Publish & Promote Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
