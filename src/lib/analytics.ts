const VISITOR_STORAGE_KEY = 'streamflix_visitor_id_v1';

export function getOrCreateVisitorId(): string {
  if (typeof window === 'undefined') return 'server_anon';
  try {
    let existing = localStorage.getItem(VISITOR_STORAGE_KEY);
    if (existing && existing.trim().length > 4) return existing;
    existing = `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
    localStorage.setItem(VISITOR_STORAGE_KEY, existing);
    return existing;
  } catch {
    return `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
  }
}

export interface TrackViewPayload {
  sessionId: string;
  visitorId: string;
  userId?: string;
  streamId: string;
  streamerName: string;
  title?: string;
  category?: string;
  platform?: string;
  programName?: string;
  city?: string;
  region?: string;
  country?: string;
  locationSource?: string;
  deltaSeconds: number;
}

export function sendAnalyticsTrack(payload: TrackViewPayload, useBeacon = false): void {
  if (typeof window === 'undefined') return;
  const body = JSON.stringify(payload);
  if (useBeacon && typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
    try {
      const blob = new Blob([body], { type: 'application/json' });
      if (navigator.sendBeacon('/api/analytics/track', blob)) {
        return;
      }
    } catch {}
  }
  fetch('/api/analytics/track', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
    keepalive: useBeacon,
  }).catch(() => {});
}
