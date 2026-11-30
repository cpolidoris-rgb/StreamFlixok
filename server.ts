import express from 'express';
import fs from 'fs';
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

interface AnalyticsSession {
  sessionId: string;
  visitorId: string;
  userId?: string;
  streamId: string;
  streamerName: string;
  title: string;
  category: string;
  platform: string;
  programName?: string;
  city: string;
  region: string;
  country: string;
  locationSource: string;
  deviceType: 'Mobile' | 'Tablet' | 'Desktop';
  startedAt: number;
  lastSeenAt: number;
  dateKey: string;
  hourOfDay: number;
  watchSeconds: number;
}

const ANALYTICS_FILE = path.resolve(__dirname, '.streamflix-analytics.json');
const analyticsSessions = new Map<string, AnalyticsSession>();
const ipGeoCache = new Map<string, { city: string; region: string; country: string; expiresAt: number }>();
let analyticsSaveTimer: NodeJS.Timeout | null = null;

function formatArgDateKey(ts: number): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Argentina/Buenos_Aires',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date(ts));
  } catch {
    return new Date(ts).toISOString().slice(0, 10);
  }
}

function formatArgHour(ts: number): number {
  try {
    const h = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Argentina/Buenos_Aires',
      hour: '2-digit',
      hour12: false,
    }).format(new Date(ts));
    const parsed = Number(h);
    return Number.isFinite(parsed) ? parsed % 24 : new Date(ts).getHours();
  } catch {
    return new Date(ts).getHours();
  }
}

function loadAnalyticsFromDisk() {
  try {
    if (!fs.existsSync(ANALYTICS_FILE)) return;
    const raw = fs.readFileSync(ANALYTICS_FILE, 'utf8');
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed?.sessions)) {
      for (const s of parsed.sessions) {
        if (s && typeof s.sessionId === 'string') {
          analyticsSessions.set(s.sessionId, s);
        }
      }
    }
  } catch (err) {
    console.warn('No se pudo leer historial de analytics:', err);
  }
}

function scheduleAnalyticsSave() {
  if (analyticsSaveTimer) return;
  analyticsSaveTimer = setTimeout(() => {
    analyticsSaveTimer = null;
    try {
      const all = Array.from(analyticsSessions.values())
        .sort((a, b) => b.lastSeenAt - a.lastSeenAt)
        .slice(0, 15000);
      fs.writeFileSync(ANALYTICS_FILE, JSON.stringify({ sessions: all }), 'utf8');
    } catch (err) {
      console.warn('No se pudo guardar historial de analytics:', err);
    }
  }, 1500);
}

loadAnalyticsFromDisk();

function isPrivateIp(ip: string): boolean {
  if (!ip) return true;
  return (
    ip === '127.0.0.1' ||
    ip === '::1' ||
    ip.startsWith('10.') ||
    ip.startsWith('192.168.') ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(ip) ||
    ip.startsWith('fc') ||
    ip.startsWith('fd')
  );
}

function extractClientIp(req: express.Request): string {
  const fwd = req.headers['x-forwarded-for'];
  const raw = Array.isArray(fwd) ? fwd[0] : typeof fwd === 'string' ? fwd : '';
  const first = raw.split(',')[0]?.trim() || req.ip || '';
  return first.replace(/^::ffff:/, '');
}

async function resolveServerGeo(req: express.Request): Promise<{ city: string; region: string; country: string } | null> {
  const appEngineCity = typeof req.headers['x-appengine-city'] === 'string' ? req.headers['x-appengine-city'].trim() : '';
  const appEngineRegion = typeof req.headers['x-appengine-region'] === 'string' ? req.headers['x-appengine-region'].trim() : '';
  const appEngineCountry = typeof req.headers['x-appengine-country'] === 'string' ? req.headers['x-appengine-country'].trim() : '';
  if (appEngineCity && appEngineCity !== '?') {
    return {
      city: appEngineCity,
      region: appEngineRegion && appEngineRegion !== '?' ? appEngineRegion : 'Desconocido',
      country: appEngineCountry && appEngineCountry !== '?' ? appEngineCountry : 'Desconocido',
    };
  }

  const ip = extractClientIp(req);
  if (!ip || isPrivateIp(ip)) return null;

  const cached = ipGeoCache.get(ip);
  if (cached && cached.expiresAt > Date.now()) {
    return { city: cached.city, region: cached.region, country: cached.country };
  }

  try {
    const res = await fetch(`https://ipwho.is/${encodeURIComponent(ip)}`, {
      signal: AbortSignal.timeout(3000),
    });
    if (res.ok) {
      const data = (await res.json()) as any;
      if (data && data.success !== false && data.city) {
        const geo = {
          city: String(data.city),
          region: String(data.region || 'Desconocido'),
          country: String(data.country || 'Desconocido'),
        };
        ipGeoCache.set(ip, { ...geo, expiresAt: Date.now() + 6 * 60 * 60 * 1000 });
        return geo;
      }
    }
  } catch {}
  return null;
}

function detectDeviceType(ua: string): 'Mobile' | 'Tablet' | 'Desktop' {
  const lower = (ua || '').toLowerCase();
  if (/ipad|tablet|playbook|silk|(android(?!.*mobile))/.test(lower)) return 'Tablet';
  if (/mobile|iphone|ipod|android|blackberry|opera mini|iemobile/.test(lower)) return 'Mobile';
  return 'Desktop';
}

function filterAnalyticsSessions(query: any): AnalyticsSession[] {
  const from = typeof query.from === 'string' ? query.from.trim() : '';
  const to = typeof query.to === 'string' ? query.to.trim() : '';
  const channel = typeof query.channel === 'string' ? query.channel.trim() : 'ALL';
  const category = typeof query.category === 'string' ? query.category.trim() : 'ALL';
  const country = typeof query.country === 'string' ? query.country.trim() : 'ALL';
  const region = typeof query.region === 'string' ? query.region.trim() : 'ALL';
  const city = typeof query.city === 'string' ? query.city.trim() : 'ALL';

  return Array.from(analyticsSessions.values()).filter((s) => {
    if (from && s.dateKey < from) return false;
    if (to && s.dateKey > to) return false;
    if (channel && channel !== 'ALL' && s.streamId !== channel && s.streamerName !== channel) return false;
    if (category && category !== 'ALL' && s.category !== category) return false;
    if (country && country !== 'ALL' && s.country !== country) return false;
    if (region && region !== 'ALL' && s.region !== region) return false;
    if (city && city !== 'ALL' && s.city !== city) return false;
    return true;
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));
  app.use(express.text({ type: 'text/plain', limit: '64kb' }));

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

  // Real-time Audience & GEO Analytics Routes
  app.post('/api/analytics/track', async (req, res) => {
    try {
      let body: any = req.body;
      if (typeof body === 'string') {
        try {
          body = JSON.parse(body);
        } catch {
          body = {};
        }
      }
      if (!body || typeof body !== 'object') body = {};

      const sessionId = typeof body.sessionId === 'string' ? body.sessionId.trim().slice(0, 120) : '';
      const streamId = typeof body.streamId === 'string' ? body.streamId.trim().slice(0, 120) : '';
      if (!sessionId || !streamId) {
        res.status(400).json({ error: 'Missing sessionId or streamId' });
        return;
      }

      const now = Date.now();
      const existing = analyticsSessions.get(sessionId);
      const rawDelta = Number(body.deltaSeconds);
      const deltaSeconds =
        Number.isFinite(rawDelta) && rawDelta > 0 ? Math.min(60, Math.round(rawDelta)) : 0;

      let city = typeof body.city === 'string' && body.city.trim() ? body.city.trim().slice(0, 80) : '';
      let region = typeof body.region === 'string' && body.region.trim() ? body.region.trim().slice(0, 80) : '';
      let country = typeof body.country === 'string' && body.country.trim() ? body.country.trim().slice(0, 80) : '';
      let locationSource =
        typeof body.locationSource === 'string' && body.locationSource.trim()
          ? body.locationSource.trim().slice(0, 24)
          : 'unknown';

      const hasValidClientGeo = Boolean(city && city !== 'Desconocido');
      if (!hasValidClientGeo) {
        if (existing && existing.city && existing.city !== 'Desconocido') {
          city = existing.city;
          region = existing.region;
          country = existing.country;
          locationSource = existing.locationSource;
        } else {
          const serverGeo = await resolveServerGeo(req);
          if (serverGeo) {
            city = serverGeo.city;
            region = serverGeo.region;
            country = serverGeo.country;
            locationSource = 'server-ip';
          }
        }
      }

      const finalCity = city || 'Desconocido';
      const finalRegion = region || 'Desconocido';
      const finalCountry = country || 'Desconocido';

      if (existing) {
        // Clamp accumulated time so rapid duplicate calls cannot inflate watchSeconds
        const maxElapsedSinceLast = Math.max(0, Math.round((now - existing.lastSeenAt) / 1000) + 5);
        const safeDelta = Math.min(deltaSeconds, Math.max(15, maxElapsedSinceLast));
        existing.lastSeenAt = now;
        existing.watchSeconds += safeDelta;
        if (typeof body.streamerName === 'string' && body.streamerName.trim()) {
          existing.streamerName = body.streamerName.trim().slice(0, 120);
        }
        if (typeof body.title === 'string' && body.title.trim()) {
          existing.title = body.title.trim().slice(0, 160);
        }
        if (typeof body.category === 'string' && body.category.trim()) {
          existing.category = body.category.trim().slice(0, 60);
        }
        if (typeof body.programName === 'string' && body.programName.trim()) {
          existing.programName = body.programName.trim().slice(0, 140);
        }
        if (typeof body.userId === 'string' && body.userId.trim()) {
          existing.userId = body.userId.trim().slice(0, 120);
        }
        if (finalCity !== 'Desconocido' || existing.city === 'Desconocido') {
          existing.city = finalCity;
          existing.region = finalRegion;
          existing.country = finalCountry;
          existing.locationSource = locationSource;
        }
      } else {
        const visitorId =
          typeof body.visitorId === 'string' && body.visitorId.trim()
            ? body.visitorId.trim().slice(0, 120)
            : sessionId;
        const ua = String(req.headers['user-agent'] || '');
        const session: AnalyticsSession = {
          sessionId,
          visitorId,
          userId: typeof body.userId === 'string' && body.userId.trim() ? body.userId.trim().slice(0, 120) : undefined,
          streamId,
          streamerName:
            typeof body.streamerName === 'string' && body.streamerName.trim()
              ? body.streamerName.trim().slice(0, 120)
              : streamId,
          title:
            typeof body.title === 'string' && body.title.trim()
              ? body.title.trim().slice(0, 160)
              : 'Transmisión en vivo',
          category:
            typeof body.category === 'string' && body.category.trim()
              ? body.category.trim().slice(0, 60)
              : 'Streaming',
          platform:
            typeof body.platform === 'string' && body.platform.trim()
              ? body.platform.trim().slice(0, 40)
              : 'Otro',
          programName:
            typeof body.programName === 'string' && body.programName.trim()
              ? body.programName.trim().slice(0, 140)
              : undefined,
          city: finalCity,
          region: finalRegion,
          country: finalCountry,
          locationSource,
          deviceType: detectDeviceType(ua),
          startedAt: now,
          lastSeenAt: now,
          dateKey: formatArgDateKey(now),
          hourOfDay: formatArgHour(now),
          watchSeconds: deltaSeconds,
        };
        analyticsSessions.set(sessionId, session);
      }

      scheduleAnalyticsSave();
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || 'Analytics error' });
    }
  });

  app.get('/api/analytics/summary', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const allSessions = Array.from(analyticsSessions.values());
    const filtered = filterAnalyticsSessions(req.query);
    const now = Date.now();

    const uniqueVisitorsSet = new Set<string>();
    const activeChannelsSet = new Set<string>();
    const activeVisitorsSet = new Set<string>();
    let totalWatchSeconds = 0;

    const countryMap = new Map<string, { views: number; visitors: Set<string>; watchSeconds: number }>();
    const regionMap = new Map<string, { region: string; country: string; views: number; visitors: Set<string>; watchSeconds: number }>();
    const cityMap = new Map<string, { city: string; region: string; country: string; views: number; visitors: Set<string>; watchSeconds: number }>();
    const channelMap = new Map<
      string,
      {
        streamId: string;
        streamerName: string;
        category: string;
        views: number;
        visitors: Set<string>;
        watchSeconds: number;
        lastSeenAt: number;
        cityCounts: Map<string, number>;
      }
    >();
    const categoryMap = new Map<string, { views: number; watchSeconds: number }>();
    const dateMap = new Map<string, { views: number; visitors: Set<string>; watchSeconds: number }>();
    const hourMap = Array.from({ length: 24 }, (_, hour) => ({ hour, views: 0, watchSeconds: 0 }));
    const deviceMap = new Map<string, { views: number; watchSeconds: number }>();

    for (const s of filtered) {
      const vKey = s.userId || s.visitorId;
      uniqueVisitorsSet.add(vKey);
      totalWatchSeconds += s.watchSeconds;

      if (now - s.lastSeenAt <= 45000) {
        activeVisitorsSet.add(vKey);
        activeChannelsSet.add(s.streamId);
      }

      // Country
      const cName = s.country || 'Desconocido';
      const cEntry = countryMap.get(cName) || { views: 0, visitors: new Set<string>(), watchSeconds: 0 };
      cEntry.views += 1;
      cEntry.visitors.add(vKey);
      cEntry.watchSeconds += s.watchSeconds;
      countryMap.set(cName, cEntry);

      // Region
      const rName = s.region || 'Desconocido';
      const rKey = `${rName}__${cName}`;
      const rEntry = regionMap.get(rKey) || {
        region: rName,
        country: cName,
        views: 0,
        visitors: new Set<string>(),
        watchSeconds: 0,
      };
      rEntry.views += 1;
      rEntry.visitors.add(vKey);
      rEntry.watchSeconds += s.watchSeconds;
      regionMap.set(rKey, rEntry);

      // City
      const cityName = s.city || 'Desconocido';
      const cityKey = `${cityName}__${rName}__${cName}`;
      const cityEntry = cityMap.get(cityKey) || {
        city: cityName,
        region: rName,
        country: cName,
        views: 0,
        visitors: new Set<string>(),
        watchSeconds: 0,
      };
      cityEntry.views += 1;
      cityEntry.visitors.add(vKey);
      cityEntry.watchSeconds += s.watchSeconds;
      cityMap.set(cityKey, cityEntry);

      // Channel
      const chEntry = channelMap.get(s.streamId) || {
        streamId: s.streamId,
        streamerName: s.streamerName || s.streamId,
        category: s.category || 'Streaming',
        views: 0,
        visitors: new Set<string>(),
        watchSeconds: 0,
        lastSeenAt: 0,
        cityCounts: new Map<string, number>(),
      };
      chEntry.views += 1;
      chEntry.visitors.add(vKey);
      chEntry.watchSeconds += s.watchSeconds;
      if (s.lastSeenAt > chEntry.lastSeenAt) chEntry.lastSeenAt = s.lastSeenAt;
      if (cityName && cityName !== 'Desconocido') {
        chEntry.cityCounts.set(cityName, (chEntry.cityCounts.get(cityName) || 0) + 1);
      }
      channelMap.set(s.streamId, chEntry);

      // Category
      const catName = s.category || 'Streaming';
      const catEntry = categoryMap.get(catName) || { views: 0, watchSeconds: 0 };
      catEntry.views += 1;
      catEntry.watchSeconds += s.watchSeconds;
      categoryMap.set(catName, catEntry);

      // Date
      const dEntry = dateMap.get(s.dateKey) || { views: 0, visitors: new Set<string>(), watchSeconds: 0 };
      dEntry.views += 1;
      dEntry.visitors.add(vKey);
      dEntry.watchSeconds += s.watchSeconds;
      dateMap.set(s.dateKey, dEntry);

      // Hour
      const hr = Math.max(0, Math.min(23, Number(s.hourOfDay) || 0));
      hourMap[hr].views += 1;
      hourMap[hr].watchSeconds += s.watchSeconds;

      // Device
      const dev = s.deviceType || 'Desktop';
      const devEntry = deviceMap.get(dev) || { views: 0, watchSeconds: 0 };
      devEntry.views += 1;
      devEntry.watchSeconds += s.watchSeconds;
      deviceMap.set(dev, devEntry);
    }

    const totalViews = filtered.length;
    const pct = (n: number) => (totalViews > 0 ? Math.round((n / totalViews) * 1000) / 10 : 0);

    const byCountry = Array.from(countryMap.entries())
      .map(([country, v]) => ({
        country,
        views: v.views,
        uniqueVisitors: v.visitors.size,
        watchSeconds: v.watchSeconds,
        sharePct: pct(v.views),
      }))
      .sort((a, b) => b.views - a.views || b.watchSeconds - a.watchSeconds);

    const byRegion = Array.from(regionMap.values())
      .map((v) => ({
        region: v.region,
        country: v.country,
        views: v.views,
        uniqueVisitors: v.visitors.size,
        watchSeconds: v.watchSeconds,
        sharePct: pct(v.views),
      }))
      .sort((a, b) => b.views - a.views || b.watchSeconds - a.watchSeconds);

    const byCity = Array.from(cityMap.values())
      .map((v) => ({
        city: v.city,
        region: v.region,
        country: v.country,
        views: v.views,
        uniqueVisitors: v.visitors.size,
        watchSeconds: v.watchSeconds,
        sharePct: pct(v.views),
      }))
      .sort((a, b) => b.views - a.views || b.watchSeconds - a.watchSeconds);

    const byChannel = Array.from(channelMap.values())
      .map((v) => {
        let topCity = 'Desconocido';
        let topCityCount = 0;
        for (const [cName, cnt] of v.cityCounts.entries()) {
          if (cnt > topCityCount) {
            topCityCount = cnt;
            topCity = cName;
          }
        }
        return {
          streamId: v.streamId,
          streamerName: v.streamerName,
          category: v.category,
          views: v.views,
          uniqueVisitors: v.visitors.size,
          watchSeconds: v.watchSeconds,
          avgWatchSeconds: v.views > 0 ? Math.round(v.watchSeconds / v.views) : 0,
          lastSeenAt: v.lastSeenAt,
          topCity,
        };
      })
      .sort((a, b) => b.watchSeconds - a.watchSeconds || b.views - a.views);

    const byCategory = Array.from(categoryMap.entries())
      .map(([category, v]) => ({
        category,
        views: v.views,
        watchSeconds: v.watchSeconds,
        sharePct: pct(v.views),
      }))
      .sort((a, b) => b.views - a.views);

    const byDate = Array.from(dateMap.entries())
      .map(([date, v]) => ({
        date,
        views: v.views,
        uniqueVisitors: v.visitors.size,
        watchSeconds: v.watchSeconds,
      }))
      .sort((a, b) => a.date.localeCompare(b.date));

    const byDevice = Array.from(deviceMap.entries())
      .map(([deviceType, v]) => ({
        deviceType,
        views: v.views,
        watchSeconds: v.watchSeconds,
        sharePct: pct(v.views),
      }))
      .sort((a, b) => b.views - a.views);

    const recentSessions = filtered
      .slice()
      .sort((a, b) => b.lastSeenAt - a.lastSeenAt)
      .slice(0, 100)
      .map((s) => ({
        ...s,
        isActiveNow: now - s.lastSeenAt <= 45000,
      }));

    // Distinct filter options across all stored real sessions
    const optChannels = new Map<string, string>();
    const optCategories = new Set<string>();
    const optCountries = new Set<string>();
    const optRegions = new Set<string>();
    const optCities = new Set<string>();
    for (const s of allSessions) {
      optChannels.set(s.streamId, s.streamerName || s.streamId);
      if (s.category) optCategories.add(s.category);
      if (s.country) optCountries.add(s.country);
      if (s.region) optRegions.add(s.region);
      if (s.city) optCities.add(s.city);
    }

    res.json({
      totals: {
        totalViews,
        uniqueVisitors: uniqueVisitorsSet.size,
        totalWatchSeconds,
        avgWatchSeconds: totalViews > 0 ? Math.round(totalWatchSeconds / totalViews) : 0,
        activeNow: activeVisitorsSet.size,
        activeChannels: activeChannelsSet.size,
      },
      byGeo: {
        byCountry,
        byRegion,
        byCity,
      },
      byChannel,
      byCategory,
      byDate,
      byHour: hourMap,
      byDevice,
      recentSessions,
      filterOptions: {
        channels: Array.from(optChannels.entries())
          .map(([id, name]) => ({ id, name }))
          .sort((a, b) => a.name.localeCompare(b.name)),
        categories: Array.from(optCategories).sort(),
        countries: Array.from(optCountries).sort(),
        regions: Array.from(optRegions).sort(),
        cities: Array.from(optCities).sort(),
      },
    });
  });

  app.get('/api/analytics/export.csv', (req, res) => {
    const filtered = filterAnalyticsSessions(req.query).sort((a, b) => b.lastSeenAt - a.lastSeenAt);
    const esc = (val: any) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const header = [
      'Fecha',
      'Hora (ARG)',
      'Canal',
      'Titulo',
      'Categoria',
      'Plataforma',
      'Programa',
      'Ciudad',
      'Provincia/Region',
      'Pais',
      'Fuente Geo',
      'Dispositivo',
      'Segundos Vistos',
      'Minutos Vistos',
      'ID Sesion',
    ].join(',');
    const lines = filtered.map((s) =>
      [
        esc(s.dateKey),
        esc(`${String(s.hourOfDay).padStart(2, '0')}:00`),
        esc(s.streamerName),
        esc(s.title),
        esc(s.category),
        esc(s.platform),
        esc(s.programName || ''),
        esc(s.city),
        esc(s.region),
        esc(s.country),
        esc(s.locationSource),
        esc(s.deviceType),
        s.watchSeconds,
        (s.watchSeconds / 60).toFixed(2),
        esc(s.sessionId),
      ].join(',')
    );
    const csv = '\uFEFF' + [header, ...lines].join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="streamflix-audiencia-geo.csv"');
    res.send(csv);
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
