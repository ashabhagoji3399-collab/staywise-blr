import { useEffect, useMemo, useRef, useState } from 'react';
import 'leaflet/dist/leaflet.css';
import { MapPin, TriangleAlert } from 'lucide-react';
import { formatINR } from '../lib/formatters';
import { getPropertyCoordinates } from '../lib/geo';
import { getGoogleMapsApiKey, loadGoogleMaps } from '../lib/maps';

const BENGALURU_CENTER = { lat: 12.9716, lng: 77.6412 };

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function popupHtml(property) {
  return `
    <div style="font-family:inherit;min-width:180px">
      <p style="font-weight:700;font-size:13px;color:#143628;margin:0 0 2px">${escapeHtml(property.title)}</p>
      <p style="font-size:11px;color:#627369;margin:0 0 4px">${escapeHtml(property.locality)}, Bengaluru</p>
      <p style="font-size:12px;font-weight:700;color:#143628;margin:0 0 6px">${escapeHtml(formatINR(property.monthlyRent))}/mo</p>
      <a href="/property/${encodeURIComponent(property.id)}" style="font-size:11px;font-weight:600;color:#2D6A4F">View details →</a>
    </div>`;
}

function pinSvg(color) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="36" height="48" viewBox="0 0 36 48"><path d="M18 0C8.06 0 0 8.06 0 18c0 12.7 18 30 18 30s18-17.3 18-30C36 8.06 27.94 0 18 0z" fill="${color}" stroke="#fff" stroke-width="2"/><circle cx="18" cy="18" r="7" fill="#fff"/></svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function leafletDotIcon(highlighted) {
  const size = highlighted ? 18 : 14;
  return {
    html: `<div style="width:${size}px;height:${size}px;border-radius:50%;background:${highlighted ? '#D97706' : '#143628'};border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35)"></div>`,
    className: '',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  };
}

export default function PropertyMap({
  properties = [],
  highlightedId = null,
  onMarkerClick,
  className = '',
  heightClass = 'h-[420px] sm:h-[480px]',
}) {
  const containerRef = useRef(null);
  const mapHandleRef = useRef(null);
  const markersRef = useRef([]);
  const [status, setStatus] = useState('loading');
  const [errorMsg, setErrorMsg] = useState('');
  const useGoogle = Boolean(getGoogleMapsApiKey());

  const mappable = useMemo(
    () =>
      properties
        .map((p) => ({ property: p, coords: getPropertyCoordinates(p) }))
        .filter((x) => x.coords),
    [properties]
  );

  // Initialize map once
  useEffect(() => {
    let cancelled = false;

    async function init() {
      try {
        if (useGoogle) {
          await loadGoogleMaps();
          if (cancelled || !containerRef.current) return;
          const map = new window.google.maps.Map(containerRef.current, {
            center: BENGALURU_CENTER,
            zoom: 11,
            mapTypeControl: false,
            streetViewControl: false,
            fullscreenControl: true,
          });
          mapHandleRef.current = { type: 'google', map };
        } else {
          const L = (await import('leaflet')).default;
          if (cancelled || !containerRef.current) return;
          const map = L.map(containerRef.current, {
            scrollWheelZoom: true,
          }).setView([BENGALURU_CENTER.lat, BENGALURU_CENTER.lng], 11);
          L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19,
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
          }).addTo(map);
          mapHandleRef.current = { type: 'leaflet', map, L };
        }
        setStatus('ready');
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(err?.message || 'Map failed to load.');
          setStatus('error');
        }
      }
    }

    init();
    return () => {
      cancelled = true;
      markersRef.current.forEach((m) => {
        try {
          if (m?.setMap) m.setMap(null);
          if (m?.remove) m.remove();
        } catch {
          // ignore
        }
      });
      markersRef.current = [];
      if (mapHandleRef.current?.type === 'leaflet') {
        try {
          mapHandleRef.current.map.remove();
        } catch {
          // ignore
        }
      }
      mapHandleRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Render / update markers whenever data or highlight changes
  useEffect(() => {
    const handle = mapHandleRef.current;
    if (status !== 'ready' || !handle) return;

    markersRef.current.forEach((m) => {
      try {
        if (m?.setMap) m.setMap(null);
        if (m?.remove) m.remove();
      } catch {
        // ignore
      }
    });
    markersRef.current = [];

    if (mappable.length === 0) return;

    if (handle.type === 'google') {
      const { map } = handle;
      const bounds = new window.google.maps.LatLngBounds();
      mappable.forEach(({ property, coords }) => {
        const isHighlighted = property.id === highlightedId;
        const marker = new window.google.maps.Marker({
          position: coords,
          map,
          title: `${property.title} — ${formatINR(property.monthlyRent)}/mo`,
          icon: {
            url: pinSvg(isHighlighted ? '#D97706' : '#143628'),
            scaledSize: new window.google.maps.Size(30, 40),
            anchor: new window.google.maps.Point(15, 40),
          },
          zIndex: isHighlighted ? 1000 : 1,
        });
        const infoWindow = new window.google.maps.InfoWindow({
          content: popupHtml(property),
        });
        marker.addListener('click', () => {
          infoWindow.open({ map, anchor: marker });
          onMarkerClick?.(property.id);
        });
        bounds.extend(coords);
        markersRef.current.push(marker);
      });
      if (highlightedId) {
        const h = mappable.find((x) => x.property.id === highlightedId);
        if (h) map.panTo(h.coords);
      } else if (mappable.length > 1) {
        map.fitBounds(bounds, 60);
      }
    } else {
      const { map, L } = handle;
      const points = [];
      mappable.forEach(({ property, coords }) => {
        const isHighlighted = property.id === highlightedId;
        const marker = L.marker([coords.lat, coords.lng], {
          icon: L.divIcon(leafletDotIcon(isHighlighted)),
          zIndexOffset: isHighlighted ? 1000 : 0,
        }).addTo(map);
        marker.bindPopup(popupHtml(property));
        marker.propertyId = property.id;
        marker.on('click', () => onMarkerClick?.(property.id));
        markersRef.current.push(marker);
        points.push([coords.lat, coords.lng]);
      });
      if (highlightedId) {
        const h = mappable.find((x) => x.property.id === highlightedId);
        if (h) map.setView([h.coords.lat, h.coords.lng], Math.max(map.getZoom(), 14));
        markersRef.current.forEach((m) => {
          if (m?.propertyId === highlightedId) m.openPopup?.();
        });
      } else if (points.length > 1) {
        map.fitBounds(points, { padding: [40, 40] });
      }
    }
  }, [status, mappable, highlightedId, onMarkerClick]);

  return (
    <div className={`relative rounded-3xl border border-[#E8DFCE] overflow-hidden bg-[#F3EDE0] ${className}`}>
      <div ref={containerRef} className={`w-full ${heightClass} ${status === 'ready' ? '' : 'invisible'}`} />

      {status === 'loading' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-[#55675D]">
          <div className="w-8 h-8 rounded-full border-2 border-[#143628] border-t-transparent animate-spin" />
          <p className="text-sm font-medium">Loading map…</p>
        </div>
      )}

      {status === 'error' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center">
          <TriangleAlert className="w-8 h-8 text-amber-600" />
          <p className="text-sm font-semibold text-[#143628]">Map unavailable</p>
          <p className="text-xs text-[#55675D] max-w-sm">
            {errorMsg} You can still browse all listings below or visit each
            property page for its address and directions.
          </p>
        </div>
      )}

      {status === 'ready' && (
        <div className="absolute left-3 bottom-3 z-[500] rounded-full bg-white/95 border border-[#E8DFCE] px-3 py-1.5 text-[11px] font-medium text-[#3C4F44] shadow-sm inline-flex items-center gap-1.5 pointer-events-none">
          <MapPin className="w-3.5 h-3.5 text-[#2D6A4F]" />
          {mappable.length} pin{mappable.length === 1 ? '' : 's'}
          {properties.length > mappable.length && ` · ${properties.length - mappable.length} without location`}
          {' '}· approx. locality pins
        </div>
      )}
    </div>
  );
}
