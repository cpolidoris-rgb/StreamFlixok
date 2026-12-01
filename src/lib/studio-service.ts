import type { Stream } from './data';

export interface StudioBroadcastData {
  id?: string;
  title: string;
  streamer: string;
  category: string;
  description?: string;
  thumbnailUrl?: string;
  hostOrigin?: string;
  hostPeerId?: string;
  roomPeerId?: string;
  accessMode?: 'public' | 'private_free' | 'paid';
}

export interface StudioBroadcast extends Stream {
  lastHeartbeat?: number;
  hostOrigin?: string;
  hostPeerId?: string;
  roomPeerId?: string;
  isSyntheticFallback?: boolean;
  hostControlSecret?: string;
  initialPassCode?: string;
}

export interface StudioRequestAuth {
  idToken?: string;
  hostControlSecret?: string;
  accessPass?: string;
  viewerSessionId?: string;
}

const GLOBAL_OBJECT_ID = 'ff808181a09d98f701a144f5e148736f';

let lastGlobalPutAt = 0;
let lastGlobalGetAt = 0;
let cachedGlobalBroadcast: StudioBroadcast | null = null;
let lastKnownBroadcastPayload: Record<string, any> | null = null;
let lastBroadcastIsPrivate = false;

function resolveSameOriginBase(hostOrigin?: string, allowCrossOrigin = false): string {
  if (typeof window === 'undefined' || !hostOrigin) return '';
  try {
    const clean = hostOrigin.replace(/\/+$/, '');
    if (clean === window.location.origin) return '';
    if (
      allowCrossOrigin &&
      clean.startsWith('https://') &&
      !clean.includes('://ais-dev-')
    ) {
      return clean;
    }
    return '';
  } catch {
    return '';
  }
}

function buildAuthHeaders(auth?: StudioRequestAuth): Record<string, string> {
  const headers: Record<string, string> = {};
  if (auth?.idToken) headers['Authorization'] = `Bearer ${auth.idToken}`;
  if (auth?.hostControlSecret) headers['x-host-secret'] = auth.hostControlSecret;
  if (auth?.accessPass) headers['x-access-pass'] = auth.accessPass;
  if (auth?.viewerSessionId) headers['x-viewer-id'] = auth.viewerSessionId;
  return headers;
}

export async function startStudioBroadcast(
  data: StudioBroadcastData,
  auth?: StudioRequestAuth
): Promise<StudioBroadcast | null> {
  let result: StudioBroadcast | null = null;
  const isPrivate = data.accessMode === 'private_free' || data.accessMode === 'paid';
  lastBroadcastIsPrivate = isPrivate;

  const cloudPayload = {
    ...data,
    situation: 'live',
    isLive: true,
    isWebRTC: true,
    broadcastType: 'studio_webrtc',
    platform: 'WebRTC',
    lastSeen: Date.now(),
  };
  lastKnownBroadcastPayload = isPrivate ? null : cloudPayload;

  // 1. Local Express server
  try {
    const res = await fetch('/api/studio/start', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...buildAuthHeaders(auth),
      },
      body: JSON.stringify(data),
    });
    if (res.ok) {
      const json = await res.json();
      if (json.broadcast) {
        result = {
          ...json.broadcast,
          hostControlSecret: json.hostControlSecret,
          initialPassCode: json.initialPassCode,
        };
      }
    }
  } catch (e) {
    console.warn('Failed to start studio broadcast on local server:', e);
  }

  // 2. Global Cloud Discovery ONLY for public broadcasts (never expose private/paid broadcasts)
  if (!isPrivate) {
    try {
      lastGlobalPutAt = Date.now();
      await fetch(`https://api.restful-api.dev/objects/${GLOBAL_OBJECT_ID}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'streamflix_active_broadcast',
          data: cloudPayload,
        }),
      });
      cachedGlobalBroadcast = cloudPayload as unknown as StudioBroadcast;
      lastGlobalGetAt = Date.now();
    } catch {}
  }

  return result;
}

export async function sendStudioHeartbeat(
  broadcastId: string,
  meta?: Partial<StudioBroadcastData>,
  auth?: StudioRequestAuth
): Promise<{ viewersCount: number; needsUniversalFallback: boolean }> {
  let serverViewers = 0;
  let needsUniversalFallback = false;

  if (meta && lastKnownBroadcastPayload && !lastBroadcastIsPrivate) {
    lastKnownBroadcastPayload = {
      ...lastKnownBroadcastPayload,
      ...meta,
      id: broadcastId,
      lastSeen: Date.now(),
    };
  }

  // 1. Local Express server
  try {
    const res = await fetch('/api/studio/heartbeat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...buildAuthHeaders(auth),
      },
      body: JSON.stringify({
        broadcastId,
        ...(meta || {}),
      }),
    });
    if (res.ok) {
      const json = await res.json();
      if (typeof json.viewersCount === 'number') {
        serverViewers = json.viewersCount;
      }
      if (json.needsUniversalFallback) {
        needsUniversalFallback = true;
      }
    }
  } catch {}

  // 2. Global Cloud Discovery ONLY for public broadcasts
  const isPrivateId = broadcastId.startsWith('evt_') || broadcastId.startsWith('studio_priv_');
  const now = Date.now();
  if (!lastBroadcastIsPrivate && !isPrivateId && now - lastGlobalPutAt >= 15000) {
    lastGlobalPutAt = now;
    try {
      const payload = {
        ...(lastKnownBroadcastPayload || {}),
        ...(meta || {}),
        id: broadcastId,
        situation: 'live',
        isLive: true,
        isWebRTC: true,
        broadcastType: 'studio_webrtc',
        platform: 'WebRTC',
        lastSeen: now,
      };
      fetch(`https://api.restful-api.dev/objects/${GLOBAL_OBJECT_ID}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'streamflix_active_broadcast',
          data: payload,
        }),
      }).catch(() => {});
    } catch {}
  }

  return { viewersCount: serverViewers, needsUniversalFallback };
}

export async function stopStudioBroadcast(
  broadcastId: string,
  auth?: StudioRequestAuth
): Promise<boolean> {
  const wasPrivate =
    lastBroadcastIsPrivate || broadcastId.startsWith('evt_') || broadcastId.startsWith('studio_priv_');
  lastKnownBroadcastPayload = null;
  cachedGlobalBroadcast = null;
  lastBroadcastIsPrivate = false;

  try {
    await fetch('/api/studio/stop', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...buildAuthHeaders(auth),
      },
      body: JSON.stringify({ broadcastId }),
    });
  } catch {}

  if (!wasPrivate) {
    try {
      lastGlobalPutAt = Date.now();
      await fetch(`https://api.restful-api.dev/objects/${GLOBAL_OBJECT_ID}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'streamflix_active_broadcast',
          data: {
            id: broadcastId,
            situation: 'offline',
            isLive: false,
            lastSeen: Date.now(),
          },
        }),
      });
    } catch {}
  }

  return true;
}

async function fetchGlobalCloudBroadcast(force = false): Promise<StudioBroadcast | null> {
  const now = Date.now();
  if (!force && now - lastGlobalGetAt < 15000) {
    if (cachedGlobalBroadcast && (cachedGlobalBroadcast as any).lastSeen > now - 75000) {
      return cachedGlobalBroadcast;
    }
    return null;
  }

  lastGlobalGetAt = now;
  try {
    const res = await fetch(`https://api.restful-api.dev/objects/${GLOBAL_OBJECT_ID}`, {
      cache: 'no-store',
    });
    if (res.ok) {
      const json = await res.json();
      const data = json?.data;
      if (
        data &&
        typeof data.id === 'string' &&
        data.situation === 'live' &&
        data.lastSeen > Date.now() - 75000 &&
        (!data.accessMode || data.accessMode === 'public')
      ) {
        cachedGlobalBroadcast = data as StudioBroadcast;
        return cachedGlobalBroadcast;
      }
      cachedGlobalBroadcast = null;
    }
  } catch {}
  return null;
}

export async function getActiveStudioBroadcasts(): Promise<StudioBroadcast[]> {
  const broadcastsMap = new Map<string, StudioBroadcast>();

  // 1. Local server active public broadcasts
  try {
    const res = await fetch('/api/studio/active', { cache: 'no-store' });
    if (res.ok) {
      const json = await res.json();
      if (Array.isArray(json.broadcasts)) {
        for (const b of json.broadcasts) {
          if (b && b.id) broadcastsMap.set(b.id, b);
        }
      }
    }
  } catch {}

  // 2. Cloud discovery (only query externally when no local active broadcast exists)
  const cloud = broadcastsMap.size === 0 ? await fetchGlobalCloudBroadcast(false) : null;
  if (cloud && cloud.id) {
    const existing = broadcastsMap.get(cloud.id);
    broadcastsMap.set(cloud.id, {
      ...cloud,
      ...(existing || {}),
      hostPeerId: existing?.hostPeerId || cloud.hostPeerId,
      roomPeerId: existing?.roomPeerId || cloud.roomPeerId,
    });
  }

  return Array.from(broadcastsMap.values());
}

export async function getStudioBroadcast(
  id: string,
  options?: { force?: boolean } & StudioRequestAuth
): Promise<StudioBroadcast | null> {
  let localBroadcast: StudioBroadcast | null = null;
  let serverDeniedLocked = false;
  const isProtectedId = id.startsWith('evt_') || id.startsWith('studio_priv_');

  // 1. Local API
  try {
    const qs = new URLSearchParams({ id });
    if (options?.accessPass) qs.set('pass', options.accessPass);
    if (options?.viewerSessionId) qs.set('viewerId', options.viewerSessionId);
    const res = await fetch(`/api/studio/broadcast?${qs.toString()}`, {
      cache: 'no-store',
      headers: buildAuthHeaders(options),
    });
    if (res.status === 403) {
      serverDeniedLocked = true;
    } else if (res.ok) {
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const json = await res.json();
        if (json.locked) {
          serverDeniedLocked = true;
        } else if (json.broadcast) {
          localBroadcast = json.broadcast;
        }
      }
    }
  } catch {}

  if (serverDeniedLocked) {
    return null;
  }

  if (localBroadcast) {
    return localBroadcast;
  }

  if (isProtectedId) {
    return null;
  }

  // 2. Global Cloud Discovery (public streams only)
  const cloud = await fetchGlobalCloudBroadcast(Boolean(options?.force));
  if (cloud && (cloud.id === id || (id === 'studio_streamflix_live' && cloud.id?.startsWith('studio_')))) {
    return cloud;
  }

  // 3. Fallback in same browser localStorage (public streams only)
  if (typeof window !== 'undefined') {
    try {
      const stored = localStorage.getItem('streamflix_active_studio_broadcast');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (
          parsed &&
          parsed.situation === 'live' &&
          parsed.lastHeartbeat > Date.now() - 45000 &&
          (!parsed.accessMode || parsed.accessMode === 'public') &&
          (parsed.id === id || id === 'studio_streamflix_live')
        ) {
          return parsed;
        }
      }
    } catch {}
  }

  // 4. Deterministic fallback for public studio channel
  if (id === 'studio_streamflix_live' || (id.startsWith('studio_') && !id.startsWith('studio_priv_'))) {
    return {
      id,
      title:
        id === 'studio_streamflix_live'
          ? '🔴 Estudio StreamFLIX - Transmisión en Vivo'
          : 'Transmisión en Vivo desde el Estudio',
      streamer: 'Estudio StreamFLIX',
      category: 'Streaming',
      description: 'Transmisión comunitaria en vivo mediante WebRTC.',
      platform: 'WebRTC',
      isWebRTC: true,
      broadcastType: 'studio_webrtc',
      situation: 'live',
      isLive: true,
      roomPeerId: `sf_room_${id.replace(/[^a-zA-Z0-9_-]/g, '_')}`,
      thumbnailUrl: '/studio-streamflix-hero.jpg',
      tags: ['En Vivo', 'Estudio', 'WebRTC'],
      viewerCount: 1,
      isSyntheticFallback: true,
    };
  }

  return null;
}

// Same-origin WebRTC Signaling Client APIs
export async function sendViewerOffer(
  broadcastId: string,
  viewerId: string,
  offer: RTCSessionDescriptionInit,
  hostOrigin?: string,
  candidates?: RTCIceCandidateInit[],
  viewerPeerId?: string,
  auth?: StudioRequestAuth
): Promise<boolean> {
  const baseUrl = resolveSameOriginBase(hostOrigin);
  try {
    const res = await fetch(`${baseUrl}/api/webrtc/viewer-offer`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...buildAuthHeaders(auth),
      },
      body: JSON.stringify({
        broadcastId,
        viewerId,
        viewerPeerId,
        offer,
        candidates,
        accessPass: auth?.accessPass,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function pollViewerAnswer(
  broadcastId: string,
  viewerId: string,
  hostOrigin?: string,
  auth?: StudioRequestAuth
): Promise<RTCSessionDescriptionInit | null> {
  const baseUrl = resolveSameOriginBase(hostOrigin);
  try {
    const qs = new URLSearchParams({ broadcastId, viewerId });
    if (auth?.accessPass) qs.set('pass', auth.accessPass);
    const res = await fetch(`${baseUrl}/api/webrtc/viewer-poll?${qs.toString()}`, {
      cache: 'no-store',
      headers: buildAuthHeaders(auth),
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json.answer || null;
  } catch {
    return null;
  }
}

export async function pollBroadcasterOffers(
  broadcastId: string,
  auth?: StudioRequestAuth
): Promise<Array<{ viewerId: string; viewerPeerId?: string; offer: RTCSessionDescriptionInit }>> {
  try {
    const res = await fetch(
      `/api/webrtc/broadcaster-poll?broadcastId=${encodeURIComponent(broadcastId)}`,
      {
        cache: 'no-store',
        headers: buildAuthHeaders(auth),
      }
    );
    if (!res.ok) return [];
    const json = await res.json();
    return json.offers || [];
  } catch {
    return [];
  }
}

export async function sendHostAnswer(
  broadcastId: string,
  viewerId: string,
  answer: RTCSessionDescriptionInit,
  candidates?: RTCIceCandidateInit[],
  auth?: StudioRequestAuth
): Promise<boolean> {
  try {
    const res = await fetch('/api/webrtc/host-answer', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...buildAuthHeaders(auth),
      },
      body: JSON.stringify({ broadcastId, viewerId, answer, candidates }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function sendCandidate(
  broadcastId: string,
  viewerId: string,
  sender: 'host' | 'viewer',
  candidate: RTCIceCandidateInit,
  hostOrigin?: string,
  auth?: StudioRequestAuth
): Promise<boolean> {
  const baseUrl = sender === 'viewer' ? resolveSameOriginBase(hostOrigin) : '';
  try {
    const res = await fetch(`${baseUrl}/api/webrtc/candidate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...buildAuthHeaders(auth),
      },
      body: JSON.stringify({
        broadcastId,
        viewerId,
        sender,
        candidate,
        accessPass: auth?.accessPass,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function getCandidates(
  broadcastId: string,
  viewerId: string,
  recipient: 'host' | 'viewer',
  hostOrigin?: string,
  auth?: StudioRequestAuth
): Promise<RTCIceCandidateInit[]> {
  const baseUrl = recipient === 'viewer' ? resolveSameOriginBase(hostOrigin) : '';
  try {
    const qs = new URLSearchParams({ broadcastId, viewerId, recipient });
    if (auth?.accessPass) qs.set('pass', auth.accessPass);
    const res = await fetch(`${baseUrl}/api/webrtc/candidates?${qs.toString()}`, {
      cache: 'no-store',
      headers: buildAuthHeaders(auth),
    });
    if (!res.ok) return [];
    const json = await res.json();
    return json.candidates || [];
  } catch {
    return [];
  }
}

export async function disconnectViewer(
  broadcastId: string,
  viewerId: string,
  hostOrigin?: string,
  auth?: StudioRequestAuth
): Promise<void> {
  const baseUrl = resolveSameOriginBase(hostOrigin);
  try {
    await fetch(`${baseUrl}/api/webrtc/viewer-disconnect`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        broadcastId,
        viewerId,
        accessPass: auth?.accessPass,
      }),
    });
  } catch {}
}

// HTTPS Live Media Relay Client APIs
export async function pushRelayChunk(
  broadcastId: string,
  sessionId: string,
  seq: number,
  mimeType: string,
  chunk: Blob,
  isKeyframe = false,
  auth?: StudioRequestAuth,
  segmentId = 0
): Promise<{ ok: boolean; needsUniversalFallback?: boolean; forceUniversal?: boolean }> {
  try {
    const res = await fetch('/api/studio/relay/chunk', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/octet-stream',
        'X-Broadcast-Id': broadcastId,
        'X-Relay-Session': sessionId,
        'X-Relay-Seq': String(seq),
        'X-Relay-Mime': mimeType,
        'X-Relay-Keyframe': isKeyframe ? '1' : '0',
        'X-Relay-Segment': String(segmentId),
        ...buildAuthHeaders(auth),
      },
      body: chunk,
    });
    if (!res.ok) return { ok: false };
    return await res.json();
  } catch {
    return { ok: false };
  }
}

export async function pushRelayFrame(
  broadcastId: string,
  frameBlob: Blob,
  auth?: StudioRequestAuth
): Promise<boolean> {
  try {
    const res = await fetch('/api/studio/relay/frame', {
      method: 'POST',
      headers: {
        'Content-Type': 'image/jpeg',
        'X-Broadcast-Id': broadcastId,
        ...buildAuthHeaders(auth),
      },
      body: frameBlob,
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function pushRelayAudio(
  broadcastId: string,
  wavBlob: Blob,
  auth?: StudioRequestAuth
): Promise<boolean> {
  try {
    const res = await fetch('/api/studio/relay/audio', {
      method: 'POST',
      headers: {
        'Content-Type': 'audio/wav',
        'X-Broadcast-Id': broadcastId,
        ...buildAuthHeaders(auth),
      },
      body: wavBlob,
    });
    return res.ok;
  } catch {
    return false;
  }
}

export interface RelayChunksResponse {
  active: boolean;
  locked?: boolean;
  error?: string;
  forceUniversal?: boolean;
  reset?: boolean;
  sessionId?: string;
  mimeType?: string;
  latestSeq?: number;
  initB64?: string | null;
  chunks?: Array<{ seq: number; b64: string; initB64?: string }>;
  frameSeq?: number;
  frameB64?: string | null;
  audioSeq?: number;
  audioChunks?: Array<{ seq: number; b64: string }>;
}

export async function fetchRelayChunks(
  broadcastId: string,
  viewerId: string,
  session: string,
  after: number,
  mode: 'mse' | 'universal' = 'mse',
  audioAfter = -1,
  auth?: StudioRequestAuth,
  hostOrigin?: string
): Promise<RelayChunksResponse | null> {
  const tryFetch = async (baseUrl: string): Promise<RelayChunksResponse | null> => {
    try {
      const qs = new URLSearchParams({
        id: broadcastId,
        viewerId,
        session,
        after: String(after),
        audioAfter: String(audioAfter),
        mode,
      });
      if (auth?.accessPass) qs.set('pass', auth.accessPass);
      const res = await fetch(`${baseUrl}/api/studio/relay/chunks?${qs.toString()}`, {
        cache: 'no-store',
        headers: buildAuthHeaders(auth),
      });
      if (res.status === 403) {
        const json = await res.json().catch(() => ({}));
        return {
          active: false,
          locked: true,
          error: json?.error || 'ACCESS_REQUIRED',
        };
      }
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  };

  const localRes = await tryFetch('');
  if (localRes && (localRes.active || localRes.locked)) {
    return localRes;
  }
  const crossBase = resolveSameOriginBase(hostOrigin, true);
  if (crossBase) {
    const remoteRes = await tryFetch(crossBase);
    if (remoteRes) return remoteRes;
  }
  return localRes;
}
