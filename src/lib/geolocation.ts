import type { GeoLocation } from './data';

const STORAGE_KEY = 'streamflix_user_location_v1';

export interface SavedLocationRecord {
  location: GeoLocation;
  source: 'gps' | 'manual' | 'ip';
  ts: number;
}

export function getSavedUserLocation(): SavedLocationRecord | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedLocationRecord;
    if (!parsed?.location?.city) return null;
    const maxAge = parsed.source === 'ip' ? 30 * 60 * 1000 : 14 * 24 * 60 * 60 * 1000;
    if (Date.now() - parsed.ts > maxAge) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveUserLocation(location: GeoLocation, source: 'gps' | 'manual' | 'ip'): void {
  if (typeof window === 'undefined') return;
  try {
    const record: SavedLocationRecord = { location, source, ts: Date.now() };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
  } catch {}
}

export async function detectIpLocation(): Promise<GeoLocation | null> {
  // 1. ipwho.is (suele resolver mejor IPs residenciales de Argentina que MaxMind)
  try {
    const res = await fetch('https://ipwho.is/', { signal: AbortSignal.timeout(4500) });
    if (res.ok) {
      const data = await res.json();
      if (data && data.success !== false && data.city) {
        return {
          country: data.country || 'Argentina',
          region: data.region || 'Desconocido',
          city: data.city,
        };
      }
    }
  } catch {}

  // 2. GeoJS fallback
  try {
    const res = await fetch('https://get.geojs.io/v1/ip/geo.json', {
      signal: AbortSignal.timeout(4500),
    });
    if (res.ok) {
      const data = await res.json();
      if (data && data.city) {
        return {
          country: data.country || 'Argentina',
          region: data.region || 'Desconocido',
          city: data.city,
        };
      }
    }
  } catch {}

  // 3. ipapi.co fallback
  try {
    const res = await fetch('https://ipapi.co/json/', { signal: AbortSignal.timeout(4500) });
    if (res.ok) {
      const data = await res.json();
      if (data && data.city) {
        return {
          country: data.country_name || 'Argentina',
          region: data.region || 'Desconocido',
          city: data.city,
        };
      }
    }
  } catch {}

  return null;
}

export async function reverseGeocodeCoords(lat: number, lon: number): Promise<GeoLocation | null> {
  // BigDataCloud free client-side reverse geocode (CORS enabled, sin API key)
  try {
    const res = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&localityLanguage=es`,
      { signal: AbortSignal.timeout(5000) }
    );
    if (res.ok) {
      const data = await res.json();
      const city = data.city || data.locality || '';
      const region = data.principalSubdivision || 'Desconocido';
      const country = data.countryName || 'Argentina';
      if (city) {
        return { city, region, country };
      }
    }
  } catch {}

  // Nominatim OpenStreetMap fallback
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&accept-language=es`,
      { signal: AbortSignal.timeout(5000) }
    );
    if (res.ok) {
      const data = await res.json();
      const addr = data?.address || {};
      const city = addr.city || addr.town || addr.village || addr.municipality || '';
      const region = addr.state || 'Desconocido';
      const country = addr.country || 'Argentina';
      if (city) {
        return { city, region, country };
      }
    }
  } catch {}

  return null;
}

export function requestBrowserGpsLocation(): Promise<GeoLocation> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('geolocation' in navigator)) {
      reject(new Error('El navegador no soporta geolocalización.'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const loc = await reverseGeocodeCoords(pos.coords.latitude, pos.coords.longitude);
        if (loc) {
          saveUserLocation(loc, 'gps');
          resolve(loc);
        } else {
          reject(new Error('No se pudo determinar la ciudad desde las coordenadas.'));
        }
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          reject(new Error('Permiso de ubicación denegado o restringido por el navegador.'));
        } else {
          reject(new Error('No se pudo obtener la ubicación precisa en este momento.'));
        }
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
    );
  });
}
