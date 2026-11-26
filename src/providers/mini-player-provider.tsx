'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { Stream } from '@/lib/data';
import Link from 'next/link';
import { X, Maximize2, Volume2, VolumeX, Radio } from 'lucide-react';
import StreamPlayer from '@/components/stream-player';
import { usePathname } from '@/shims/next-navigation';

interface MiniPlayerContextType {
  activeStream: Stream | null;
  addMiniStream: (stream: Stream) => void;
  closeMiniStream: () => void;
}

const MiniPlayerContext = createContext<MiniPlayerContextType>({
  activeStream: null,
  addMiniStream: () => {},
  closeMiniStream: () => {},
});

import { cleanLiveVideoId, findMasterChannel, resolveYoutubeLiveStream } from '@/lib/stream-catalog';

export function MiniPlayerProvider({ children }: { children: React.ReactNode }) {
  const [activeStream, setActiveStream] = useState<Stream | null>(null);
  const [resolvedVideoId, setResolvedVideoId] = useState<string | undefined>(undefined);
  const [miniApiStatus, setMiniApiStatus] = useState<'live' | 'offline' | 'loading'>('live');
  const [preferChannelEmbed, setPreferChannelEmbed] = useState(false);
  const [embedBlocked, setEmbedBlocked] = useState(false);
  const [latestVideoId, setLatestVideoId] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const pathname = usePathname();

  const addMiniStream = useCallback((stream: Stream) => {
    setActiveStream(stream);
    setEmbedBlocked(false);
    setLatestVideoId(null);
    const master = findMasterChannel(stream);
    const cleanExisting =
      cleanLiveVideoId(stream.liveVideoId) || cleanLiveVideoId(master?.liveVideoId);
    setResolvedVideoId(cleanExisting || undefined);
    const isYt = !stream.isWebRTC && (stream.platform || 'YouTube').toLowerCase() === 'youtube';
    const hasFallback = Boolean(cleanExisting || master?.supportsChannelLiveEmbed);
    setMiniApiStatus(isYt && !hasFallback ? 'loading' : 'live');
  }, []);

  const closeMiniStream = useCallback(() => {
    setActiveStream(null);
    setResolvedVideoId(undefined);
    setPreferChannelEmbed(false);
    setEmbedBlocked(false);
    setLatestVideoId(null);
  }, []);

  // Si estamos en la página del canal activo, no debemos mostrar el mini reproductor
  const isViewingSameStream = Boolean(
    activeStream && pathname.startsWith(`/stream/${activeStream.id}`)
  );

  useEffect(() => {
    if (isViewingSameStream) {
      setActiveStream(null);
      setResolvedVideoId(undefined);
      setPreferChannelEmbed(false);
      setEmbedBlocked(false);
      setLatestVideoId(null);
    }
  }, [isViewingSameStream]);

  useEffect(() => {
    if (!activeStream || isViewingSameStream) return;
    const isYt = !activeStream.isWebRTC && (activeStream.platform || 'YouTube').toLowerCase() === 'youtube';
    if (!isYt) {
      setMiniApiStatus('live');
      setEmbedBlocked(false);
      return;
    }
    let cancelled = false;
    const master = findMasterChannel(activeStream);
    const hasFallback = Boolean(
      cleanLiveVideoId(activeStream.liveVideoId) ||
        cleanLiveVideoId(master?.liveVideoId) ||
        master?.supportsChannelLiveEmbed
    );
    resolveYoutubeLiveStream(activeStream).then((res) => {
      if (cancelled) return;
      if (res?.isLive) {
        setPreferChannelEmbed(Boolean(res.apiUnavailable));
        setEmbedBlocked(Boolean(res.embedBlocked));
        setLatestVideoId(res.latestVideoId || null);
        if (res.videoId) setResolvedVideoId(res.videoId);
        setMiniApiStatus('live');
      } else if (res && !res.isLive) {
        setResolvedVideoId(undefined);
        setEmbedBlocked(false);
        setLatestVideoId(res.latestVideoId || null);
        setMiniApiStatus('offline');
      } else {
        setPreferChannelEmbed(hasFallback);
        setEmbedBlocked(false);
        setMiniApiStatus(hasFallback ? 'live' : 'offline');
      }
    });
    return () => {
      cancelled = true;
    };
  }, [activeStream, isViewingSameStream]);

  return (
    <MiniPlayerContext.Provider value={{ activeStream, addMiniStream, closeMiniStream }}>
      {children}
      {activeStream && !isViewingSameStream && (
        <div className="fixed bottom-6 right-6 z-50 w-80 sm:w-96 rounded-2xl border border-white/20 bg-zinc-950/95 backdrop-blur-2xl p-2.5 shadow-[0_10px_40px_rgba(0,0,0,0.8)] animate-in slide-in-from-bottom-6 duration-300">
          {/* Header del Mini Reproductor */}
          <div className="flex items-center justify-between px-2 pb-2">
            <div className="flex items-center gap-2 min-w-0 pr-2">
              <span className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#e50914] text-white font-bold text-[10px] uppercase tracking-wider shrink-0">
                <Radio className="w-2.5 h-2.5" /> VIVO
              </span>
              <span className="text-xs font-bold uppercase tracking-wider text-white truncate">
                {activeStream.streamer || activeStream.title}
              </span>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                onClick={() => setIsMuted(!isMuted)}
                className="text-zinc-400 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition-colors"
                title={isMuted ? 'Activar sonido' : 'Silenciar'}
              >
                {isMuted ? (
                  <VolumeX className="h-4 w-4 text-red-400" />
                ) : (
                  <Volume2 className="h-4 w-4 text-emerald-400" />
                )}
              </button>

              <Link
                href={`/stream/${activeStream.id}`}
                onClick={closeMiniStream}
                className="text-zinc-400 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition-colors"
                title="Ver en pantalla completa"
              >
                <Maximize2 className="h-4 w-4" />
              </Link>

              <button
                onClick={closeMiniStream}
                className="text-zinc-400 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition-colors"
                title="Cerrar minipantalla"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black border border-white/10 shadow-inner">
            <StreamPlayer
              stream={activeStream}
              isLive={miniApiStatus !== 'offline'}
              liveVideoId={resolvedVideoId}
              apiStatus={miniApiStatus}
              preferChannelLiveEmbed={preferChannelEmbed}
              embedBlocked={embedBlocked}
              latestVideoId={latestVideoId}
              muted={isMuted}
            />
          </div>
        </div>
      )}
    </MiniPlayerContext.Provider>
  );
}

export function useMiniPlayer() {
  return useContext(MiniPlayerContext);
}
