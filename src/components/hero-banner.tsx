'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Play,
  Info,
  MapPin,
  Users,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  Radio,
  Ticket,
  Clock,
} from 'lucide-react';
import Link from 'next/link';
import messiHeroImg from '@/assets/images/messi_monumental_farewell_1790334322599.jpg';
import studioHeroImg from '@/assets/images/studio_streamflix_hero_1795604925374.jpg';
import type { Stream } from '@/lib/data';
import {
  getRealtimeViewerCount,
  formatViewerCount,
  normalizeImageUrl,
} from '@/lib/stream-catalog';
import { cn } from '@/lib/utils';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

interface HeroEventMeta {
  titleText: string;
  organizer: string;
  description: string;
  scheduledLabel: string;
  priceLabel: string;
  isPaid: boolean;
  isLive: boolean;
  href: string;
}

interface HeroSlide {
  id: string;
  kind: 'studio' | 'event' | 'channel' | 'paid_event' | 'private_event';
  fullBleed?: boolean;
  eyebrowLabel: string;
  category: string;
  metaRight?: string;
  title: React.ReactNode;
  titleLabel?: string;
  description: string;
  href: string;
  ctaLabel?: string;
  imageUrl: string;
  imagePosition?: string;
  eventMeta?: HeroEventMeta;
}

const FALLBACK_IMAGE = '/logostream.svg';
const OLGA_HERO_BG = '/assets/aistudio/fondo-olga_b854fbe3.webp';
const LUZU_HERO_BG = '/assets/aistudio/proyecto-luzu-tv_34b33902.jpg';

function isOlgaChannel(stream: Stream): boolean {
  const id = (stream.id || '').toLowerCase();
  const name = (stream.streamer || '').toLowerCase();
  return id === 'olga_live' || id === 'olga-envivo' || id === 'olga' || name.includes('olga');
}

function isLuzuChannel(stream: Stream): boolean {
  const id = (stream.id || '').toLowerCase();
  const name = (stream.streamer || '').toLowerCase();
  return id === 'luzu_live' || id === 'luzu-tv' || id === 'luzu' || name.includes('luzu');
}

function formatHeroEventDate(raw?: string): string {
  if (!raw) return '';
  try {
    return new Intl.DateTimeFormat('es-AR', {
      timeZone: 'America/Argentina/Buenos_Aires',
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date(raw));
  } catch {
    return '';
  }
}

function formatHeroPriceArs(price?: number): string {
  const val = Number(price || 0);
  if (!val) return '';
  try {
    return new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: 'ARS',
      maximumFractionDigits: 0,
    }).format(val);
  } catch {
    return `$${val}`;
  }
}

export default function HeroBanner({
  streams = [],
  promotedEvents = [],
}: {
  streams?: Stream[];
  promotedEvents?: Stream[];
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const slides: HeroSlide[] = useMemo(() => {
    const eventById = new Map<string, Stream>();
    for (const ev of promotedEvents) {
      if (ev?.id && !String(ev.id).startsWith('studio_priv_')) eventById.set(ev.id, ev);
    }
    for (const s of streams) {
      if (
        s?.id &&
        (s.accessMode === 'paid' || s.accessMode === 'private_free') &&
        s.showOnHome !== false &&
        s.status !== 'rejected' &&
        !String(s.id).startsWith('studio_priv_') &&
        !eventById.has(s.id)
      ) {
        eventById.set(s.id, s);
      }
    }

    const promotedSlides: HeroSlide[] = Array.from(eventById.values()).map((ev) => {
      const isPaid = ev.accessMode === 'paid' && Number(ev.priceArs) > 0;
      const isLiveNow = Boolean(ev.isLive || ev.situation === 'live');
      const priceLabel = isPaid ? formatHeroPriceArs(ev.priceArs) : 'Acceso por invitación';
      const scheduledLabel = formatHeroEventDate(ev.scheduledAt);
      const thumb = normalizeImageUrl(ev.thumbnailUrl);
      const safeImage =
        thumb && !thumb.includes('unsplash.com') ? thumb : '/studio-streamflix-hero.jpg';
      const organizer = ev.streamer || 'StreamFLIX Eventos';
      const desc =
        ev.description ||
        (isPaid
          ? `Evento pago exclusivo en directo por ${organizer}. Adquiere tu entrada con Mercado Pago para ver la transmisión.`
          : `Transmisión privada exclusiva de ${organizer}. Ingresa con tu código de invitación.`);

      return {
        id: ev.id,
        kind: isPaid ? 'paid_event' : 'private_event',
        fullBleed: true,
        eyebrowLabel: isLiveNow
          ? isPaid
            ? 'En Vivo Ahora · Evento Pago'
            : 'En Vivo Ahora · Evento Privado'
          : isPaid
            ? 'Evento Pago · Entradas Disponibles'
            : 'Evento Privado Programado',
        category: organizer,
        metaRight: [
          isPaid ? `Ticket ${priceLabel} ARS` : 'Solo invitación',
          scheduledLabel ? `${scheduledLabel} hs` : '',
        ]
          .filter(Boolean)
          .join(' · '),
        title: ev.title || 'Evento Especial',
        titleLabel: ev.title || 'Evento Especial',
        description: desc,
        href: `/stream/${ev.id}`,
        ctaLabel: isPaid ? (isLiveNow ? 'Entrar / Comprar entrada' : 'Comprar entrada') : 'Ver evento',
        imageUrl: safeImage,
        imagePosition: 'object-center',
        eventMeta: {
          titleText: ev.title || 'Evento Especial',
          organizer,
          description: desc,
          scheduledLabel: scheduledLabel ? `${scheduledLabel} hs (ART)` : 'Horario a confirmar',
          priceLabel: isPaid ? `${priceLabel} ARS` : 'Gratuito con código',
          isPaid,
          isLive: isLiveNow,
          href: `/stream/${ev.id}`,
        },
      };
    });

    const activeStudio = streams.find(
      (s) =>
        s.accessMode !== 'paid' &&
        s.accessMode !== 'private_free' &&
        !String(s.id || '').startsWith('evt_') &&
        (s.isWebRTC ||
          s.broadcastType === 'studio_webrtc' ||
          (s.id && (String(s.id).startsWith('studio_') || String(s.id).startsWith('live-'))))
    );

    const studioViewers = activeStudio ? getRealtimeViewerCount(activeStudio) : 0;

    const studioSlide: HeroSlide = {
      id: activeStudio?.id || 'studio_streamflix_live',
      kind: 'studio',
      fullBleed: true,
      eyebrowLabel: 'Señal Propia · En Vivo',
      category: 'Estudio StreamFLIX',
      metaRight:
        studioViewers > 1
          ? `${formatViewerCount(studioViewers)} viendo`
          : 'Ultra baja latencia',
      title: (
        <>
          Estudio StreamFLIX en <span className="text-[#e50914]">vivo</span>
        </>
      ),
      titleLabel: 'Estudio StreamFLIX en vivo',
      description:
        activeStudio?.description ||
        'Nuestra señal propia emitida directamente desde el Estudio StreamFLIX con tecnología WebRTC en tiempo real, imagen HD y audio sin demoras.',
      href: `/stream/${activeStudio?.id || 'studio_streamflix_live'}`,
      imageUrl: '/assets/aistudio/esta_bcedce72.jpg',
      imagePosition: 'object-center',
    };

    const eventSlide: HeroSlide = {
      id: 'hero-messi-despedida',
      kind: 'event',
      fullBleed: true,
      eyebrowLabel: 'Evento Especial',
      category: 'Estadio Mâs Monumental',
      metaRight: 'Transmisión en directo',
      title: 'Messi: La Despedida de la Selección',
      titleLabel: 'Messi: La Despedida de la Selección',
      description:
        'El último partido del capitán albiceleste ante más de 85.000 hinchas en Buenos Aires. Cobertura en directo desde la previa hasta el homenaje final.',
      href: '/stream/tyc-sports',
      imageUrl: messiHeroImg,
      imagePosition: 'object-[center_20%]',
    };

    const luzuStream = streams.find(isLuzuChannel);
    const olgaStream = streams.find(isOlgaChannel);
    const luzuViewers = luzuStream ? getRealtimeViewerCount(luzuStream) : 94200;
    const olgaViewers = olgaStream ? getRealtimeViewerCount(olgaStream) : 88700;

    const luzuSlide: HeroSlide = {
      id: luzuStream?.id || 'luzu_live',
      kind: 'channel',
      fullBleed: true,
      eyebrowLabel: 'En Vivo Ahora',
      category: 'Streaming',
      metaRight: luzuViewers > 0 ? `${formatViewerCount(luzuViewers)} viendo` : 'Señal abierta',
      title: (
        <>
          LUZU en <span className="text-[#e50914]">vivo</span>
        </>
      ),
      titleLabel: 'LUZU en vivo',
      description:
        luzuStream?.description ||
        'Nadie Dice Nada - Señal oficial en tiempo real de LUZU por StreamFLIX sin cortes.',
      href: `/stream/${luzuStream?.id || 'luzu_live'}`,
      imageUrl: LUZU_HERO_BG,
      imagePosition: 'object-[center_30%]',
    };

    const olgaSlide: HeroSlide = {
      id: olgaStream?.id || 'olga_live',
      kind: 'channel',
      fullBleed: true,
      eyebrowLabel: 'En Vivo Ahora',
      category: 'Streaming',
      metaRight: olgaViewers > 0 ? `${formatViewerCount(olgaViewers)} viendo` : 'Señal abierta',
      title: (
        <>
          OLGA en <span className="text-[#e50914]">vivo</span>
        </>
      ),
      titleLabel: 'OLGA en vivo',
      description:
        olgaStream?.description ||
        'Soñé Que Volaba - Señal oficial en tiempo real de OLGA por StreamFLIX sin cortes.',
      href: `/stream/${olgaStream?.id || 'olga_live'}`,
      imageUrl: OLGA_HERO_BG,
      imagePosition: 'object-center',
    };

    return [...promotedSlides, studioSlide, eventSlide, luzuSlide, olgaSlide];
  }, [streams, promotedEvents]);

  const totalSlides = slides.length;
  const promotedSlidesCount = useMemo(
    () => slides.filter((s) => s.kind === 'paid_event' || s.kind === 'private_event').length,
    [slides]
  );

  useEffect(() => {
    if (promotedSlidesCount > 0) {
      setActiveIndex(0);
    }
  }, [promotedSlidesCount]);

  const safeIndex = activeIndex >= totalSlides ? 0 : activeIndex;
  const currentSlide = slides[safeIndex];

  const goNext = useCallback(() => {
    if (totalSlides <= 1) return;
    setActiveIndex((prev) => (prev + 1) % totalSlides);
  }, [totalSlides]);

  const goPrev = useCallback(() => {
    if (totalSlides <= 1) return;
    setActiveIndex((prev) => (prev - 1 + totalSlides) % totalSlides);
  }, [totalSlides]);

  useEffect(() => {
    if (totalSlides <= 1 || isPaused || isDialogOpen) return;
    const timer = setInterval(goNext, 3000);
    return () => clearInterval(timer);
  }, [totalSlides, isPaused, isDialogOpen, goNext]);

  return (
    <section
      aria-label="Destacados en vivo"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="relative w-full min-h-[500px] h-[66vh] max-h-[720px] overflow-hidden bg-zinc-950 select-none"
    >
      {/* Fondo de cada slide con transición suave */}
      {slides.map((slide, idx) => {
        const isActive = idx === safeIndex;
        return (
          <div
            key={slide.id}
            aria-hidden={!isActive}
            className={cn(
              'absolute inset-0 transition-opacity duration-500 ease-out',
              isActive ? 'opacity-100 z-0' : 'opacity-0 pointer-events-none z-0'
            )}
          >
            {slide.fullBleed ? (
              <img
                src={slide.imageUrl}
                alt={typeof slide.title === 'string' ? slide.title : slide.category}
                onError={(e) => {
                  if (!e.currentTarget.src.endsWith('/studio-streamflix-hero.jpg')) {
                    e.currentTarget.src = '/studio-streamflix-hero.jpg';
                  }
                }}
                className={cn(
                  'w-full h-full object-cover opacity-100 brightness-110 contrast-110 saturate-105',
                  slide.imagePosition || 'object-center'
                )}
              />
            ) : (
              <>
                <img
                  src={slide.imageUrl}
                  alt=""
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    if (e.currentTarget.src !== FALLBACK_IMAGE) {
                      e.currentTarget.src = FALLBACK_IMAGE;
                    }
                  }}
                  className="w-full h-full object-cover object-center opacity-45 blur-2xl scale-110"
                />
                <div className="hidden lg:flex absolute right-14 xl:right-24 top-1/2 -translate-y-1/2 z-20 items-center justify-center w-[420px] xl:w-[480px] aspect-video rounded-2xl overflow-hidden border border-white/15 bg-zinc-900/90 shadow-2xl">
                  <img
                    src={slide.imageUrl}
                    alt={typeof slide.title === 'string' ? slide.title : slide.category}
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      if (e.currentTarget.src !== FALLBACK_IMAGE) {
                        e.currentTarget.src = FALLBACK_IMAGE;
                      }
                    }}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent pointer-events-none" />
                </div>
              </>
            )}
          </div>
        );
      })}

      {/* Degradados de contraste para legibilidad */}
      <div className="absolute inset-0 z-10 pointer-events-none bg-gradient-to-r from-black/95 via-black/60 to-transparent" />
      <div className="absolute inset-0 z-10 pointer-events-none bg-gradient-to-t from-black via-black/30 to-transparent" />
      <div className="absolute top-0 left-0 right-0 h-24 z-10 pointer-events-none bg-gradient-to-b from-black/75 to-transparent" />

      {/* Flechas laterales de navegación del carrusel */}
      {totalSlides > 1 && (
        <>
          <button
            type="button"
            onClick={goPrev}
            aria-label="Destacado anterior"
            className="hidden sm:flex items-center justify-center absolute left-3 lg:left-5 top-1/2 -translate-y-1/2 z-30 h-10 w-10 rounded-full bg-black/50 hover:bg-black/80 border border-white/15 text-white/80 hover:text-white backdrop-blur-md transition-colors"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Siguiente destacado"
            className="hidden sm:flex items-center justify-center absolute right-3 lg:right-5 top-1/2 -translate-y-1/2 z-30 h-10 w-10 rounded-full bg-black/50 hover:bg-black/80 border border-white/15 text-white/80 hover:text-white backdrop-blur-md transition-colors"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </>
      )}

      {/* Contenido editorial alineado a la grilla */}
      <div className="relative z-20 w-full max-w-[1600px] mx-auto h-full px-4 sm:px-6 lg:px-10 flex flex-col justify-end pb-12 sm:pb-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-zinc-300">
              <span className="inline-block w-2 h-2 rounded-full bg-[#e50914]" aria-hidden="true" />
              <span className="text-white font-semibold uppercase tracking-wider">
                {currentSlide.eyebrowLabel}
              </span>
              <span aria-hidden="true" className="text-zinc-500">·</span>
              <span>{currentSlide.category}</span>
              {currentSlide.metaRight && (
                <>
                  <span aria-hidden="true" className="text-zinc-500">·</span>
                  <span className="tabular-nums">{currentSlide.metaRight}</span>
                </>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white leading-tight text-balance">
              {currentSlide.title}
            </h1>

            <p className="text-sm sm:text-base text-zinc-200 leading-relaxed max-w-xl line-clamp-2 sm:line-clamp-3">
              {currentSlide.description}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href={currentSlide.href}
                className={cn(
                  'inline-flex items-center justify-center gap-2 h-11 px-6 rounded-lg text-white font-semibold text-sm backdrop-blur-xl transition-all duration-300 whitespace-nowrap shrink-0',
                  currentSlide.kind === 'paid_event'
                    ? 'bg-sky-600 hover:bg-sky-500 border border-sky-400/50 shadow-[0_0_25px_rgba(14,165,233,0.55)]'
                    : 'bg-red-600/85 hover:bg-red-600 shadow-[0_0_25px_rgba(229,9,20,0.6)] hover:shadow-[0_0_35px_rgba(229,9,20,0.85)] border border-red-400/40 hover:border-red-300/60'
                )}
              >
                {currentSlide.kind === 'paid_event' ? (
                  <Ticket className="w-4 h-4 text-white" />
                ) : (
                  <Play className="w-4 h-4 fill-white text-white" />
                )}
                <span>{currentSlide.ctaLabel || 'Ver transmisión'}</span>
              </Link>

              {currentSlide.kind === 'paid_event' || currentSlide.kind === 'private_event' ? (
                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                  <DialogTrigger asChild>
                    <button
                      type="button"
                      className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-lg bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/15 text-white font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Info className="w-4 h-4" />
                      <span>Detalles del evento</span>
                    </button>
                  </DialogTrigger>
                  <DialogContent className="bg-zinc-950 border-white/15 text-white max-w-lg">
                    <DialogHeader>
                      <p className="text-xs font-semibold uppercase tracking-wider text-sky-400">
                        {currentSlide.eventMeta?.isPaid ? 'Evento Pago Exclusivo' : 'Evento Privado'}
                      </p>
                      <DialogTitle className="text-2xl font-bold text-white tracking-tight">
                        {currentSlide.eventMeta?.titleText || currentSlide.category}
                      </DialogTitle>
                      <DialogDescription className="text-zinc-400 text-sm">
                        {currentSlide.eventMeta?.description}
                      </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4 py-2 text-sm">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="p-3.5 rounded-lg bg-white/5 border border-white/10 space-y-1">
                          <span className="text-xs font-medium text-zinc-400 flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5 text-sky-400" /> Fecha y Hora
                          </span>
                          <p className="font-semibold text-white">
                            {currentSlide.eventMeta?.scheduledLabel}
                          </p>
                        </div>

                        <div className="p-3.5 rounded-lg bg-white/5 border border-white/10 space-y-1">
                          <span className="text-xs font-medium text-zinc-400 flex items-center gap-1.5">
                            <Ticket className="h-3.5 w-3.5 text-emerald-400" /> Entrada
                          </span>
                          <p className="font-semibold text-white tabular-nums">
                            {currentSlide.eventMeta?.priceLabel}
                          </p>
                          <p className="text-xs text-zinc-400">
                            {currentSlide.eventMeta?.organizer}
                          </p>
                        </div>
                      </div>

                      <Link
                        href={currentSlide.href}
                        onClick={() => setIsDialogOpen(false)}
                        className="block w-full text-center bg-[#009ee3] hover:bg-[#0089c7] text-white font-semibold py-2.5 rounded-lg text-sm transition-colors"
                      >
                        {currentSlide.eventMeta?.isPaid
                          ? 'Ir a comprar entrada con Mercado Pago'
                          : 'Ingresar al evento'}
                      </Link>
                    </div>
                  </DialogContent>
                </Dialog>
              ) : currentSlide.kind === 'studio' ? (
                <Link
                  href="/studio"
                  className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-lg bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/15 text-white font-semibold text-sm transition-colors whitespace-nowrap shrink-0"
                >
                  <Radio className="w-4 h-4 text-[#e50914]" />
                  <span>Transmitir en Estudio</span>
                </Link>
              ) : currentSlide.kind === 'event' ? (
                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                  <DialogTrigger asChild>
                    <button
                      type="button"
                      className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-lg bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/15 text-white font-semibold text-sm transition-colors whitespace-nowrap shrink-0"
                    >
                      <Info className="w-4 h-4" />
                      <span>Detalles del evento</span>
                    </button>
                  </DialogTrigger>
                  <DialogContent className="bg-zinc-950 border-white/15 text-white max-w-lg">
                    <DialogHeader>
                      <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                        Cobertura StreamFLIX
                      </p>
                      <DialogTitle className="text-2xl font-bold text-white tracking-tight">
                        La Gran Despedida de Lionel Messi
                      </DialogTitle>
                      <DialogDescription className="text-zinc-400 text-sm">
                        Tributo oficial al capitán de la Selección Argentina en el Estadio Monumental.
                      </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4 py-2 text-sm">
                      <div className="grid grid-cols-2 gap-3">
                        <div className="p-3.5 rounded-lg bg-white/5 border border-white/10 space-y-1">
                          <span className="text-xs font-medium text-zinc-400 flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 text-[#e50914]" /> Estadio
                          </span>
                          <p className="font-semibold text-white">Mâs Monumental</p>
                          <p className="text-xs text-zinc-400">Buenos Aires, Argentina</p>
                        </div>

                        <div className="p-3.5 rounded-lg bg-white/5 border border-white/10 space-y-1">
                          <span className="text-xs font-medium text-zinc-400 flex items-center gap-1.5">
                            <Users className="h-3.5 w-3.5 text-[#e50914]" /> Capacidad
                          </span>
                          <p className="font-semibold text-white tabular-nums">+85.000 hinchas</p>
                          <p className="text-xs text-zinc-400">Entradas agotadas</p>
                        </div>
                      </div>

                      <div className="p-4 rounded-lg bg-zinc-900 border border-white/10 text-xs space-y-2">
                        <p className="font-semibold text-white">Agenda de la transmisión:</p>
                        <ul className="list-disc list-inside space-y-1 text-zinc-300">
                          <li>Previa en directo desde el campo de juego y vestuarios.</li>
                          <li>Show musical y recorrido por los momentos históricos con la Selección.</li>
                          <li>Homenaje oficial y vuelta olímpica con la Copa del Mundo.</li>
                          <li>Partido despedida con leyendas del fútbol argentino y mundial.</li>
                        </ul>
                      </div>

                      <Link
                        href="/stream/tyc-sports"
                        className="block w-full text-center bg-[#e50914] hover:bg-[#c80812] text-white font-semibold py-2.5 rounded-lg text-sm transition-colors"
                      >
                        Ir a la señal en vivo
                      </Link>
                    </div>
                  </DialogContent>
                </Dialog>
              ) : (
                <Link
                  href="/schedule"
                  className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-lg bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/15 text-white font-semibold text-sm transition-colors whitespace-nowrap shrink-0"
                >
                  <CalendarDays className="w-4 h-4" />
                  <span>Programación</span>
                </Link>
              )}
            </div>
          </div>

          {/* Indicadores del carrusel */}
          {totalSlides > 1 && (
            <div
              role="tablist"
              aria-label="Seleccionar destacado"
              className="flex items-center gap-2 pb-1 shrink-0"
            >
              {slides.map((slide, idx) => {
                const isSelected = idx === safeIndex;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    aria-label={`Ver destacado ${idx + 1}: ${slide.titleLabel || slide.category}`}
                    onClick={() => setActiveIndex(idx)}
                    className={cn(
                      'h-1.5 rounded-full transition-all duration-200 cursor-pointer',
                      isSelected
                        ? 'w-8 bg-[#e50914]'
                        : 'w-4 bg-white/35 hover:bg-white/65'
                    )}
                  />
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
