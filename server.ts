import express from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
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
  hostOrigin?: string;
  hostPeerId?: string;
  roomPeerId?: string;
  accessMode?: 'public' | 'private_free' | 'paid';
  hostControlSecret?: string;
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
  segmentId?: number;
  segmentInitHeader?: Buffer | null;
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
  activeSegmentInit: Buffer | null;
  currentSegment: number;
  pendingNextKeyframeReset: boolean;
  forceUniversal: boolean;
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

// ---------------------------------------------------------------------------
// Private & Paid Live Events + Access Passes + Mercado Pago Checkout Pro
// ---------------------------------------------------------------------------

const MASTER_ADMIN_EMAIL = 'cpolidoris2@gmail.com';

type EventAccessMode = 'private_free' | 'paid';
type BroadcastAccessMode = 'public' | 'private_free' | 'paid';

interface LiveEventItem {
  id: string;
  title: string;
  streamer: string;
  category: string;
  description: string;
  thumbnailUrl: string;
  accessMode: EventAccessMode;
  priceArs: number;
  scheduledAt: string;
  showOnHome: boolean;
  status: 'scheduled' | 'live' | 'ended' | 'cancelled';
  endedByAdmin?: boolean;
  ephemeralStudio?: boolean;
  createdAt: number;
  updatedAt: number;
}

interface EventAccessPass {
  code: string;
  eventId: string;
  type: 'invite' | 'paid';
  buyerName?: string;
  buyerEmail?: string;
  orderId?: string;
  activeSessionId?: string;
  activeLastSeen?: number;
  revoked: boolean;
  createdAt: number;
}

interface EventPaymentOrder {
  id: string;
  eventId: string;
  eventTitle: string;
  buyerName: string;
  buyerEmail: string;
  amountArs: number;
  currency: 'ARS';
  status: 'pending' | 'approved' | 'rejected' | 'cancelled';
  mpPreferenceId?: string;
  mpInitPoint?: string;
  mpPaymentId?: string;
  passCode?: string;
  createdAt: number;
  paidAt?: number;
}

const EVENTS_FILE = path.resolve(__dirname, '.streamflix-events.json');
const eventsMap = new Map<string, LiveEventItem>();
const passesMap = new Map<string, EventAccessPass>();
const ordersMap = new Map<string, EventPaymentOrder>();
let eventsSaveTimer: NodeJS.Timeout | null = null;

function loadEventsFromDisk() {
  try {
    if (!fs.existsSync(EVENTS_FILE)) return;
    const raw = fs.readFileSync(EVENTS_FILE, 'utf8');
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed?.events)) {
      for (const ev of parsed.events) {
        if (ev && typeof ev.id === 'string') eventsMap.set(ev.id, ev);
      }
    }
    if (Array.isArray(parsed?.passes)) {
      for (const p of parsed.passes) {
        if (p && typeof p.code === 'string') passesMap.set(p.code.toUpperCase(), p);
      }
    }
    if (Array.isArray(parsed?.orders)) {
      for (const o of parsed.orders) {
        if (o && typeof o.id === 'string') ordersMap.set(o.id, o);
      }
    }
  } catch (err) {
    console.warn('No se pudo leer eventos/pases de disco:', err);
  }
}

function saveEventsNow() {
  try {
    if (eventsSaveTimer) {
      clearTimeout(eventsSaveTimer);
      eventsSaveTimer = null;
    }
    fs.writeFileSync(
      EVENTS_FILE,
      JSON.stringify({
        events: Array.from(eventsMap.values()),
        passes: Array.from(passesMap.values()),
        orders: Array.from(ordersMap.values()),
      }),
      'utf8'
    );
  } catch (err) {
    console.warn('No se pudo guardar eventos/pases en disco:', err);
  }
}

function scheduleEventsSave() {
  if (eventsSaveTimer) return;
  eventsSaveTimer = setTimeout(() => {
    eventsSaveTimer = null;
    saveEventsNow();
  }, 400);
}

loadEventsFromDisk();

const FIRESTORE_PROJECT_ID = 'streamflix-backup2-62066-60e39';
let lastFirestoreHydrateAt = 0;
let firestoreHydratePromise: Promise<void> | null = null;

function decodeFirestoreField(field: any): any {
  if (!field || typeof field !== 'object') return undefined;
  if ('stringValue' in field) return String(field.stringValue);
  if ('booleanValue' in field) return Boolean(field.booleanValue);
  if ('integerValue' in field) return Number(field.integerValue);
  if ('doubleValue' in field) return Number(field.doubleValue);
  if ('timestampValue' in field) return String(field.timestampValue);
  return undefined;
}

function liveEventFromFirestoreDoc(docObj: any): LiveEventItem | null {
  const fields = docObj?.fields;
  if (!fields || typeof fields !== 'object') return null;
  const docName = String(docObj?.name || '');
  const idFromName = docName.includes('/') ? docName.split('/').pop() || '' : '';
  const id = String(decodeFirestoreField(fields.id) || idFromName).trim();
  if (!id.startsWith('evt_')) return null;

  const accessModeRaw = decodeFirestoreField(fields.accessMode);
  const accessMode: EventAccessMode = accessModeRaw === 'private_free' ? 'private_free' : 'paid';
  const priceArs = Number(decodeFirestoreField(fields.priceArs) || 0);
  const showOnHomeRaw = decodeFirestoreField(fields.showOnHome);
  const evStatusRaw = decodeFirestoreField(fields.eventStatus) || decodeFirestoreField(fields.status);
  const status: LiveEventItem['status'] =
    evStatusRaw === 'live' || evStatusRaw === 'ended' || evStatusRaw === 'cancelled'
      ? evStatusRaw
      : 'scheduled';

  return {
    id,
    title: String(decodeFirestoreField(fields.title) || 'Evento Exclusivo'),
    streamer: String(decodeFirestoreField(fields.streamer) || 'StreamFLIX Eventos'),
    category: String(decodeFirestoreField(fields.category) || 'Streaming'),
    description: String(decodeFirestoreField(fields.description) || ''),
    thumbnailUrl: String(decodeFirestoreField(fields.thumbnailUrl) || '/studio-streamflix-hero.jpg'),
    accessMode,
    priceArs: accessMode === 'paid' && Number.isFinite(priceArs) ? priceArs : 0,
    scheduledAt: String(decodeFirestoreField(fields.scheduledAt) || new Date().toISOString()),
    showOnHome: typeof showOnHomeRaw === 'boolean' ? showOnHomeRaw : true,
    status,
    endedByAdmin: Boolean(decodeFirestoreField(fields.endedByAdmin)),
    createdAt: Number(decodeFirestoreField(fields.createdAtMs) || Date.now()),
    updatedAt: Number(decodeFirestoreField(fields.updatedAtMs) || Date.now()),
  };
}

async function hydrateEventsFromFirestore(force = false): Promise<void> {
  if (firestoreHydratePromise) return firestoreHydratePromise;
  const now = Date.now();
  if (!force && now - lastFirestoreHydrateAt < 12000) return;

  firestoreHydratePromise = (async () => {
    try {
      const res = await fetch(
        `https://firestore.googleapis.com/v1/projects/${FIRESTORE_PROJECT_ID}/databases/(default)/documents/streams?pageSize=200`,
        { signal: AbortSignal.timeout(4500) }
      );
      if (!res.ok) return;
      const json = (await res.json()) as any;
      const docs = Array.isArray(json?.documents) ? json.documents : [];
      let changed = false;
      for (const d of docs) {
        const parsed = liveEventFromFirestoreDoc(d);
        if (!parsed) continue;
        const existing = eventsMap.get(parsed.id);
        if (!existing || parsed.updatedAt > existing.updatedAt) {
          eventsMap.set(parsed.id, parsed);
          changed = true;
        }
      }
      lastFirestoreHydrateAt = Date.now();
      if (changed) scheduleEventsSave();
    } catch {
      // ignore transient network errors
    } finally {
      firestoreHydratePromise = null;
    }
  })();

  return firestoreHydratePromise;
}

async function hydrateSingleEventFromFirestore(eventId: string): Promise<LiveEventItem | undefined> {
  const existing = eventsMap.get(eventId);
  if (existing) return existing;
  if (!eventId.startsWith('evt_')) return undefined;
  try {
    const res = await fetch(
      `https://firestore.googleapis.com/v1/projects/${FIRESTORE_PROJECT_ID}/databases/(default)/documents/streams/${encodeURIComponent(eventId)}`,
      { signal: AbortSignal.timeout(4000) }
    );
    if (!res.ok) return undefined;
    const docObj = await res.json();
    const parsed = liveEventFromFirestoreDoc(docObj);
    if (parsed) {
      eventsMap.set(parsed.id, parsed);
      scheduleEventsSave();
      return parsed;
    }
  } catch {}
  return undefined;
}

hydrateEventsFromFirestore(true).catch(() => {});

function readFirebaseWebApiKey(): string {
  const fromEnv = (process.env.FIREBASE_WEB_API_KEY || '').trim();
  if (fromEnv) return fromEnv;
  try {
    const providerPath = path.resolve(__dirname, 'src/firebase/provider.tsx');
    if (fs.existsSync(providerPath)) {
      const content = fs.readFileSync(providerPath, 'utf8');
      const m = content.match(/apiKey\s*:\s*["']([^"']+)["']/);
      if (m?.[1]) return m[1];
    }
  } catch {}
  return '';
}

const FIREBASE_WEB_API_KEY = readFirebaseWebApiKey();

function getMpAccessToken(): string {
  return (process.env.MERCADOPAGO_ACCESS_TOKEN || '').trim();
}

function generateAccessPassCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(8);
  let out = '';
  for (let i = 0; i < 8; i++) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return `SF-${out.slice(0, 4)}-${out.slice(4, 8)}`;
}

function createPassRecord(params: {
  eventId: string;
  type: 'invite' | 'paid';
  buyerName?: string;
  buyerEmail?: string;
  orderId?: string;
}): EventAccessPass {
  let code = generateAccessPassCode();
  while (passesMap.has(code)) {
    code = generateAccessPassCode();
  }
  const record: EventAccessPass = {
    code,
    eventId: params.eventId,
    type: params.type,
    buyerName: params.buyerName?.trim().slice(0, 80) || undefined,
    buyerEmail: params.buyerEmail?.trim().toLowerCase().slice(0, 120) || undefined,
    orderId: params.orderId,
    revoked: false,
    createdAt: Date.now(),
  };
  passesMap.set(code, record);
  scheduleEventsSave();
  return record;
}

function sanitizeImageInput(url: unknown, fallback = '/studio-streamflix-hero.jpg'): string {
  if (typeof url !== 'string') return fallback;
  const trimmed = url.trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith('data:image/') && !trimmed.startsWith('data:image/svg+xml')) {
    return trimmed.slice(0, 450_000);
  }
  if (trimmed.startsWith('/')) return trimmed.slice(0, 500);
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString().slice(0, 1000);
    }
  } catch {}
  return fallback;
}

function extractBearerToken(req: express.Request): string {
  const auth = String(req.headers.authorization || '').trim();
  if (auth.toLowerCase().startsWith('bearer ')) {
    return auth.slice(7).trim();
  }
  return '';
}

async function verifyAdminRequest(
  req: express.Request
): Promise<{ ok: boolean; status: number; email?: string; error?: string }> {
  const token = extractBearerToken(req);
  if (!token) {
    return { ok: false, status: 401, error: 'Se requiere autenticación de administrador.' };
  }
  if (!FIREBASE_WEB_API_KEY) {
    return { ok: false, status: 500, error: 'Configuración de autenticación no disponible.' };
  }
  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(FIREBASE_WEB_API_KEY)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: token }),
        signal: AbortSignal.timeout(5000),
      }
    );
    if (!resp.ok) {
      return { ok: false, status: 401, error: 'Sesión inválida o expirada.' };
    }
    const data = (await resp.json()) as any;
    const userObj = Array.isArray(data?.users) ? data.users[0] : null;
    const email = String(userObj?.email || '').trim().toLowerCase();
    if (!email || email !== MASTER_ADMIN_EMAIL) {
      return { ok: false, status: 403, error: 'Acceso restringido al administrador principal.' };
    }
    return { ok: true, status: 200, email };
  } catch {
    return { ok: false, status: 503, error: 'No se pudo verificar la identidad.' };
  }
}

function isProtectedStreamOrEvent(id: string): {
  protected: boolean;
  accessMode: BroadcastAccessMode;
  event?: LiveEventItem;
  broadcast?: ServerStudioBroadcast;
} {
  const event = eventsMap.get(id);
  const broadcast = studioBroadcasts.get(id);
  if (event) {
    return { protected: true, accessMode: event.accessMode, event, broadcast };
  }
  if (broadcast && (broadcast.accessMode === 'private_free' || broadcast.accessMode === 'paid')) {
    return { protected: true, accessMode: broadcast.accessMode, broadcast };
  }
  return { protected: false, accessMode: 'public', broadcast };
}

function sanitizeBroadcastForClient(b: ServerStudioBroadcast) {
  const { hostControlSecret: _omit, ...rest } = b;
  return rest;
}

function readPassFromReq(req: express.Request): string {
  const fromQuery = typeof req.query.pass === 'string' ? req.query.pass : '';
  const fromHeader = typeof req.headers['x-access-pass'] === 'string' ? req.headers['x-access-pass'] : '';
  const fromBody =
    typeof (req.body as any)?.accessPass === 'string'
      ? (req.body as any).accessPass
      : typeof (req.body as any)?.code === 'string'
        ? (req.body as any).code
        : '';
  return (fromQuery || fromHeader || fromBody || '').trim().toUpperCase();
}

function readViewerIdFromReq(req: express.Request): string {
  const q = typeof req.query.viewerId === 'string' ? req.query.viewerId : '';
  const h = typeof req.headers['x-viewer-id'] === 'string' ? req.headers['x-viewer-id'] : '';
  const b = typeof (req.body as any)?.viewerId === 'string' ? (req.body as any).viewerId : '';
  return (q || h || b || '').trim().slice(0, 120);
}

async function checkHostOrAdminAuth(id: string, req: express.Request): Promise<boolean> {
  const broadcast = studioBroadcasts.get(id);
  const info = isProtectedStreamOrEvent(id);
  if (!info.protected && !broadcast?.hostControlSecret) return true;
  const hostSecret = String(req.headers['x-host-secret'] || (req.body as any)?.hostControlSecret || '').trim();
  if (broadcast?.hostControlSecret && hostSecret && hostSecret === broadcast.hostControlSecret) {
    return true;
  }
  const adminCheck = await verifyAdminRequest(req);
  return adminCheck.ok;
}

async function checkStreamOrEventAccess(
  id: string,
  req: express.Request,
  options?: { allowSingleSessionBypass?: boolean; passCodeOverride?: string; viewerIdOverride?: string }
): Promise<{
  allowed: boolean;
  protected: boolean;
  accessMode: BroadcastAccessMode;
  reason?: string;
  via?: 'public' | 'admin' | 'host' | 'pass';
  pass?: EventAccessPass;
}> {
  const info = isProtectedStreamOrEvent(id);
  if (!info.protected) {
    return { allowed: true, protected: false, accessMode: 'public', via: 'public' };
  }

  const hostSecret = String(req.headers['x-host-secret'] || '').trim();
  if (info.broadcast?.hostControlSecret && hostSecret && hostSecret === info.broadcast.hostControlSecret) {
    return { allowed: true, protected: true, accessMode: info.accessMode, via: 'host' };
  }

  if (extractBearerToken(req)) {
    const admin = await verifyAdminRequest(req);
    if (admin.ok) {
      return { allowed: true, protected: true, accessMode: info.accessMode, via: 'admin' };
    }
  }

  const code = options?.passCodeOverride
    ? options.passCodeOverride.trim().toUpperCase()
    : readPassFromReq(req);
  if (!code) {
    return {
      allowed: false,
      protected: true,
      accessMode: info.accessMode,
      reason: info.accessMode === 'paid' ? 'PAYMENT_OR_PASS_REQUIRED' : 'INVITE_PASS_REQUIRED',
    };
  }

  const pass = passesMap.get(code);
  if (!pass || pass.eventId !== id) {
    return {
      allowed: false,
      protected: true,
      accessMode: info.accessMode,
      reason: 'INVALID_PASS',
    };
  }

  if (pass.revoked) {
    return {
      allowed: false,
      protected: true,
      accessMode: info.accessMode,
      reason: 'PASS_REVOKED',
    };
  }

  const viewerId = options?.viewerIdOverride
    ? options.viewerIdOverride.trim().slice(0, 120)
    : readViewerIdFromReq(req);
  const now = Date.now();
  const SESSION_TTL_MS = 22000;

  if (viewerId && !options?.allowSingleSessionBypass) {
    if (
      pass.activeSessionId &&
      pass.activeSessionId !== viewerId &&
      pass.activeLastSeen &&
      now - pass.activeLastSeen < SESSION_TTL_MS
    ) {
      return {
        allowed: false,
        protected: true,
        accessMode: info.accessMode,
        reason: 'PASS_IN_USE',
      };
    }
    pass.activeSessionId = viewerId;
    pass.activeLastSeen = now;
    scheduleEventsSave();
  }

  return {
    allowed: true,
    protected: true,
    accessMode: info.accessMode,
    via: 'pass',
    pass,
  };
}

function getSafeRequestBaseUrl(req: express.Request): string {
  const protoRaw = String(req.headers['x-forwarded-proto'] || req.protocol || 'http').split(',')[0].trim();
  const proto = protoRaw === 'https' ? 'https' : 'http';
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || 'localhost:3000')
    .split(',')[0]
    .trim()
    .replace(/[^a-zA-Z0-9.:-]/g, '');
  return `${proto}://${host}`;
}

async function issuePassForApprovedMpPayment(order: EventPaymentOrder, mpPayment: any): Promise<string | null> {
  if (!mpPayment) return null;
  const status = String(mpPayment.status || '').toLowerCase();
  const extRef = String(mpPayment.external_reference || '');
  const amount = Number(mpPayment.transaction_amount || 0);
  const currency = String(mpPayment.currency_id || 'ARS').toUpperCase();

  if (status !== 'approved' || extRef !== order.id || amount < order.amountArs || currency !== 'ARS') {
    if (status === 'rejected' || status === 'cancelled') {
      order.status = status === 'cancelled' ? 'cancelled' : 'rejected';
      order.mpPaymentId = String(mpPayment.id || order.mpPaymentId || '');
      scheduleEventsSave();
    }
    return null;
  }

  if (order.status === 'approved' && order.passCode && passesMap.has(order.passCode)) {
    return order.passCode;
  }

  const pass = createPassRecord({
    eventId: order.eventId,
    type: 'paid',
    buyerName: order.buyerName,
    buyerEmail: order.buyerEmail,
    orderId: order.id,
  });

  order.status = 'approved';
  order.paidAt = Date.now();
  order.mpPaymentId = String(mpPayment.id || '');
  order.passCode = pass.code;
  saveEventsNow();
  return pass.code;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));
  app.use(express.text({ type: 'text/plain', limit: '64kb' }));

  app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, PUT, DELETE, OPTIONS');
    res.setHeader(
      'Access-Control-Allow-Headers',
      'Content-Type, Authorization, x-broadcast-id, x-relay-session, x-relay-seq, x-relay-mime, x-relay-keyframe, x-access-pass, x-host-secret, x-viewer-id'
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

  // Studio & WebRTC signaling routes (with private & paid event access enforcement)
  app.post('/api/studio/start', async (req, res) => {
    const body = req.body || {};
    const requestedAccessMode: BroadcastAccessMode =
      body.accessMode === 'private_free' || body.accessMode === 'paid' ? body.accessMode : 'public';

    const requestedId =
      typeof body.id === 'string' && body.id.trim() ? body.id.trim().slice(0, 120) : '';
    const existingEvent = requestedId
      ? eventsMap.get(requestedId) || (await hydrateSingleEventFromFirestore(requestedId))
      : undefined;

    if (existingEvent || requestedId.startsWith('evt_') || requestedAccessMode === 'paid') {
      const adminCheck = await verifyAdminRequest(req);
      if (!adminCheck.ok) {
        res.status(adminCheck.status).json({ success: false, error: adminCheck.error });
        return;
      }
    }

    const id = existingEvent
      ? existingEvent.id
      : requestedAccessMode === 'private_free'
        ? requestedId && requestedId.startsWith('studio_priv_')
          ? requestedId
          : `studio_priv_${crypto.randomBytes(5).toString('hex')}`
        : requestedId || `studio_${Date.now()}`;

    const finalAccessMode: BroadcastAccessMode = existingEvent
      ? existingEvent.accessMode
      : requestedAccessMode;

    const hostControlSecret = crypto.randomBytes(24).toString('hex');

    const sanitizedHostOrigin =
      typeof body.hostOrigin === 'string' && /^https?:\/\/[a-zA-Z0-9.-]+(:\d+)?$/.test(body.hostOrigin.trim())
        ? body.hostOrigin.trim()
        : undefined;

    const broadcast: ServerStudioBroadcast = {
      id,
      title:
        existingEvent?.title ||
        (typeof body.title === 'string' && body.title.trim()
          ? body.title.trim()
          : 'Transmisión en Vivo desde el Estudio'),
      streamer:
        existingEvent?.streamer ||
        (typeof body.streamer === 'string' && body.streamer.trim()
          ? body.streamer.trim()
          : 'Conductor StreamFLIX'),
      category:
        existingEvent?.category ||
        (typeof body.category === 'string' && body.category.trim() ? body.category.trim() : 'Streaming'),
      description: existingEvent?.description || (typeof body.description === 'string' ? body.description : ''),
      thumbnailUrl: sanitizeImageInput(existingEvent?.thumbnailUrl || body.thumbnailUrl),
      hostOrigin: sanitizedHostOrigin,
      hostPeerId: typeof body.hostPeerId === 'string' ? body.hostPeerId : undefined,
      roomPeerId: typeof body.roomPeerId === 'string' ? body.roomPeerId : undefined,
      accessMode: finalAccessMode,
      hostControlSecret,
      platform: 'WebRTC',
      isWebRTC: true,
      broadcastType: 'studio_webrtc',
      isLive: true,
      situation: 'live',
      status: 'published',
      featured: finalAccessMode === 'public',
      viewerCount: 1,
      startedAt: Date.now(),
      lastHeartbeat: Date.now(),
    };

    studioBroadcasts.set(id, broadcast);
    studioViewerSessions.set(id, new Map());

    let initialPassCode: string | undefined;
    if (existingEvent) {
      existingEvent.status = 'live';
      existingEvent.updatedAt = Date.now();
      saveEventsNow();
    } else if (finalAccessMode === 'private_free') {
      const ev: LiveEventItem = {
        id,
        title: broadcast.title,
        streamer: broadcast.streamer,
        category: broadcast.category,
        description: broadcast.description,
        thumbnailUrl: broadcast.thumbnailUrl,
        accessMode: 'private_free',
        priceArs: 0,
        scheduledAt: new Date().toISOString(),
        showOnHome: false,
        status: 'live',
        ephemeralStudio: true,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      eventsMap.set(id, ev);
      const pass = createPassRecord({ eventId: id, type: 'invite', buyerName: 'Invitación directa' });
      initialPassCode = pass.code;
      saveEventsNow();
    }

    res.json({
      success: true,
      broadcast: sanitizeBroadcastForClient(broadcast),
      hostControlSecret,
      initialPassCode,
    });
  });

  app.post('/api/studio/heartbeat', async (req, res) => {
    const body = req.body || {};
    const broadcastId = typeof body.broadcastId === 'string' ? body.broadcastId : '';
    const b = studioBroadcasts.get(broadcastId);
    const now = Date.now();
    if (b) {
      const authorized = await checkHostOrAdminAuth(broadcastId, req);
      if (!authorized) {
        res.status(403).json({ success: false, error: 'No autorizado' });
        return;
      }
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
      needsUniversalFallback: Boolean(relay && (relay.forceUniversal || now < relay.universalRequestedUntil)),
    });
  });

  app.post('/api/studio/stop', async (req, res) => {
    let body: any = req.body;
    if (typeof body === 'string') {
      try {
        body = JSON.parse(body);
      } catch {
        body = {};
      }
    }
    const broadcastId = typeof body?.broadcastId === 'string' ? body.broadcastId : '';
    if (broadcastId) {
      const authorized = await checkHostOrAdminAuth(broadcastId, req);
      if (!authorized) {
        res.status(403).json({ success: false, error: 'No autorizado' });
        return;
      }
      studioBroadcasts.delete(broadcastId);
      studioViewerSessions.delete(broadcastId);
      studioRelayStreams.delete(broadcastId);
      const ev = eventsMap.get(broadcastId);
      if (ev) {
        if (ev.ephemeralStudio) {
          eventsMap.delete(broadcastId);
          scheduleEventsSave();
        } else if (ev.status === 'live') {
          // Keep scheduled/paid event visible on home & carousel when a test/session broadcast stops
          ev.status = 'scheduled';
          ev.updatedAt = Date.now();
          scheduleEventsSave();
        }
      }
    }
    res.json({ success: true });
  });

  app.get('/api/studio/active', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const now = Date.now();
    for (const [id, b] of studioBroadcasts.entries()) {
      if (now - b.lastHeartbeat > 45000) {
        studioBroadcasts.delete(id);
        studioViewerSessions.delete(id);
        studioRelayStreams.delete(id);
      }
    }
    const includePrivate =
      req.query.includePrivate === '1' && (await verifyAdminRequest(req)).ok;

    const visible = Array.from(studioBroadcasts.values())
      .filter((b) => {
        if (includePrivate) return true;
        return !b.accessMode || b.accessMode === 'public';
      })
      .map((b) => {
        const relay = studioRelayStreams.get(b.id);
        return {
          ...sanitizeBroadcastForClient(b),
          hasLiveRelay: Boolean(relay && now - relay.updatedAt <= 25000),
        };
      });

    res.json({ broadcasts: visible });
  });

  const handleStudioBroadcastGet = async (req: express.Request, res: express.Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const id = String(req.query.id || '');
    const access = await checkStreamOrEventAccess(id, req);
    if (!access.allowed) {
      res.status(403).json({ locked: true, error: access.reason || 'ACCESS_REQUIRED', broadcast: null });
      return;
    }

    const b = studioBroadcasts.get(id);
    if (b && Date.now() - b.lastHeartbeat > 45000) {
      studioBroadcasts.delete(id);
      studioViewerSessions.delete(id);
      studioRelayStreams.delete(id);
      res.json({ broadcast: null });
      return;
    }
    res.json({ broadcast: b ? sanitizeBroadcastForClient(b) : null });
  };
  app.get('/api/studio/stream', handleStudioBroadcastGet);
  app.get('/api/studio/broadcast', handleStudioBroadcastGet);

  // HTTP Live Media Relay (works on 4G/5G phones & firewalled networks when UDP P2P is blocked)
  app.post(
    '/api/studio/relay/chunk',
    express.raw({ type: 'application/octet-stream', limit: '3mb' }),
    async (req, res) => {
      const broadcastId = String(req.headers['x-broadcast-id'] || '').trim();
      const sessionId = String(req.headers['x-relay-session'] || '').trim();
      const seq = Number(req.headers['x-relay-seq'] || '0');
      const mimeType = String(req.headers['x-relay-mime'] || 'video/webm;codecs=vp8,opus');
      const isKeyframeReset = String(req.headers['x-relay-keyframe'] || '') === '1';
      const headerSegment = Number(req.headers['x-relay-segment'] || '-1');
      const buf = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);

      if (!broadcastId || !sessionId || !Number.isFinite(seq) || buf.length === 0) {
        res.status(400).json({ ok: false });
        return;
      }

      if (!(await checkHostOrAdminAuth(broadcastId, req))) {
        res.status(403).json({ ok: false, error: 'FORBIDDEN' });
        return;
      }

      const now = Date.now();
      let state = studioRelayStreams.get(broadcastId);
      if (!state || state.sessionId !== sessionId) {
        state = {
          sessionId,
          mimeType,
          initHeader: null,
          activeSegmentInit: null,
          currentSegment: 0,
          pendingNextKeyframeReset: false,
          forceUniversal: false,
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

      const isWebm = mimeType.toLowerCase().includes('webm');
      if (!isWebm) {
        // Safari/iOS MediaRecorder outputs fragmented/unfragmented MP4 that isn't cross-browser MSE streamable
        state.forceUniversal = true;
        state.universalRequestedUntil = Math.max(state.universalRequestedUntil, now + 20000);
        if (seq > state.latestSeq) state.latestSeq = seq;
        const b = studioBroadcasts.get(broadcastId);
        if (b) b.lastHeartbeat = now;
        res.json({
          ok: true,
          forceUniversal: true,
          needsUniversalFallback: true,
        });
        return;
      }

      const startsWithEbml =
        buf.length >= 4 && buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3;

      if (!state.chunks.some((c) => c.seq === seq)) {
        if (seq === 0 || startsWithEbml) {
          const { initHeader, mediaPart } = splitWebmInitHeader(buf);
          const cleanInit = Buffer.from(initHeader);
          if (seq > 0 || (Number.isFinite(headerSegment) && headerSegment > state.currentSegment)) {
            state.currentSegment =
              Number.isFinite(headerSegment) && headerSegment > state.currentSegment
                ? headerSegment
                : state.currentSegment + 1;
          }
          state.initHeader = cleanInit;
          state.activeSegmentInit = cleanInit;

          if (mediaPart && mediaPart.length > 0) {
            const clusterBuf = Buffer.from(mediaPart);
            const cOff = findWebmClusterOffset(clusterBuf, 0);
            state.pendingNextKeyframeReset = cOff === -1;
            state.chunks.push({
              seq,
              data: clusterBuf,
              ts: now,
              hasCluster: cOff !== -1,
              clusterOffset: cOff !== -1 ? cOff : 0,
              startsWithEbml: false,
              isKeyframeReset: true,
              segmentId: state.currentSegment,
              segmentInitHeader: cleanInit,
            });
          } else {
            // EBML+Tracks header arrived alone without a Cluster; attach initHeader onto the next Cluster chunk
            state.pendingNextKeyframeReset = true;
          }
        } else {
          const chunkCopy = Buffer.from(buf);
          const cOff = findWebmClusterOffset(chunkCopy, 0);
          const isKfReset = Boolean(state.pendingNextKeyframeReset || isKeyframeReset);
          if (state.pendingNextKeyframeReset && cOff !== -1) {
            state.pendingNextKeyframeReset = false;
          }
          state.chunks.push({
            seq,
            data: chunkCopy,
            ts: now,
            hasCluster: cOff !== -1,
            clusterOffset: cOff !== -1 ? cOff : 0,
            startsWithEbml: false,
            isKeyframeReset: isKfReset,
            segmentId: state.currentSegment,
            segmentInitHeader: state.activeSegmentInit || state.initHeader,
          });
        }

        if (seq < state.latestSeq) {
          state.chunks.sort((a, b) => a.seq - b.seq);
        } else {
          state.latestSeq = seq;
        }

        if (state.chunks.length > 65) {
          let trimIdx = -1;
          for (let i = state.chunks.length - 5; i >= 0; i--) {
            if (state.chunks[i].isKeyframeReset && state.chunks[i].hasCluster) {
              trimIdx = i;
              if (state.chunks.length - i >= 18) {
                break;
              }
            }
          }
          const trimTarget = trimIdx > 0 ? Math.min(state.chunks.length - 18, trimIdx) : state.chunks.length - 30;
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
        forceUniversal: false,
        needsUniversalFallback: now < state.universalRequestedUntil,
      });
    }
  );

  app.post(
    '/api/studio/relay/frame',
    express.raw({ type: ['image/jpeg', 'application/octet-stream'], limit: '1mb' }),
    async (req, res) => {
      const broadcastId = String(req.headers['x-broadcast-id'] || '').trim();
      const buf = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      if (!broadcastId || buf.length === 0) {
        res.status(400).json({ ok: false });
        return;
      }
      if (!(await checkHostOrAdminAuth(broadcastId, req))) {
        res.status(403).json({ ok: false, error: 'FORBIDDEN' });
        return;
      }
      const now = Date.now();
      let state = studioRelayStreams.get(broadcastId);
      if (!state) {
        state = {
          sessionId: 'frame_' + now,
          mimeType: 'image/jpeg',
          initHeader: null,
          activeSegmentInit: null,
          currentSegment: 0,
          pendingNextKeyframeReset: false,
          forceUniversal: false,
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
      const b = studioBroadcasts.get(broadcastId);
      if (b) b.lastHeartbeat = now;
      res.json({ ok: true });
    }
  );

  app.post(
    '/api/studio/relay/audio',
    express.raw({ type: ['audio/wav', 'application/octet-stream'], limit: '512kb' }),
    async (req, res) => {
      const broadcastId = String(req.headers['x-broadcast-id'] || '').trim();
      const buf = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      if (!broadcastId || buf.length === 0) {
        res.status(400).json({ ok: false });
        return;
      }
      if (!(await checkHostOrAdminAuth(broadcastId, req))) {
        res.status(403).json({ ok: false, error: 'FORBIDDEN' });
        return;
      }
      const now = Date.now();
      let state = studioRelayStreams.get(broadcastId);
      if (!state) {
        state = {
          sessionId: 'audio_' + now,
          mimeType: 'image/jpeg',
          initHeader: null,
          activeSegmentInit: null,
          currentSegment: 0,
          pendingNextKeyframeReset: false,
          forceUniversal: false,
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
      const b = studioBroadcasts.get(broadcastId);
      if (b) b.lastHeartbeat = now;
      res.json({ ok: true });
    }
  );

  app.get('/api/studio/relay/chunks', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const broadcastId = String(req.query.id || '').trim();
    const viewerId = String(req.query.viewerId || '').trim();
    const clientSession = String(req.query.session || '');
    const after = Number(req.query.after ?? -1);
    const audioAfter = Number(req.query.audioAfter ?? -1);
    const mode = String(req.query.mode || 'mse');

    const access = await checkStreamOrEventAccess(broadcastId, req);
    if (!access.allowed) {
      res.status(403).json({ active: false, locked: true, error: access.reason || 'ACCESS_REQUIRED' });
      return;
    }

    const state = studioRelayStreams.get(broadcastId);
    const now = Date.now();
    if (!state || now - state.updatedAt > 25000) {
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
        frameB64: f && now - f.ts < 10000 ? f.data.toString('base64') : null,
        audioSeq: state.audioSeq,
        audioChunks: selectedAudio.map((a) => ({ seq: a.seq, b64: a.data.toString('base64') })),
      });
      return;
    }

    if (state.forceUniversal) {
      state.universalRequestedUntil = now + 15000;
      res.json({
        active: true,
        forceUniversal: true,
        sessionId: state.sessionId,
        latestSeq: state.latestSeq,
        chunks: [],
      });
      return;
    }

    const needsReset = !clientSession || clientSession !== state.sessionId || after < 0;
    let selectedChunks: Array<{ seq: number; b64: string; initB64?: string }>;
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
      // Pick the most recent clean keyframe+Cluster boundary (prefer one with >=1 trailing chunk if available, else newest)
      let startIndex = -1;
      for (let i = state.chunks.length - 1; i >= 0; i--) {
        if (state.chunks[i].isKeyframeReset && state.chunks[i].hasCluster) {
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
            if (state.chunks.length - 1 - i >= 1 || i === 0) {
              break;
            }
          }
        }
      }
      if (startIndex === -1) {
        startIndex = Math.max(0, state.chunks.length - 6);
      }

      const firstChunk = state.chunks[startIndex];
      const firstInit = firstChunk?.segmentInitHeader || state.initHeader;
      sendInitB64 = firstInit ? firstInit.toString('base64') : null;

      let prevSeg = firstChunk?.segmentId ?? 0;
      selectedChunks = state.chunks.slice(startIndex).map((c, idx) => {
        const buf =
          idx === 0 && c.hasCluster && c.clusterOffset && c.clusterOffset > 0
            ? c.data.subarray(c.clusterOffset)
            : c.data;
        const item: { seq: number; b64: string; initB64?: string } = {
          seq: c.seq,
          b64: buf.toString('base64'),
        };
        if (idx > 0 && c.isKeyframeReset && c.segmentId !== prevSeg && c.segmentInitHeader) {
          item.initB64 = c.segmentInitHeader.toString('base64');
        }
        if (typeof c.segmentId === 'number') {
          prevSeg = c.segmentId;
        }
        return item;
      });
    } else {
      selectedChunks = state.chunks
        .filter((c) => c.seq > after)
        .map((c) => {
          const item: { seq: number; b64: string; initB64?: string } = {
            seq: c.seq,
            b64: c.data.toString('base64'),
          };
          if (c.isKeyframeReset && (c.segmentId ?? 0) > 0 && c.segmentInitHeader) {
            item.initB64 = c.segmentInitHeader.toString('base64');
          }
          return item;
        });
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

  app.post('/api/webrtc/viewer-offer', async (req, res) => {
    const { broadcastId, viewerId, viewerPeerId, offer, candidates } = req.body || {};
    if (typeof broadcastId !== 'string' || typeof viewerId !== 'string' || !offer) {
      res.status(400).json({ success: false, error: 'Invalid offer payload' });
      return;
    }
    const access = await checkStreamOrEventAccess(broadcastId, req);
    if (!access.allowed) {
      res.status(403).json({ success: false, locked: true, error: access.reason || 'ACCESS_REQUIRED' });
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

  app.get('/api/webrtc/broadcaster-poll', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const broadcastId = String(req.query.broadcastId || '');
    if (broadcastId && !(await checkHostOrAdminAuth(broadcastId, req))) {
      res.status(403).json({ offers: [], error: 'FORBIDDEN' });
      return;
    }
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

  app.post('/api/webrtc/host-answer', async (req, res) => {
    const { broadcastId, viewerId, answer, candidates } = req.body || {};
    if (typeof broadcastId !== 'string' || typeof viewerId !== 'string' || !answer) {
      res.status(400).json({ success: false });
      return;
    }
    if (!(await checkHostOrAdminAuth(broadcastId, req))) {
      res.status(403).json({ success: false, error: 'FORBIDDEN' });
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

  app.get('/api/webrtc/viewer-poll', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const broadcastId = String(req.query.broadcastId || '');
    const viewerId = String(req.query.viewerId || '');
    const access = await checkStreamOrEventAccess(broadcastId, req);
    if (!access.allowed) {
      res.status(403).json({ answer: null, locked: true });
      return;
    }
    const sessions = studioViewerSessions.get(broadcastId);
    const session = sessions?.get(viewerId);
    if (session) session.lastSeen = Date.now();
    res.json({ answer: session?.hostAnswer || null });
  });

  app.post('/api/webrtc/candidate', async (req, res) => {
    const { broadcastId, viewerId, sender, candidate } = req.body || {};
    if (typeof broadcastId !== 'string' || typeof viewerId !== 'string' || !candidate) {
      res.status(400).json({ success: false });
      return;
    }
    if (sender === 'host') {
      if (!(await checkHostOrAdminAuth(broadcastId, req))) {
        res.status(403).json({ success: false });
        return;
      }
    } else {
      const access = await checkStreamOrEventAccess(broadcastId, req);
      if (!access.allowed) {
        res.status(403).json({ success: false, locked: true });
        return;
      }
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

  app.get('/api/webrtc/candidates', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const broadcastId = String(req.query.broadcastId || '');
    const viewerId = String(req.query.viewerId || '');
    const recipient = String(req.query.recipient || '');
    if (recipient === 'host') {
      if (!(await checkHostOrAdminAuth(broadcastId, req))) {
        res.status(403).json({ candidates: [] });
        return;
      }
    } else {
      const access = await checkStreamOrEventAccess(broadcastId, req);
      if (!access.allowed) {
        res.status(403).json({ candidates: [], locked: true });
        return;
      }
    }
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
    const { broadcastId, viewerId, accessPass } = req.body || {};
    const sessions = studioViewerSessions.get(broadcastId);
    if (sessions && viewerId) {
      sessions.delete(viewerId);
    }
    if (typeof accessPass === 'string' && accessPass.trim() && typeof viewerId === 'string' && viewerId.trim()) {
      const pass = passesMap.get(accessPass.trim().toUpperCase());
      if (pass && pass.activeSessionId === viewerId.trim()) {
        pass.activeSessionId = undefined;
        pass.activeLastSeen = undefined;
        scheduleEventsSave();
      }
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

  // -------------------------------------------------------------------------
  // Public Events Discovery, Paywall Status, Pass Validation & Recovery
  // -------------------------------------------------------------------------

  app.get('/api/events/public', async (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    await hydrateEventsFromFirestore(false);
    const now = Date.now();
    const list = Array.from(eventsMap.values())
      .filter(
        (ev) =>
          !ev.ephemeralStudio &&
          ev.showOnHome &&
          ev.status !== 'cancelled' &&
          !(ev.status === 'ended' && ev.endedByAdmin)
      )
      .map((ev) => {
        const b = studioBroadcasts.get(ev.id);
        const isLiveNow = Boolean(b && now - b.lastHeartbeat <= 45000);
        return {
          id: ev.id,
          title: ev.title,
          streamer: ev.streamer,
          category: ev.category,
          description: ev.description,
          thumbnailUrl: ev.thumbnailUrl,
          accessMode: ev.accessMode,
          isPrivate: true,
          priceArs: ev.priceArs,
          scheduledAt: ev.scheduledAt,
          showOnHome: ev.showOnHome,
          eventStatus: isLiveNow ? 'live' : ev.status === 'ended' && !ev.endedByAdmin ? 'scheduled' : ev.status,
          platform: 'WebRTC',
          isWebRTC: true,
          broadcastType: 'studio_webrtc',
          isLive: isLiveNow,
          situation: isLiveNow ? 'live' : 'offline',
          viewerCount: isLiveNow ? b?.viewerCount || 1 : 0,
          tags: [ev.accessMode === 'paid' ? 'Evento Pago' : 'Privado', ev.category],
        };
      })
      .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());

    res.json({ events: list });
  });

  app.get('/api/events/access-status', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const eventId = String(req.query.eventId || '').trim();
    if (!eventId) {
      res.status(400).json({ error: 'Falta eventId' });
      return;
    }

    const ev = eventsMap.get(eventId) || (await hydrateSingleEventFromFirestore(eventId));
    const b = studioBroadcasts.get(eventId);
    const now = Date.now();
    const isLiveNow = Boolean(b && now - b.lastHeartbeat <= 45000);

    if (!ev && (!b || !b.accessMode || b.accessMode === 'public')) {
      res.json({
        protected: false,
        locked: false,
        accessMode: 'public',
        isLiveNow,
        event: null,
      });
      return;
    }

    const access = await checkStreamOrEventAccess(eventId, req);
    const safeEvent = ev
      ? {
          id: ev.id,
          title: ev.title,
          streamer: ev.streamer,
          category: ev.category,
          description: ev.description,
          thumbnailUrl: ev.thumbnailUrl,
          accessMode: ev.accessMode,
          priceArs: ev.priceArs,
          scheduledAt: ev.scheduledAt,
          showOnHome: ev.showOnHome,
          status: isLiveNow ? 'live' : ev.status,
          isLiveNow,
        }
      : {
          id: eventId,
          title: b?.title || 'Transmisión Privada',
          streamer: b?.streamer || 'Estudio StreamFLIX',
          category: b?.category || 'Streaming',
          description: b?.description || '',
          thumbnailUrl: b?.thumbnailUrl || '/studio-streamflix-hero.jpg',
          accessMode: b?.accessMode || 'private_free',
          priceArs: 0,
          scheduledAt: new Date(b?.startedAt || now).toISOString(),
          showOnHome: false,
          status: isLiveNow ? 'live' : 'ended',
          isLiveNow,
        };

    res.json({
      protected: true,
      locked: !access.allowed,
      lockReason: access.allowed ? null : access.reason || 'ACCESS_REQUIRED',
      via: access.via || null,
      accessMode: safeEvent.accessMode,
      isLiveNow,
      mpConfigured: Boolean(getMpAccessToken()),
      event: safeEvent,
    });
  });

  app.post('/api/events/validate-pass', async (req, res) => {
    const body = req.body || {};
    const eventId = typeof body.eventId === 'string' ? body.eventId.trim() : '';
    const code = typeof body.code === 'string' ? body.code.trim().toUpperCase() : '';
    const viewerId = typeof body.viewerId === 'string' ? body.viewerId.trim() : '';

    if (!eventId || !code) {
      res.status(400).json({ ok: false, error: 'Ingresa un código de acceso válido.' });
      return;
    }

    await hydrateSingleEventFromFirestore(eventId);

    const access = await checkStreamOrEventAccess(eventId, req, {
      passCodeOverride: code,
      viewerIdOverride: viewerId,
    });

    if (!access.allowed) {
      const msg =
        access.reason === 'PASS_IN_USE'
          ? 'Este código ya está activo en otra pantalla simultánea. Cierra la otra sesión o espera unos segundos.'
          : access.reason === 'PASS_REVOKED'
            ? 'Este código de acceso fue revocado por el administrador.'
            : 'El código ingresado no es válido para este evento.';
      res.status(403).json({ ok: false, reason: access.reason, error: msg });
      return;
    }

    res.json({ ok: true, code, eventId });
  });

  app.post('/api/events/recover-pass', (req, res) => {
    const body = req.body || {};
    const eventId = typeof body.eventId === 'string' ? body.eventId.trim() : '';
    const buyerEmail = typeof body.buyerEmail === 'string' ? body.buyerEmail.trim().toLowerCase() : '';
    if (!eventId || !buyerEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(buyerEmail)) {
      res.status(400).json({ ok: false, error: 'Ingresa un email válido.' });
      return;
    }

    const matchingOrder = Array.from(ordersMap.values())
      .filter(
        (o) =>
          o.eventId === eventId &&
          o.buyerEmail.toLowerCase() === buyerEmail &&
          o.status === 'approved' &&
          o.passCode
      )
      .sort((a, b) => (b.paidAt || b.createdAt) - (a.paidAt || a.createdAt))[0];

    if (!matchingOrder?.passCode) {
      res.status(404).json({
        ok: false,
        error: 'No encontramos un pago aprobado con ese email para este evento.',
      });
      return;
    }

    const pass = passesMap.get(matchingOrder.passCode);
    if (!pass || pass.revoked) {
      res.status(403).json({ ok: false, error: 'La entrada asociada fue revocada.' });
      return;
    }

    res.json({ ok: true, passCode: pass.code });
  });

  // -------------------------------------------------------------------------
  // Mercado Pago Checkout Pro Integration (Server-side pricing & verification)
  // -------------------------------------------------------------------------

  app.get('/api/payments/mercadopago/status', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const token = getMpAccessToken();
    res.json({
      configured: Boolean(token),
      isSandbox: token.startsWith('TEST-'),
    });
  });

  app.post('/api/payments/mercadopago/create-preference', async (req, res) => {
    const mpToken = getMpAccessToken();
    if (!mpToken) {
      res.status(503).json({
        ok: false,
        configured: false,
        error: 'MERCADOPAGO_ACCESS_TOKEN_MISSING',
        message:
          'Mercado Pago aún no está configurado en el servidor (falta MERCADOPAGO_ACCESS_TOKEN). Contacta al administrador.',
      });
      return;
    }

    const body = req.body || {};
    const eventId = typeof body.eventId === 'string' ? body.eventId.trim() : '';
    const buyerName = typeof body.buyerName === 'string' ? body.buyerName.trim().slice(0, 80) : '';
    const buyerEmail = typeof body.buyerEmail === 'string' ? body.buyerEmail.trim().toLowerCase().slice(0, 120) : '';

    const ev = eventsMap.get(eventId) || (await hydrateSingleEventFromFirestore(eventId));
    if (!ev || ev.accessMode !== 'paid' || !Number.isFinite(ev.priceArs) || ev.priceArs <= 0) {
      res.status(404).json({ ok: false, error: 'Evento pago no encontrado o sin importe válido.' });
      return;
    }
    if (ev.status === 'cancelled' || (ev.status === 'ended' && ev.endedByAdmin)) {
      res.status(400).json({ ok: false, error: 'Este evento ya finalizó o fue cancelado.' });
      return;
    }
    if (!buyerName || buyerName.length < 2) {
      res.status(400).json({ ok: false, error: 'Ingresa tu nombre y apellido.' });
      return;
    }
    if (!buyerEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(buyerEmail)) {
      res.status(400).json({ ok: false, error: 'Ingresa un email válido para tu entrada.' });
      return;
    }

    const orderId = `ord_${crypto.randomBytes(8).toString('hex')}`;
    const order: EventPaymentOrder = {
      id: orderId,
      eventId: ev.id,
      eventTitle: ev.title,
      buyerName,
      buyerEmail,
      amountArs: Math.round(ev.priceArs * 100) / 100,
      currency: 'ARS',
      status: 'pending',
      createdAt: Date.now(),
    };

    const baseUrl = getSafeRequestBaseUrl(req);
    const backSuccess = `${baseUrl}/stream/${encodeURIComponent(ev.id)}?orderId=${encodeURIComponent(order.id)}&mp_status=approved`;
    const backPending = `${baseUrl}/stream/${encodeURIComponent(ev.id)}?orderId=${encodeURIComponent(order.id)}&mp_status=pending`;
    const backFailure = `${baseUrl}/stream/${encodeURIComponent(ev.id)}?orderId=${encodeURIComponent(order.id)}&mp_status=failure`;

    const prefPayload: Record<string, any> = {
      items: [
        {
          id: ev.id,
          title: `Entrada StreamFLIX: ${ev.title}`.slice(0, 200),
          description: `${ev.streamer} • Acceso individual en vivo`.slice(0, 240),
          quantity: 1,
          currency_id: 'ARS',
          unit_price: order.amountArs,
        },
      ],
      payer: {
        name: buyerName,
        email: buyerEmail,
      },
      external_reference: order.id,
      back_urls: {
        success: backSuccess,
        pending: backPending,
        failure: backFailure,
      },
      binary_mode: true,
      statement_descriptor: 'STREAMFLIX LIVE',
    };

    if (baseUrl.startsWith('https://')) {
      prefPayload.auto_return = 'approved';
      prefPayload.notification_url = `${baseUrl}/api/payments/mercadopago/webhook`;
    }

    try {
      const mpRes = await fetch('https://api.mercadopago.com/checkout/preferences', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${mpToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(prefPayload),
        signal: AbortSignal.timeout(10000),
      });

      const mpData = (await mpRes.json()) as any;
      if (!mpRes.ok || (!mpData?.init_point && !mpData?.sandbox_init_point)) {
        res.status(502).json({
          ok: false,
          error: mpData?.message || 'No se pudo iniciar el checkout con Mercado Pago.',
        });
        return;
      }

      const isSandboxToken = mpToken.startsWith('TEST-');
      order.mpPreferenceId = String(mpData.id || '');
      order.mpInitPoint = isSandboxToken
        ? String(mpData.sandbox_init_point || mpData.init_point)
        : String(mpData.init_point || mpData.sandbox_init_point);
      ordersMap.set(order.id, order);
      saveEventsNow();

      res.json({
        ok: true,
        orderId: order.id,
        isSandbox: isSandboxToken,
        initPoint: order.mpInitPoint,
        sandboxInitPoint: mpData.sandbox_init_point || order.mpInitPoint,
      });
    } catch {
      res.status(502).json({
        ok: false,
        error: 'Error de conexión con Mercado Pago. Intenta nuevamente.',
      });
    }
  });

  app.get('/api/payments/mercadopago/verify', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const orderId = String(req.query.orderId || '').trim();
    const rawPaymentId = String(req.query.paymentId || req.query.payment_id || req.query.collection_id || '').trim();

    if (!orderId) {
      res.status(400).json({ ok: false, error: 'Falta orderId' });
      return;
    }

    const order = ordersMap.get(orderId);
    if (!order) {
      res.status(404).json({ ok: false, error: 'Orden de compra no encontrada.' });
      return;
    }

    if (order.status === 'approved' && order.passCode) {
      res.json({ ok: true, status: 'approved', passCode: order.passCode, orderId: order.id });
      return;
    }

    const mpToken = getMpAccessToken();
    if (!mpToken) {
      res.status(503).json({ ok: false, error: 'MERCADOPAGO_ACCESS_TOKEN_MISSING' });
      return;
    }

    try {
      let verifiedPayment: any = null;
      if (rawPaymentId && /^\d{1,24}$/.test(rawPaymentId)) {
        const payRes = await fetch(`https://api.mercadopago.com/v1/payments/${rawPaymentId}`, {
          headers: { Authorization: `Bearer ${mpToken}` },
          signal: AbortSignal.timeout(8000),
        });
        if (payRes.ok) {
          verifiedPayment = await payRes.json();
        }
      }

      if (!verifiedPayment) {
        const searchRes = await fetch(
          `https://api.mercadopago.com/v1/payments/search?external_reference=${encodeURIComponent(order.id)}&sort=date_created&criteria=desc`,
          {
            headers: { Authorization: `Bearer ${mpToken}` },
            signal: AbortSignal.timeout(8000),
          }
        );
        if (searchRes.ok) {
          const searchJson = (await searchRes.json()) as any;
          const results = Array.isArray(searchJson?.results) ? searchJson.results : [];
          verifiedPayment =
            results.find((p: any) => String(p?.status || '').toLowerCase() === 'approved') || results[0] || null;
        }
      }

      if (verifiedPayment) {
        const issuedCode = await issuePassForApprovedMpPayment(order, verifiedPayment);
        if (issuedCode) {
          res.json({ ok: true, status: 'approved', passCode: issuedCode, orderId: order.id });
          return;
        }
      }

      res.json({ ok: false, status: order.status, passCode: null, orderId: order.id });
    } catch {
      res.status(502).json({ ok: false, error: 'No se pudo consultar el estado del pago.' });
    }
  });

  app.post('/api/payments/mercadopago/webhook', async (req, res) => {
    const mpToken = getMpAccessToken();
    const webhookSecret = (process.env.MERCADOPAGO_WEBHOOK_SECRET || '').trim();
    const queryDataId = String((req.query['data.id'] as string) || (req.query.id as string) || '').trim();
    const bodyDataId = String((req.body as any)?.data?.id || (req.body as any)?.id || '').trim();
    const paymentId = queryDataId || bodyDataId;
    const topic = String((req.query.topic as string) || (req.query.type as string) || (req.body as any)?.type || '').toLowerCase();

    if (webhookSecret && paymentId) {
      const sigHeader = String(req.headers['x-signature'] || '');
      const reqIdHeader = String(req.headers['x-request-id'] || '');
      const parts = Object.fromEntries(
        sigHeader.split(',').map((kv) => {
          const [k, v] = kv.trim().split('=');
          return [k, v];
        })
      );
      if (parts.ts && parts.v1) {
        const manifest = `id:${paymentId};request-id:${reqIdHeader};ts:${parts.ts};`;
        const expected = crypto.createHmac('sha256', webhookSecret).update(manifest).digest('hex');
        const bufA = Buffer.from(parts.v1, 'utf8');
        const bufB = Buffer.from(expected, 'utf8');
        if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
          res.status(401).json({ received: false });
          return;
        }
      }
    }

    if (mpToken && paymentId && /^\d{1,24}$/.test(paymentId) && (!topic || topic.includes('payment'))) {
      try {
        const payRes = await fetch(`https://api.mercadopago.com/v1/payments/${paymentId}`, {
          headers: { Authorization: `Bearer ${mpToken}` },
          signal: AbortSignal.timeout(8000),
        });
        if (payRes.ok) {
          const payment = (await payRes.json()) as any;
          const orderId = String(payment?.external_reference || '').trim();
          const order = orderId ? ordersMap.get(orderId) : undefined;
          if (order) {
            await issuePassForApprovedMpPayment(order, payment);
          }
        }
      } catch {}
    }

    res.status(200).json({ received: true });
  });

  // -------------------------------------------------------------------------
  // Admin Events, Invitations & Ticket Sales Management (Master Admin Only)
  // -------------------------------------------------------------------------

  app.get('/api/admin/events', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const admin = await verifyAdminRequest(req);
    if (!admin.ok) {
      res.status(admin.status).json({ error: admin.error });
      return;
    }

    await hydrateEventsFromFirestore(false);
    const now = Date.now();
    const events = Array.from(eventsMap.values())
      .map((ev) => {
        const b = studioBroadcasts.get(ev.id);
        const isLiveNow = Boolean(b && now - b.lastHeartbeat <= 45000);
        const evPasses = Array.from(passesMap.values()).filter((p) => p.eventId === ev.id);
        const evOrders = Array.from(ordersMap.values()).filter((o) => o.eventId === ev.id);
        const approvedOrders = evOrders.filter((o) => o.status === 'approved');
        const revenueArs = approvedOrders.reduce((acc, o) => acc + (o.amountArs || 0), 0);
        return {
          ...ev,
          isLiveNow,
          passesCount: evPasses.filter((p) => !p.revoked).length,
          paidTicketsCount: approvedOrders.length,
          revenueArs,
        };
      })
      .sort((a, b) => b.createdAt - a.createdAt);

    const passes = Array.from(passesMap.values())
      .map((p) => ({
        ...p,
        inUseNow: Boolean(p.activeSessionId && p.activeLastSeen && now - p.activeLastSeen < 22000),
      }))
      .sort((a, b) => b.createdAt - a.createdAt);

    const orders = Array.from(ordersMap.values()).sort((a, b) => b.createdAt - a.createdAt);

    res.json({
      mpConfigured: Boolean(getMpAccessToken()),
      events,
      passes,
      orders,
    });
  });

  app.post('/api/admin/events', async (req, res) => {
    const admin = await verifyAdminRequest(req);
    if (!admin.ok) {
      res.status(admin.status).json({ error: admin.error });
      return;
    }

    const body = req.body || {};
    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 140) : '';
    const streamer = typeof body.streamer === 'string' ? body.streamer.trim().slice(0, 100) : '';
    const category = typeof body.category === 'string' && body.category.trim() ? body.category.trim().slice(0, 60) : 'Streaming';
    const description = typeof body.description === 'string' ? body.description.trim().slice(0, 600) : '';
    const accessMode: EventAccessMode = body.accessMode === 'private_free' ? 'private_free' : 'paid';
    const rawPrice = Number(body.priceArs);
    const priceArs = accessMode === 'paid' ? Math.round(rawPrice * 100) / 100 : 0;
    const scheduledAt = typeof body.scheduledAt === 'string' && body.scheduledAt.trim()
      ? body.scheduledAt.trim()
      : new Date(Date.now() + 3600 * 1000).toISOString();
    const showOnHome = typeof body.showOnHome === 'boolean' ? body.showOnHome : accessMode === 'paid';
    const thumbnailUrl = sanitizeImageInput(body.thumbnailUrl);

    if (!title || !streamer) {
      res.status(400).json({ error: 'El título y el canal/artista son obligatorios.' });
      return;
    }
    if (accessMode === 'paid' && (!Number.isFinite(priceArs) || priceArs <= 0)) {
      res.status(400).json({ error: 'Indica un importe en pesos (ARS) mayor a 0 para eventos pagos.' });
      return;
    }
    if (Number.isNaN(new Date(scheduledAt).getTime())) {
      res.status(400).json({ error: 'Fecha y hora del evento inválidas.' });
      return;
    }

    const id = `evt_${crypto.randomBytes(6).toString('hex')}`;
    const eventItem: LiveEventItem = {
      id,
      title,
      streamer,
      category,
      description,
      thumbnailUrl,
      accessMode,
      priceArs,
      scheduledAt: new Date(scheduledAt).toISOString(),
      showOnHome,
      status: 'scheduled',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    eventsMap.set(id, eventItem);

    let initialPass: EventAccessPass | null = null;
    if (accessMode === 'private_free') {
      initialPass = createPassRecord({ eventId: id, type: 'invite', buyerName: 'Pase inicial' });
    }
    saveEventsNow();

    res.json({ ok: true, event: eventItem, initialPass });
  });

  app.patch('/api/admin/events/:id', async (req, res) => {
    const admin = await verifyAdminRequest(req);
    if (!admin.ok) {
      res.status(admin.status).json({ error: admin.error });
      return;
    }
    const id = String(req.params.id || '');
    const ev = eventsMap.get(id) || (await hydrateSingleEventFromFirestore(id));
    if (!ev) {
      res.status(404).json({ error: 'Evento no encontrado.' });
      return;
    }
    const body = req.body || {};

    if (typeof body.title === 'string') {
      const t = body.title.trim().slice(0, 140);
      if (!t) {
        res.status(400).json({ error: 'El título no puede estar vacío.' });
        return;
      }
      ev.title = t;
    }
    if (typeof body.streamer === 'string') {
      const s = body.streamer.trim().slice(0, 100);
      if (!s) {
        res.status(400).json({ error: 'El canal/organizador no puede estar vacío.' });
        return;
      }
      ev.streamer = s;
    }
    if (typeof body.category === 'string' && body.category.trim()) {
      ev.category = body.category.trim().slice(0, 60);
    }
    if (typeof body.description === 'string') {
      ev.description = body.description.trim().slice(0, 600);
    }
    if (body.accessMode === 'paid' || body.accessMode === 'private_free') {
      ev.accessMode = body.accessMode;
      if (ev.accessMode === 'private_free') {
        ev.priceArs = 0;
      }
    }
    if (body.priceArs !== undefined && ev.accessMode === 'paid') {
      const parsedPrice = Number(body.priceArs);
      if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
        res.status(400).json({ error: 'Indica un importe en pesos (ARS) mayor a 0.' });
        return;
      }
      ev.priceArs = Math.round(parsedPrice * 100) / 100;
    }
    if (typeof body.scheduledAt === 'string' && body.scheduledAt.trim()) {
      const parsedDate = new Date(body.scheduledAt.trim());
      if (Number.isNaN(parsedDate.getTime())) {
        res.status(400).json({ error: 'Fecha y hora del evento inválidas.' });
        return;
      }
      ev.scheduledAt = parsedDate.toISOString();
    }
    if (typeof body.thumbnailUrl === 'string') {
      ev.thumbnailUrl = sanitizeImageInput(body.thumbnailUrl);
    }
    if (typeof body.showOnHome === 'boolean') ev.showOnHome = body.showOnHome;
    if (body.status === 'scheduled' || body.status === 'live' || body.status === 'ended' || body.status === 'cancelled') {
      ev.status = body.status;
      ev.endedByAdmin = body.status === 'ended';
    }

    ev.updatedAt = Date.now();
    const activeBroadcast = studioBroadcasts.get(id);
    if (activeBroadcast) {
      activeBroadcast.title = ev.title;
      activeBroadcast.streamer = ev.streamer;
      activeBroadcast.category = ev.category;
      activeBroadcast.description = ev.description;
      activeBroadcast.thumbnailUrl = ev.thumbnailUrl;
      activeBroadcast.accessMode = ev.accessMode;
    }
    saveEventsNow();
    res.json({ ok: true, event: ev });
  });

  app.delete('/api/admin/events/:id', async (req, res) => {
    const admin = await verifyAdminRequest(req);
    if (!admin.ok) {
      res.status(admin.status).json({ error: admin.error });
      return;
    }
    const id = String(req.params.id || '');
    if (!eventsMap.has(id)) {
      res.status(404).json({ error: 'Evento no encontrado.' });
      return;
    }
    eventsMap.delete(id);
    studioBroadcasts.delete(id);
    studioViewerSessions.delete(id);
    studioRelayStreams.delete(id);
    for (const [code, p] of passesMap.entries()) {
      if (p.eventId === id) passesMap.delete(code);
    }
    saveEventsNow();
    res.json({ ok: true });
  });

  app.post('/api/admin/events/:id/passes', async (req, res) => {
    const admin = await verifyAdminRequest(req);
    if (!admin.ok) {
      res.status(admin.status).json({ error: admin.error });
      return;
    }
    const id = String(req.params.id || '');
    let ev = eventsMap.get(id);
    if (!ev) {
      const activeBroadcast = studioBroadcasts.get(id);
      if (activeBroadcast && activeBroadcast.accessMode === 'private_free') {
        ev = {
          id,
          title: activeBroadcast.title,
          streamer: activeBroadcast.streamer,
          category: activeBroadcast.category,
          description: activeBroadcast.description,
          thumbnailUrl: activeBroadcast.thumbnailUrl,
          accessMode: 'private_free',
          priceArs: 0,
          scheduledAt: new Date(activeBroadcast.startedAt).toISOString(),
          showOnHome: false,
          status: 'live',
          ephemeralStudio: true,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
        eventsMap.set(id, ev);
      }
    }
    if (!ev) {
      res.status(404).json({ error: 'Evento no encontrado.' });
      return;
    }
    const body = req.body || {};
    const quantity = Math.max(1, Math.min(25, Math.floor(Number(body.quantity) || 1)));
    const guestName = typeof body.guestName === 'string' ? body.guestName.trim().slice(0, 80) : '';
    const guestEmail = typeof body.guestEmail === 'string' ? body.guestEmail.trim().toLowerCase().slice(0, 120) : '';

    const created: EventAccessPass[] = [];
    for (let i = 0; i < quantity; i++) {
      created.push(
        createPassRecord({
          eventId: id,
          type: 'invite',
          buyerName: guestName || (quantity > 1 ? `Invitación #${i + 1}` : 'Invitación'),
          buyerEmail: guestEmail || undefined,
        })
      );
    }
    saveEventsNow();
    res.json({ ok: true, passes: created });
  });

  app.delete('/api/admin/passes/:code', async (req, res) => {
    const admin = await verifyAdminRequest(req);
    if (!admin.ok) {
      res.status(admin.status).json({ error: admin.error });
      return;
    }
    const code = String(req.params.code || '').trim().toUpperCase();
    const pass = passesMap.get(code);
    if (!pass) {
      res.status(404).json({ error: 'Código no encontrado.' });
      return;
    }
    pass.revoked = true;
    pass.activeSessionId = undefined;
    pass.activeLastSeen = undefined;
    saveEventsNow();
    res.json({ ok: true, pass });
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
