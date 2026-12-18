import React, { useMemo, useState } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Clock,
  PlusCircle,
  Edit3,
  Trash2,
  Bell,
  Mail,
  MessageCircle,
  Download,
  ExternalLink,
  CheckCircle2
} from 'lucide-react';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const CATEGORY_STYLES = {
  GBM: { bg: '#dbeafe', color: '#1d4ed8', dot: '#2563eb', label: 'GBM' },
  BOARD_MEETING: { bg: '#f3e8ff', color: '#7e22ce', dot: '#9333ea', label: 'Board Meeting' },
  TRAINING: { bg: '#fef3c7', color: '#b45309', dot: '#d97706', label: 'Training' },
  FELLOWSHIP: { bg: '#fce7f3', color: '#be185d', dot: '#db2777', label: 'Fellowship' },
  COMMUNITY: { bg: '#dcfce7', color: '#15803d', dot: '#16a34a', label: 'Community' },
  PROJECT: { bg: '#e0f2fe', color: '#0369a1', dot: '#0284c7', label: 'Project' },
  CONCLAVE: { bg: '#ffedd5', color: '#c2410c', dot: '#ea580c', label: 'Conclave' },
  PARTNER_LO: { bg: '#e0e7ff', color: '#3730a3', dot: '#4f46e5', label: 'Partner LO' }
};

function getCategoryStyle(cat) {
  const key = String(cat || 'GBM').toUpperCase().replace(/\s+/g, '_');
  return CATEGORY_STYLES[key] || { bg: '#e0f2fe', color: '#0369a1', dot: '#0284c7', label: String(cat || 'Program').replace(/_/g, ' ') };
}

function toDateKey(year, monthIdx, day) {
  const m = String(monthIdx + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

function normalizeEventDateKey(rawDate) {
  if (!rawDate) return '';
  const str = String(rawDate).trim();
  const isoMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
  const parsed = Date.parse(str);
  if (Number.isFinite(parsed)) {
    const dt = new Date(parsed);
    return toDateKey(dt.getFullYear(), dt.getMonth(), dt.getDate());
  }
  return '';
}

export default function MonthlyCalendarView({
  events = [],
  canCreate = false,
  canManageEvent = null, // (event) => boolean
  currentUserId = '',
  readOnlyPublic = false,
  onCreateEvent, // (prefillDateStr?) => void
  onEditEvent, // (event) => void
  onDeleteEvent, // (eventId) => void
  onNotifyEvent, // (event) => void
  onCopyBroadcast, // (event) => void
  onExportCSV,
  onRsvpClick // optional for public view
}) {
  const now = new Date();
  const todayKey = toDateKey(now.getFullYear(), now.getMonth(), now.getDate());

  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth()); // 0-indexed
  const [selectedDateKey, setSelectedDateKey] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [pushPerm, setPushPerm] = useState(() =>
    typeof window !== 'undefined' && 'Notification' in window ? window.Notification.permission : 'unsupported'
  );

  const monthKeyPrefix = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}`;

  const normalizedEvents = useMemo(() => {
    return (Array.isArray(events) ? events : [])
      .filter(Boolean)
      .map((ev) => ({
        ...ev,
        _dateKey: normalizeEventDateKey(ev.date),
        _catKey: String(ev.category || ev.type || 'GBM').toUpperCase().replace(/\s+/g, '_')
      }))
      .sort((a, b) => (a._dateKey || '9999-99-99').localeCompare(b._dateKey || '9999-99-99'));
  }, [events]);

  const eventsByDate = useMemo(() => {
    const map = {};
    for (const ev of normalizedEvents) {
      if (!ev._dateKey) continue;
      if (!map[ev._dateKey]) map[ev._dateKey] = [];
      map[ev._dateKey].push(ev);
    }
    return map;
  }, [normalizedEvents]);

  const monthEvents = useMemo(() => {
    return normalizedEvents.filter((ev) => ev._dateKey.startsWith(monthKeyPrefix));
  }, [normalizedEvents, monthKeyPrefix]);

  const visibleEvents = useMemo(() => {
    return monthEvents.filter((ev) => {
      if (selectedDateKey && ev._dateKey !== selectedDateKey) return false;
      if (categoryFilter !== 'ALL' && ev._catKey !== categoryFilter) return false;
      return true;
    });
  }, [monthEvents, selectedDateKey, categoryFilter]);

  const calendarCells = useMemo(() => {
    const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstDayOfWeek; i++) {
      cells.push({ empty: true, key: `pad-start-${i}` });
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const dateKey = toDateKey(viewYear, viewMonth, day);
      cells.push({
        empty: false,
        day,
        dateKey,
        isToday: dateKey === todayKey,
        dayEvents: eventsByDate[dateKey] || []
      });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ empty: true, key: `pad-end-${cells.length}` });
    }
    return cells;
  }, [viewYear, viewMonth, todayKey, eventsByDate]);

  const goPrevMonth = () => {
    setSelectedDateKey('');
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    setSelectedDateKey('');
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const goToday = () => {
    const d = new Date();
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
    setSelectedDateKey('');
  };

  const requestPushPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    try {
      const result = await window.Notification.requestPermission();
      setPushPerm(result);
    } catch {
      // ignore
    }
  };

  const categoriesAvailable = ['ALL', 'GBM', 'BOARD_MEETING', 'TRAINING', 'FELLOWSHIP', 'COMMUNITY', 'PROJECT', 'PARTNER_LO'];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header Bar (only in dashboard mode) */}
      {!readOnlyPublic && (
        <div
          style={{
            background: '#ffffff',
            borderRadius: '16px',
            border: '1px solid #e2e8f0',
            padding: '20px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '14px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
          }}
        >
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: '800', color: '#0f172a', margin: '0 0 4px 0' }}>
              Chapter Calendar, Programs &amp; Scheduled Alerts
            </h2>
            <p style={{ fontSize: '0.82rem', color: '#64748b', margin: 0 }}>
              Click any month or date to explore scheduled programs. President &amp; Secretary can create/manage activities and send Push + Email notifications to selected members.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            {pushPerm === 'default' && (
              <button
                type="button"
                onClick={requestPushPermission}
                style={{
                  background: '#fef3c7',
                  color: '#92400e',
                  border: '1px solid #fcd34d',
                  padding: '9px 12px',
                  borderRadius: '8px',
                  fontSize: '0.78rem',
                  fontWeight: '700',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <Bell size={14} />
                <span>Enable Browser Push</span>
              </button>
            )}
            {pushPerm === 'granted' && (
              <span
                style={{
                  background: '#ecfdf5',
                  color: '#065f46',
                  border: '1px solid #a7f3d0',
                  padding: '6px 10px',
                  borderRadius: '8px',
                  fontSize: '0.74rem',
                  fontWeight: '700',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px'
                }}
              >
                <CheckCircle2 size={13} />
                <span>Push Alerts Active</span>
              </span>
            )}
            {onExportCSV && (
              <button
                type="button"
                onClick={onExportCSV}
                style={{
                  background: '#f1f5f9',
                  color: '#0f172a',
                  border: '1px solid #cbd5e1',
                  padding: '9px 14px',
                  borderRadius: '8px',
                  fontSize: '0.82rem',
                  fontWeight: '600',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <Download size={15} />
                <span>Export CSV</span>
              </button>
            )}
            {canCreate && onCreateEvent && (
              <button
                type="button"
                onClick={() => onCreateEvent(selectedDateKey || todayKey)}
                style={{
                  background: '#005696',
                  color: '#ffffff',
                  border: 'none',
                  padding: '9px 16px',
                  borderRadius: '8px',
                  fontSize: '0.82rem',
                  fontWeight: '700',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  boxShadow: '0 2px 6px rgba(0, 86, 150, 0.25)'
                }}
              >
                <PlusCircle size={16} />
                <span>Create Program / Activity</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Interactive Monthly Calendar Grid */}
      <div
        style={{
          background: '#ffffff',
          borderRadius: '18px',
          border: '1px solid #e2e8f0',
          padding: '20px',
          boxShadow: '0 2px 10px rgba(15, 23, 42, 0.04)'
        }}
      >
        {/* Month Navigation Bar */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '16px',
            flexWrap: 'wrap',
            gap: '10px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button
              type="button"
              onClick={goPrevMonth}
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '9px',
                border: '1px solid #cbd5e1',
                background: '#f8fafc',
                color: '#0f172a',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
              title="Previous Month"
            >
              <ChevronLeft size={18} />
            </button>

            <h3 style={{ margin: 0, fontSize: '1.18rem', fontWeight: '900', color: '#0b1f44', minWidth: '175px', textAlign: 'center' }}>
              {MONTH_NAMES[viewMonth]} {viewYear}
            </h3>

            <button
              type="button"
              onClick={goNextMonth}
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '9px',
                border: '1px solid #cbd5e1',
                background: '#f8fafc',
                color: '#0f172a',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
              title="Next Month"
            >
              <ChevronRight size={18} />
            </button>

            <button
              type="button"
              onClick={goToday}
              style={{
                padding: '6px 12px',
                borderRadius: '8px',
                border: '1px solid #bae6fd',
                background: '#eff6ff',
                color: '#005696',
                fontSize: '0.76rem',
                fontWeight: '700',
                cursor: 'pointer'
              }}
            >
              Today
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <span
              style={{
                background: '#f1f5f9',
                color: '#334155',
                padding: '5px 11px',
                borderRadius: '999px',
                fontSize: '0.75rem',
                fontWeight: '800'
              }}
            >
              {monthEvents.length} {monthEvents.length === 1 ? 'Program' : 'Programs'} in {MONTH_NAMES[viewMonth]}
            </span>

            {selectedDateKey && (
              <button
                type="button"
                onClick={() => setSelectedDateKey('')}
                style={{
                  background: '#fef3c7',
                  color: '#92400e',
                  border: '1px solid #fcd34d',
                  padding: '5px 10px',
                  borderRadius: '999px',
                  fontSize: '0.74rem',
                  fontWeight: '700',
                  cursor: 'pointer'
                }}
              >
                Showing {selectedDateKey} × (Show Full Month)
              </button>
            )}
          </div>
        </div>

        {/* Weekday Headers */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
            gap: '6px',
            marginBottom: '6px'
          }}
        >
          {WEEKDAYS.map((wd) => (
            <div
              key={wd}
              style={{
                textAlign: 'center',
                fontSize: '0.72rem',
                fontWeight: '800',
                color: '#64748b',
                textTransform: 'uppercase',
                padding: '6px 0'
              }}
            >
              {wd}
            </div>
          ))}
        </div>

        {/* Day Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
            gap: '6px'
          }}
        >
          {calendarCells.map((cell) => {
            if (cell.empty) {
              return (
                <div
                  key={cell.key}
                  style={{
                    minHeight: '78px',
                    borderRadius: '10px',
                    background: '#f8fafc',
                    opacity: 0.45
                  }}
                />
              );
            }

            const isSelected = selectedDateKey === cell.dateKey;
            const hasEvents = cell.dayEvents.length > 0;

            return (
              <button
                key={cell.dateKey}
                type="button"
                onClick={() => setSelectedDateKey(isSelected ? '' : cell.dateKey)}
                style={{
                  minHeight: '78px',
                  padding: '7px',
                  borderRadius: '10px',
                  border: isSelected
                    ? '2px solid #005696'
                    : cell.isToday
                    ? '2px solid #f59e0b'
                    : hasEvents
                    ? '1px solid #bae6fd'
                    : '1px solid #e2e8f0',
                  background: isSelected
                    ? '#eff6ff'
                    : cell.isToday
                    ? '#fffbeb'
                    : hasEvents
                    ? '#f8fbff'
                    : '#ffffff',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'stretch',
                  textAlign: 'left',
                  gap: '4px',
                  transition: 'all 0.14s ease',
                  overflow: 'hidden'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span
                    style={{
                      fontSize: '0.8rem',
                      fontWeight: cell.isToday || isSelected || hasEvents ? '800' : '600',
                      color: isSelected ? '#005696' : cell.isToday ? '#b45309' : '#0f172a'
                    }}
                  >
                    {cell.day}
                  </span>
                  {hasEvents && (
                    <span
                      style={{
                        fontSize: '0.62rem',
                        fontWeight: '800',
                        background: '#005696',
                        color: '#ffffff',
                        padding: '1px 5px',
                        borderRadius: '999px'
                      }}
                    >
                      {cell.dayEvents.length}
                    </span>
                  )}
                </div>

                {/* Mini Event Chips */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', overflow: 'hidden' }}>
                  {cell.dayEvents.slice(0, 2).map((ev) => {
                    const st = getCategoryStyle(ev._catKey);
                    return (
                      <div
                        key={ev.id}
                        title={`${ev.title} (${ev.time || ''})`}
                        style={{
                          background: st.bg,
                          color: st.color,
                          fontSize: '0.62rem',
                          fontWeight: '700',
                          padding: '2px 5px',
                          borderRadius: '5px',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}
                      >
                        {ev.title}
                      </div>
                    );
                  })}
                  {cell.dayEvents.length > 2 && (
                    <span style={{ fontSize: '0.6rem', fontWeight: '700', color: '#64748b' }}>
                      +{cell.dayEvents.length - 2} more
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Month's Events Section Directly Below the Calendar */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: '900', color: '#0b1f44' }}>
              {selectedDateKey
                ? `Programs & Events on ${selectedDateKey}`
                : `Programs & Events in ${MONTH_NAMES[viewMonth]} ${viewYear}`}
            </h3>
            <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '2px' }}>
              {visibleEvents.length} scheduled {visibleEvents.length === 1 ? 'activity' : 'activities'} shown
            </div>
          </div>

          {canCreate && onCreateEvent && selectedDateKey && (
            <button
              type="button"
              onClick={() => onCreateEvent(selectedDateKey)}
              style={{
                background: '#005696',
                color: '#ffffff',
                border: 'none',
                padding: '7px 14px',
                borderRadius: '8px',
                fontSize: '0.78rem',
                fontWeight: '700',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <PlusCircle size={14} />
              <span>Add Event on {selectedDateKey}</span>
            </button>
          )}
        </div>

        {/* Category Filter Pills */}
        <div style={{ display: 'flex', gap: '7px', flexWrap: 'wrap' }}>
          {categoriesAvailable.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              style={{
                background: categoryFilter === cat ? '#005696' : '#ffffff',
                color: categoryFilter === cat ? '#ffffff' : '#475569',
                border: '1px solid ' + (categoryFilter === cat ? '#005696' : '#cbd5e1'),
                padding: '5px 12px',
                borderRadius: '8px',
                fontSize: '0.74rem',
                fontWeight: '700',
                cursor: 'pointer'
              }}
            >
              {cat === 'ALL' ? 'All Categories' : getCategoryStyle(cat).label}
            </button>
          ))}
        </div>

        {/* Events List for Selected Month / Day */}
        {visibleEvents.length === 0 ? (
          <div
            style={{
              background: '#ffffff',
              border: '1px dashed #cbd5e1',
              borderRadius: '16px',
              padding: '34px 20px',
              textAlign: 'center',
              color: '#64748b'
            }}
          >
            <Calendar size={32} color="#94a3b8" style={{ margin: '0 auto 10px' }} />
            <div style={{ fontWeight: '800', color: '#0f172a', marginBottom: '4px' }}>
              No Programs Scheduled for {selectedDateKey || `${MONTH_NAMES[viewMonth]} ${viewYear}`}
            </div>
            <div style={{ fontSize: '0.82rem', marginBottom: canCreate ? '14px' : '0' }}>
              {canCreate
                ? 'Schedule a GBM, Board Meeting, Training, Fellowship, or Community Drive and notify selected members via Push & Email.'
                : 'Switch months above to view other scheduled chapter programs.'}
            </div>
            {canCreate && onCreateEvent && (
              <button
                type="button"
                onClick={() => onCreateEvent(selectedDateKey || toDateKey(viewYear, viewMonth, Math.min(now.getDate(), 28)))}
                style={{
                  background: '#005696',
                  color: '#ffffff',
                  border: 'none',
                  padding: '8px 16px',
                  borderRadius: '8px',
                  fontSize: '0.8rem',
                  fontWeight: '700',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <PlusCircle size={15} />
                <span>Schedule Program in {MONTH_NAMES[viewMonth]}</span>
              </button>
            )}
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '16px' }}>
            {visibleEvents.map((event) => {
              const st = getCategoryStyle(event._catKey);
              const canEditThis = canManageEvent
                ? canManageEvent(event)
                : Boolean(canCreate && (!currentUserId || event.createdById === currentUserId));

              return (
                <div
                  key={event.id}
                  style={{
                    background: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '16px',
                    overflow: 'hidden',
                    display: 'flex',
                    flexDirection: 'column',
                    boxShadow: '0 2px 8px rgba(15, 23, 42, 0.04)'
                  }}
                >
                  {event.image && (
                    <div style={{ height: '150px', background: '#0b1f44', overflow: 'hidden' }}>
                      <img src={event.image} alt={event.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    </div>
                  )}

                  <div style={{ padding: '18px', display: 'flex', flexDirection: 'column', gap: '10px', flex: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        <span
                          style={{
                            background: st.bg,
                            color: st.color,
                            fontSize: '0.7rem',
                            fontWeight: '800',
                            padding: '3px 9px',
                            borderRadius: '8px',
                            textTransform: 'uppercase'
                          }}
                        >
                          {st.label}
                        </span>
                        {event.chapter && (
                          <span
                            style={{
                              background: event.chapter !== 'JCI Tirupati Innovations' ? '#eef2ff' : '#f1f5f9',
                              color: event.chapter !== 'JCI Tirupati Innovations' ? '#3730a3' : '#334155',
                              fontSize: '0.68rem',
                              fontWeight: '700',
                              padding: '3px 8px',
                              borderRadius: '8px'
                            }}
                          >
                            {event.chapter}
                          </span>
                        )}
                      </div>

                      <span
                        style={{
                          background: '#dcfce7',
                          color: '#15803d',
                          fontSize: '0.68rem',
                          fontWeight: '700',
                          padding: '3px 8px',
                          borderRadius: '8px'
                        }}
                      >
                        {event.rsvpStatus || 'RSVP OPEN'}
                      </span>
                    </div>

                    <h4 style={{ fontSize: '1.04rem', fontWeight: '800', color: '#0f172a', margin: 0 }}>
                      {event.title}
                    </h4>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '0.8rem', color: '#475569' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                        <Calendar size={14} color="#005696" />
                        <strong>{event.date}</strong>
                        {event.time && (
                          <>
                            <span>•</span>
                            <Clock size={13} color="#005696" />
                            <span>{event.time}</span>
                          </>
                        )}
                      </div>
                      {event.venue && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                          <MapPin size={14} color="#d97706" />
                          <span>{event.venue}</span>
                        </div>
                      )}
                      {event.dressCode && (
                        <div style={{ fontSize: '0.74rem', color: '#64748b' }}>
                          Dress Code: <strong>{event.dressCode}</strong>
                        </div>
                      )}
                      {event.organizerName && (
                        <div style={{ fontSize: '0.74rem', color: '#64748b' }}>
                          Host / Coordinator: <strong>{event.organizerName}</strong>
                        </div>
                      )}
                    </div>

                    {event.description && (
                      <p style={{ fontSize: '0.79rem', color: '#64748b', margin: 0, lineHeight: '1.5' }}>
                        {event.description}
                      </p>
                    )}

                    {event.lastNotifiedCount > 0 && !readOnlyPublic && (
                      <div style={{ fontSize: '0.7rem', color: '#059669', fontWeight: '700' }}>
                        ✓ Alerted {event.lastNotifiedCount} member{event.lastNotifiedCount === 1 ? '' : 's'}
                      </div>
                    )}

                    <div
                      style={{
                        marginTop: 'auto',
                        paddingTop: '12px',
                        borderTop: '1px solid #f1f5f9',
                        display: 'flex',
                        gap: '6px',
                        flexWrap: 'wrap'
                      }}
                    >
                      {readOnlyPublic ? (
                        <>
                          {event.registrationUrl && (
                            <a
                              href={event.registrationUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn btn-primary btn-sm"
                              style={{ flex: 1, textDecoration: 'none', justifyContent: 'center' }}
                            >
                              <ExternalLink size={13} />
                              <span>Register / Details</span>
                            </a>
                          )}
                          {!event.registrationUrl && onRsvpClick && (
                            <button
                              type="button"
                              onClick={() => onRsvpClick(event)}
                              className="btn btn-primary btn-sm"
                              style={{ flex: 1, justifyContent: 'center' }}
                            >
                              <span>RSVP / Participate</span>
                            </button>
                          )}
                        </>
                      ) : (
                        <>
                          {onCopyBroadcast && (
                            <button
                              type="button"
                              onClick={() => onCopyBroadcast(event)}
                              style={{
                                flex: 1,
                                background: '#22c55e',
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
                              <MessageCircle size={13} />
                              <span>WhatsApp Notice</span>
                            </button>
                          )}

                          {canEditThis && onNotifyEvent && (
                            <button
                              type="button"
                              onClick={() => onNotifyEvent(event)}
                              title="Send Push & Email Alert to Selected Users"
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
                              <Mail size={13} />
                              <span>Notify</span>
                            </button>
                          )}

                          {canEditThis && onEditEvent && (
                            <button
                              type="button"
                              onClick={() => onEditEvent(event)}
                              title="Edit Program / Event"
                              style={{
                                background: '#f8fafc',
                                color: '#005696',
                                border: '1px solid #cbd5e1',
                                padding: '7px 9px',
                                borderRadius: '8px',
                                cursor: 'pointer'
                              }}
                            >
                              <Edit3 size={13} />
                            </button>
                          )}

                          {canEditThis && onDeleteEvent && (
                            <button
                              type="button"
                              onClick={() => onDeleteEvent(event.id)}
                              title="Delete Program / Event"
                              style={{
                                background: '#fef2f2',
                                color: '#dc2626',
                                border: '1px solid #fecaca',
                                padding: '7px 9px',
                                borderRadius: '8px',
                                cursor: 'pointer'
                              }}
                            >
                              <Trash2 size={13} />
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
