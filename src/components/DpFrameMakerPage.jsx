import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Upload,
  Download,
  Share2,
  ChevronLeft,
  ChevronRight,
  RotateCw,
  RefreshCcw,
  ZoomIn,
  Circle,
  Square,
  Link2,
  Sparkles,
  User,
  Briefcase,
  Phone,
  Building2,
  Check
} from 'lucide-react';
import { DatabaseService } from '../services/databaseService';
import { DEFAULT_CHAPTERS, getChapterNameById } from '../utils/chapters';
import {
  DEFAULT_DP_FRAME,
  mergeWithDefaultFrame,
  loadImageElement,
  renderFramedDpToCanvas
} from '../utils/dpFrameRenderer';

export default function DpFrameMakerPage({
  currentUser = null,
  initialFrameId = '',
  initialLo = '',
  onBackHome
}) {
  const [frames, setFrames] = useState([DEFAULT_DP_FRAME]);
  const [scopeFilter, setScopeFilter] = useState(initialLo || 'ALL');
  const [activeIndex, setActiveIndex] = useState(0);

  // Uploaded photo
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoImg, setPhotoImg] = useState(null);
  const [frameImg, setFrameImg] = useState(null);

  // Transform controls
  const [zoom, setZoom] = useState(1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [rotationDeg, setRotationDeg] = useState(0);
  const [previewCircle, setPreviewCircle] = useState(true);

  // Optional LO / Member text overlay
  const [loName, setLoName] = useState(() => {
    if (initialLo && initialLo !== 'ALL') return getChapterNameById(initialLo, DEFAULT_CHAPTERS);
    return currentUser?.chapter || currentUser?.homeChapter || 'JCI Tirupati Innovations';
  });
  const [customLoName, setCustomLoName] = useState('');
  const [showLoName, setShowLoName] = useState(true);
  const [userName, setUserName] = useState(() => currentUser?.fullName || '');
  const [userTrade, setUserTrade] = useState(() => currentUser?.businessName || '');
  const [userPhone, setUserPhone] = useState(() => currentUser?.phone || '');
  const [showUserInfo, setShowUserInfo] = useState(false);
  const [infoStyle, setInfoStyle] = useState('pill');
  const [loTopPct, setLoTopPct] = useState(16.5);
  const [infoBottomPct, setInfoBottomPct] = useState(22.5);

  const [toast, setToast] = useState('');
  const [downloading, setDownloading] = useState(false);

  const previewCanvasRef = useRef(null);
  const dragStateRef = useRef(null);
  const swipeStartRef = useRef(null);

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2600);
  };

  // Load frames from VPS backend
  useEffect(() => {
    DatabaseService.getDpFrames(currentUser).then((res) => {
      if (res?.ok && Array.isArray(res.data?.frames)) {
        const merged = mergeWithDefaultFrame(res.data.frames);
        setFrames(merged);
        if (initialFrameId) {
          const idx = merged.findIndex((f) => f.id === initialFrameId);
          if (idx >= 0) setActiveIndex(idx);
        }
      }
    });
  }, [currentUser?.role, initialFrameId]);

  const filteredFrames = useMemo(() => {
    if (scopeFilter === 'ALL') return frames;
    const match = frames.filter(
      (f) => !f.scope || f.scope === 'ALL_TIRUPATI_LOS' || f.scope === scopeFilter
    );
    return match.length > 0 ? match : frames;
  }, [frames, scopeFilter]);

  const activeFrame = filteredFrames[activeIndex % Math.max(filteredFrames.length, 1)] || DEFAULT_DP_FRAME;

  // Keep sliders synced when switching frames
  useEffect(() => {
    if (!activeFrame) return;
    setLoTopPct(Number.isFinite(Number(activeFrame.loNameTopPct)) ? Number(activeFrame.loNameTopPct) : 16.5);
    setInfoBottomPct(Number.isFinite(Number(activeFrame.infoBottomPct)) ? Number(activeFrame.infoBottomPct) : 22.5);
  }, [activeFrame?.id]);

  // Load frame overlay Image element
  useEffect(() => {
    let cancelled = false;
    loadImageElement(activeFrame?.imageUrl)
      .then((img) => {
        if (!cancelled) setFrameImg(img);
      })
      .catch(() => {
        if (!cancelled) setFrameImg(null);
      });
    return () => {
      cancelled = true;
    };
  }, [activeFrame?.imageUrl]);

  // Load uploaded photo Image element
  useEffect(() => {
    if (!photoUrl) {
      setPhotoImg(null);
      return;
    }
    let cancelled = false;
    loadImageElement(photoUrl)
      .then((img) => {
        if (!cancelled) setPhotoImg(img);
      })
      .catch(() => {
        if (!cancelled) setPhotoImg(null);
      });
    return () => {
      cancelled = true;
    };
  }, [photoUrl]);

  const resolvedLoName = loName === '__custom__' ? customLoName : loName === '__none__' ? '' : loName;

  // Re-render live preview canvas on every change
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    renderFramedDpToCanvas(canvas, {
      photoImg,
      frameImg,
      shape: activeFrame?.shape || 'circle',
      zoom,
      offsetX,
      offsetY,
      rotationDeg,
      loName: resolvedLoName,
      showLoName: showLoName && activeFrame?.allowLoName !== false,
      loNameTopPct: loTopPct,
      userName,
      userTrade,
      userPhone,
      showUserInfo: showUserInfo && activeFrame?.allowUserText !== false,
      infoBottomPct,
      infoStyle,
      clipToCircle: previewCircle && (activeFrame?.shape || 'circle') === 'circle'
    });
  }, [
    photoImg,
    frameImg,
    activeFrame,
    zoom,
    offsetX,
    offsetY,
    rotationDeg,
    resolvedLoName,
    showLoName,
    loTopPct,
    userName,
    userTrade,
    userPhone,
    showUserInfo,
    infoBottomPct,
    infoStyle,
    previewCircle
  ]);

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type?.startsWith('image/')) {
      notify('Please pick an image file (JPG / PNG / WebP).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setPhotoUrl(String(reader.result || ''));
      setZoom(1);
      setOffsetX(0);
      setOffsetY(0);
      setRotationDeg(0);
      notify('✓ Photo loaded! Drag to adjust & swipe frames.');
    };
    reader.readAsDataURL(file);
  };

  // Drag photo inside canvas
  const handleCanvasPointerDown = (e) => {
    if (!photoImg) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragStateRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      baseX: offsetX,
      baseY: offsetY,
      rectSize: e.currentTarget.getBoundingClientRect().width || 360
    };
  };

  const handleCanvasPointerMove = (e) => {
    const d = dragStateRef.current;
    if (!d) return;
    const dx = (e.clientX - d.startX) / (d.rectSize * 0.4);
    const dy = (e.clientY - d.startY) / (d.rectSize * 0.4);
    setOffsetX(Math.max(-2, Math.min(2, d.baseX + dx)));
    setOffsetY(Math.max(-2, Math.min(2, d.baseY + dy)));
  };

  const handleCanvasPointerUp = () => {
    dragStateRef.current = null;
  };

  // Frame swipe navigation
  const prevFrame = () => {
    setActiveIndex((i) => (i - 1 + filteredFrames.length) % filteredFrames.length);
  };
  const nextFrame = () => {
    setActiveIndex((i) => (i + 1) % filteredFrames.length);
  };

  const handleSwipeStart = (e) => {
    swipeStartRef.current = e.touches?.[0]?.clientX ?? e.clientX;
  };
  const handleSwipeEnd = (e) => {
    if (swipeStartRef.current == null) return;
    const endX = e.changedTouches?.[0]?.clientX ?? e.clientX;
    const diff = endX - swipeStartRef.current;
    swipeStartRef.current = null;
    if (diff > 45) prevFrame();
    else if (diff < -45) nextFrame();
  };

  const exportFinalBlob = () =>
    new Promise((resolve) => {
      const out = document.createElement('canvas');
      out.width = 1080;
      out.height = 1080;
      renderFramedDpToCanvas(out, {
        photoImg,
        frameImg,
        shape: activeFrame?.shape || 'circle',
        zoom,
        offsetX,
        offsetY,
        rotationDeg,
        loName: resolvedLoName,
        showLoName: showLoName && activeFrame?.allowLoName !== false,
        loNameTopPct: loTopPct,
        userName,
        userTrade,
        userPhone,
        showUserInfo: showUserInfo && activeFrame?.allowUserText !== false,
        infoBottomPct,
        infoStyle,
        clipToCircle: (activeFrame?.shape || 'circle') === 'circle'
      });
      out.toBlob((blob) => resolve(blob), 'image/png', 1);
    });

  const handleDownload = async () => {
    if (!photoImg) {
      notify('Please upload your photo first!');
      return;
    }
    setDownloading(true);
    const blob = await exportFinalBlob();
    setDownloading(false);
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const slug = (activeFrame?.title || 'jci-dp')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'jci-dp';
    a.download = `${slug}-1080x1080.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    DatabaseService.trackDpFrameDownload(activeFrame?.id);
    notify('✓ HD DP (1080×1080) downloaded! Ready for WhatsApp, FB & Instagram.');
  };

  const handleShare = async () => {
    if (!photoImg) {
      notify('Please upload your photo first!');
      return;
    }
    const blob = await exportFinalBlob();
    if (!blob) return;
    const file = new File([blob], 'jci-framed-dp.png', { type: 'image/png' });
    if (navigator.share && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({
          files: [file],
          title: activeFrame?.title || 'JCI Proud Jaycee DP',
          text: `Made my ${activeFrame?.title || 'JCI'} DP! Create yours free at ${window.location.origin}/#dp-frame`
        });
        DatabaseService.trackDpFrameDownload(activeFrame?.id);
        return;
      } catch {
        // User cancelled share
      }
    }
    handleCopyLink();
  };

  const handleCopyLink = async () => {
    const shareUrl = `${window.location.origin}/#dp-frame?frame=${encodeURIComponent(activeFrame?.id || '')}${scopeFilter !== 'ALL' ? `&lo=${encodeURIComponent(scopeFilter)}` : ''}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      notify('✓ Share link copied! Paste it in your JCI WhatsApp group.');
    } catch {
      notify(shareUrl);
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: '#f1f5f9', paddingBottom: '64px' }}>
      {/* Hero Bar */}
      <section
        style={{
          background: 'linear-gradient(135deg, #06122c 0%, #0b1f44 50%, #005696 100%)',
          color: '#ffffff',
          padding: '168px 0 44px'
        }}
      >
        <div className="container">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '18px' }}>
            <button
              type="button"
              onClick={onBackHome}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                background: 'rgba(255,255,255,0.12)',
                border: '1px solid rgba(255,255,255,0.25)',
                color: '#ffffff',
                padding: '7px 14px',
                borderRadius: '999px',
                fontSize: '0.78rem',
                fontWeight: '700',
                cursor: 'pointer'
              }}
            >
              <ArrowLeft size={15} /> Back to Home
            </button>

            <button
              type="button"
              onClick={handleCopyLink}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                background: 'rgba(251, 191, 36, 0.2)',
                border: '1px solid rgba(251, 191, 36, 0.5)',
                color: '#fde68a',
                padding: '7px 14px',
                borderRadius: '999px',
                fontSize: '0.78rem',
                fontWeight: '800',
                cursor: 'pointer'
              }}
            >
              <Link2 size={14} /> Copy Share Link
            </button>
          </div>

          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'rgba(56, 189, 248, 0.18)', border: '1px solid rgba(56, 189, 248, 0.4)', color: '#bae6fd', padding: '4px 12px', borderRadius: '999px', fontSize: '0.72rem', fontWeight: '800', marginBottom: '10px', textTransform: 'uppercase' }}>
            <Sparkles size={13} /> Free • No Login Required
          </div>
          <h1 style={{ margin: '0 0 8px', fontSize: 'clamp(1.7rem, 3.6vw, 2.5rem)', fontWeight: '900', color: '#ffffff' }}>
            JCI DP Frame Studio
          </h1>
          <p style={{ margin: 0, fontSize: '0.92rem', color: '#cbd5e1', maxWidth: '640px', lineHeight: 1.55 }}>
            Upload your photo, swipe through official JCI Tirupati frames, optionally add your LO name, trade &amp; phone number, and download a crisp HD DP for WhatsApp, Facebook &amp; Instagram!
          </p>
        </div>
      </section>

      <div className="container" style={{ marginTop: '-20px' }}>
        {/* LO Filter Chips */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '18px' }}>
          {[
            { id: 'ALL', label: `All Frames (${frames.length})` },
            ...DEFAULT_CHAPTERS.map((c) => ({ id: c.id, label: c.name }))
          ].map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => {
                setScopeFilter(chip.id);
                setActiveIndex(0);
                if (chip.id !== 'ALL') {
                  setLoName(chip.label);
                }
              }}
              style={{
                background: scopeFilter === chip.id ? '#005696' : '#ffffff',
                color: scopeFilter === chip.id ? '#ffffff' : '#334155',
                border: `1px solid ${scopeFilter === chip.id ? '#005696' : '#cbd5e1'}`,
                borderRadius: '999px',
                padding: '6px 14px',
                fontSize: '0.75rem',
                fontWeight: '700',
                cursor: 'pointer',
                boxShadow: '0 2px 6px rgba(15,23,42,0.06)'
              }}
            >
              {chip.label}
            </button>
          ))}
        </div>

        {/* Main 2-column Studio */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
            gap: '22px',
            alignItems: 'start'
          }}
        >
          {/* LEFT: Live Interactive Canvas + Frame Swipe */}
          <div
            style={{
              background: '#ffffff',
              borderRadius: '22px',
              padding: '20px',
              boxShadow: '0 8px 30px rgba(15, 23, 42, 0.08)',
              border: '1px solid #e2e8f0',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '14px'
            }}
          >
            {/* Preview Top Row */}
            <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontSize: '0.7rem', fontWeight: '800', color: '#0369a1', textTransform: 'uppercase' }}>
                  {activeFrame?.campaignTag || 'JCI Frame'} • {activeIndex + 1} / {filteredFrames.length}
                </div>
                <div style={{ fontSize: '0.96rem', fontWeight: '800', color: '#0b1f44' }}>
                  {activeFrame?.title || 'Proud Jaycee'}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '4px', background: '#f1f5f9', padding: '3px', borderRadius: '999px' }}>
                <button
                  type="button"
                  onClick={() => setPreviewCircle(true)}
                  style={{
                    background: previewCircle ? '#ffffff' : 'transparent',
                    border: 'none',
                    borderRadius: '999px',
                    padding: '4px 9px',
                    fontSize: '0.7rem',
                    fontWeight: '700',
                    color: previewCircle ? '#005696' : '#64748b',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  <Circle size={12} /> Circle
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewCircle(false)}
                  style={{
                    background: !previewCircle ? '#ffffff' : 'transparent',
                    border: 'none',
                    borderRadius: '999px',
                    padding: '4px 9px',
                    fontSize: '0.7rem',
                    fontWeight: '700',
                    color: !previewCircle ? '#005696' : '#64748b',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  <Square size={12} /> Square
                </button>
              </div>
            </div>

            {/* Canvas Container */}
            <div style={{ position: 'relative', width: '100%', maxWidth: '390px', aspectRatio: '1 / 1' }}>
              <canvas
                ref={previewCanvasRef}
                width={720}
                height={720}
                onPointerDown={handleCanvasPointerDown}
                onPointerMove={handleCanvasPointerMove}
                onPointerUp={handleCanvasPointerUp}
                onPointerCancel={handleCanvasPointerUp}
                style={{
                  width: '100%',
                  height: '100%',
                  display: 'block',
                  borderRadius: previewCircle ? '50%' : '18px',
                  cursor: photoImg ? 'grab' : 'default',
                  touchAction: 'none',
                  boxShadow: '0 10px 28px rgba(11, 31, 68, 0.16)',
                  background: '#eef4fb'
                }}
              />

              {filteredFrames.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={prevFrame}
                    aria-label="Previous frame"
                    style={{
                      position: 'absolute',
                      left: '-12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      width: '38px',
                      height: '38px',
                      borderRadius: '50%',
                      background: '#0b1f44',
                      color: '#ffffff',
                      border: '2px solid #ffffff',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    <ChevronLeft size={20} />
                  </button>
                  <button
                    type="button"
                    onClick={nextFrame}
                    aria-label="Next frame"
                    style={{
                      position: 'absolute',
                      right: '-12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      width: '38px',
                      height: '38px',
                      borderRadius: '50%',
                      background: '#0b1f44',
                      color: '#ffffff',
                      border: '2px solid #ffffff',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    <ChevronRight size={20} />
                  </button>
                </>
              )}
            </div>

            {photoImg && (
              <div style={{ fontSize: '0.72rem', color: '#64748b', textAlign: 'center' }}>
                Tip: Drag photo to reposition inside the frame • Use arrows or swipe below to switch frames
              </div>
            )}

            {/* Swipeable Frame Thumbnail Strip */}
            <div
              onTouchStart={handleSwipeStart}
              onTouchEnd={handleSwipeEnd}
              style={{
                width: '100%',
                display: 'flex',
                gap: '10px',
                overflowX: 'auto',
                padding: '6px 2px'
              }}
            >
              {filteredFrames.map((f, idx) => {
                const selected = idx === activeIndex % filteredFrames.length;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    style={{
                      flex: '0 0 74px',
                      padding: '4px',
                      borderRadius: '14px',
                      border: selected ? '2.5px solid #005696' : '1px solid #cbd5e1',
                      background: selected ? '#eff6ff' : '#f8fafc',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '4px'
                    }}
                  >
                    <img
                      src={f.imageUrl}
                      alt={f.title}
                      style={{
                        width: '60px',
                        height: '60px',
                        objectFit: 'contain',
                        borderRadius: f.shape === 'circle' ? '50%' : '8px',
                        background: '#e2e8f0'
                      }}
                    />
                    <span
                      style={{
                        fontSize: '0.62rem',
                        fontWeight: '700',
                        color: selected ? '#005696' : '#475569',
                        maxWidth: '66px',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                      }}
                    >
                      {f.title}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Download + Share Buttons */}
            <div style={{ width: '100%', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={handleDownload}
                disabled={downloading}
                style={{
                  flex: 1.4,
                  background: 'linear-gradient(135deg, #005696, #1d4ed8)',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '12px',
                  padding: '13px 16px',
                  fontSize: '0.9rem',
                  fontWeight: '800',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  boxShadow: '0 6px 16px rgba(0, 86, 150, 0.25)'
                }}
              >
                <Download size={18} />
                <span>{downloading ? 'Exporting...' : 'Download HD DP'}</span>
              </button>
              <button
                type="button"
                onClick={handleShare}
                style={{
                  flex: 1,
                  background: '#16a34a',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '12px',
                  padding: '13px 16px',
                  fontSize: '0.9rem',
                  fontWeight: '800',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '7px'
                }}
              >
                <Share2 size={17} />
                <span>Share</span>
              </button>
            </div>
          </div>

          {/* RIGHT: Controls Panel */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {/* Step 1: Upload */}
            <div style={{ background: '#ffffff', borderRadius: '18px', padding: '18px', border: '1px solid #e2e8f0', boxShadow: '0 2px 10px rgba(15,23,42,0.04)' }}>
              <div style={{ fontSize: '0.72rem', fontWeight: '800', color: '#0369a1', textTransform: 'uppercase', marginBottom: '8px' }}>
                Step 1 • Upload Your Photo
              </div>
              <label
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  padding: '20px 14px',
                  borderRadius: '14px',
                  border: '2px dashed #0284c7',
                  background: photoUrl ? '#f0fdf4' : '#f0f9ff',
                  color: photoUrl ? '#166534' : '#005696',
                  cursor: 'pointer',
                  fontWeight: '800',
                  fontSize: '0.88rem',
                  textAlign: 'center'
                }}
              >
                <Upload size={22} />
                <span>{photoUrl ? '✓ Change Photo' : 'Tap to Choose / Take Photo'}</span>
                <span style={{ fontSize: '0.72rem', fontWeight: '500', color: '#64748b' }}>
                  Works with JPG, PNG, WebP • Processed securely in your browser
                </span>
                <input type="file" accept="image/*" onChange={handlePhotoUpload} style={{ display: 'none' }} />
              </label>

              {/* Zoom / Rotate / Reset */}
              <div style={{ marginTop: '14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.74rem', fontWeight: '700', color: '#334155', marginBottom: '4px' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}><ZoomIn size={13} /> Zoom</span>
                    <span>{Math.round(zoom * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0.6"
                    max="3"
                    step="0.02"
                    value={zoom}
                    onChange={(e) => setZoom(Number(e.target.value))}
                    style={{ width: '100%' }}
                  />
                </div>

                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={() => setRotationDeg((r) => (r + 90) % 360)}
                    style={{ flex: 1, background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '9px', padding: '8px', fontSize: '0.76rem', fontWeight: '700', color: '#334155', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '5px' }}
                  >
                    <RotateCw size={14} /> Rotate 90°
                  </button>
                  <button
                    type="button"
                    onClick={() => { setZoom(1); setOffsetX(0); setOffsetY(0); setRotationDeg(0); }}
                    style={{ flex: 1, background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '9px', padding: '8px', fontSize: '0.76rem', fontWeight: '700', color: '#334155', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '5px' }}
                  >
                    <RefreshCcw size={14} /> Reset Fit
                  </button>
                </div>
              </div>
            </div>

            {/* Step 2: Optional LO Name Overlay */}
            <div style={{ background: '#ffffff', borderRadius: '18px', padding: '18px', border: '1px solid #e2e8f0', boxShadow: '0 2px 10px rgba(15,23,42,0.04)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: '800', color: '#0369a1', textTransform: 'uppercase', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                  <Building2 size={14} /> Step 2 • Show Your LO Name
                </div>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '0.75rem', fontWeight: '700', color: '#334155', cursor: 'pointer' }}>
                  <input type="checkbox" checked={showLoName} onChange={(e) => setShowLoName(e.target.checked)} />
                  Show
                </label>
              </div>

              {showLoName && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <select
                    value={loName}
                    onChange={(e) => setLoName(e.target.value)}
                    style={{ width: '100%', padding: '9px 11px', border: '1px solid #cbd5e1', borderRadius: '9px', fontSize: '0.83rem', fontWeight: '700', color: '#0b1f44' }}
                  >
                    {DEFAULT_CHAPTERS.map((c) => (
                      <option key={c.id} value={c.name}>{c.name}</option>
                    ))}
                    <option value="__custom__">+ Type Custom LO Name</option>
                    <option value="__none__">Hide LO Name</option>
                  </select>
                  {loName === '__custom__' && (
                    <input
                      type="text"
                      placeholder="e.g. JCI Tirupati Golden"
                      value={customLoName}
                      onChange={(e) => setCustomLoName(e.target.value)}
                      style={{ width: '100%', padding: '8px 11px', border: '1px solid #cbd5e1', borderRadius: '9px', fontSize: '0.83rem' }}
                    />
                  )}
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: '#64748b', marginBottom: '2px' }}>
                      <span>LO Badge Vertical Position</span>
                      <span>{loTopPct.toFixed(1)}%</span>
                    </div>
                    <input type="range" min="8" max="42" step="0.5" value={loTopPct} onChange={(e) => setLoTopPct(Number(e.target.value))} style={{ width: '100%' }} />
                  </div>
                </div>
              )}
            </div>

            {/* Step 3: Optional Name, Trade & Phone */}
            <div style={{ background: '#ffffff', borderRadius: '18px', padding: '18px', border: '1px solid #e2e8f0', boxShadow: '0 2px 10px rgba(15,23,42,0.04)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: '800', color: '#0369a1', textTransform: 'uppercase' }}>
                  Step 3 • Name, Trade &amp; Phone (Optional)
                </div>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '0.75rem', fontWeight: '700', color: '#334155', cursor: 'pointer' }}>
                  <input type="checkbox" checked={showUserInfo} onChange={(e) => setShowUserInfo(e.target.checked)} />
                  Show
                </label>
              </div>

              {showUserInfo && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
                  <div style={{ position: 'relative' }}>
                    <User size={14} color="#94a3b8" style={{ position: 'absolute', left: '10px', top: '10px' }} />
                    <input
                      type="text"
                      placeholder="Your Name (e.g. Jc. Rajesh Reddy)"
                      value={userName}
                      onChange={(e) => setUserName(e.target.value)}
                      style={{ width: '100%', padding: '8px 10px 8px 32px', border: '1px solid #cbd5e1', borderRadius: '9px', fontSize: '0.83rem' }}
                    />
                  </div>
                  <div style={{ position: 'relative' }}>
                    <Briefcase size={14} color="#94a3b8" style={{ position: 'absolute', left: '10px', top: '10px' }} />
                    <input
                      type="text"
                      placeholder="Trade / Business (e.g. Software, Real Estate)"
                      value={userTrade}
                      onChange={(e) => setUserTrade(e.target.value)}
                      style={{ width: '100%', padding: '8px 10px 8px 32px', border: '1px solid #cbd5e1', borderRadius: '9px', fontSize: '0.83rem' }}
                    />
                  </div>
                  <div style={{ position: 'relative' }}>
                    <Phone size={14} color="#94a3b8" style={{ position: 'absolute', left: '10px', top: '10px' }} />
                    <input
                      type="text"
                      placeholder="Phone Number (e.g. 98490 12345)"
                      value={userPhone}
                      onChange={(e) => setUserPhone(e.target.value)}
                      style={{ width: '100%', padding: '8px 10px 8px 32px', border: '1px solid #cbd5e1', borderRadius: '9px', fontSize: '0.83rem' }}
                    />
                  </div>

                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      type="button"
                      onClick={() => setInfoStyle('pill')}
                      style={{ flex: 1, padding: '6px', borderRadius: '8px', border: infoStyle === 'pill' ? '2px solid #005696' : '1px solid #cbd5e1', background: infoStyle === 'pill' ? '#eff6ff' : '#fff', fontSize: '0.73rem', fontWeight: '700', color: infoStyle === 'pill' ? '#005696' : '#475569', cursor: 'pointer' }}
                    >
                      Navy Pill Card
                    </button>
                    <button
                      type="button"
                      onClick={() => setInfoStyle('minimal')}
                      style={{ flex: 1, padding: '6px', borderRadius: '8px', border: infoStyle === 'minimal' ? '2px solid #005696' : '1px solid #cbd5e1', background: infoStyle === 'minimal' ? '#eff6ff' : '#fff', fontSize: '0.73rem', fontWeight: '700', color: infoStyle === 'minimal' ? '#005696' : '#475569', cursor: 'pointer' }}
                    >
                      Clean Text Only
                    </button>
                  </div>

                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: '#64748b', marginBottom: '2px' }}>
                      <span>Move Info Up / Down</span>
                      <span>{infoBottomPct.toFixed(1)}%</span>
                    </div>
                    <input type="range" min="10" max="42" step="0.5" value={infoBottomPct} onChange={(e) => setInfoBottomPct(Number(e.target.value))} style={{ width: '100%' }} />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Toast */}
      {toast && (
        <div
          style={{
            position: 'fixed',
            bottom: '22px',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 1400,
            background: '#0b1f44',
            color: '#ffffff',
            padding: '10px 18px',
            borderRadius: '999px',
            fontSize: '0.82rem',
            fontWeight: '700',
            boxShadow: '0 8px 24px rgba(0,0,0,0.28)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px'
          }}
        >
          <Check size={15} color="#34d399" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
