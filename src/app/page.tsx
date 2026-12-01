'use client';

import AppHeader from '@/components/app-header';
import StreamCard from '@/components/stream-card';
import StreamersMarquee from '@/components/streamers-marquee';
import { useMemo, useState, useEffect, Suspense } from 'react';
import { useFirestore, useMemoFirebase } from '@/firebase/provider';
import { useCollection } from '@/firebase/firestore/use-collection';
import type { Stream, UserProfile } from '@/lib/data';
import { isMasterAdmin } from '@/lib/admin';
import { collection, doc } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { useUser } from '@/firebase/auth/use-user';
import { useDoc } from '@/firebase/firestore/use-doc';
import { useSearchParams, useRouter } from 'next/navigation';
import { AlertTriangle, ChevronRight } from 'lucide-react';
import HeroBanner from '@/components/hero-banner';
import { enrichStream, findMasterChannel } from '@/lib/stream-catalog';
import { getActiveStudioBroadcasts } from '@/lib/studio-service';
import { DEFAULT_STREAMS } from '@/data/defaultStreams';
import { cn } from '@/lib/utils';

const CATEGORIES = ['Streaming', 'TV Noticias', 'TV Abierta', 'Deportes', 'Radio', 'Streamers'];

export function HomeContent() {
  const [searchQuery, setSearchQuery] = useState('');
  const searchParams = useSearchParams();
  const router = useRouter();
  const selectedCategory = searchParams.get('category') || 'Todos';

  const firestore = useFirestore();
  const { user } = useUser();

  const userProfileRef = useMemoFirebase(() => {
    if (!firestore || !user?.uid) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user?.uid]);

  const { data: userProfile } = useDoc<UserProfile>(userProfileRef);

  const channelsQuery = useMemoFirebase(
    () => (firestore ? collection(firestore, 'streams') : null),
    [firestore]
  );
  const { data: allRawStreams, isLoading } = useCollection<Stream>(channelsQuery);

  const [serverStudioBroadcasts, setServerStudioBroadcasts] = useState<Stream[]>([]);
  const [promotedEvents, setPromotedEvents] = useState<Stream[]>([]);

  useEffect(() => {
    let isCancelled = false;
    const fetchStudio = async () => {
      const [serverList, eventsJson] = await Promise.all([
        getActiveStudioBroadcasts(),
        fetch('/api/events/public', { cache: 'no-store' })
          .then((r) => (r.ok ? r.json() : { events: [] }))
          .catch(() => ({ events: [] })),
      ]);

      let localBroadcast: Stream | null = null;
      try {
        const stored =
          typeof window !== 'undefined' ? localStorage.getItem('streamflix_active_studio_broadcast') : null;
        if (stored) {
          const parsed = JSON.parse(stored);
          if (
            parsed &&
            parsed.situation === 'live' &&
            parsed.lastHeartbeat > Date.now() - 35000 &&
            (!parsed.accessMode || parsed.accessMode === 'public')
          ) {
            localBroadcast = parsed;
          }
        }
      } catch (e) {}

      if (!isCancelled) {
        const combined = [...serverList];
        if (localBroadcast && !combined.some((b) => b.id === localBroadcast?.id)) {
          combined.unshift(localBroadcast);
        }
        setServerStudioBroadcasts(combined);
        setPromotedEvents(Array.isArray(eventsJson?.events) ? eventsJson.events : []);
      }
    };
    fetchStudio();
    const interval = setInterval(fetchStudio, 4000);
    return () => {
      isCancelled = true;
      clearInterval(interval);
    };
  }, []);

  const streams = useMemo(() => {
    const combined: Stream[] = [];
    const seenKeys = new Set<string>();

    const getCanonicalKey = (s: Stream): string => {
      if (
        (s.id &&
          (String(s.id).startsWith('evt_') ||
            String(s.id).startsWith('studio_priv_'))) ||
        s.accessMode === 'paid' ||
        s.accessMode === 'private_free'
      ) {
        return `event:${s.id}`;
      }
      if (
        s.isWebRTC ||
        s.broadcastType === 'studio_webrtc' ||
        (s.id && (String(s.id).startsWith('studio_') || String(s.id).startsWith('live-')))
      ) {
        return `studio:${s.id}`;
      }
      const master = findMasterChannel(s);
      if (master) return `master:${master.id}`;
      const normName = (s.streamer || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      return normName ? `name:${normName}` : `id:${s.id}`;
    };

    const addUnique = (s?: Stream | null) => {
      if (!s) return;
      const key = getCanonicalKey(s);
      if (seenKeys.has(key)) return;
      seenKeys.add(key);
      combined.push(s);
    };

    for (const s of serverStudioBroadcasts) {
      addUnique(s);
    }

    for (const ev of promotedEvents) {
      addUnique(ev);
    }

    const studioDefault = DEFAULT_STREAMS.find((s) => s.id === 'studio_streamflix_live');
    if (studioDefault) {
      addUnique(studioDefault);
    }

    if (allRawStreams && allRawStreams.length > 0) {
      for (const s of allRawStreams) {
        addUnique(s);
      }
    }

    for (const s of DEFAULT_STREAMS) {
      addUnique(s);
    }

    const isMaster = isMasterAdmin(user, userProfile);

    if (isMaster) return combined.filter(Boolean).map(enrichStream);

    return combined.filter((s) => s && s.status !== 'rejected').map(enrichStream);
  }, [allRawStreams, serverStudioBroadcasts, promotedEvents, user, userProfile]);

  const dynamicCategories = useMemo(() => {
    const streamCats = Array.from(new Set(streams.map((s) => s.category).filter(Boolean) as string[]));
    const ordered = [...CATEGORIES];
    for (const c of streamCats) {
      if (!ordered.includes(c)) {
        ordered.push(c);
      }
    }
    return ordered;
  }, [streams]);

  const specialEvents = useMemo(() => {
    const byId = new Map<string, Stream>();
    for (const ev of promotedEvents) {
      if (ev?.id && !String(ev.id).startsWith('studio_priv_')) {
        byId.set(ev.id, enrichStream(ev));
      }
    }
    for (const s of streams) {
      if (
        s?.id &&
        (s.accessMode === 'paid' || s.accessMode === 'private_free') &&
        s.showOnHome !== false &&
        s.status !== 'rejected' &&
        !String(s.id).startsWith('studio_priv_') &&
        !byId.has(s.id)
      ) {
        byId.set(s.id, s);
      }
    }
    return Array.from(byId.values());
  }, [promotedEvents, streams]);

  const uncategorizedStreams = useMemo(() => {
    return streams.filter((s) => !s.category);
  }, [streams]);

  const featuredStreams = useMemo(() => {
    return streams.filter((s) => s.featured).slice(0, 5);
  }, [streams]);

  const filteredStreams = useMemo(() => {
    let result = streams;
    if (selectedCategory !== 'Todos') {
      result = result.filter((s) => s.category === selectedCategory);
    }
    if (searchQuery.trim()) {
      const lowerCaseQuery = searchQuery.toLowerCase();
      result = result.filter(
        (s) =>
          (s.streamer || '').toLowerCase().includes(lowerCaseQuery) ||
          (s.title || '').toLowerCase().includes(lowerCaseQuery) ||
          (s.category || '').toLowerCase().includes(lowerCaseQuery)
      );
    }
    return result;
  }, [streams, selectedCategory, searchQuery]);

  const selectCategory = (cat: string) => {
    if (cat === 'Todos') {
      router.push('/');
    } else {
      router.push(`/?category=${encodeURIComponent(cat)}`);
    }
  };

  const showHero = !searchQuery && selectedCategory === 'Todos';

  return (
    <div className="flex flex-col min-h-screen bg-black text-foreground">
      <AppHeader searchQuery={searchQuery} setSearchQuery={setSearchQuery} />

      <main className={cn('flex-1 pb-24', showHero ? '' : 'pt-20 lg:pt-24')}>
        {showHero && <HeroBanner streams={streams} promotedEvents={specialEvents} />}

        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 mt-8 space-y-12">
          {/* Barra de filtros por categoría */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 border-b border-white/10">
            {['Todos', ...dynamicCategories].map((cat) => {
              const isActive = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => selectCategory(cat)}
                  className={cn(
                    'px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 rounded-lg transition-colors mb-2',
                    isActive
                      ? 'bg-white text-black'
                      : 'text-zinc-400 hover:text-white hover:bg-white/10'
                  )}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-5">
              {Array.from({ length: 10 }).map((_, i) => (
                <Skeleton key={i} className="aspect-video w-full rounded-xl bg-white/5" />
              ))}
            </div>
          ) : searchQuery || selectedCategory !== 'Todos' ? (
            <section className="space-y-6">
              <div className="flex items-center justify-between gap-4">
                <h2 className="text-xl md:text-2xl font-bold tracking-tight text-white">
                  {searchQuery
                    ? `Resultados para "${searchQuery}"`
                    : selectedCategory}
                </h2>
                <span className="text-xs text-zinc-400 tabular-nums">
                  {filteredStreams.length} {filteredStreams.length === 1 ? 'canal' : 'canales'}
                </span>
              </div>

              {filteredStreams.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-5">
                  {filteredStreams.map((stream) => (
                    <StreamCard key={stream.id} stream={stream} />
                  ))}
                </div>
              ) : (
                <div className="text-center py-20 border border-dashed rounded-2xl bg-zinc-950 border-white/10 flex flex-col items-center gap-4">
                  <AlertTriangle className="h-10 w-10 text-zinc-500" />
                  <p className="text-base font-semibold text-zinc-300">
                    No se encontraron canales disponibles
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      selectCategory('Todos');
                    }}
                    className="bg-white hover:bg-zinc-200 text-black font-semibold px-5 py-2 rounded-lg text-xs transition-colors"
                  >
                    Ver todos los canales
                  </button>
                </div>
              )}
            </section>
          ) : (
            <>
              {/* Eventos Especiales / Pago Por Ver */}
              {specialEvents.length > 0 && (
                <section className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
                        Acceso Exclusivo & Entradas
                      </span>
                      <h2 className="text-xl md:text-2xl font-bold tracking-tight text-white">
                        Eventos Especiales
                      </h2>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-5">
                    {specialEvents.map((ev) => (
                      <StreamCard key={ev.id} stream={ev} />
                    ))}
                  </div>
                </section>
              )}

              {/* Tendencias en Vivo */}
              {featuredStreams.length > 0 && (
                <section className="relative py-10 my-6 space-y-6">
                  <div className="absolute inset-0 bg-gradient-to-r from-red-600/30 via-purple-600/25 to-pink-600/20 blur-[100px] opacity-90 pointer-events-none transform -translate-y-6" />
                  <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-zinc-900/90 via-zinc-950/60 to-transparent pointer-events-none" />

                  <div className="relative z-10 flex items-center justify-between border-b border-white/10 pb-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-widest bg-red-600 text-white shadow-[0_0_15px_rgba(229,9,20,0.6)]">
                          🔥 Tendencias Top
                        </span>
                        <span className="text-xs font-semibold text-zinc-300">Canales más vistos ahora</span>
                      </div>
                      <h2 className="text-2xl md:text-3xl font-black tracking-tight text-white uppercase italic">
                        En Vivo Ahora
                      </h2>
                    </div>
                  </div>

                  <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-5">
                    {featuredStreams.map((stream, index) => (
                      <StreamCard key={stream.id} stream={stream} rank={index + 1} />
                    ))}
                  </div>
                </section>
              )}

              {/* Secciones por categoría */}
              {dynamicCategories.map((cat) => {
                const categoryStreams = streams
                  .filter((s) => s.category === cat)
                  .sort((a, b) => (a.order || 999) - (b.order || 999));
                if (categoryStreams.length === 0) return null;

                if (cat === 'Streamers') {
                  return (
                    <StreamersMarquee
                      key={cat}
                      streams={categoryStreams}
                      onViewAll={() => selectCategory(cat)}
                    />
                  );
                }

                return (
                  <section key={cat} className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-xl md:text-2xl font-bold tracking-tight text-white">
                        {cat}
                      </h2>
                      <button
                        type="button"
                        onClick={() => selectCategory(cat)}
                        className="text-xs font-medium text-zinc-400 hover:text-white transition-colors inline-flex items-center gap-1"
                      >
                        <span>Ver todos</span>
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-5">
                      {categoryStreams.map((stream) => (
                        <StreamCard key={stream.id} stream={stream} />
                      ))}
                    </div>
                  </section>
                );
              })}

              {uncategorizedStreams.length > 0 && (
                <section className="space-y-4">
                  <h2 className="text-xl md:text-2xl font-bold tracking-tight text-white">
                    Más Canales
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-5">
                    {uncategorizedStreams.map((stream) => (
                      <StreamCard key={stream.id} stream={stream} />
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}

export default function Home() {
  return (
    <Suspense fallback={null}>
      <HomeContent />
    </Suspense>
  );
}
