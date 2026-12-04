// Google Maps loader. Requires VITE_GOOGLE_MAPS_API_KEY in .env (see README note).
// Returns null key when unconfigured so callers can fall back to OpenStreetMap.

export function getGoogleMapsApiKey() {
  return import.meta.env.VITE_GOOGLE_MAPS_API_KEY?.trim() || '';
}

export function isGoogleMapsConfigured() {
  return Boolean(getGoogleMapsApiKey());
}

let loadPromise = null;

export function loadGoogleMaps() {
  const key = getGoogleMapsApiKey();
  if (!key) return Promise.reject(new Error('Google Maps API key not configured.'));
  if (window.google?.maps?.Map) return Promise.resolve(window.google);
  if (loadPromise) return loadPromise;

  loadPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&loading=async`;
    script.async = true;
    script.onload = () => {
      if (window.google?.maps?.Map) resolve(window.google);
      else reject(new Error('Google Maps script loaded but API unavailable.'));
    };
    script.onerror = () => {
      loadPromise = null;
      reject(new Error('Failed to load Google Maps script. Check your API key and network.'));
    };
    document.head.appendChild(script);
  });
  return loadPromise;
}

export function buildDirectionsUrl(property) {
  const coords = property?.coordinates;
  if (coords?.lat && coords?.lng) {
    return `https://www.google.com/maps/dir/?api=1&destination=${coords.lat},${coords.lng}`;
  }
  const query = encodeURIComponent(
    [property?.title, property?.address, property?.locality, 'Bengaluru'].filter(Boolean).join(', ')
  );
  return `https://www.google.com/maps/dir/?api=1&destination=${query}`;
}
