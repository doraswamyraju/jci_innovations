import React, { useEffect, useRef, useState } from 'react';
import { Navigation, MapPin } from 'lucide-react';

const TIRUPATI_CENTER = [13.6288, 79.4192];

const STATUS_COLORS = {
  ACTIVE: '#10b981',
  NEEDS_REFILL: '#f59e0b',
  MAINTENANCE: '#ef4444',
  PLANNED: '#0284c7'
};

let leafletLoadPromise = null;

function loadLeafletAssets() {
  if (typeof window === 'undefined') return Promise.reject(new Error('No window'));
  if (window.L) return Promise.resolve(window.L);
  if (leafletLoadPromise) return leafletLoadPromise;

  leafletLoadPromise = new Promise((resolve, reject) => {
    if (!document.querySelector('link[data-leaflet-css]')) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      link.setAttribute('data-leaflet-css', '1');
      document.head.appendChild(link);
    }

    const script = document.createElement('script');
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    script.async = true;
    script.onload = () => {
      if (window.L) resolve(window.L);
      else reject(new Error('Leaflet failed to initialize'));
    };
    script.onerror = () => {
      leafletLoadPromise = null;
      reject(new Error('Could not load map library'));
    };
    document.head.appendChild(script);
  });

  return leafletLoadPromise;
}

export default function TirupatiFeederMap({
  locations = [],
  suggestions = [],
  height = '420px',
  pickMode = false,
  pickedCoords = null,
  onPickCoords,
  onReportRefill
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerGroupRef = useRef(null);
  const pickMarkerRef = useRef(null);
  const [mapError, setMapError] = useState('');
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadLeafletAssets()
      .then((L) => {
        if (cancelled || !containerRef.current) return;
        if (!mapRef.current) {
          const map = L.map(containerRef.current, {
            center: pickedCoords ? [pickedCoords.lat, pickedCoords.lng] : TIRUPATI_CENTER,
            zoom: 13
          });
          L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; OpenStreetMap contributors'
          }).addTo(map);
          mapRef.current = map;
          layerGroupRef.current = L.layerGroup().addTo(map);

          map.on('click', (ev) => {
            if (onPickCoords) {
              onPickCoords({
                lat: Number(ev.latlng.lat.toFixed(6)),
                lng: Number(ev.latlng.lng.toFixed(6))
              });
            }
          });
        }

        const group = layerGroupRef.current;
        group.clearLayers();

        // Installed / Planned Feeder Pins
        locations.forEach((loc) => {
          const lat = Number(loc.lat);
          const lng = Number(loc.lng);
          if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
          const color = STATUS_COLORS[loc.status] || '#0284c7';
          const marker = L.circleMarker([lat, lng], {
            radius: 10,
            fillColor: color,
            color: '#ffffff',
            weight: 3,
            fillOpacity: 0.95
          });
          const gmapsUrl = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
          const popupHtml = `
            <div style="font-family: Inter, system-ui, sans-serif; min-width: 190px; max-width: 240px;">
              ${loc.photoUrl ? `<img src="${loc.photoUrl}" alt="${loc.areaName || 'Feeder'}" style="width:100%; height:110px; object-fit:cover; border-radius:8px; margin-bottom:6px; display:block;" />` : ''}
              <div style="font-size: 10px; font-weight: 800; color: ${color}; text-transform: uppercase;">${loc.unitCode || 'FEEDER'} • ${String(loc.status || 'ACTIVE').replace(/_/g, ' ')}</div>
              <div style="font-size: 14px; font-weight: 800; color: #0f172a; margin: 2px 0;">${loc.areaName || 'Tirupati'}</div>
              ${loc.landmark ? `<div style="font-size: 11px; color: #475569; margin-bottom: 4px;">${loc.landmark}</div>` : ''}
              ${loc.sponsorName ? `<div style="font-size: 11px; color: #0369a1;"><strong>Sponsored by:</strong> ${loc.sponsorName}</div>` : ''}
              ${loc.lastRefilledAt ? `<div style="font-size: 11px; color: #64748b;"><strong>Last refilled:</strong> ${loc.lastRefilledAt}</div>` : ''}
              <div style="margin-top: 8px;">
                <a href="${gmapsUrl}" target="_blank" rel="noreferrer" style="color: #005696; font-weight: 700; font-size: 11px; text-decoration: none;">Open in Google Maps →</a>
              </div>
            </div>
          `;
          marker.bindPopup(popupHtml);
          marker.addTo(group);
        });

        // Visitor Suggested Locations (dashed purple pins for Admin review)
        suggestions.forEach((sug) => {
          const lat = Number(sug.lat);
          const lng = Number(sug.lng);
          if (!Number.isFinite(lat) || !Number.isFinite(lng) || sug.status !== 'PENDING') return;
          L.circleMarker([lat, lng], {
            radius: 8,
            fillColor: '#9333ea',
            color: '#ffffff',
            weight: 2,
            fillOpacity: 0.85
          })
            .bindPopup(`
              <div style="font-family: Inter, system-ui, sans-serif;">
                <div style="font-size: 10px; font-weight: 800; color: #9333ea;">SUGGESTED LOCATION</div>
                <div style="font-size: 13px; font-weight: 800;">${sug.areaName}</div>
                <div style="font-size: 11px; color: #475569;">By ${sug.submitterName || 'Resident'}</div>
              </div>
            `)
            .addTo(group);
        });

        if (pickMode && pickedCoords) {
          if (pickMarkerRef.current) {
            pickMarkerRef.current.setLatLng([pickedCoords.lat, pickedCoords.lng]);
          } else {
            pickMarkerRef.current = L.marker([pickedCoords.lat, pickedCoords.lng]).addTo(mapRef.current);
          }
        } else if (pickMarkerRef.current) {
          mapRef.current.removeLayer(pickMarkerRef.current);
          pickMarkerRef.current = null;
        }
      })
      .catch((err) => {
        if (!cancelled) setMapError(err.message || 'Unable to load map');
      });

    return () => {
      cancelled = true;
    };
  }, [locations, suggestions, pickMode, pickedCoords?.lat, pickedCoords?.lng]);

  useEffect(() => {
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  const handleUseMyGps = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6))
        };
        if (onPickCoords) onPickCoords(coords);
        if (mapRef.current) mapRef.current.setView([coords.lat, coords.lng], 15);
        setLocating(false);
      },
      () => setLocating(false),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', fontSize: '0.72rem', fontWeight: '700', color: '#475569' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            <span style={{ width: '9px', height: '9px', borderRadius: '50%', background: '#10b981' }} /> Active
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            <span style={{ width: '9px', height: '9px', borderRadius: '50%', background: '#f59e0b' }} /> Needs Refill
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            <span style={{ width: '9px', height: '9px', borderRadius: '50%', background: '#0284c7' }} /> Planned
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            <span style={{ width: '9px', height: '9px', borderRadius: '50%', background: '#ef4444' }} /> Maintenance
          </span>
        </div>

        {pickMode && (
          <button
            type="button"
            onClick={handleUseMyGps}
            disabled={locating}
            style={{
              background: '#eff6ff',
              border: '1px solid #bfdbfe',
              color: '#005696',
              borderRadius: '8px',
              padding: '5px 10px',
              fontSize: '0.74rem',
              fontWeight: '700',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px'
            }}
          >
            <Navigation size={13} />
            <span>{locating ? 'Locating...' : 'Use My GPS Pin'}</span>
          </button>
        )}
      </div>

      {pickMode && (
        <div style={{ fontSize: '0.74rem', color: '#0369a1', background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: '8px', padding: '6px 10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <MapPin size={14} />
          <span>
            Tap anywhere on the Tirupati map to place the exact pin
            {pickedCoords ? ` (Selected: ${pickedCoords.lat}, ${pickedCoords.lng})` : ''}.
          </span>
        </div>
      )}

      {mapError ? (
        <div style={{ height, borderRadius: '16px', background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748b', fontSize: '0.86rem' }}>
          {mapError}
        </div>
      ) : (
        <div
          ref={containerRef}
          style={{
            height,
            width: '100%',
            borderRadius: '16px',
            overflow: 'hidden',
            border: '1px solid #cbd5e1',
            zIndex: 1
          }}
        />
      )}
    </div>
  );
}
