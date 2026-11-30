'use client';

import React from 'react';
import Link from 'next/link';
import type { Stream, UserProfile } from '@/lib/data';
import { Star, Play } from 'lucide-react';
import { useUser } from '@/firebase/auth/use-user';
import { useFirestore, useMemoFirebase } from '@/firebase/provider';
import { useDoc } from '@/firebase/firestore/use-doc';
import { doc, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

import {
  enrichStream,
  isChannelCurrentlyLive,
  getRealtimeViewerCount,
  formatViewerCount,
  normalizeImageUrl,
} from '@/lib/stream-catalog';

const FALLBACK_IMAGE = '/logostream.svg';

export default function StreamCard({ stream: rawStream, rank }: { stream: Stream; rank?: number }) {
  const stream = enrichStream(rawStream);
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();

  const userProfileRef = useMemoFirebase(() => {
    if (!firestore || !user?.uid) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user?.uid]);
  const { data: userProfile } = useDoc<UserProfile>(userProfileRef);

  const isFavorite = !!userProfile?.favorites?.includes(stream.id);
  const thumbUrl =
    normalizeImageUrl(
      stream.thumbnailUrl ||
        (stream as any).thumbnail ||
        (stream as any).coverUrl ||
        (stream as any).imageUrl ||
        (stream as any).image ||
        (stream as any).posterUrl
    ) || FALLBACK_IMAGE;

  const isCurrentlyLive = isChannelCurrentlyLive(stream);
  const viewerCount = getRealtimeViewerCount(stream);
  const isPaidEvent = stream.accessMode === 'paid' && Number(stream.priceArs) > 0;
  const isPrivateEvent = stream.accessMode === 'private_free' || (stream.isPrivate && !isPaidEvent);

  const formattedScheduled = React.useMemo(() => {
    if (!stream.scheduledAt) return '';
    try {
      return new Intl.DateTimeFormat('es-AR', {
        timeZone: 'America/Argentina/Buenos_Aires',
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).format(new Date(stream.scheduledAt));
    } catch {
      return '';
    }
  }, [stream.scheduledAt]);

  const formattedPriceArs = React.useMemo(() => {
    if (!isPaidEvent) return '';
    try {
      return new Intl.NumberFormat('es-AR', {
        style: 'currency',
        currency: 'ARS',
        maximumFractionDigits: 0,
      }).format(Number(stream.priceArs));
    } catch {
      return `$${stream.priceArs}`;
    }
  }, [isPaidEvent, stream.priceArs]);

  const handleToggleFavorite = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user || !userProfileRef) {
      toast({
        title: 'Inicia sesión',
        description: 'Ingresa con tu cuenta para guardar canales favoritos.',
      });
      return;
    }
    try {
      if (isFavorite) {
        await updateDoc(userProfileRef, { favorites: arrayRemove(stream.id) });
      } else {
        await updateDoc(userProfileRef, { favorites: arrayUnion(stream.id) });
      }
    } catch (error) {}
  };

  return (
    <div className="relative group w-full">
      {rank && (
        <div
          aria-hidden="true"
          className="absolute -left-6 sm:-left-10 -bottom-8 sm:-bottom-10 z-0 pointer-events-none select-none opacity-95 group-hover:scale-105 transition-transform duration-300"
        >
          <span
            className="text-[130px] sm:text-[180px] font-black leading-none tracking-tighter text-black"
            style={{
              WebkitTextStroke: '3px rgba(239, 68, 68, 0.9)',
              textShadow: '0 0 35px rgba(229, 9, 20, 0.9), 0 0 70px rgba(229, 9, 20, 0.5), 0 0 15px rgba(255, 255, 255, 0.6)',
            }}
          >
            {rank}
          </span>
        </div>
      )}

      <div
        className={cn(
          'relative z-10 rounded-xl overflow-hidden bg-zinc-950 border transition-all duration-200 ease-out',
          isPaidEvent
            ? 'border-sky-500/35 hover:border-sky-400/70 hover:-translate-y-1 hover:shadow-xl hover:shadow-sky-950/40'
            : 'border-white/10 hover:border-white/25 hover:-translate-y-1 hover:shadow-xl hover:shadow-black/60'
        )}
      >
        <Link
          href={`/stream/${stream.id}`}
          className="block relative w-full aspect-video bg-zinc-900 overflow-hidden"
        >
          <img
            src={thumbUrl}
            alt={stream.streamer}
            referrerPolicy="no-referrer"
            onError={(e) => {
              if (e.currentTarget.src !== FALLBACK_IMAGE) {
                e.currentTarget.src = FALLBACK_IMAGE;
              }
            }}
            className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
          />

          {/* Scrim inferior sutil */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/25 pointer-events-none" />

          {/* Overlay de reproducción al pasar el cursor */}
          <div className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center">
            <div className="w-12 h-12 rounded-full bg-white/95 text-black flex items-center justify-center shadow-lg transform scale-90 group-hover:scale-100 transition-transform duration-200">
              <Play className="h-5 w-5 fill-black ml-0.5" />
            </div>
          </div>

          {/* Indicadores superiores izquierdos */}
          <div className="absolute top-2.5 left-2.5 z-20 flex items-center gap-1.5 flex-wrap max-w-[calc(100%-3.5rem)]">
            {isCurrentlyLive && (
              <span className="inline-flex items-center gap-1 bg-[#e50914] text-white font-bold text-[10px] uppercase tracking-wider px-2 py-0.5 rounded">
                EN VIVO
              </span>
            )}
            {isPaidEvent && (
              <span className="inline-flex items-center gap-1 bg-sky-500 text-black font-black text-[10px] uppercase tracking-wider px-2 py-0.5 rounded shadow">
                Ticket {formattedPriceArs}
              </span>
            )}
            {isPrivateEvent && (
              <span className="inline-flex items-center gap-1 bg-zinc-900/90 border border-white/20 text-zinc-200 font-bold text-[10px] uppercase tracking-wider px-2 py-0.5 rounded">
                Privado
              </span>
            )}
          </div>

          {formattedScheduled && !isCurrentlyLive && (isPaidEvent || isPrivateEvent) && (
            <div className="absolute bottom-2 left-2.5 z-20">
              <span className="inline-flex items-center bg-black/80 border border-white/15 text-zinc-200 font-medium text-[10px] px-2 py-0.5 rounded">
                {formattedScheduled} hs
              </span>
            </div>
          )}

          {/* Botón de favoritos */}
          <button
            type="button"
            aria-label={isFavorite ? `Quitar ${stream.streamer} de favoritos` : `Agregar ${stream.streamer} a favoritos`}
            onClick={handleToggleFavorite}
            className={cn(
              'absolute top-2.5 right-2.5 h-8 w-8 rounded-full flex items-center justify-center transition-colors z-30 border',
              isFavorite
                ? 'bg-[#e50914] border-[#e50914] text-white'
                : 'bg-black/65 border-white/15 text-zinc-200 hover:bg-black/90 hover:text-white'
            )}
          >
            <Star className={cn('h-3.5 w-3.5', isFavorite && 'fill-white')} />
          </button>
        </Link>

        <Link href={`/stream/${stream.id}`} className="block p-3.5 space-y-1">
          <h3 className="text-sm font-semibold text-zinc-100 truncate group-hover:text-white transition-colors">
            {isPaidEvent || isPrivateEvent ? stream.title : stream.streamer}
          </h3>
          <div className="flex items-center gap-1.5 text-xs text-zinc-400 tabular-nums truncate">
            <span>{isPaidEvent || isPrivateEvent ? stream.streamer : stream.category}</span>
            {isPaidEvent && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-sky-300 font-semibold">{formattedPriceArs}</span>
              </>
            )}
            {isCurrentlyLive && viewerCount > 0 && !isPaidEvent && (
              <>
                <span aria-hidden="true">·</span>
                <span>{formatViewerCount(viewerCount)} viendo</span>
              </>
            )}
          </div>
        </Link>
      </div>
    </div>
  );
}
