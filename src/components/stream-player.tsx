'use client';

import type { Stream } from '@/lib/data';
import { useEffect, useMemo, useState } from 'react';
import { MonitorOff, Zap, Loader2, ExternalLink, RefreshCw, CalendarDays, Radio, Play } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import WebRTCPlayer from './webrtc-player';
import StreamFlixLogo from './streamflix-logo';
import {
  findMasterChannel,
  cleanLiveVideoId,
  sanitizeDiscoveredVideoId,
  normalizeImageUrl,
  extractTwitchChannel,
  extractKickChannel,
} from '@/lib/stream-catalog';

interface StreamPlayerProps {
  stream: Stream;
  isLive?: boolean;
  liveVideoId?: string;
  apiStatus?: 'live' | 'offline' | 'loading' | 'error' | 'unknown';
  preferChannelLiveEmbed?: boolean;
  embedBlocked?: boolean;
  latestVideoId?: string | null;
  latestTitle?: string | null;
  muted?: boolean;
  onRetry?: () => void;
  accessPass?: string;
  viewerSessionId?: string;
  idToken?: string;
  onAccessDenied?: (reason: string) => void;
}

export default function StreamPlayer({
  stream,
  liveVideoId: discoveredVideoId,
  isLive = true,
  apiStatus = 'live',
  preferChannelLiveEmbed = false,
  embedBlocked = false,
  latestVideoId = null,
  latestTitle = null,
  muted = false,
  onRetry,
  accessPass,
  viewerSessionId,
  idToken,
  onAccessDenied,
}: StreamPlayerProps) {
  const platform = (stream.platform || 'YouTube').toLowerCase();
  const [playLatestVod, setPlayLatestVod] = useState(false);

  useEffect(() => {
    setPlayLatestVod(false);
  }, [stream.id, discoveredVideoId, isLive]);

  const isWebRTC =
    stream.isWebRTC ||
    platform === 'webrtc' ||
    stream.broadcastType === 'studio_webrtc' ||
    (stream.id &&
      (String(stream.id).startsWith('studio_') ||
        String(stream.id).startsWith('live-') ||
        String(stream.id).startsWith('evt_')));

  const master = useMemo(() => findMasterChannel(stream), [stream]);
  const cleanDiscovered = useMemo(() => sanitizeDiscoveredVideoId(discoveredVideoId), [discoveredVideoId]);
  const cleanLatestVod = useMemo(() => sanitizeDiscoveredVideoId(latestVideoId), [latestVideoId]);

  const embedUrl = useMemo(() => {
    if (!stream || isWebRTC) return null;

    const isMutedParam = muted ? '1' : '0';
    const isMutedBool = muted ? 'true' : 'false';

    if (platform === 'youtube') {
      if (embedBlocked && !playLatestVod) {
        return null;
      }

      if (playLatestVod && cleanLatestVod) {
        return `https://www.youtube.com/embed/${cleanLatestVod}?autoplay=1&mute=${isMutedParam}&rel=0&modestbranding=1&playsinline=1&enablejsapi=1`;
      }

      const cleanFallback =
        cleanLiveVideoId(stream.liveVideoId) || cleanLiveVideoId(master?.liveVideoId);
      const ucCandidate = (stream.platformChannelId || master?.platformChannelId || '').trim();
      const validUcId = /^UC[a-zA-Z0-9_-]{20,26}$/.test(ucCandidate) ? ucCandidate : '';
      const canUseChannelLiveEmbed = Boolean(master?.supportsChannelLiveEmbed && validUcId);

      // Si descubrimos un ID fresco desde la API en vivo, reproducir de inmediato
      if (cleanDiscovered) {
        return `https://www.youtube.com/embed/${cleanDiscovered}?autoplay=1&mute=${isMutedParam}&rel=0&modestbranding=1&playsinline=1&enablejsapi=1`;
      }

      // Mientras realiza el chequeo inicial (solo unos ms), esperar si no hay señal descubierta
      if (apiStatus === 'loading') {
        return null;
      }

      // Si el verificador confirmó que el canal está offline en este momento, mostrar placa
      if (apiStatus === 'offline') {
        return null;
      }

      // Cuando la API no está disponible o el canal soporta live_stream por UC,
      // priorizar la URL oficial autoactualizable de YouTube
      if (preferChannelLiveEmbed && canUseChannelLiveEmbed) {
        return `https://www.youtube.com/embed/live_stream?channel=${encodeURIComponent(validUcId)}&autoplay=1&mute=${isMutedParam}&rel=0&modestbranding=1&playsinline=1&enablejsapi=1`;
      }

      if (cleanFallback) {
        return `https://www.youtube.com/embed/${cleanFallback}?autoplay=1&mute=${isMutedParam}&rel=0&modestbranding=1&playsinline=1&enablejsapi=1`;
      }

      if (canUseChannelLiveEmbed) {
        return `https://www.youtube.com/embed/live_stream?channel=${encodeURIComponent(validUcId)}&autoplay=1&mute=${isMutedParam}&rel=0&modestbranding=1&playsinline=1&enablejsapi=1`;
      }

      return null;
    }

    if (platform === 'twitch') {
      const channel = extractTwitchChannel(
        stream.platformChannelId || master?.platformChannelId || stream.streamUrl,
        stream.streamer
      );
      if (!channel) return null;

      const parentHosts = new Set<string>(['localhost']);
      if (typeof window !== 'undefined') {
        if (window.location.hostname) {
          parentHosts.add(window.location.hostname);
        }
        try {
          const ancestors = window.location.ancestorOrigins;
          if (ancestors) {
            for (let i = 0; i < ancestors.length; i++) {
              try {
                const host = new URL(ancestors[i]).hostname;
                if (host) parentHosts.add(host);
              } catch {}
            }
          }
        } catch {}
        parentHosts.add('aistudio.google.com');
      }

      const parentParams = Array.from(parentHosts)
        .map((host) => `parent=${encodeURIComponent(host)}`)
        .join('&');

      return `https://player.twitch.tv/?channel=${encodeURIComponent(channel)}&${parentParams}&autoplay=true&muted=${isMutedBool}`;
    }

    if (platform === 'kick') {
      const channel = extractKickChannel(
        stream.platformChannelId || master?.platformChannelId || stream.streamUrl,
        stream.streamer
      );
      if (!channel) return null;
      return `https://player.kick.com/${encodeURIComponent(channel)}?autoplay=true&muted=${isMutedBool}`;
    }

    if (stream.streamUrl && (stream.streamUrl.endsWith('.mp4') || stream.streamUrl.startsWith('http'))) {
      return stream.streamUrl;
    }

    return null;
  }, [
    stream,
    master,
    isWebRTC,
    cleanDiscovered,
    cleanLatestVod,
    playLatestVod,
    embedBlocked,
    apiStatus,
    preferChannelLiveEmbed,
    platform,
    muted,
  ]);

  const externalChannelUrl = useMemo(() => {
    if (platform === 'twitch') {
      const ch = extractTwitchChannel(
        stream.platformChannelId || master?.platformChannelId || stream.streamUrl,
        stream.streamer
      );
      return `https://www.twitch.tv/${ch}`;
    }
    if (platform === 'kick') {
      const ch = extractKickChannel(
        stream.platformChannelId || master?.platformChannelId || stream.streamUrl,
        stream.streamer
      );
      return `https://kick.com/${ch}`;
    }
    if (cleanDiscovered) {
      return `https://www.youtube.com/watch?v=${cleanDiscovered}`;
    }
    if (stream.streamUrl && stream.streamUrl.includes('youtube.com')) {
      return stream.streamUrl;
    }
    if (master?.streamUrl) {
      return master.streamUrl;
    }
    const cleanStreamer = (stream.streamer || 'streamflix').toLowerCase().replace(/[^a-z0-9]/g, '');
    return `https://www.youtube.com/@${cleanStreamer}`;
  }, [stream, master, platform, cleanDiscovered]);

  if (isWebRTC) {
    return (
      <WebRTCPlayer
        stream={stream}
        streamId={stream.id}
        muted={muted}
        accessPass={accessPass}
        viewerSessionId={viewerSessionId}
        idToken={idToken}
        onAccessDenied={onAccessDenied}
      />
    );
  }

  const platformLabel =
    platform === 'twitch' ? 'Twitch' : platform === 'kick' ? 'Kick' : 'YouTube';

  if (apiStatus === 'loading' && !embedUrl) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-zinc-950 text-center p-8 rounded-2xl border border-white/5 relative overflow-hidden">
        <div className="bg-[#e50914]/10 p-6 rounded-full mb-5 ring-1 ring-[#e50914]/30">
          <Loader2 className="h-9 w-9 text-[#e50914] animate-spin" />
        </div>
        <h3 className="text-lg sm:text-xl font-bold text-white tracking-tight mb-1.5">
          Conectando señal en vivo...
        </h3>
        <p className="text-zinc-400 text-xs font-medium tracking-wide">
          Sincronizando transmisión en directo de {stream.streamer}
        </p>
      </div>
    );
  }

  const logoUrl = normalizeImageUrl(
    stream.thumbnailUrl ||
      (stream as any).thumbnail ||
      (stream as any).coverUrl ||
      master?.thumbnailUrl
  );

  // El canal SÍ está en vivo en YouTube pero la emisora bloqueó la reproducción incrustada (ej. Telefe)
  if (platform === 'youtube' && embedBlocked && !playLatestVod) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-black text-center p-6 md:p-8 rounded-2xl border border-white/10 relative overflow-hidden shadow-2xl">
        {logoUrl && (
          <div className="absolute inset-0 z-0 opacity-20 blur-3xl scale-125">
            <Image src={logoUrl} alt="" fill className="object-cover" unoptimized />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/85 to-black/65 z-[1]" />

        <div className="relative z-10 flex flex-col items-center gap-5 max-w-lg mx-auto">
          {logoUrl ? (
            <div className="relative w-24 h-24 md:w-28 md:h-28 rounded-2xl overflow-hidden border border-white/20 bg-zinc-900/90 shadow-xl p-2 flex items-center justify-center">
              <Image
                src={logoUrl}
                alt={stream.streamer}
                width={112}
                height={112}
                className="object-contain w-full h-full"
                unoptimized
              />
            </div>
          ) : (
            <StreamFlixLogo className="w-[160px] h-auto" />
          )}

          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-[#e50914] text-white font-black text-[10px] uppercase tracking-widest">
              <Radio className="w-3 h-3 animate-pulse" /> EN VIVO AHORA
            </span>
            <h3 className="text-xl md:text-2xl font-extrabold text-white tracking-tight">
              Transmisión en vivo disponible en YouTube Oficial
            </h3>
            <p className="text-zinc-400 text-xs max-w-md mx-auto">
              {stream.streamer} transmite en directo en este momento, pero restringió la reproducción incrustada fuera de YouTube.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <a
              href={externalChannelUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#e50914] hover:bg-[#c80812] text-white font-bold text-xs transition-colors whitespace-nowrap shadow-lg shadow-red-600/30"
            >
              <ExternalLink className="h-4 w-4" />
              Ver en vivo en YouTube
            </a>

            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-semibold text-xs transition-colors border border-white/15 whitespace-nowrap"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Reintentar aquí
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const showOfflinePlate = !embedUrl && (apiStatus === 'offline' || apiStatus === 'error' || !isLive);

  if (showOfflinePlate) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-black text-center p-6 md:p-8 rounded-2xl border border-white/10 relative overflow-hidden group shadow-2xl">
        {logoUrl && (
          <div className="absolute inset-0 z-0 opacity-20 grayscale blur-3xl scale-125">
            <Image src={logoUrl} alt="" fill className="object-cover" unoptimized />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/80 to-black/60 z-[1]" />

        <div className="relative z-10 flex flex-col items-center gap-5 max-w-lg mx-auto">
          {logoUrl ? (
            <div className="relative w-24 h-24 md:w-28 md:h-28 rounded-2xl overflow-hidden border border-white/20 bg-zinc-900/90 shadow-xl p-2 flex items-center justify-center">
              <Image
                src={logoUrl}
                alt={stream.streamer}
                width={112}
                height={112}
                className="object-contain w-full h-full"
                unoptimized
              />
            </div>
          ) : (
            <StreamFlixLogo className="w-[160px] h-auto" />
          )}

          <div className="space-y-1.5">
            <div className="flex items-center justify-center gap-2 text-zinc-400">
              <div className="h-px w-8 bg-white/20" />
              <MonitorOff className="h-4 w-4 text-[#e50914]" />
              <div className="h-px w-8 bg-white/20" />
            </div>
            <h3 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight leading-none">
              Señal fuera de aire
            </h3>
            <p className="text-zinc-300 font-semibold text-xs md:text-sm uppercase tracking-wider">
              {stream.streamer}
            </p>
          </div>

          <p className="text-zinc-400 text-xs flex items-center gap-1.5">
            <Zap className="h-3.5 w-3.5 text-amber-500" />
            Sin transmisión en directo en este horario
          </p>

          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white hover:bg-zinc-200 text-black font-semibold text-xs transition-colors whitespace-nowrap"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Reintentar señal
              </button>
            )}

            {cleanLatestVod && (
              <button
                type="button"
                onClick={() => setPlayLatestVod(true)}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-white font-semibold text-xs transition-colors border border-white/15 whitespace-nowrap"
                title={latestTitle || 'Reproducir última emisión grabada'}
              >
                <Play className="h-3.5 w-3.5 fill-white" />
                Ver último programa
              </button>
            )}

            <a
              href={externalChannelUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#e50914] hover:bg-[#c80812] text-white font-semibold text-xs transition-colors whitespace-nowrap"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Abrir en {platformLabel}
            </a>

            <Link
              href="/schedule"
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white font-semibold text-xs transition-colors border border-white/15 whitespace-nowrap"
            >
              <CalendarDays className="h-3.5 w-3.5" />
              Ver grilla
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const isDirectVideo =
    embedUrl?.endsWith('.mp4') ||
    (embedUrl?.startsWith('http') &&
      !embedUrl.includes('youtube.com') &&
      !embedUrl.includes('twitch.tv') &&
      !embedUrl.includes('kick.com'));

  return (
    <div className="relative h-full w-full bg-black group/player">
      {isDirectVideo ? (
        <video
          key={embedUrl || 'direct-video'}
          src={embedUrl || undefined}
          autoPlay
          controls
          playsInline
          className="w-full h-full object-contain bg-black shadow-2xl"
        />
      ) : (
        <iframe
          key={embedUrl || 'live-iframe'}
          src={embedUrl || undefined}
          width="100%"
          height="100%"
          allowFullScreen={true}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
          referrerPolicy="strict-origin-when-cross-origin"
          className="border-0 bg-black w-full h-full shadow-2xl"
          title={`${stream.streamer} Live Player`}
        />
      )}

      {playLatestVod && (
        <button
          type="button"
          onClick={() => setPlayLatestVod(false)}
          className="absolute top-3 left-3 z-30 bg-black/80 hover:bg-black text-zinc-200 hover:text-white px-2.5 py-1.5 rounded-lg border border-white/15 backdrop-blur-md text-[11px] font-semibold shadow-xl"
        >
          Último programa • Volver
        </button>
      )}

      <a
        href={externalChannelUrl}
        target="_blank"
        rel="noopener noreferrer"
        title={`Abrir en ${platformLabel} oficial`}
        className="absolute top-3 right-3 z-30 opacity-0 group-hover/player:opacity-100 transition-opacity duration-200 bg-black/75 hover:bg-black text-zinc-200 hover:text-white px-2.5 py-1.5 rounded-lg border border-white/15 backdrop-blur-md text-[11px] font-semibold flex items-center gap-1.5 shadow-xl whitespace-nowrap"
      >
        <ExternalLink className="h-3 w-3 text-[#e50914]" />
        <span>{platformLabel}</span>
      </a>
    </div>
  );
}

