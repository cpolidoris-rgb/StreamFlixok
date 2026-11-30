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
}

export interface StudioBroadcast extends Stream {
  lastHeartbeat?: number;
  hostOrigin?: string;
  hostPeerId?: string;
  roomPeerId?: string;
  isSyntheticFallback?: boolean;
}

const GLOBAL_OBJECT_ID = 'ff808181a09d98f701a144f5e148736f';

let lastGlobalPutAt = 0;
let lastGlobalGetAt = 0;
let cachedGlobalBroadcast: StudioBroadcast | null = null;
let lastKnownBroadcastPayload: Record<string, any> | null = null;

function resolveSameOriginBase(hostOrigin?: string): string {
  if (typeof window === 'undefined' || !hostOrigin) return '';
  try {
    return hostOrigin === window.location.origin ? '' : '';
  } catch {
    return '';
  }
}

export async function startStudioBroadcast(data: StudioBroadcastData): Promise<StudioBroadcast | null> {
  let result: StudioBroadcast | null = null;

  const cloudPayload = {
    ...data,
    situation: 'live',
    isLive: true,
    isWebRTC: true,
    broadcastType: 'studio_webrtc',
    platform: 'WebRTC',
    lastSeen: Date.now(),
  };
  lastKnownBroadcastPayload = cloudPayload;

  // 1. Local Express server
  try {
    const res = await fetch('/api/studio/start', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (res.ok) {
      const json = await res.json();
      result = json.broadcast || null;
    }
  } catch (e) {
    console.warn('Failed to start studio broadcast on local server:', e);
  }

  // 2. Global Cloud Discovery (bridges ais-dev <-> ais-pre across PCs)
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

  return result;
}

export async function sendStudioHeartbeat(
  broadcastId: string,
  meta?: Partial<StudioBroadcastData>
): Promise<number> {
  let serverViewers = 0;

  if (meta && lastKnownBroadcastPayload) {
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
      headers: { 'Content-Type': 'application/json' },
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
    }
  } catch {}

  // 2. Global Cloud Discovery (throttled to every 30s to preserve quota & avoid rate limit)
  const now = Date.now();
  if (now - lastGlobalPutAt >= 30000) {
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

  return serverViewers;
}

export async function stopStudioBroadcast(broadcastId: string): Promise<boolean> {
  lastKnownBroadcastPayload = null;
  cachedGlobalBroadcast = null;

  try {
    await fetch('/api/studio/stop', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ broadcastId }),
    });
  } catch {}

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

  return true;
}

async function fetchGlobalCloudBroadcast(force = false): Promise<StudioBroadcast | null> {
  const now = Date.now();
  if (!force && now - lastGlobalGetAt < 30000) {
    if (cachedGlobalBroadcast && (cachedGlobalBroadcast as any).lastSeen > now - 60000) {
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
      if (data && typeof data.id === 'string' && data.situation === 'live' && data.lastSeen > Date.now() - 45000) {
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

  // 1. Local server active broadcasts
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
  options?: { force?: boolean }
): Promise<StudioBroadcast | null> {
  let localBroadcast: StudioBroadcast | null = null;

  // 1. Local API
  try {
    const res = await fetch(`/api/studio/broadcast?id=${encodeURIComponent(id)}`, {
      cache: 'no-store',
    });
    if (res.ok) {
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const json = await res.json();
        if (json.broadcast) {
          localBroadcast = json.broadcast;
        }
      }
    }
  } catch {}

  // 2. Global Cloud Discovery (critical for ais-dev <-> ais-pre across PCs)
  const cloud = await fetchGlobalCloudBroadcast(Boolean(options?.force) || !localBroadcast);
  if (cloud && (cloud.id === id || (id.startsWith('studio_') && cloud.id?.startsWith('studio_')))) {
    if (localBroadcast) {
      return {
        ...cloud,
        ...localBroadcast,
        hostPeerId: localBroadcast.hostPeerId || cloud.hostPeerId,
        roomPeerId: localBroadcast.roomPeerId || cloud.roomPeerId,
      };
    }
    return cloud;
  }

  if (localBroadcast) {
    return localBroadcast;
  }

  // 3. Fallback in same browser localStorage
  if (typeof window !== 'undefined') {
    try {
      const stored = localStorage.getItem('streamflix_active_studio_broadcast');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (
          parsed &&
          parsed.situation === 'live' &&
          parsed.lastHeartbeat > Date.now() - 45000 &&
          (parsed.id === id || id.startsWith('studio_'))
        ) {
          return parsed;
        }
      }
    } catch {}
  }

  // 4. Deterministic fallback for studio channels (even before discovery finishes, PeerJS roomPeerId works!)
  if (id.startsWith('studio_')) {
    return {
      id,
      title: id === 'studio_streamflix_live' ? '🔴 Estudio StreamFLIX - Transmisión en Vivo' : 'Transmisión en Vivo desde el Estudio',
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

// Same-origin WebRTC Signaling Client APIs (never call blocked cross-origin preview URLs)
export async function sendViewerOffer(
  broadcastId: string,
  viewerId: string,
  offer: RTCSessionDescriptionInit,
  hostOrigin?: string,
  candidates?: RTCIceCandidateInit[],
  viewerPeerId?: string
): Promise<boolean> {
  const baseUrl = resolveSameOriginBase(hostOrigin);
  try {
    const res = await fetch(`${baseUrl}/api/webrtc/viewer-offer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ broadcastId, viewerId, viewerPeerId, offer, candidates }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function pollViewerAnswer(
  broadcastId: string,
  viewerId: string,
  hostOrigin?: string
): Promise<RTCSessionDescriptionInit | null> {
  const baseUrl = resolveSameOriginBase(hostOrigin);
  try {
    const res = await fetch(
      `${baseUrl}/api/webrtc/viewer-poll?broadcastId=${encodeURIComponent(broadcastId)}&viewerId=${encodeURIComponent(viewerId)}`,
      { cache: 'no-store' }
    );
    if (!res.ok) return null;
    const json = await res.json();
    return json.answer || null;
  } catch {
    return null;
  }
}

export async function pollBroadcasterOffers(
  broadcastId: string
): Promise<Array<{ viewerId: string; viewerPeerId?: string; offer: RTCSessionDescriptionInit }>> {
  try {
    const res = await fetch(
      `/api/webrtc/broadcaster-poll?broadcastId=${encodeURIComponent(broadcastId)}`,
      { cache: 'no-store' }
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
  candidates?: RTCIceCandidateInit[]
): Promise<boolean> {
  try {
    const res = await fetch('/api/webrtc/host-answer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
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
  hostOrigin?: string
): Promise<boolean> {
  const baseUrl = sender === 'viewer' ? resolveSameOriginBase(hostOrigin) : '';
  try {
    const res = await fetch(`${baseUrl}/api/webrtc/candidate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ broadcastId, viewerId, sender, candidate }),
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
  hostOrigin?: string
): Promise<RTCIceCandidateInit[]> {
  const baseUrl = recipient === 'viewer' ? resolveSameOriginBase(hostOrigin) : '';
  try {
    const res = await fetch(
      `${baseUrl}/api/webrtc/candidates?broadcastId=${encodeURIComponent(broadcastId)}&viewerId=${encodeURIComponent(viewerId)}&recipient=${recipient}`,
      { cache: 'no-store' }
    );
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
  hostOrigin?: string
): Promise<void> {
  const baseUrl = resolveSameOriginBase(hostOrigin);
  try {
    await fetch(`${baseUrl}/api/webrtc/viewer-disconnect`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ broadcastId, viewerId }),
    });
  } catch {}
}

// HTTPS Live Media Relay Client APIs (works on phones 4G/5G & behind strict firewalls)
export async function pushRelayChunk(
  broadcastId: string,
  sessionId: string,
  seq: number,
  mimeType: string,
  chunk: Blob,
  isKeyframe = false
): Promise<{ ok: boolean; needsUniversalFallback?: boolean }> {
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
      },
      body: chunk,
    });
    if (!res.ok) return { ok: false };
    return await res.json();
  } catch {
    return { ok: false };
  }
}

export async function pushRelayFrame(broadcastId: string, frameBlob: Blob): Promise<void> {
  try {
    await fetch('/api/studio/relay/frame', {
      method: 'POST',
      headers: {
        'Content-Type': 'image/jpeg',
        'X-Broadcast-Id': broadcastId,
      },
      body: frameBlob,
    });
  } catch {}
}

export async function pushRelayAudio(broadcastId: string, wavBlob: Blob): Promise<void> {
  try {
    await fetch('/api/studio/relay/audio', {
      method: 'POST',
      headers: {
        'Content-Type': 'audio/wav',
        'X-Broadcast-Id': broadcastId,
      },
      body: wavBlob,
    });
  } catch {}
}

export interface RelayChunksResponse {
  active: boolean;
  reset?: boolean;
  sessionId?: string;
  mimeType?: string;
  latestSeq?: number;
  initB64?: string | null;
  chunks?: Array<{ seq: number; b64: string }>;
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
  audioAfter = -1
): Promise<RelayChunksResponse | null> {
  try {
    const res = await fetch(
      `/api/studio/relay/chunks?id=${encodeURIComponent(broadcastId)}&viewerId=${encodeURIComponent(viewerId)}&session=${encodeURIComponent(session)}&after=${after}&audioAfter=${audioAfter}&mode=${mode}`,
      { cache: 'no-store' }
    );
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

