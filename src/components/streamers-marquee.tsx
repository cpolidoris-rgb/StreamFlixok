'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import type { Stream, UserProfile } from '@/lib/data';
import { ChevronRight, Pause, Play, Radio, Star } from 'lucide-react';
import { useUser } from '@/firebase/auth/use-user';
import { useFirestore, useMemoFirebase } from '@/firebase/provider';
import { useDoc } from '@/firebase/firestore/use-doc';
import { doc, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import {
  enrichStream,
  formatViewerCount,
  getRealtimeViewerCount,
  isChannelCurrentlyLive,
  normalizeImageUrl,
} from '@/lib/stream-catalog';

interface StreamersMarqueeProps {
  streams: Stream[];
  onViewAll: () => void;
}

interface MarqueeTileProps {
  stream: Stream;
  isFavorite: boolean;
  onToggleFavorite: (e: React.MouseEvent, stream: Stream) => void;
}

function MarqueeTile({ stream, isFavorite, onToggleFavorite }: MarqueeTileProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const thumbUrl = normalizeImageUrl(
    stream.thumbnailUrl ||
      (stream as any).thumbnail ||
      (stream as any).coverUrl ||
      (stream as any).imageUrl ||
      (stream as any).image ||
      (stream as any).posterUrl
  );

  const isCurrentlyLive = isChannelCurrentlyLive(stream);
  const viewerCount = getRealtimeViewerCount(stream);

  return (
    <article
      className={cn(
        'group/tile relative w-[276px] sm:w-[320px] shrink-0 rounded-xl overflow-hidden',
        'bg-zinc-950 border border-white/10 transition-all duration-200 ease-out',
        'hover:border-white/30 hover:-translate-y-1 hover:shadow-[0_20px_45px_rgba(0,0,0,0.85)]'
      )}
    >
      <Link
        href={`/stream/${stream.id}`}
        className="block relative aspect-[16/10] w-full bg-zinc-900 overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e50914]"
      >
        {thumbUrl && !imgFailed ? (
          <img
            src={thumbUrl}
            alt={stream.streamer}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover/tile:scale-105"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-zinc-900 via-zinc-950 to-black flex flex-col items-center justify-center p-4 text-center">
            <Radio className="w-7 h-7 text-[#e50914] mb-2" />
            <span className="text-sm font-bold text-white tracking-tight truncate max-w-full">
              {stream.streamer}
            </span>
          </div>
        )}

        {/* Scrim medido para legibilidad AA sobre cualquier frame */}
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-black/15 pointer-events-none" />

        {/* Brillo superior sutil al pasar el cursor */}
        <div className="absolute inset-0 opacity-0 group-hover/tile:opacity-100 transition-opacity duration-200 bg-gradient-to-tr from-[#e50914]/15 via-transparent to-white/5 pointer-events-none" />

        {/* Etiqueta EN VIVO limpia sin píldora decorativa */}
        {isCurrentlyLive && (
          <div className="absolute top-3 left-3 z-20">
            <span className="inline-flex items-center gap-1 bg-[#e50914] text-white font-bold text-[10px] uppercase tracking-wider px-2 py-0.5 rounded shadow-md">
              EN VIVO
            </span>
          </div>
        )}

        {/* Botón de reproducción en el centro al hacer hover */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover/tile:opacity-100 transition-opacity duration-200 pointer-events-none z-20">
          <div className="w-12 h-12 rounded-full bg-white text-black flex items-center justify-center shadow-2xl transform scale-90 group-hover/tile:scale-100 transition-transform duration-200">
            <Play className="h-5 w-5 fill-black ml-0.5" />
          </div>
        </div>

        {/* Lower-third editorial integrado */}
        <div className="absolute inset-x-0 bottom-0 z-20 p-4 space-y-1">
          <h3 className="text-base font-bold text-white tracking-tight truncate leading-tight">
            {stream.streamer}
          </h3>
          <p className="text-xs text-zinc-300 truncate">{stream.title}</p>
          <div className="flex items-center gap-1.5 text-[11px] text-zinc-400 tabular-nums pt-0.5 truncate">
            <span>{stream.platform}</span>
            {isCurrentlyLive && viewerCount > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span>{formatViewerCount(viewerCount)} viendo</span>
              </>
            )}
          </div>
        </div>
      </Link>

      {/* Botón de favoritos accesible (>= 40px target visual/táctil) */}
      <button
        type="button"
        aria-label={
          isFavorite
            ? `Quitar ${stream.streamer} de favoritos`
            : `Agregar ${stream.streamer} a favoritos`
        }
        onClick={(e) => onToggleFavorite(e, stream)}
        className={cn(
          'absolute top-2.5 right-2.5 h-10 w-10 rounded-full flex items-center justify-center transition-colors z-30 border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white',
          isFavorite
            ? 'bg-[#e50914] border-[#e50914] text-white'
            : 'bg-black/65 border-white/15 text-zinc-200 hover:bg-black/90 hover:text-white'
        )}
      >
        <Star className={cn('h-4 w-4', isFavorite && 'fill-white')} />
      </button>
    </article>
  );
}

export default function StreamersMarquee({ streams, onViewAll }: StreamersMarqueeProps) {
  const [isPaused, setIsPaused] = useState(false);
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();

  const userProfileRef = useMemoFirebase(() => {
    if (!firestore || !user?.uid) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user?.uid]);
  const { data: userProfile } = useDoc<UserProfile>(userProfileRef);

  const enrichedStreams = useMemo(() => streams.map(enrichStream), [streams]);

  // Repetimos el bloque base lo suficiente para cubrir pantallas anchas (1440px+) sin huecos
  const baseStrip = useMemo(() => {
    if (enrichedStreams.length === 0) return [];
    const repeatCount = Math.max(1, Math.ceil(6 / enrichedStreams.length));
    const list: Array<{ stream: Stream; loopIndex: number }> = [];
    for (let r = 0; r < repeatCount; r++) {
      for (const s of enrichedStreams) {
        list.push({ stream: s, loopIndex: r });
      }
    }
    return list;
  }, [enrichedStreams]);

  const marqueeDurationSeconds = useMemo(() => {
    return Math.max(28, baseStrip.length * 5.5);
  }, [baseStrip.length]);

  const handleToggleFavorite = async (e: React.MouseEvent, stream: Stream) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user || !userProfileRef) {
      toast({
        title: 'Inicia sesión',
        description: 'Ingresa con tu cuenta para guardar canales favoritos.',
      });
      return;
    }
    const isFav = !!userProfile?.favorites?.includes(stream.id);
    try {
      if (isFav) {
        await updateDoc(userProfileRef, { favorites: arrayRemove(stream.id) });
      } else {
        await updateDoc(userProfileRef, { favorites: arrayUnion(stream.id) });
      }
    } catch {}
  };

  if (enrichedStreams.length === 0) return null;

  return (
    <section
      aria-label="Marquesina de Streamers"
      className={cn(
        'relative rounded-2xl overflow-hidden bg-[#070709] border border-white/10 py-7 sm:py-8',
        'streamflix-marquee-wrapper',
        isPaused && 'streamflix-marquee-paused'
      )}
    >
      {/* Iluminación de escenario sutil (solo rojo cinematográfico + contraste neutro) */}
      <div
        aria-hidden="true"
        className="absolute -top-24 left-1/2 -translate-x-1/2 w-[75%] h-48 bg-[#e50914]/15 blur-[90px] pointer-events-none"
      />

      {/* Encabezado editorial de la marquesina */}
      <div className="relative z-10 px-5 sm:px-7 pb-6 flex flex-wrap items-end justify-between gap-4 border-b border-white/10">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <span>Creadores destacados</span>
            <span aria-hidden="true">·</span>
            <span>Twitch</span>
            <span aria-hidden="true">·</span>
            <span>Kick</span>
            <span aria-hidden="true">·</span>
            <span>YouTube</span>
          </div>
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-white [text-wrap:balance]">
            Streamers
          </h2>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setIsPaused((prev) => !prev)}
            aria-pressed={isPaused}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg bg-white/5 hover:bg-white/10 text-zinc-200 hover:text-white border border-white/10 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            {isPaused ? (
              <>
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>Reanudar</span>
              </>
            ) : (
              <>
                <Pause className="h-3.5 w-3.5" />
                <span>Pausar</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onViewAll}
            className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-lg bg-[#e50914] hover:bg-[#c80812] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <span>Ver todos</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Pista principal de tarjetas en marquesina infinita */}
      <div className="relative mt-6 overflow-hidden">
        {/* Máscaras laterales para entrada y salida suave */}
        <div
          aria-hidden="true"
          className="hidden sm:block absolute inset-y-0 left-0 w-16 md:w-24 bg-gradient-to-r from-[#070709] via-[#070709]/80 to-transparent z-20 pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="hidden sm:block absolute inset-y-0 right-0 w-16 md:w-24 bg-gradient-to-l from-[#070709] via-[#070709]/80 to-transparent z-20 pointer-events-none"
        />

        <div
          className="flex w-max streamflix-marquee-track py-2"
          style={{ '--marquee-duration': `${marqueeDurationSeconds}s` } as React.CSSProperties}
        >
          {/* Copia A */}
          <div className="flex shrink-0 gap-5 pr-5">
            {baseStrip.map(({ stream, loopIndex }) => (
              <MarqueeTile
                key={`a-${loopIndex}-${stream.id}`}
                stream={stream}
                isFavorite={!!userProfile?.favorites?.includes(stream.id)}
                onToggleFavorite={handleToggleFavorite}
              />
            ))}
          </div>

          {/* Copia B idéntica para bucle perfecto sin cortes */}
          <div className="flex shrink-0 gap-5 pr-5" aria-hidden="true">
            {baseStrip.map(({ stream, loopIndex }) => (
              <MarqueeTile
                key={`b-${loopIndex}-${stream.id}`}
                stream={stream}
                isFavorite={!!userProfile?.favorites?.includes(stream.id)}
                onToggleFavorite={handleToggleFavorite}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Banda inferior de marquesina tipográfica en contra-movimiento */}
      <div className="relative mt-5 pt-4 border-t border-white/10 overflow-hidden">
        <div
          aria-hidden="true"
          className="hidden sm:block absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-[#070709] to-transparent z-10 pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="hidden sm:block absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-[#070709] to-transparent z-10 pointer-events-none"
        />

        <div
          className="flex w-max streamflix-marquee-track-reverse"
          style={
            {
              '--marquee-ticker-duration': `${Math.max(32, marqueeDurationSeconds + 8)}s`,
            } as React.CSSProperties
          }
        >
          {[0, 1].map((copyIdx) => (
            <div
              key={copyIdx}
              aria-hidden={copyIdx === 1}
              className="flex shrink-0 items-center gap-8 pr-8 text-xs tracking-wide text-zinc-400"
            >
              {baseStrip.map(({ stream, loopIndex }) => (
                <Link
                  key={`ticker-${copyIdx}-${loopIndex}-${stream.id}`}
                  href={`/stream/${stream.id}`}
                  tabIndex={copyIdx === 1 ? -1 : 0}
                  className="inline-flex items-center gap-2 hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  <span className="font-bold text-zinc-200 hover:text-white">
                    {stream.streamer}
                  </span>
                  <span aria-hidden="true" className="text-zinc-600">
                    /
                  </span>
                  <span className="text-zinc-400">{stream.platform}</span>
                </Link>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
