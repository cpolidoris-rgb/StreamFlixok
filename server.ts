import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface ChannelSource {
  uc?: string;
  handle?: string;
  altUc?: string;
  altHandle?: string;
  supportsChannelLiveEmbed?: boolean;
  officialWebUrl?: string;
}

const CHANNEL_SOURCES: Record<string, ChannelSource> = {
  // Streaming
  'luzu-tv': { uc: 'UCTHaNTsP7hsVgBxARZTuajw', handle: 'luzutv', supportsChannelLiveEmbed: true },
  'luzu_live': { uc: 'UCTHaNTsP7hsVgBxARZTuajw', handle: 'luzutv', supportsChannelLiveEmbed: true },
  'luzu': { uc: 'UCTHaNTsP7hsVgBxARZTuajw', handle: 'luzutv', supportsChannelLiveEmbed: true },
  'olga-envivo': { uc: 'UC7mJ2EDXFomeDIRFu5FtEbA', handle: 'olgaenvivo_', supportsChannelLiveEmbed: true },
  'olga_live': { uc: 'UC7mJ2EDXFomeDIRFu5FtEbA', handle: 'olgaenvivo_', supportsChannelLiveEmbed: true },
  'olga': { uc: 'UC7mJ2EDXFomeDIRFu5FtEbA', handle: 'olgaenvivo_', supportsChannelLiveEmbed: true },
  'blender-oficial': { uc: 'UC6pJGaMdx5Ter_8zYbLoRgA', handle: 'estoesblender' },
  'blender_live': { uc: 'UC6pJGaMdx5Ter_8zYbLoRgA', handle: 'estoesblender' },
  'blender': { uc: 'UC6pJGaMdx5Ter_8zYbLoRgA', handle: 'estoesblender' },
  'gelatina-canal': { uc: 'UCWSfXECGo1qK_H7SXRaUSMg', handle: 'somosgelatina' },
  'gelatina_live': { uc: 'UCWSfXECGo1qK_H7SXRaUSMg', handle: 'somosgelatina' },
  'gelatina': { uc: 'UCWSfXECGo1qK_H7SXRaUSMg', handle: 'somosgelatina' },
  'bondi-live': { uc: 'UCnZidingmuqNkaT9Wm64Xxg', supportsChannelLiveEmbed: true },
  'bondi_live': { uc: 'UCnZidingmuqNkaT9Wm64Xxg', supportsChannelLiveEmbed: true },
  'bondi': { uc: 'UCnZidingmuqNkaT9Wm64Xxg', supportsChannelLiveEmbed: true },
  'carajo_live': { uc: 'UC4mdhKZXjrKoq5aVG6juHEg', handle: 'CarajoStream' },
  'carajo': { uc: 'UC4mdhKZXjrKoq5aVG6juHEg', handle: 'CarajoStream' },
  'neura_live': { uc: 'UC-40U87JsevMIMn7PMw4jPw', handle: 'neuramedia' },
  'neura': { uc: 'UC-40U87JsevMIMn7PMw4jPw', handle: 'neuramedia' },
  'republicaz_live': { uc: 'UCmk9kjghfkM3k8I6jioDr3g', handle: 'republicaz' },
  'republicaz': { uc: 'UCmk9kjghfkM3k8I6jioDr3g', handle: 'republicaz' },
  'parenlamano_live': { uc: 'UCulzKEqyE73gXCUqTimbP4A', handle: 'parenlamano' },
  'luquitas-rodriguez': { uc: 'UCulzKEqyE73gXCUqTimbP4A', handle: 'parenlamano' },
  'parenlamano': { uc: 'UCulzKEqyE73gXCUqTimbP4A', handle: 'parenlamano' },
  'vorterix-oficial': { uc: 'UCvCTWHCbBC0b9UIeLeNs8ug', handle: 'VorterixOficial' },
  'vorterix_live': { uc: 'UCvCTWHCbBC0b9UIeLeNs8ug', handle: 'VorterixOficial' },
  'vorterix': { uc: 'UCvCTWHCbBC0b9UIeLeNs8ug', handle: 'VorterixOficial' },
  'urbanaplay_live': { uc: 'UCC1kfsMJko54AqxtcFECt-A', handle: 'UrbanaPlayFM', supportsChannelLiveEmbed: true },
  'urbana-play': { uc: 'UCC1kfsMJko54AqxtcFECt-A', handle: 'UrbanaPlayFM', supportsChannelLiveEmbed: true },
  'urbanaplay': { uc: 'UCC1kfsMJko54AqxtcFECt-A', handle: 'UrbanaPlayFM', supportsChannelLiveEmbed: true },
  'lacobra_live': { uc: 'UCCfPkh8osJPC2pPq283kKXg', handle: 'LaCobraaa' },
  'lacobra': { uc: 'UCCfPkh8osJPC2pPq283kKXg', handle: 'LaCobraaa' },

  // TV Noticias y Abierta
  'tn-noticias': { uc: 'UCj6PcyLvpnIRT_2W_mwa9Aw', handle: 'todonoticias', supportsChannelLiveEmbed: true },
  'tn_live': { uc: 'UCj6PcyLvpnIRT_2W_mwa9Aw', handle: 'todonoticias', supportsChannelLiveEmbed: true },
  'tn': { uc: 'UCj6PcyLvpnIRT_2W_mwa9Aw', handle: 'todonoticias', supportsChannelLiveEmbed: true },
  'c5n-vivo': { uc: 'UCFgk2Q2mVO1BklRQhSv6p0w', handle: 'c5n', supportsChannelLiveEmbed: true },
  'c5n_live': { uc: 'UCFgk2Q2mVO1BklRQhSv6p0w', handle: 'c5n', supportsChannelLiveEmbed: true },
  'c5n': { uc: 'UCFgk2Q2mVO1BklRQhSv6p0w', handle: 'c5n', supportsChannelLiveEmbed: true },
  'lanacion-mas': { uc: 'UCba3hpU7EFBSk817y9qZkiA', handle: 'lanacion', supportsChannelLiveEmbed: true },
  'ln_live': { uc: 'UCba3hpU7EFBSk817y9qZkiA', handle: 'lanacion', supportsChannelLiveEmbed: true },
  'ln': { uc: 'UCba3hpU7EFBSk817y9qZkiA', handle: 'lanacion', supportsChannelLiveEmbed: true },
  'cronica-tv': { uc: 'UCT7KFGv6s2a-rh2Jq8ZdM1g', handle: 'cronicatv', supportsChannelLiveEmbed: true },
  'cronica_live': { uc: 'UCT7KFGv6s2a-rh2Jq8ZdM1g', handle: 'cronicatv', supportsChannelLiveEmbed: true },
  'cronica': { uc: 'UCT7KFGv6s2a-rh2Jq8ZdM1g', handle: 'cronicatv', supportsChannelLiveEmbed: true },
  'telefe-canal': { uc: 'UChxGASjdNEYHhVKpl667Huw', handle: 'telefenoticias', altUc: 'UCHc3el42hXKKhjs_1vzWk9A', altHandle: 'telefe' },
  'telefe_live': { uc: 'UChxGASjdNEYHhVKpl667Huw', handle: 'telefenoticias', altUc: 'UCHc3el42hXKKhjs_1vzWk9A', altHandle: 'telefe' },
  'telefe': { uc: 'UChxGASjdNEYHhVKpl667Huw', handle: 'telefenoticias', altUc: 'UCHc3el42hXKKhjs_1vzWk9A', altHandle: 'telefe' },
  'eltrece-canal': { uc: 'UC0DM_mHV2u6dj8ig51GkQwg', handle: 'eltrece' },
  'eltrece_live': { uc: 'UC0DM_mHV2u6dj8ig51GkQwg', handle: 'eltrece' },
  'eltrece': { uc: 'UC0DM_mHV2u6dj8ig51GkQwg', handle: 'eltrece' },
  'tv-publica': { uc: 'UCs231K71Bnu5295_x0MB5Pg', supportsChannelLiveEmbed: true },
  'tvpublica_live': { uc: 'UCs231K71Bnu5295_x0MB5Pg', supportsChannelLiveEmbed: true },
  'tvpublica': { uc: 'UCs231K71Bnu5295_x0MB5Pg', supportsChannelLiveEmbed: true },
  'tyc-sports': { uc: 'UC72ZaBKI-Bo5fjmWEYonhJw', handle: 'tycsports' },
  'tycsports_live': { uc: 'UC72ZaBKI-Bo5fjmWEYonhJw', handle: 'tycsports' },
  'tycsports': { uc: 'UC72ZaBKI-Bo5fjmWEYonhJw', handle: 'tycsports' },
  'espn-argentina': { uc: 'UCFmMw7yTuLTCuMhpZD5dVsg', handle: 'espnfans' },
  'espn_live': { uc: 'UCFmMw7yTuLTCuMhpZD5dVsg', handle: 'espnfans' },
  'espn': { uc: 'UCFmMw7yTuLTCuMhpZD5dVsg', handle: 'espnfans' },
  'dsports_live': { uc: 'UCsQkem-z6-0uHu5-9JBHmrQ', altUc: 'UCWSsHdxrwVLlOSdPJ44y9sw', handle: 'DSportsRadio' },
  'dsports': { uc: 'UCsQkem-z6-0uHu5-9JBHmrQ', altUc: 'UCWSsHdxrwVLlOSdPJ44y9sw', handle: 'DSportsRadio' },
  'a24_live': { uc: 'UCR9120YBAqMfntqgRTKmkjQ', handle: 'A24com', supportsChannelLiveEmbed: true },
  'a24': { uc: 'UCR9120YBAqMfntqgRTKmkjQ', handle: 'A24com', supportsChannelLiveEmbed: true },
  'c26_live': { uc: 'UCrpMfcQNog595v5gAS-oUsQ', handle: 'canal26', officialWebUrl: 'https://www.canal26.com/vivo' },
  'c26': { uc: 'UCrpMfcQNog595v5gAS-oUsQ', handle: 'canal26', officialWebUrl: 'https://www.canal26.com/vivo' },
  'america_live': { uc: 'UC6NVDkuzY2exMOVFw4i9oHw', altUc: 'UCHAgps_pNYnQHkB9FGCSozQ', handle: 'americatvoficial', supportsChannelLiveEmbed: true },
  'america': { uc: 'UC6NVDkuzY2exMOVFw4i9oHw', altUc: 'UCHAgps_pNYnQHkB9FGCSozQ', handle: 'americatvoficial', supportsChannelLiveEmbed: true },
  'elnueve_live': { uc: 'UCUT4NmGqjrVpKf2JyiS_bbA', supportsChannelLiveEmbed: true },
  'elnueve': { uc: 'UCUT4NmGqjrVpKf2JyiS_bbA', supportsChannelLiveEmbed: true },
  'ip_live': { uc: 'UC1bBjOZieJWHbsFA0LwjjJA', supportsChannelLiveEmbed: true },
  'net_live': { uc: 'UC8aY1r3sNj1nujEisGkxtyA', supportsChannelLiveEmbed: true },
  'canal_e_live': { handle: 'perfilcom' },

  // Radios
  'mitre_live': { uc: 'UCYvINPByAdCcpA0sWrF3I_w', supportsChannelLiveEmbed: true },
  'mitre': { uc: 'UCYvINPByAdCcpA0sWrF3I_w', supportsChannelLiveEmbed: true },
  'la100_live': { uc: 'UC2zO2jZCDplwm8SVsXUcxCQ', handle: 'la100', supportsChannelLiveEmbed: true },
  'la100': { uc: 'UC2zO2jZCDplwm8SVsXUcxCQ', handle: 'la100', supportsChannelLiveEmbed: true },
  'rockandpop_live': { uc: 'UCAlQ5f7mhnkfM6jjXeJDw7g', handle: 'fmrockandpop959', supportsChannelLiveEmbed: true },
  'radioconvos_live': { uc: 'UCxDteokWBemJvLI_I0VUGdA', handle: 'radioconvos89.9' },
  'aspen_live': { uc: 'UCZmaKuxK0meHza661IEiYgQ', handle: 'fmaspen1023' },
  'continental_live': { handle: 'radiocontinental590' },
  'cadena3_live': { handle: 'cadena3' },
  'popradio_live': { handle: 'popradio1015' },
  'vale_live': { handle: 'vale975' },
  'mega_live': { handle: 'mega983' },
};

const STALE_BROKEN_CHANNEL_IDS = new Set([
  'UCe5j3mN_D7f0xWvUqE0aM6g',
  'UC_m4X7L8e9Wb6v7_J2LpA5w',
  'UCj6PcyLvpnIRT_2W_EGly9g',
  'UCpW5FzX9_jE6pZ2k8M1qQ9w',
  'UCtG1Jp_yH4_2x8k3d1l5p9A',
  'UCr8t0_p8q4y1k9s6w3m2b1A',
  'UC2bS9n4t0_2b7q1w8m9x4vA',
  'UCp2m4b8r6s9k0w1y3x4z5qA',
  'UC_mC-UasLg_L_oIe6S_DymA',
  'UCbfWreid8D5W9bghP6_7bZg',
  'UCuS0V88R_nSre3O644V6-hA',
  'UC2bS9n4t0_2b7q1wespn',
  'UC93fR_H_K_TOn74f4S7hXzw',
  'UCparenlamano_oficial',
  '40U87JsevMIMn7PMw4jPw',
  '6LFBP_Zw6870wkuG324Ww',
]);

const KNOWN_OFFLINE_OR_RECOMMENDED = new Set([
  'rOIRZ09pHP4',
  'HRN2mAWwxs0',
  'otDdIZyd_5M',
  'x6VVeWPy8C8',
  'Ucxe455nYm8',
  'h7JuK7VPU1M',
  'e31cRMBZprg',
  'C1DhpJ07ZuE',
  'NP5jNOnGiMU',
  'Hc0Ocwn9nxM',
  '34cc1txjhZg',
]);

const YT_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
  'Accept-Language': 'en-US,en;q=0.9,es;q=0.8',
};

function extractJsonObject(html: string, marker: string): any {
  const idx = html.indexOf(marker);
  if (idx === -1) return null;
  const start = html.indexOf('{', idx + marker.length);
  if (start === -1) return null;
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let i = start; i < html.length; i++) {
    const ch = html[i];
    if (inStr) {
      if (esc) esc = false;
      else if (ch === '\\') esc = true;
      else if (ch === '"') inStr = false;
    } else {
      if (ch === '"') inStr = true;
      else if (ch === '{') depth++;
      else if (ch === '}') {
        depth--;
        if (depth === 0) {
          try {
            return JSON.parse(html.slice(start, i + 1));
          } catch {
            return null;
          }
        }
      }
    }
  }
  return null;
}

function sanitizeChannelInput(rawChannelId?: string | null, rawStreamUrl?: string | null, rawHandle?: string | null): ChannelSource {
  const out: ChannelSource = {};
  if (rawHandle) {
    out.handle = rawHandle.replace(/^@/, '').trim();
  }
  if (rawChannelId) {
    const trimmed = rawChannelId.trim();
    if (!STALE_BROKEN_CHANNEL_IDS.has(trimmed)) {
      if (trimmed.includes('@')) {
        const m = trimmed.match(/@([a-zA-Z0-9_.-]+)/);
        if (m && !out.handle) out.handle = m[1];
      } else if (/^UC[a-zA-Z0-9_-]{20,26}$/.test(trimmed)) {
        out.uc = trimmed;
      }
    }
  }
  if (rawStreamUrl) {
    if (!out.handle) {
      const m = rawStreamUrl.match(/@([a-zA-Z0-9_.-]+)/);
      if (m) out.handle = m[1];
    }
    if (!out.uc) {
      const mUc = rawStreamUrl.match(/\/channel\/(UC[a-zA-Z0-9_-]{20,26})/);
      if (mUc) out.uc = mUc[1];
    }
  }
  return out;
}

interface StreamCandidate {
  videoId: string;
  title?: string;
}

interface StreamsTabResult {
  reachable: boolean;
  liveCandidates: StreamCandidate[];
  latestCandidate: StreamCandidate | null;
  detectedUc: string | null;
}

async function probeYoutubeStreamsTab(targetUrl: string): Promise<StreamsTabResult> {
  try {
    const res = await fetch(targetUrl, {
      headers: YT_HEADERS,
      redirect: 'follow',
      signal: AbortSignal.timeout(4500),
    });
    if (!res.ok) {
      return { reachable: false, liveCandidates: [], latestCandidate: null, detectedUc: null };
    }
    const html = await res.text();
    const detectedUc = html.match(/"externalId":"(UC[a-zA-Z0-9_-]{22})"/)?.[1] || null;
    const data = extractJsonObject(html, 'ytInitialData = ');
    if (!data) {
      return { reachable: true, liveCandidates: [], latestCandidate: null, detectedUc };
    }

    const tabs = data?.contents?.twoColumnBrowseResultsRenderer?.tabs || [];
    const selectedTab = tabs.find((t: any) => t.tabRenderer?.selected)?.tabRenderer;
    const items = selectedTab?.content?.richGridRenderer?.contents || [];

    const liveCandidates: StreamCandidate[] = [];
    let latestCandidate: StreamCandidate | null = null;

    for (const item of items) {
      const lockup = item?.richItemRenderer?.content?.lockupViewModel;
      const vr = item?.richItemRenderer?.content?.videoRenderer;

      if (lockup) {
        const str = JSON.stringify(lockup);
        const vid =
          lockup.contentId ||
          str.match(/"animationActivationTargetId":"([a-zA-Z0-9_-]{11})"/)?.[1] ||
          null;
        if (!vid || vid.length !== 11 || KNOWN_OFFLINE_OR_RECOMMENDED.has(vid)) continue;
        const title = lockup.metadata?.lockupMetadataViewModel?.title?.content || undefined;
        const isLive =
          str.includes('THUMBNAIL_OVERLAY_BADGE_STYLE_LIVE') ||
          str.includes('"imageName":"LIVE"');
        const isUpcoming = str.includes('"text":"Upcoming"') || str.includes('"text":"Próximamente"');

        if (isLive && !isUpcoming) {
          liveCandidates.push({ videoId: vid, title });
        } else if (!isUpcoming && !latestCandidate) {
          latestCandidate = { videoId: vid, title };
        }
      } else if (vr) {
        const vid = vr.videoId;
        if (!vid || vid.length !== 11 || KNOWN_OFFLINE_OR_RECOMMENDED.has(vid)) continue;
        const str = JSON.stringify(vr);
        const title = vr.title?.runs?.map((r: any) => r.text).join('') || undefined;
        const isLive =
          str.includes('"style":"LIVE"') ||
          str.includes('BADGE_STYLE_TYPE_LIVE_NOW') ||
          str.includes('THUMBNAIL_OVERLAY_BADGE_STYLE_LIVE');
        const isUpcoming = Boolean(vr.upcomingEventData);

        if (isLive && !isUpcoming) {
          liveCandidates.push({ videoId: vid, title });
        } else if (!isUpcoming && !latestCandidate) {
          latestCandidate = { videoId: vid, title };
        }
      }
    }

    return { reachable: true, liveCandidates, latestCandidate, detectedUc };
  } catch {
    return { reachable: false, liveCandidates: [], latestCandidate: null, detectedUc: null };
  }
}

async function probeYoutubeChannelLiveEmbed(uc: string): Promise<{ reachable: boolean; isLive: boolean; videoId: string | null; status: string }> {
  try {
    const res = await fetch(`https://www.youtube.com/embed/live_stream?channel=${uc}`, {
      headers: {
        ...YT_HEADERS,
        Referer: 'https://aistudio.google.com/',
      },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) {
      return { reachable: false, isLive: false, videoId: null, status: 'HTTP_' + res.status };
    }
    const html = await res.text();
    const vidMatch = html.match(/"video_id":"([a-zA-Z0-9_-]{11})"/);
    const videoId = vidMatch?.[1] || null;
    const statusMatch = html.match(/previewPlayabilityStatus\\?":\s*\{[^}]*status\\?":\\?"([^"\\]+)/);
    const status = statusMatch?.[1] || '';
    if (
      videoId &&
      videoId !== 'live_stream' &&
      !KNOWN_OFFLINE_OR_RECOMMENDED.has(videoId) &&
      status === 'OK'
    ) {
      return { reachable: true, isLive: true, videoId, status };
    }
    return { reachable: true, isLive: false, videoId: null, status };
  } catch {
    return { reachable: false, isLive: false, videoId: null, status: 'TIMEOUT' };
  }
}

async function checkYoutubeEmbedPlayable(videoId: string): Promise<{ playable: boolean; status: string; offlineSlate: boolean }> {
  try {
    const res = await fetch(`https://www.youtube.com/embed/${videoId}`, {
      headers: {
        ...YT_HEADERS,
        Referer: 'https://aistudio.google.com/',
      },
      signal: AbortSignal.timeout(3500),
    });
    if (!res.ok) return { playable: false, status: 'HTTP_' + res.status, offlineSlate: false };
    const html = await res.text();
    const statusMatch = html.match(/previewPlayabilityStatus\\?":\s*\{[^}]*status\\?":\\?"([^"\\]+)/);
    const status = statusMatch?.[1] || '';
    const offlineSlate = html.includes('offlineSlate');
    if (
      status === 'UNPLAYABLE' ||
      status === 'LIVE_STREAM_OFFLINE' ||
      status === 'LOGIN_REQUIRED' ||
      status === 'ERROR' ||
      offlineSlate
    ) {
      return { playable: false, status: status || 'UNPLAYABLE', offlineSlate };
    }
    return { playable: status === 'OK' || status === '', status: status || 'OK', offlineSlate: false };
  } catch {
    return { playable: true, status: 'TIMEOUT', offlineSlate: false };
  }
}

async function probeOfficialWebsiteEmbed(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, {
      headers: YT_HEADERS,
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return null;
    const html = await res.text();
    const m = html.match(/youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/);
    return m?.[1] || null;
  } catch {
    return null;
  }
}

interface CacheEntry {
  data: any;
  expiry: number;
}

const liveCache = new Map<string, CacheEntry>();
const inFlightResolutions = new Map<string, Promise<any>>();
const lastKnownGoodLiveCache = new Map<string, { videoId: string; channelId?: string | null; title?: string | null; ts: number }>();

interface ServerStudioBroadcast {
  id: string;
  title: string;
  streamer: string;
  category: string;
  description: string;
  thumbnailUrl: string;
  hostPeerId?: string;
  roomPeerId?: string;
  platform: 'WebRTC';
  isWebRTC: true;
  broadcastType: 'studio_webrtc';
  isLive: true;
  situation: 'live';
  status: 'published';
  featured: boolean;
  viewerCount: number;
  startedAt: number;
  lastHeartbeat: number;
}

interface ServerViewerSession {
  viewerId: string;
  viewerPeerId?: string;
  peerCallNotified?: boolean;
  viewerOffer?: any;
  hostAnswer?: any;
  hostCandidates: any[];
  viewerCandidates: any[];
  connectedAt: number;
  lastSeen: number;
}

interface RelayChunk {
  seq: number;
  data: Buffer;
  ts: number;
  hasCluster?: boolean;
  clusterOffset?: number;
  startsWithEbml?: boolean;
  isKeyframeReset?: boolean;
}

interface RelayAudioChunk {
  seq: number;
  data: Buffer;
  ts: number;
}

interface RelayStreamState {
  sessionId: string;
  mimeType: string;
  initHeader: Buffer | null;
  chunks: RelayChunk[];
  latestSeq: number;
  updatedAt: number;
  relayViewers: Map<string, number>;
  universalRequestedUntil: number;
  latestFrame: { seq: number; data: Buffer; ts: number } | null;
  frameSeq: number;
  audioChunks: RelayAudioChunk[];
  audioSeq: number;
}

const studioBroadcasts = new Map<string, ServerStudioBroadcast>();
const studioViewerSessions = new Map<string, Map<string, ServerViewerSession>>();
const studioRelayStreams = new Map<string, RelayStreamState>();

function findWebmClusterOffset(buf: Buffer, startFrom = 0): number {
  for (let i = startFrom; i <= buf.length - 4; i++) {
    if (buf[i] === 0x1f && buf[i + 1] === 0x43 && buf[i + 2] === 0xb6 && buf[i + 3] === 0x75) {
      return i;
    }
  }
  return -1;
}

function splitWebmInitHeader(buf: Buffer): { initHeader: Buffer; mediaPart: Buffer | null } {
  const clusterIdx = findWebmClusterOffset(buf, 4);
  if (clusterIdx !== -1) {
    return {
      initHeader: buf.subarray(0, clusterIdx),
      mediaPart: buf.subarray(clusterIdx),
    };
  }
  return { initHeader: buf, mediaPart: null };
}

async function resolveChannelLive(
  channelKey: string,
  catalogSource: ChannelSource,
  inputSource: ChannelSource
) {
  const targetUc = catalogSource.uc || inputSource.uc;
  const targetHandle = catalogSource.handle || inputSource.handle;
  const supportsChannelLiveEmbed = Boolean(catalogSource.supportsChannelLiveEmbed);
  const cacheKey = targetUc || targetHandle || channelKey;

  const streamUrls: string[] = [];
  if (targetUc) streamUrls.push(`https://www.youtube.com/channel/${targetUc}/streams`);
  else if (targetHandle) streamUrls.push(`https://www.youtube.com/@${targetHandle}/streams`);
  if (catalogSource.altUc) streamUrls.push(`https://www.youtube.com/channel/${catalogSource.altUc}/streams`);

  // Run all probes in parallel for fast resolution (~300-600ms)
  const [streamsResults, embedLiveResult, webEmbedId] = await Promise.all([
    Promise.all(streamUrls.map((u) => probeYoutubeStreamsTab(u))),
    targetUc ? probeYoutubeChannelLiveEmbed(targetUc) : Promise.resolve(null),
    catalogSource.officialWebUrl ? probeOfficialWebsiteEmbed(catalogSource.officialWebUrl) : Promise.resolve(null),
  ]);

  let anyReachable = Boolean(embedLiveResult?.reachable);
  const allLiveCandidates: StreamCandidate[] = [];
  let latestCandidate: StreamCandidate | null = null;
  let detectedUc = targetUc || null;

  for (const sr of streamsResults) {
    if (sr.reachable) anyReachable = true;
    if (!detectedUc && sr.detectedUc) detectedUc = sr.detectedUc;
    for (const c of sr.liveCandidates) {
      if (!allLiveCandidates.some((x) => x.videoId === c.videoId)) {
        allLiveCandidates.push(c);
      }
    }
    if (!latestCandidate && sr.latestCandidate) {
      latestCandidate = sr.latestCandidate;
    }
  }

  // If official website provides an unlisted 24/7 YouTube embed (e.g., Canal 26)
  if (webEmbedId && !allLiveCandidates.some((c) => c.videoId === webEmbedId)) {
    allLiveCandidates.push({ videoId: webEmbedId });
  }

  // Check if embed/live_stream directly found an embeddable live video
  if (embedLiveResult?.isLive && embedLiveResult.videoId) {
    const matchingCandidate = allLiveCandidates.find((c) => c.videoId === embedLiveResult.videoId);
    const result = {
      isLive: true,
      videoId: embedLiveResult.videoId,
      lastVideoId: embedLiveResult.videoId,
      channelId: detectedUc,
      handle: targetHandle || null,
      title: matchingCandidate?.title || null,
      embedBlocked: false,
      supportsChannelLiveEmbed: true,
      checkedAt: Date.now(),
    };
    lastKnownGoodLiveCache.set(cacheKey, {
      videoId: result.videoId,
      channelId: result.channelId,
      title: result.title,
      ts: Date.now(),
    });
    liveCache.set(cacheKey, { data: result, expiry: Date.now() + 25000 });
    return result;
  }

  // Verify candidates from /streams (or website) for iframe embed playability
  if (allLiveCandidates.length > 0) {
    const embedChecks = await Promise.all(
      allLiveCandidates.slice(0, 4).map(async (cand) => ({
        cand,
        check: await checkYoutubeEmbedPlayable(cand.videoId),
      }))
    );

    const playable = embedChecks.find((x) => x.check.playable);
    if (playable) {
      const result = {
        isLive: true,
        videoId: playable.cand.videoId,
        lastVideoId: playable.cand.videoId,
        channelId: detectedUc,
        handle: targetHandle || null,
        title: playable.cand.title || null,
        embedBlocked: false,
        supportsChannelLiveEmbed,
        checkedAt: Date.now(),
      };
      lastKnownGoodLiveCache.set(cacheKey, {
        videoId: result.videoId,
        channelId: result.channelId,
        title: result.title,
        ts: Date.now(),
      });
      liveCache.set(cacheKey, { data: result, expiry: Date.now() + 25000 });
      return result;
    }

    // Channel IS live on YouTube, but owner disabled embedding (e.g., Telefe)
    const unplayableBlocked = embedChecks.find((x) => x.check.status === 'UNPLAYABLE');
    if (unplayableBlocked) {
      const blockedResult = {
        isLive: true,
        videoId: unplayableBlocked.cand.videoId,
        lastVideoId: unplayableBlocked.cand.videoId,
        channelId: detectedUc,
        handle: targetHandle || null,
        title: unplayableBlocked.cand.title || null,
        embedBlocked: true,
        supportsChannelLiveEmbed: false,
        checkedAt: Date.now(),
      };
      liveCache.set(cacheKey, { data: blockedResult, expiry: Date.now() + 25000 });
      return blockedResult;
    }
  }

  // Only preserve last known good stream if YouTube was completely unreachable (transient network failure)
  const lastGood = lastKnownGoodLiveCache.get(cacheKey);
  if (!anyReachable && lastGood && Date.now() - lastGood.ts < 3 * 60 * 1000) {
    const resilientResult = {
      isLive: true,
      videoId: lastGood.videoId,
      lastVideoId: lastGood.videoId,
      channelId: lastGood.channelId || detectedUc,
      handle: targetHandle || null,
      title: lastGood.title || null,
      embedBlocked: false,
      supportsChannelLiveEmbed,
      staleFallback: true,
      checkedAt: Date.now(),
    };
    liveCache.set(cacheKey, { data: resilientResult, expiry: Date.now() + 15000 });
    return resilientResult;
  }

  // Channel is genuinely off-air right now
  const offlineResult = {
    isLive: false,
    uncertain: !anyReachable,
    videoId: null,
    latestVideoId: latestCandidate?.videoId || null,
    latestTitle: latestCandidate?.title || null,
    channelId: detectedUc,
    handle: targetHandle || null,
    embedBlocked: false,
    supportsChannelLiveEmbed,
    checkedAt: Date.now(),
  };
  liveCache.set(cacheKey, { data: offlineResult, expiry: Date.now() + 15000 });
  return offlineResult;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader(
      'Access-Control-Allow-Headers',
      'Content-Type, Authorization, x-broadcast-id, x-relay-session, x-relay-seq, x-relay-mime, x-relay-keyframe'
    );
    if (req.method === 'OPTIONS') {
      res.status(200).end();
      return;
    }
    next();
  });

  app.get('/api/live-stream', async (req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-store');
    try {
      const channelKey = String(req.query.channel || '').toLowerCase().trim();
      const rawChannelId = typeof req.query.channelId === 'string' ? req.query.channelId : null;
      const rawStreamUrl = typeof req.query.streamUrl === 'string' ? req.query.streamUrl : null;
      const rawHandle = typeof req.query.handle === 'string' ? req.query.handle : null;
      const forceRefresh = req.query.fresh === '1';

      const catalogSource =
        CHANNEL_SOURCES[channelKey] ||
        CHANNEL_SOURCES[channelKey.replace(/-/g, '_')] ||
        CHANNEL_SOURCES[channelKey.replace(/_/g, '-')] ||
        {};

      const inputSource = sanitizeChannelInput(rawChannelId, rawStreamUrl, rawHandle);
      const targetUc = catalogSource.uc || inputSource.uc;
      const targetHandle = catalogSource.handle || inputSource.handle;
      const cacheKey = targetUc || targetHandle || channelKey;

      if (!targetUc && !targetHandle) {
        res.json({ isLive: false, videoId: null, handle: null, checkedAt: Date.now() });
        return;
      }

      if (!forceRefresh) {
        const cached = liveCache.get(cacheKey);
        if (cached && cached.expiry > Date.now()) {
          res.json(cached.data);
          return;
        }
        const existing = inFlightResolutions.get(cacheKey);
        if (existing) {
          const result = await existing;
          res.json(result);
          return;
        }
      }

      const promise = resolveChannelLive(channelKey, catalogSource, inputSource).finally(() => {
        inFlightResolutions.delete(cacheKey);
      });
      inFlightResolutions.set(cacheKey, promise);
      const result = await promise;
      res.json(result);
    } catch (err: any) {
      res.json({ isLive: false, videoId: null, error: err?.message || 'Resolver error' });
    }
  });

  app.get('/api/viewer-count', (_req, res) => {
    res.json({ status: 'live', viewerCount: null });
  });

  // Studio & WebRTC signaling routes
  app.post('/api/studio/start', (req, res) => {
    const body = req.body || {};
    const id = typeof body.id === 'string' && body.id.trim() ? body.id.trim() : 'studio_' + Date.now();
    const broadcast: ServerStudioBroadcast = {
      id,
      title: typeof body.title === 'string' && body.title.trim() ? body.title.trim() : 'Transmisión en Vivo desde el Estudio',
      streamer: typeof body.streamer === 'string' && body.streamer.trim() ? body.streamer.trim() : 'Conductor StreamFLIX',
      category: typeof body.category === 'string' && body.category.trim() ? body.category.trim() : 'Streaming',
      description: typeof body.description === 'string' ? body.description : '',
      thumbnailUrl: typeof body.thumbnailUrl === 'string' && body.thumbnailUrl ? body.thumbnailUrl : '/studio-streamflix-hero.jpg',
      hostPeerId: typeof body.hostPeerId === 'string' ? body.hostPeerId : undefined,
      roomPeerId: typeof body.roomPeerId === 'string' ? body.roomPeerId : undefined,
      platform: 'WebRTC',
      isWebRTC: true,
      broadcastType: 'studio_webrtc',
      isLive: true,
      situation: 'live',
      status: 'published',
      featured: true,
      viewerCount: 1,
      startedAt: Date.now(),
      lastHeartbeat: Date.now(),
    };
    studioBroadcasts.set(id, broadcast);
    studioViewerSessions.set(id, new Map());
    res.json({ success: true, broadcast });
  });

  app.post('/api/studio/heartbeat', (req, res) => {
    const body = req.body || {};
    const broadcastId = typeof body.broadcastId === 'string' ? body.broadcastId : '';
    const b = studioBroadcasts.get(broadcastId);
    const now = Date.now();
    if (b) {
      b.lastHeartbeat = now;
      if (typeof body.hostPeerId === 'string' && body.hostPeerId) b.hostPeerId = body.hostPeerId;
      if (typeof body.roomPeerId === 'string' && body.roomPeerId) b.roomPeerId = body.roomPeerId;
      if (typeof body.title === 'string' && body.title.trim()) b.title = body.title.trim();
      if (typeof body.streamer === 'string' && body.streamer.trim()) b.streamer = body.streamer.trim();
      if (typeof body.category === 'string' && body.category.trim()) b.category = body.category.trim();
    }
    const sessions = studioViewerSessions.get(broadcastId);
    if (sessions) {
      for (const [vId, s] of sessions.entries()) {
        if (now - s.lastSeen > 45000) {
          sessions.delete(vId);
        }
      }
    }
    const relay = studioRelayStreams.get(broadcastId);
    if (relay) {
      for (const [rvId, ts] of relay.relayViewers.entries()) {
        if (now - ts > 15000) {
          relay.relayViewers.delete(rvId);
        }
      }
    }
    const viewers = (sessions?.size || 0) + (relay?.relayViewers.size || 0);
    if (b) b.viewerCount = Math.max(1, viewers);
    res.json({
      success: true,
      viewersCount: viewers,
      needsUniversalFallback: Boolean(relay && now < relay.universalRequestedUntil),
    });
  });

  app.post('/api/studio/stop', (req, res) => {
    const body = req.body || {};
    const broadcastId = typeof body.broadcastId === 'string' ? body.broadcastId : '';
    if (broadcastId) {
      studioBroadcasts.delete(broadcastId);
      studioViewerSessions.delete(broadcastId);
      studioRelayStreams.delete(broadcastId);
    }
    res.json({ success: true });
  });

  app.get('/api/studio/active', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const now = Date.now();
    for (const [id, b] of studioBroadcasts.entries()) {
      if (now - b.lastHeartbeat > 35000) {
        studioBroadcasts.delete(id);
        studioViewerSessions.delete(id);
        studioRelayStreams.delete(id);
      }
    }
    res.json({ broadcasts: Array.from(studioBroadcasts.values()) });
  });

  const handleStudioBroadcastGet = (req: express.Request, res: express.Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const id = String(req.query.id || '');
    const b = studioBroadcasts.get(id);
    if (b && Date.now() - b.lastHeartbeat > 35000) {
      studioBroadcasts.delete(id);
      studioViewerSessions.delete(id);
      studioRelayStreams.delete(id);
      res.json({ broadcast: null });
      return;
    }
    res.json({ broadcast: b || null });
  };
  app.get('/api/studio/stream', handleStudioBroadcastGet);
  app.get('/api/studio/broadcast', handleStudioBroadcastGet);

  // HTTP Live Media Relay (works on 4G/5G phones & firewalled networks when UDP P2P is blocked)
  app.post(
    '/api/studio/relay/chunk',
    express.raw({ type: 'application/octet-stream', limit: '3mb' }),
    (req, res) => {
      const broadcastId = String(req.headers['x-broadcast-id'] || '').trim();
      const sessionId = String(req.headers['x-relay-session'] || '').trim();
      const seq = Number(req.headers['x-relay-seq'] || '0');
      const mimeType = String(req.headers['x-relay-mime'] || 'video/webm;codecs=vp8,opus');
      const isKeyframeReset = String(req.headers['x-relay-keyframe'] || '') === '1';
      const buf = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);

      if (!broadcastId || !sessionId || !Number.isFinite(seq) || buf.length === 0) {
        res.status(400).json({ ok: false });
        return;
      }

      const now = Date.now();
      let state = studioRelayStreams.get(broadcastId);
      if (!state || state.sessionId !== sessionId) {
        state = {
          sessionId,
          mimeType,
          initHeader: null,
          chunks: [],
          latestSeq: -1,
          updatedAt: now,
          relayViewers: state?.relayViewers || new Map(),
          universalRequestedUntil: state?.universalRequestedUntil || 0,
          latestFrame: state?.latestFrame || null,
          frameSeq: state?.frameSeq || 0,
          audioChunks: state?.audioChunks || [],
          audioSeq: state?.audioSeq || 0,
        };
        studioRelayStreams.set(broadcastId, state);
      }

      state.updatedAt = now;
      state.mimeType = mimeType;

      const startsWithEbml =
        buf.length >= 4 && buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3;

      if (seq === 0) {
        if (mimeType.includes('webm')) {
          const { initHeader, mediaPart } = splitWebmInitHeader(buf);
          state.initHeader = Buffer.from(initHeader);
          if (mediaPart && mediaPart.length > 0) {
            const clusterBuf = Buffer.from(mediaPart);
            const cOff = findWebmClusterOffset(clusterBuf, 0);
            state.chunks.push({
              seq: 0,
              data: clusterBuf,
              ts: now,
              hasCluster: cOff !== -1,
              clusterOffset: cOff !== -1 ? cOff : 0,
              startsWithEbml: false,
              isKeyframeReset: true,
            });
          }
        } else {
          state.initHeader = Buffer.from(buf);
          state.chunks.push({
            seq: 0,
            data: Buffer.from(buf),
            ts: now,
            hasCluster: true,
            clusterOffset: 0,
            startsWithEbml: false,
            isKeyframeReset: true,
          });
        }
        state.latestSeq = 0;
      } else {
        const chunkCopy = Buffer.from(buf);
        const cOff = mimeType.includes('webm') ? findWebmClusterOffset(chunkCopy, 0) : 0;
        state.chunks.push({
          seq,
          data: chunkCopy,
          ts: now,
          hasCluster: cOff !== -1,
          clusterOffset: cOff !== -1 ? cOff : 0,
          startsWithEbml,
          isKeyframeReset: isKeyframeReset || startsWithEbml,
        });
        if (seq > state.latestSeq) state.latestSeq = seq;
        if (state.chunks.length > 50) {
          let latestKeyframeIdx = -1;
          for (let i = state.chunks.length - 1; i >= 0; i--) {
            if (state.chunks[i].isKeyframeReset || state.chunks[i].hasCluster) {
              latestKeyframeIdx = i;
              break;
            }
          }
          const trimTarget =
            latestKeyframeIdx !== -1 && state.chunks.length - latestKeyframeIdx <= 80
              ? Math.min(state.chunks.length - 30, latestKeyframeIdx)
              : state.chunks.length - 30;
          if (trimTarget > 0) {
            state.chunks.splice(0, trimTarget);
          }
        }
      }

      const b = studioBroadcasts.get(broadcastId);
      if (b) {
        b.lastHeartbeat = now;
      }

      res.json({
        ok: true,
        needsUniversalFallback: now < state.universalRequestedUntil,
      });
    }
  );

  app.post(
    '/api/studio/relay/frame',
    express.raw({ type: ['image/jpeg', 'application/octet-stream'], limit: '1mb' }),
    (req, res) => {
      const broadcastId = String(req.headers['x-broadcast-id'] || '').trim();
      const buf = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      if (!broadcastId || buf.length === 0) {
        res.status(400).json({ ok: false });
        return;
      }
      const now = Date.now();
      let state = studioRelayStreams.get(broadcastId);
      if (!state) {
        state = {
          sessionId: 'frame_' + now,
          mimeType: 'image/jpeg',
          initHeader: null,
          chunks: [],
          latestSeq: -1,
          updatedAt: now,
          relayViewers: new Map(),
          universalRequestedUntil: now + 15000,
          latestFrame: null,
          frameSeq: 0,
          audioChunks: [],
          audioSeq: 0,
        };
        studioRelayStreams.set(broadcastId, state);
      }
      state.frameSeq += 1;
      state.latestFrame = { seq: state.frameSeq, data: Buffer.from(buf), ts: now };
      state.updatedAt = now;
      res.json({ ok: true });
    }
  );

  app.post(
    '/api/studio/relay/audio',
    express.raw({ type: ['audio/wav', 'application/octet-stream'], limit: '512kb' }),
    (req, res) => {
      const broadcastId = String(req.headers['x-broadcast-id'] || '').trim();
      const buf = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      if (!broadcastId || buf.length === 0) {
        res.status(400).json({ ok: false });
        return;
      }
      const now = Date.now();
      let state = studioRelayStreams.get(broadcastId);
      if (!state) {
        state = {
          sessionId: 'audio_' + now,
          mimeType: 'image/jpeg',
          initHeader: null,
          chunks: [],
          latestSeq: -1,
          updatedAt: now,
          relayViewers: new Map(),
          universalRequestedUntil: now + 15000,
          latestFrame: null,
          frameSeq: 0,
          audioChunks: [],
          audioSeq: 0,
        };
        studioRelayStreams.set(broadcastId, state);
      }
      state.audioSeq += 1;
      state.audioChunks.push({ seq: state.audioSeq, data: Buffer.from(buf), ts: now });
      if (state.audioChunks.length > 16) {
        state.audioChunks.splice(0, state.audioChunks.length - 12);
      }
      state.updatedAt = now;
      res.json({ ok: true });
    }
  );

  app.get('/api/studio/relay/chunks', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const broadcastId = String(req.query.id || '').trim();
    const viewerId = String(req.query.viewerId || '').trim();
    const clientSession = String(req.query.session || '');
    const after = Number(req.query.after ?? -1);
    const audioAfter = Number(req.query.audioAfter ?? -1);
    const mode = String(req.query.mode || 'mse');

    const state = studioRelayStreams.get(broadcastId);
    const now = Date.now();
    if (!state || now - state.updatedAt > 20000) {
      res.json({ active: false });
      return;
    }

    if (viewerId) {
      state.relayViewers.set(viewerId, now);
    }

    if (mode === 'universal') {
      state.universalRequestedUntil = now + 15000;
      const f = state.latestFrame;
      const recentAudio = state.audioChunks.filter((a) => now - a.ts < 8000);
      const selectedAudio =
        audioAfter < 0
          ? recentAudio.slice(-2)
          : recentAudio.filter((a) => a.seq > audioAfter);
      res.json({
        active: true,
        sessionId: state.sessionId,
        frameSeq: f?.seq || 0,
        frameB64: f && now - f.ts < 8000 ? f.data.toString('base64') : null,
        audioSeq: state.audioSeq,
        audioChunks: selectedAudio.map((a) => ({ seq: a.seq, b64: a.data.toString('base64') })),
      });
      return;
    }

    const needsReset = !clientSession || clientSession !== state.sessionId || after < 0;
    let selectedChunks: { seq: number; b64: string }[];
    let sendInitB64: string | null = null;
    if (needsReset) {
      if (state.chunks.length === 0) {
        res.json({
          active: true,
          reset: false,
          sessionId: state.sessionId,
          mimeType: state.mimeType,
          latestSeq: state.latestSeq,
          initB64: null,
          chunks: [],
        });
        return;
      }
      // Prefer the most recent self-contained keyframe reset chunk, falling back to latest Cluster boundary
      let startIndex = -1;
      for (let i = state.chunks.length - 1; i >= 0; i--) {
        if (state.chunks[i].isKeyframeReset) {
          startIndex = i;
          if (state.chunks.length - 1 - i >= 1 || i === 0) {
            break;
          }
        }
      }
      if (startIndex === -1) {
        for (let i = state.chunks.length - 1; i >= 0; i--) {
          if (state.chunks[i].hasCluster) {
            startIndex = i;
            if (state.chunks.length - 1 - i >= 2 || i === 0) {
              break;
            }
          }
        }
      }
      if (startIndex === -1) {
        startIndex = Math.max(0, state.chunks.length - 8);
      }
      const firstChunk = state.chunks[startIndex];
      const firstHasOwnEbml = Boolean(firstChunk?.startsWithEbml);
      sendInitB64 = !firstHasOwnEbml && state.initHeader ? state.initHeader.toString('base64') : null;

      selectedChunks = state.chunks.slice(startIndex).map((c, idx) => {
        const buf =
          idx === 0 && !c.startsWithEbml && c.hasCluster && c.clusterOffset && c.clusterOffset > 0
            ? c.data.subarray(c.clusterOffset)
            : c.data;
        return {
          seq: c.seq,
          b64: buf.toString('base64'),
        };
      });
    } else {
      selectedChunks = state.chunks
        .filter((c) => c.seq > after)
        .map((c) => ({
          seq: c.seq,
          b64: c.data.toString('base64'),
        }));
    }

    res.json({
      active: true,
      reset: needsReset,
      sessionId: state.sessionId,
      mimeType: state.mimeType,
      latestSeq: state.latestSeq,
      initB64: sendInitB64,
      chunks: selectedChunks,
    });
  });

  const getOrCreateSession = (broadcastId: string, viewerId: string): ServerViewerSession => {
    let sessions = studioViewerSessions.get(broadcastId);
    if (!sessions) {
      sessions = new Map();
      studioViewerSessions.set(broadcastId, sessions);
    }
    let session = sessions.get(viewerId);
    if (!session) {
      session = {
        viewerId,
        viewerOffer: null,
        hostAnswer: null,
        hostCandidates: [],
        viewerCandidates: [],
        connectedAt: Date.now(),
        lastSeen: Date.now(),
      };
      sessions.set(viewerId, session);
    }
    return session;
  };

  app.post('/api/webrtc/viewer-offer', (req, res) => {
    const { broadcastId, viewerId, viewerPeerId, offer, candidates } = req.body || {};
    if (typeof broadcastId !== 'string' || typeof viewerId !== 'string' || !offer) {
      res.status(400).json({ success: false, error: 'Invalid offer payload' });
      return;
    }
    const existing = studioViewerSessions.get(broadcastId)?.get(viewerId);
    if (existing && existing.viewerOffer?.sdp === offer?.sdp) {
      if (typeof viewerPeerId === 'string' && viewerPeerId && viewerPeerId !== existing.viewerPeerId) {
        existing.viewerPeerId = viewerPeerId;
        existing.peerCallNotified = false;
      }
      if (Array.isArray(candidates)) {
        for (const c of candidates) {
          if (c) existing.viewerCandidates.push(c);
        }
      }
      existing.lastSeen = Date.now();
      res.json({ success: true });
      return;
    }

    const preservedViewerCandidates = existing?.viewerCandidates ? existing.viewerCandidates.slice() : [];
    if (Array.isArray(candidates)) {
      for (const c of candidates) {
        if (c) preservedViewerCandidates.push(c);
      }
    }
    let sessions = studioViewerSessions.get(broadcastId);
    if (!sessions) {
      sessions = new Map();
      studioViewerSessions.set(broadcastId, sessions);
    }
    sessions.set(viewerId, {
      viewerId,
      viewerPeerId: typeof viewerPeerId === 'string' ? viewerPeerId : existing?.viewerPeerId,
      peerCallNotified: false,
      viewerOffer: offer,
      hostAnswer: null,
      hostCandidates: [],
      viewerCandidates: preservedViewerCandidates,
      connectedAt: existing?.connectedAt || Date.now(),
      lastSeen: Date.now(),
    });
    res.json({ success: true });
  });

  app.get('/api/webrtc/broadcaster-poll', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const broadcastId = String(req.query.broadcastId || '');
    const sessions = studioViewerSessions.get(broadcastId);
    const offers: any[] = [];
    if (sessions) {
      const now = Date.now();
      for (const [vId, session] of sessions.entries()) {
        if (now - session.lastSeen > 45000) {
          sessions.delete(vId);
          continue;
        }
        const needsPeerCall = Boolean(session.viewerPeerId && !session.peerCallNotified);
        if (session.viewerOffer && (!session.hostAnswer || needsPeerCall)) {
          if (session.viewerPeerId) {
            session.peerCallNotified = true;
          }
          offers.push({
            viewerId: vId,
            viewerPeerId: session.viewerPeerId,
            offer: session.viewerOffer,
          });
        }
      }
    }
    res.json({ offers });
  });

  app.post('/api/webrtc/host-answer', (req, res) => {
    const { broadcastId, viewerId, answer, candidates } = req.body || {};
    if (typeof broadcastId !== 'string' || typeof viewerId !== 'string' || !answer) {
      res.status(400).json({ success: false });
      return;
    }
    const session = getOrCreateSession(broadcastId, viewerId);
    session.hostAnswer = answer;
    session.lastSeen = Date.now();
    if (Array.isArray(candidates)) {
      for (const c of candidates) {
        if (c) session.hostCandidates.push(c);
      }
    }
    res.json({ success: true });
  });

  app.get('/api/webrtc/viewer-poll', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const broadcastId = String(req.query.broadcastId || '');
    const viewerId = String(req.query.viewerId || '');
    const sessions = studioViewerSessions.get(broadcastId);
    const session = sessions?.get(viewerId);
    if (session) session.lastSeen = Date.now();
    res.json({ answer: session?.hostAnswer || null });
  });

  app.post('/api/webrtc/candidate', (req, res) => {
    const { broadcastId, viewerId, sender, candidate } = req.body || {};
    if (typeof broadcastId !== 'string' || typeof viewerId !== 'string' || !candidate) {
      res.status(400).json({ success: false });
      return;
    }
    const session = getOrCreateSession(broadcastId, viewerId);
    session.lastSeen = Date.now();
    if (sender === 'host') {
      session.hostCandidates.push(candidate);
    } else {
      session.viewerCandidates.push(candidate);
    }
    res.json({ success: true });
  });

  app.get('/api/webrtc/candidates', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const broadcastId = String(req.query.broadcastId || '');
    const viewerId = String(req.query.viewerId || '');
    const recipient = String(req.query.recipient || '');
    const sessions = studioViewerSessions.get(broadcastId);
    const session = sessions?.get(viewerId);
    let candidates: any[] = [];
    if (session) {
      session.lastSeen = Date.now();
      if (recipient === 'viewer') {
        candidates = session.hostCandidates.slice(0);
      } else if (recipient === 'host') {
        candidates = session.viewerCandidates.slice(0);
      }
    }
    res.json({ candidates });
  });

  app.post('/api/webrtc/viewer-disconnect', (req, res) => {
    const { broadcastId, viewerId } = req.body || {};
    const sessions = studioViewerSessions.get(broadcastId);
    if (sessions && viewerId) {
      sessions.delete(viewerId);
    }
    res.json({ success: true });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.use((_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`StreamFLIX server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
