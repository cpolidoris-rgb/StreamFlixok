'use client';

import { useParams, useSearchParams } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import {
  Users,
  ArrowLeft,
  Share2,
  Loader2,
  MapPin,
  Info,
  CalendarDays,
  Radio,
  Crosshair,
  Pencil,
  Check,
  X,
  Lock,
  Ticket,
  CreditCard,
  Clock,
  KeyRound,
  Copy,
  AlertCircle,
} from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import type { Stream, LiveStatus, GeoLocation } from '@/lib/data';
import { useCallback, useEffect, useState, useMemo, useRef } from 'react';
import { useToast } from '@/hooks/use-toast';
import { isMasterAdmin } from '@/lib/admin';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import AppHeader from '@/components/app-header';
import StreamPlayer from '@/components/stream-player';
import { useFirestore, useMemoFirebase } from '@/firebase/provider';
import { useDoc } from '@/firebase/firestore/use-doc';
import { useUser } from '@/firebase/auth/use-user';
import {
  doc,
  setDoc,
  increment,
  serverTimestamp,
} from 'firebase/firestore';
import { useMiniPlayer } from '@/providers/mini-player-provider';
import { DEFAULT_STREAMS } from '@/data/defaultStreams';
import { enrichStream, findMasterChannel, isChannelCurrentlyLive, getRealtimeViewerCount, formatViewerCount, cleanLiveVideoId, sanitizeDiscoveredVideoId, resolveYoutubeLiveStream } from '@/lib/stream-catalog';
import { getStudioBroadcast } from '@/lib/studio-service';
import {
  detectIpLocation,
  getSavedUserLocation,
  requestBrowserGpsLocation,
  saveUserLocation,
} from '@/lib/geolocation';
import { getOrCreateVisitorId, sendAnalyticsTrack } from '@/lib/analytics';

const XIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 16 16" fill="currentColor">
    <path d="M12.6.75h2.454l-5.36 6.142L16 15.25h-4.937l-3.867-5.07-4.425 5.07H.316l5.733-6.57L0 .75h5.063l3.495 4.633L12.6.75Zm-.86 13.028h1.36L4.323 2.145H2.865l8.875 11.633Z" />
  </svg>
);

const WhatsappIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg {...props} viewBox="0 0 24 24" fill="currentColor" height="24" width="24">
        <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.487 5.235 3.487 8.413.003 6.557-5.338 11.892-11.894 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.371-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.523.074-.797.371-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.206 5.077 4.487.709.306 1.262.489 1.694.626.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z" />
    </svg>
);

export function StreamPageContent({ streamId }: { streamId: string }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [currentUrl, setCurrentUrl] = useState('');
  const { toast } = useToast();
  const { addMiniStream, closeMiniStream, activeStream } = useMiniPlayer();
  const { user } = useUser();
  const firestore = useFirestore();
  const [userLocation, setUserLocation] = useState<GeoLocation | null>(null);
  const [locationSource, setLocationSource] = useState<'gps' | 'manual' | 'ip' | 'unknown'>('unknown');
  const [isLocatingGps, setIsLocatingGps] = useState(false);
  const [isEditingCity, setIsEditingCity] = useState(false);
  const [cityDraft, setCityDraft] = useState('');
  const analyticsSessionRef = useRef<{ streamId: string; sessionId: string; visitorId: string; lastTickMs: number } | null>(null);
  const latestGeoRef = useRef<{ location: GeoLocation | null; source: string }>({ location: null, source: 'unknown' });
  const latestMetaRef = useRef<{ userId?: string; programName?: string }>({});

  const streamRef = useMemoFirebase(
    () => (firestore && streamId ? doc(firestore, 'streams', streamId) : null),
    [firestore, streamId]
  );
  
  const searchParams = useSearchParams();
  const queryHostPeerId = searchParams.get('hp') || undefined;
  const queryPassCode = (searchParams.get('pass') || '').trim().toUpperCase();
  const queryOrderId = (searchParams.get('orderId') || '').trim();
  const queryPaymentId = (
    searchParams.get('payment_id') ||
    searchParams.get('collection_id') ||
    ''
  ).trim();
  const queryMpStatus = (
    searchParams.get('mp_status') ||
    searchParams.get('collection_status') ||
    ''
  ).trim();

  const [viewerSessionId] = useState(
    () => `vs_${Math.random().toString(36).slice(2, 10)}_${Date.now()}`
  );
  const [activePassCode, setActivePassCode] = useState<string>(() => {
    if (queryPassCode) return queryPassCode;
    if (typeof window !== 'undefined') {
      try {
        return (localStorage.getItem(`sf_pass_${streamId}`) || '').trim().toUpperCase();
      } catch {}
    }
    return '';
  });
  const [adminIdToken, setAdminIdToken] = useState<string>('');
  const [accessState, setAccessState] = useState<{
    checked: boolean;
    protected: boolean;
    locked: boolean;
    lockReason: string | null;
    via: string | null;
    accessMode: 'public' | 'private_free' | 'paid';
    isLiveNow: boolean;
    mpConfigured: boolean;
    event: any | null;
  }>(() => ({
    checked: !(streamId.startsWith('evt_') || streamId.startsWith('studio_priv_')),
    protected: streamId.startsWith('evt_') || streamId.startsWith('studio_priv_'),
    locked: streamId.startsWith('evt_') || streamId.startsWith('studio_priv_'),
    lockReason: null,
    via: null,
    accessMode: 'public',
    isLiveNow: false,
    mpConfigured: false,
    event: null,
  }));

  // Paywall / Checkout form states
  const [passInput, setPassInput] = useState(queryPassCode);
  const [passError, setPassError] = useState<string | null>(null);
  const [isValidatingPass, setIsValidatingPass] = useState(false);
  const [buyerName, setBuyerName] = useState('');
  const [buyerEmail, setBuyerEmail] = useState('');
  const [isCreatingCheckout, setIsCreatingCheckout] = useState(false);
  const [isVerifyingPayment, setIsVerifyingPayment] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [pendingOrderId, setPendingOrderId] = useState<string | null>(null);
  const [pendingCheckoutUrl, setPendingCheckoutUrl] = useState<string | null>(null);
  const [showRecoverForm, setShowRecoverForm] = useState(false);
  const [recoverEmail, setRecoverEmail] = useState('');
  const [isRecoveringPass, setIsRecoveringPass] = useState(false);
  const [countdownLabel, setCountdownLabel] = useState<string>('');
  const [adminViewMode, setAdminViewMode] = useState<'auto' | 'buyer' | 'player'>('auto');

  const { data: rawStream, isLoading: isStreamLoading } = useDoc<Stream>(streamRef);
  const [studioStream, setStudioStream] = useState<(Stream & { isSyntheticFallback?: boolean }) | null>(null);

  useEffect(() => {
    if (user?.displayName && !buyerName) setBuyerName(user.displayName);
    if (user?.email && !buyerEmail) setBuyerEmail(user.email);
  }, [user]);

  useEffect(() => {
    let cancelled = false;
    if (user && isMasterAdmin(user, null)) {
      user
        .getIdToken()
        .then((tok) => {
          if (!cancelled) setAdminIdToken(tok);
        })
        .catch(() => {});
    } else {
      setAdminIdToken('');
    }
    return () => {
      cancelled = true;
    };
  }, [user]);

  useEffect(() => {
    if (queryPassCode) {
      setActivePassCode(queryPassCode);
      setPassInput(queryPassCode);
      try {
        localStorage.setItem(`sf_pass_${streamId}`, queryPassCode);
      } catch {}
    }
  }, [queryPassCode, streamId]);

  const checkEventAccess = useCallback(
    async (overridePass?: string) => {
      if (!streamId) return;
      const codeToUse = (overridePass !== undefined ? overridePass : activePassCode).trim().toUpperCase();
      try {
        const qs = new URLSearchParams({
          eventId: streamId,
          viewerId: viewerSessionId,
        });
        if (codeToUse) qs.set('pass', codeToUse);
        const headers: Record<string, string> = {};
        if (adminIdToken) headers['Authorization'] = `Bearer ${adminIdToken}`;

        const res = await fetch(`/api/events/access-status?${qs.toString()}`, {
          cache: 'no-store',
          headers,
        });
        if (res.ok) {
          const data = await res.json();
          setAccessState({
            checked: true,
            protected: Boolean(data.protected),
            locked: Boolean(data.locked),
            lockReason: data.lockReason || null,
            via: data.via || null,
            accessMode: data.accessMode || 'public',
            isLiveNow: Boolean(data.isLiveNow),
            mpConfigured: Boolean(data.mpConfigured),
            event: data.event || null,
          });
        }
      } catch {
        setAccessState((prev) => ({ ...prev, checked: true }));
      }
    },
    [streamId, activePassCode, viewerSessionId, adminIdToken]
  );

  useEffect(() => {
    checkEventAccess();
  }, [checkEventAccess]);

  // Verify Mercado Pago payment automatically if user returned from Checkout Pro
  useEffect(() => {
    if (!queryOrderId || !streamId) return;
    let cancelled = false;
    const verifyReturn = async () => {
      setIsVerifyingPayment(true);
      try {
        const qs = new URLSearchParams({ orderId: queryOrderId });
        if (queryPaymentId) qs.set('paymentId', queryPaymentId);
        const res = await fetch(`/api/payments/mercadopago/verify?${qs.toString()}`, {
          cache: 'no-store',
        });
        const data = await res.json().catch(() => ({}));
        if (!cancelled && data?.ok && data?.passCode) {
          const code = String(data.passCode).toUpperCase();
          setActivePassCode(code);
          setPassInput(code);
          try {
            localStorage.setItem(`sf_pass_${streamId}`, code);
          } catch {}
          toast({
            title: '¡Pago aprobado! Acceso desbloqueado',
            description: `Tu código de entrada es ${code}. Guárdalo por si necesitas volver a entrar.`,
          });
          await checkEventAccess(code);
        } else if (!cancelled && queryMpStatus === 'failure') {
          setCheckoutError('El pago en Mercado Pago no se completó. Puedes intentar nuevamente.');
        }
      } catch {}
      if (!cancelled) setIsVerifyingPayment(false);
    };
    verifyReturn();
    return () => {
      cancelled = true;
    };
  }, [queryOrderId, queryPaymentId, queryMpStatus, streamId]);

  // Countdown timer for scheduled private/paid events
  useEffect(() => {
    const scheduledIso = accessState.event?.scheduledAt;
    if (!scheduledIso) {
      setCountdownLabel('');
      return;
    }
    const updateCountdown = () => {
      const target = new Date(scheduledIso).getTime();
      const diff = target - Date.now();
      if (!Number.isFinite(target) || diff <= 0) {
        setCountdownLabel(accessState.isLiveNow ? 'TRANSMITIENDO EN VIVO' : 'HORARIO DE INICIO ALCANZADO');
        return;
      }
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setCountdownLabel(
        d > 0
          ? `Faltan ${d}d ${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`
          : `Faltan ${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`
      );
    };
    updateCountdown();
    const t = setInterval(updateCountdown, 1000);
    return () => clearInterval(t);
  }, [accessState.event?.scheduledAt, accessState.isLiveNow]);

  // Poll event status periodically while waiting on paywall/countdown
  useEffect(() => {
    if (!accessState.protected || !accessState.locked) return;
    const inv = setInterval(() => {
      checkEventAccess();
    }, 8000);
    return () => clearInterval(inv);
  }, [accessState.protected, accessState.locked, checkEventAccess]);

  useEffect(() => {
    if (!streamId) return;
    if (accessState.protected && (!accessState.checked || accessState.locked)) {
      return;
    }
    let cancelled = false;
    const loadStudio = async (force = false) => {
      const res = await getStudioBroadcast(streamId, {
        force,
        accessPass: activePassCode || undefined,
        viewerSessionId,
        idToken: adminIdToken || undefined,
      });
      if (!cancelled && res) {
        setStudioStream(res);
      }
    };
    loadStudio(true);
    const inv =
      streamId.startsWith('studio_') || streamId.startsWith('evt_')
        ? setInterval(() => loadStudio(false), 6000)
        : null;
    return () => {
      cancelled = true;
      if (inv) clearInterval(inv);
    };
  }, [streamId, accessState.protected, accessState.checked, accessState.locked, activePassCode, viewerSessionId, adminIdToken]);

  const fallback = useMemo(() => {
    return DEFAULT_STREAMS.find(s => s.id === streamId) || ({ id: streamId } as Stream);
  }, [streamId]);

  const stream = useMemo(() => {
    const activeStudio = studioStream && !studioStream.isSyntheticFallback ? studioStream : null;
    const ev = accessState.event;
    let merged: Stream;
    if (activeStudio && rawStream) {
      merged = {
        ...rawStream,
        ...activeStudio,
        hostPeerId: activeStudio.hostPeerId || rawStream.hostPeerId,
        roomPeerId: activeStudio.roomPeerId || rawStream.roomPeerId,
      };
    } else if (activeStudio) {
      merged = activeStudio;
    } else if (ev) {
      merged = {
        id: ev.id,
        title: ev.title,
        streamer: ev.streamer,
        category: ev.category || 'Streaming',
        description: ev.description || '',
        thumbnailUrl: ev.thumbnailUrl || '/studio-streamflix-hero.jpg',
        accessMode: ev.accessMode,
        priceArs: ev.priceArs,
        scheduledAt: ev.scheduledAt,
        isPrivate: true,
        platform: 'WebRTC',
        isWebRTC: true,
        broadcastType: 'studio_webrtc',
        isLive: Boolean(ev.isLiveNow),
        situation: ev.isLiveNow ? 'live' : 'offline',
        viewerCount: ev.isLiveNow ? 1 : 0,
        tags: [ev.accessMode === 'paid' ? 'Evento Pago' : 'Privado', ev.category || 'Streaming'],
      };
    } else if (rawStream) {
      merged = rawStream;
    } else if (studioStream) {
      merged = studioStream;
    } else {
      merged = fallback;
    }
    if (queryHostPeerId && !merged.hostPeerId && !accessState.locked) {
      merged = { ...merged, hostPeerId: queryHostPeerId };
    }
    return enrichStream(merged);
  }, [studioStream, accessState.event, accessState.locked, rawStream, fallback, queryHostPeerId]);

  // Si al entrar a la página este canal estaba en el mini player, cerramos la minipantalla
  useEffect(() => {
    if (activeStream?.id === streamId) {
      closeMiniStream();
    }
  }, [streamId, activeStream?.id, closeMiniStream]);

  // Referencia actualizada para cuando el usuario salga de la pantalla
  const streamRefForUnmount = useRef(stream);
  const accessLockedRef = useRef(accessState.locked || accessState.protected);
  useEffect(() => {
    streamRefForUnmount.current = stream;
  }, [stream]);
  useEffect(() => {
    accessLockedRef.current = accessState.locked || accessState.protected;
  }, [accessState.locked, accessState.protected]);

  const [discoveredLiveVideoId, setDiscoveredLiveVideoId] = useState<string | null>(null);
  const [apiLiveState, setApiLiveState] = useState<boolean | null>(null);
  const [isApiUnavailable, setIsApiUnavailable] = useState<boolean>(false);
  const [hasResolvedOnce, setHasResolvedOnce] = useState<boolean>(false);
  const [liveProgramTitle, setLiveProgramTitle] = useState<string | null>(null);
  const [embedBlocked, setEmbedBlocked] = useState<boolean>(false);
  const [latestVideoId, setLatestVideoId] = useState<string | null>(null);
  const [latestTitle, setLatestTitle] = useState<string | null>(null);

  const discoveredIdRef = useRef<string | null>(null);
  useEffect(() => {
    discoveredIdRef.current = discoveredLiveVideoId;
  }, [discoveredLiveVideoId]);

  useEffect(() => {
    setDiscoveredLiveVideoId(null);
    setApiLiveState(null);
    setIsApiUnavailable(false);
    setHasResolvedOnce(false);
    setLiveProgramTitle(null);
    setEmbedBlocked(false);
    setLatestVideoId(null);
    setLatestTitle(null);
  }, [streamId]);

  useEffect(() => {
    return () => {
      const s = streamRefForUnmount.current;
      if (s && s.id && !accessLockedRef.current && typeof window !== 'undefined') {
        const nextPath = window.location.pathname;
        if (!nextPath.startsWith(`/stream/${s.id}`)) {
          addMiniStream({
            ...s,
            liveVideoId: discoveredIdRef.current || s.liveVideoId,
          });
        }
      }
    };
  }, [addMiniStream]);

  const isWebRTCStream = Boolean(
    stream.isWebRTC ||
      (stream.platform || '').toLowerCase() === 'webrtc' ||
      stream.broadcastType === 'studio_webrtc' ||
      (streamId &&
        (streamId.startsWith('studio_') ||
          streamId.startsWith('live-') ||
          streamId.startsWith('evt_')))
  );
  const isYoutubePlatform = !isWebRTCStream && (stream.platform || 'YouTube').toLowerCase() === 'youtube';

  const masterChannel = useMemo(() => findMasterChannel(stream), [stream]);
  const hasYoutubeFallback = useMemo(() => {
    if (!isYoutubePlatform) return false;
    const cleanFallback =
      cleanLiveVideoId(stream.liveVideoId) || cleanLiveVideoId(masterChannel?.liveVideoId);
    const ucCandidate = (stream.platformChannelId || masterChannel?.platformChannelId || '').trim();
    const canUseChannelLiveEmbed = Boolean(
      masterChannel?.supportsChannelLiveEmbed && /^UC[a-zA-Z0-9_-]{20,26}$/.test(ucCandidate)
    );
    return Boolean(cleanFallback || canUseChannelLiveEmbed);
  }, [isYoutubePlatform, stream.liveVideoId, stream.platformChannelId, masterChannel]);

  const checkLiveStream = async (options?: { force?: boolean; background?: boolean }) => {
    if (!stream?.id) return;
    if (!isYoutubePlatform) {
      setHasResolvedOnce(true);
      setApiLiveState(true);
      setEmbedBlocked(false);
      return;
    }

    if (!options?.background && !discoveredIdRef.current) {
      setHasResolvedOnce(false);
    }

    try {
      const data = await resolveYoutubeLiveStream(stream, { force: options?.force });
      if (data) {
        setIsApiUnavailable(Boolean(data.apiUnavailable));
        setEmbedBlocked(Boolean(data.embedBlocked));
        setLatestVideoId(data.latestVideoId || null);
        setLatestTitle(data.latestTitle || null);
        if (data.isLive) {
          if (data.videoId) {
            setDiscoveredLiveVideoId((prev) => (prev === data.videoId ? prev : data.videoId));
          }
          if (data.title) setLiveProgramTitle(data.title);
          setApiLiveState(true);
        } else {
          setDiscoveredLiveVideoId(null);
          setLiveProgramTitle(null);
          setApiLiveState(false);
        }
      } else if (hasYoutubeFallback) {
        setIsApiUnavailable(true);
        setApiLiveState(true);
      }
    } catch {
      if (hasYoutubeFallback) {
        setIsApiUnavailable(true);
        setApiLiveState(true);
      }
    } finally {
      setHasResolvedOnce(true);
    }
  };

  useEffect(() => {
    if (!stream?.id) return;
    let isCancelled = false;

    const runInitial = async () => {
      if (!isCancelled) await checkLiveStream({ background: false });
    };
    const runBackground = async () => {
      if (!isCancelled) await checkLiveStream({ background: true });
    };

    runInitial();
    const inv = setInterval(runBackground, 30000);
    return () => {
      isCancelled = true;
      clearInterval(inv);
    };
  }, [stream?.id, stream?.platform, stream?.platformChannelId, stream?.streamUrl]);

  const playerVideoId = useMemo(() => {
    if (!isYoutubePlatform) return undefined;
    const verifiedDiscovered = sanitizeDiscoveredVideoId(discoveredLiveVideoId);
    if (verifiedDiscovered) {
      return verifiedDiscovered;
    }
    if (apiLiveState !== false && hasResolvedOnce && stream.liveVideoId && cleanLiveVideoId(stream.liveVideoId)) {
      return cleanLiveVideoId(stream.liveVideoId);
    }
    return undefined;
  }, [isYoutubePlatform, discoveredLiveVideoId, apiLiveState, hasResolvedOnce, stream.liveVideoId]);

  const playerApiStatus: 'live' | 'offline' | 'loading' = useMemo(() => {
    if (isWebRTCStream) {
      return stream.situation !== 'offline' ? 'live' : 'offline';
    }
    if (!isYoutubePlatform) {
      return 'live';
    }
    if (playerVideoId) return 'live';
    if (!hasResolvedOnce) return 'loading';
    if (apiLiveState === true && hasYoutubeFallback) return 'live';
    if (apiLiveState === false) return 'offline';
    return hasYoutubeFallback ? 'live' : 'offline';
  }, [isWebRTCStream, stream.situation, isYoutubePlatform, playerVideoId, hasResolvedOnce, apiLiveState, hasYoutubeFallback]);

  const isCurrentlyLive = useMemo(() => {
    if (isWebRTCStream) {
      return stream.situation !== 'offline';
    }
    if (!isYoutubePlatform) {
      return true;
    }
    if (playerVideoId) return true;
    if (apiLiveState === true && hasYoutubeFallback) return true;
    if (apiLiveState === false) return false;
    return !hasResolvedOnce ? isChannelCurrentlyLive(stream) : hasYoutubeFallback;
  }, [isWebRTCStream, stream, isYoutubePlatform, playerVideoId, apiLiveState, hasYoutubeFallback, hasResolvedOnce]);

  const realViewerCount = useMemo(() => {
    return isCurrentlyLive ? getRealtimeViewerCount(stream) : 0;
  }, [isCurrentlyLive, stream]);

  const [liveStatus, setLiveStatus] = useState<LiveStatus>(() => ({
    status: (stream?.isLive ?? true) ? 'live' : 'offline',
    viewerCount: stream?.viewerCount || null
  }));

  useEffect(() => {
    if (stream?.viewerCount && liveStatus.viewerCount === null) {
      setLiveStatus(prev => ({
        ...prev,
        viewerCount: stream.viewerCount || null
      }));
    }
  }, [stream?.viewerCount, liveStatus.viewerCount]);

  const currentProgram = useMemo(() => {
    if (!stream?.schedule) return null;
    const now = new Date();
    const days = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
    const currentDay = days[now.getDay()];
    const currentMinutes = now.getHours() * 60 + now.getMinutes();
    
    return stream.schedule.find(p => {
      if (p.dayOfWeek !== currentDay) return false;
      const [startH, startM] = p.startTime.split(':').map(Number);
      const startMinutes = startH * 60 + startM;
      const [endH, endM] = (p.endTime || '23:59').split(':').map(Number);
      const endMinutes = endH * 60 + endM;
      return currentMinutes >= startMinutes && currentMinutes < endMinutes;
    });
  }, [stream]);

  // Detección de ubicación geográfica precisa (caché/GPS si tiene permiso/IP multi-fuente)
  useEffect(() => {
    let cancelled = false;
    const initLocation = async () => {
      const saved = getSavedUserLocation();
      if (saved && !cancelled) {
        setUserLocation(saved.location);
        setLocationSource(saved.source);
        if (saved.source === 'manual' || saved.source === 'gps') {
          return;
        }
      }

      try {
        if (typeof navigator !== 'undefined' && navigator.permissions?.query) {
          const perm = await navigator.permissions.query({ name: 'geolocation' as PermissionName });
          if (perm.state === 'granted') {
            const gpsLoc = await requestBrowserGpsLocation();
            if (!cancelled) {
              setUserLocation(gpsLoc);
              setLocationSource('gps');
              return;
            }
          }
        }
      } catch {}

      const ipLoc = await detectIpLocation();
      if (!cancelled) {
        if (ipLoc) {
          saveUserLocation(ipLoc, 'ip');
          setUserLocation(ipLoc);
          setLocationSource('ip');
        } else if (!saved) {
          setUserLocation({ country: 'Desconocido', region: 'Desconocido', city: 'Desconocido' });
          setLocationSource('unknown');
        }
      }
    };

    initLocation();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleRequestPreciseLocation = async () => {
    setIsLocatingGps(true);
    try {
      const gpsLoc = await requestBrowserGpsLocation();
      setUserLocation(gpsLoc);
      setLocationSource('gps');
      setIsEditingCity(false);
      toast({
        title: 'Ubicación actualizada',
        description: `${gpsLoc.city}, ${gpsLoc.region}`,
      });
    } catch (err: any) {
      toast({
        title: 'No se pudo obtener GPS',
        description: err?.message || 'Puedes corregir tu ciudad manualmente aquí mismo.',
      });
      setCityDraft(userLocation?.city && userLocation.city !== 'Desconocido' ? userLocation.city : '');
      setIsEditingCity(true);
    } finally {
      setIsLocatingGps(false);
    }
  };

  const handleSaveManualCity = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = cityDraft.trim();
    if (!cleaned) return;
    const nextLoc: GeoLocation = {
      city: cleaned,
      region: userLocation?.region && userLocation.region !== 'Desconocido' ? userLocation.region : 'Argentina',
      country: userLocation?.country && userLocation.country !== 'Desconocido' ? userLocation.country : 'Argentina',
    };
    saveUserLocation(nextLoc, 'manual');
    setUserLocation(nextLoc);
    setLocationSource('manual');
    setIsEditingCity(false);
    toast({
      title: 'Ciudad guardada',
      description: `${nextLoc.city}, ${nextLoc.region}`,
    });
  };

  useEffect(() => {
    latestGeoRef.current = { location: userLocation, source: locationSource };
    const sess = analyticsSessionRef.current;
    if (sess && stream?.id === sess.streamId && userLocation?.city && userLocation.city !== 'Desconocido') {
      sendAnalyticsTrack({
        sessionId: sess.sessionId,
        visitorId: sess.visitorId,
        userId: latestMetaRef.current.userId,
        streamId: stream.id,
        streamerName: stream.streamer,
        title: stream.title,
        category: stream.category,
        platform: stream.platform,
        programName: latestMetaRef.current.programName,
        city: userLocation.city,
        region: userLocation.region,
        country: userLocation.country,
        locationSource,
        deltaSeconds: 0,
      });
    }
  }, [userLocation, locationSource, stream?.id, stream?.streamer, stream?.title, stream?.category, stream?.platform]);

  useEffect(() => {
    latestMetaRef.current = {
      userId: user?.uid,
      programName: currentProgram?.title,
    };
  }, [user?.uid, currentProgram?.title]);

  useEffect(() => {
    if (!stream?.id) return;

    const visitorId = getOrCreateVisitorId();
    const sessionId = `${visitorId}_${stream.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    analyticsSessionRef.current = {
      streamId: stream.id,
      sessionId,
      visitorId,
      lastTickMs: Date.now(),
    };

    let firestoreInitialized = false;

    const sendPulse = (isFinal = false) => {
      const sess = analyticsSessionRef.current;
      if (!sess || sess.sessionId !== sessionId) return;

      const now = Date.now();
      const elapsedSec = Math.max(0, Math.min(60, Math.round((now - sess.lastTickMs) / 1000)));
      sess.lastTickMs = now;

      const geo = latestGeoRef.current.location;
      const src = latestGeoRef.current.source;
      const meta = latestMetaRef.current;

      sendAnalyticsTrack(
        {
          sessionId,
          visitorId,
          userId: meta.userId,
          streamId: stream.id,
          streamerName: stream.streamer || 'Evento StreamFLIX',
          title: stream.title || 'Evento en Vivo',
          category: stream.category || 'Streaming',
          platform: stream.platform || 'WebRTC',
          programName: meta.programName,
          city: geo?.city || 'Desconocido',
          region: geo?.region || 'Desconocido',
          country: geo?.country || 'Desconocido',
          locationSource: src,
          deltaSeconds: elapsedSec,
        },
        isFinal
      );

      if (firestore && (meta.userId || !isFinal)) {
        const docData: any = {
          userId: meta.userId || visitorId,
          streamId: stream.id,
          streamerName: stream.streamer,
          lastViewed: serverTimestamp(),
          watchTimeSeconds: increment(elapsedSec),
        };
        if (!firestoreInitialized) {
          docData.viewCount = increment(1);
          firestoreInitialized = true;
        }
        if (geo) {
          docData.location = {
            country: geo.country || 'Desconocido',
            region: geo.region || 'Desconocido',
            city: geo.city || 'Desconocido',
          };
        }
        if (meta.programName) {
          docData.programName = meta.programName;
        }
        setDoc(doc(firestore, 'audience_logs_v2', sessionId), docData, { merge: true }).catch(() => {});
      }
    };

    // Registro inmediato al abrir el canal
    sendPulse(false);

    const inv = setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        sendPulse(false);
      } else if (analyticsSessionRef.current) {
        analyticsSessionRef.current.lastTickMs = Date.now();
      }
    }, 15000);

    const handlePageHide = () => sendPulse(true);
    window.addEventListener('pagehide', handlePageHide);

    return () => {
      clearInterval(inv);
      window.removeEventListener('pagehide', handlePageHide);
      sendPulse(true);
    };
  }, [stream?.id, stream?.streamer, stream?.title, stream?.category, stream?.platform, firestore]);

  useEffect(() => {
    if (!stream?.platformChannelId && !stream?.liveVideoId) return;
    const fetchStatus = async () => {
      try {
        const res = await fetch(`/api/viewer-count?platform=${stream.platform}&channelId=${stream.platformChannelId}&videoId=${stream.liveVideoId || ''}`);
        if (res.ok) setLiveStatus(await res.json());
      } catch (e) {}
    };
    fetchStatus();
    const inv = setInterval(fetchStatus, 60000);
    return () => clearInterval(inv);
  }, [stream?.platform, stream?.platformChannelId, stream?.liveVideoId]);
  
  useEffect(() => { if (typeof window !== 'undefined') setCurrentUrl(window.location.href); }, [streamId]);

  const handleValidatePass = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = passInput.trim().toUpperCase();
    if (!code) {
      setPassError('Ingresa tu código de acceso.');
      return;
    }
    setPassError(null);
    setIsValidatingPass(true);
    try {
      const res = await fetch('/api/events/validate-pass', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eventId: streamId, code, viewerId: viewerSessionId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        setPassError(data?.error || 'Código inválido o en uso.');
        return;
      }
      setActivePassCode(code);
      try {
        localStorage.setItem(`sf_pass_${streamId}`, code);
      } catch {}
      toast({ title: 'Acceso habilitado', description: `Entrada ${code} verificada.` });
      await checkEventAccess(code);
    } catch {
      setPassError('No se pudo verificar el código.');
    } finally {
      setIsValidatingPass(false);
    }
  };

  const verifyOrderById = async (orderIdToCheck: string, paymentIdToCheck?: string) => {
    if (!orderIdToCheck) return;
    setIsVerifyingPayment(true);
    setCheckoutError(null);
    try {
      const qs = new URLSearchParams({ orderId: orderIdToCheck });
      if (paymentIdToCheck) qs.set('paymentId', paymentIdToCheck);
      const res = await fetch(`/api/payments/mercadopago/verify?${qs.toString()}`, {
        cache: 'no-store',
      });
      const data = await res.json().catch(() => ({}));
      if (data?.ok && data?.passCode) {
        const code = String(data.passCode).toUpperCase();
        setActivePassCode(code);
        setPassInput(code);
        setPendingCheckoutUrl(null);
        try {
          localStorage.setItem(`sf_pass_${streamId}`, code);
        } catch {}
        toast({ title: '¡Pago confirmado!', description: `Tu entrada ${code} fue activada.` });
        await checkEventAccess(code);
      } else {
        setCheckoutError(
          data?.status === 'pending'
            ? 'El pago todavía figura pendiente en Mercado Pago. Completa el checkout y vuelve a verificar en unos segundos.'
            : 'Todavía no recibimos la aprobación de Mercado Pago para esta orden.'
        );
      }
    } catch {
      setCheckoutError('No se pudo consultar el estado del pago.');
    } finally {
      setIsVerifyingPayment(false);
    }
  };

  const handleMercadoPagoCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutError(null);
    setIsCreatingCheckout(true);
    try {
      const res = await fetch('/api/payments/mercadopago/create-preference', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId: streamId,
          buyerName: buyerName.trim(),
          buyerEmail: buyerEmail.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.initPoint) {
        setCheckoutError(
          data?.message || data?.error || 'No se pudo iniciar el checkout con Mercado Pago.'
        );
        return;
      }
      if (data.orderId) setPendingOrderId(data.orderId);
      setPendingCheckoutUrl(data.initPoint);

      const inIframe = typeof window !== 'undefined' && window.top && window.top !== window;
      if (inIframe) {
        try {
          window.top!.location.href = data.initPoint;
        } catch {
          // Si el iframe bloquea redirección externa, queda visible el enlace directo en nueva pestaña
        }
      } else {
        window.location.assign(data.initPoint);
      }
    } catch {
      setCheckoutError('Error de red al conectar con Mercado Pago.');
    } finally {
      setIsCreatingCheckout(false);
    }
  };

  const handleRecoverPass = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsRecoveringPass(true);
    setPassError(null);
    try {
      const res = await fetch('/api/events/recover-pass', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eventId: streamId, buyerEmail: recoverEmail.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.passCode) {
        setPassError(data?.error || 'No se encontró una compra aprobada con ese email.');
        return;
      }
      const code = String(data.passCode).toUpperCase();
      setPassInput(code);
      setActivePassCode(code);
      try {
        localStorage.setItem(`sf_pass_${streamId}`, code);
      } catch {}
      setShowRecoverForm(false);
      toast({ title: 'Entrada recuperada', description: `Código: ${code}` });
      await checkEventAccess(code);
    } catch {
      setPassError('Error al buscar tu entrada.');
    } finally {
      setIsRecoveringPass(false);
    }
  };

  const isAdminSession = accessState.protected && accessState.via === 'admin';
  const showAdminBuyerPreview =
    isAdminSession &&
    (adminViewMode === 'buyer' || (adminViewMode === 'auto' && !accessState.isLiveNow));
  const isMissingEvent =
    (streamId.startsWith('evt_') || streamId.startsWith('studio_priv_')) &&
    accessState.checked &&
    !accessState.protected &&
    !accessState.event &&
    !studioStream &&
    !rawStream;
  const isPlayerLocked =
    (accessState.protected && (!accessState.checked || accessState.locked)) ||
    showAdminBuyerPreview;

  const formattedPriceArs = useMemo(() => {
    const val = Number(accessState.event?.priceArs || stream.priceArs || 0);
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
  }, [accessState.event?.priceArs, stream.priceArs]);

  const formattedEventDate = useMemo(() => {
    const raw = accessState.event?.scheduledAt || stream.scheduledAt;
    if (!raw) return '';
    try {
      return new Intl.DateTimeFormat('es-AR', {
        timeZone: 'America/Argentina/Buenos_Aires',
        weekday: 'short',
        day: '2-digit',
        month: 'long',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).format(new Date(raw));
    } catch {
      return raw;
    }
  }, [accessState.event?.scheduledAt, stream.scheduledAt]);

  if (
    isStreamLoading &&
    !accessState.event &&
    !stream.title &&
    !fallback.title &&
    !streamId.startsWith('studio_') &&
    !streamId.startsWith('evt_')
  ) {
    return <div className="fixed inset-0 flex items-center justify-center bg-black z-50"><Loader2 className="h-12 w-12 animate-spin text-primary" /></div>;
  }

  if (!stream) return null;

  const safeBgThumb = stream.thumbnailUrl ? stream.thumbnailUrl.replace(/"/g, '\\"') : '';

  return (
    <div className="relative min-h-screen w-full bg-black overflow-x-hidden">
      {safeBgThumb && (
        <div className="fixed inset-0 z-0 h-full w-full bg-cover bg-center opacity-40 grayscale-[0.5]" style={{ backgroundImage: `url("${safeBgThumb}")`, filter: 'blur(20px)' }}></div>
      )}
      <div className="relative z-10 flex flex-col min-h-screen">
        <AppHeader searchQuery={searchQuery} setSearchQuery={setSearchQuery} />
        <main className="flex-1 w-full max-w-screen-2xl mx-auto px-4 lg:px-8 pt-24 pb-8 flex flex-col">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 shrink-0">
            <Link href="/" className="text-white/60 hover:text-white uppercase font-black tracking-widest text-[10px] flex items-center gap-2">
              <ArrowLeft className="h-4 w-4" /> Volver
            </Link>
            <div className="flex flex-wrap items-center gap-3">
              {isCurrentlyLive ? (
                <div className="flex items-center gap-2">
                  <Badge className="bg-red-600 text-white font-black uppercase text-[10px] tracking-widest px-3 py-1 animate-pulse shadow-lg shadow-red-600/30">
                    <Radio className="w-3 h-3 mr-1.5" /> EN DIRECTO
                  </Badge>
                  {realViewerCount > 0 && (
                    <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/60 border border-white/10 text-xs font-bold text-white shadow-md">
                      <Users className="w-3.5 h-3.5 text-red-500 fill-red-500" />
                      <span>{formatViewerCount(realViewerCount)} espectadores</span>
                    </span>
                  )}
                </div>
              ) : (
                <Badge variant="outline" className="border-white/20 text-zinc-400 font-bold uppercase text-[10px] tracking-wider px-3 py-1">
                  SEÑAL FUERA DE AIRE
                </Badge>
              )}
              {currentProgram && (
                <Badge className="bg-primary/20 text-primary border-primary/30 font-black uppercase text-[10px] tracking-widest">
                  EN AIRE: {currentProgram.title}
                </Badge>
              )}
            </div>
          </div>

          <div className="flex flex-col lg:flex-row items-start gap-8">
              <div className="w-full lg:flex-1 min-w-0 flex flex-col gap-6">
                  {isAdminSession && (
                    <div className="px-4 py-2.5 rounded-xl bg-sky-500/10 border border-sky-500/30 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-sky-200 font-semibold">
                        {showAdminBuyerPreview
                          ? 'Vista de comprador (Modo Admin): así ven el evento los usuarios antes de pagar.'
                          : 'Modo Admin: acceso directo al reproductor habilitado.'}
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setAdminViewMode(showAdminBuyerPreview ? 'player' : 'buyer')
                          }
                          className="px-3 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white font-semibold transition-colors cursor-pointer"
                        >
                          {showAdminBuyerPreview
                            ? 'Entrar como Admin al reproductor'
                            : 'Ver pantalla de pago'}
                        </button>
                        <Link
                          href={`/broadcast?eventId=${encodeURIComponent(streamId)}`}
                          className="px-3 py-1 rounded-lg bg-[#e50914] hover:bg-[#c80812] text-white font-semibold transition-colors"
                        >
                          Transmitir este evento
                        </Link>
                      </div>
                    </div>
                  )}

                  {accessState.protected && !isPlayerLocked && activePassCode && (
                    <div className="px-4 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 text-emerald-300 font-semibold">
                        <Ticket className="w-4 h-4 shrink-0" />
                        <span>Acceso habilitado (1 pantalla simultánea) · Tu código:</span>
                        <code className="px-2 py-0.5 rounded bg-black/50 text-white font-mono">{activePassCode}</code>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(activePassCode);
                          toast({ title: 'Código copiado', description: activePassCode });
                        }}
                        className="inline-flex items-center gap-1 text-emerald-200 hover:text-white font-semibold"
                      >
                        <Copy className="w-3.5 h-3.5" /> Copiar código
                      </button>
                    </div>
                  )}

                  <div
                    className={`relative w-full bg-zinc-950 rounded-2xl overflow-hidden border border-white/10 shadow-2xl ring-1 ring-white/5 ${
                      isPlayerLocked || isMissingEvent ? 'min-h-[480px] sm:min-h-[540px]' : 'aspect-video'
                    }`}
                  >
                      {isMissingEvent ? (
                        <div className="relative w-full min-h-[480px] sm:min-h-[540px] flex flex-col items-center justify-center p-6 text-center gap-4">
                          <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-zinc-400">
                            <Ticket className="w-6 h-6" />
                          </div>
                          <div className="space-y-1.5 max-w-md">
                            <h2 className="text-lg sm:text-xl font-bold text-white">
                              Evento no disponible o finalizado
                            </h2>
                            <p className="text-xs sm:text-sm text-zinc-400">
                              Este evento ya finalizó o todavía no fue publicado desde el panel de administración.
                            </p>
                          </div>
                          <Link
                            href="/"
                            className="inline-flex items-center gap-2 h-10 px-5 rounded-lg bg-[#e50914] hover:bg-[#c80812] text-white text-xs font-bold transition-colors"
                          >
                            <ArrowLeft className="w-4 h-4" /> Volver a la portada
                          </Link>
                        </div>
                      ) : isPlayerLocked ? (
                        <div className="relative w-full min-h-[480px] sm:min-h-[540px] flex items-center justify-center p-4 sm:p-8">
                          {safeBgThumb && (
                            <div
                              className="absolute inset-0 bg-cover bg-center opacity-25 blur-sm scale-105"
                              style={{ backgroundImage: `url("${safeBgThumb}")` }}
                            />
                          )}
                          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/85 to-black/75" />

                          <div className="relative z-10 w-full max-w-2xl bg-zinc-950/90 border border-white/15 rounded-2xl p-5 sm:p-7 shadow-2xl space-y-5">
                            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
                              <div className="flex items-center gap-2.5">
                                <div className="w-10 h-10 rounded-xl bg-[#e50914]/15 border border-[#e50914]/35 flex items-center justify-center text-[#e50914] shrink-0">
                                  <Lock className="w-5 h-5" />
                                </div>
                                <div>
                                  <span className="text-[10px] font-bold uppercase tracking-wider text-sky-400 block">
                                    {accessState.accessMode === 'paid'
                                      ? `Evento Pago Exclusivo · ${formattedPriceArs} ARS`
                                      : 'Transmisión Privada por Invitación'}
                                  </span>
                                  <h2 className="text-base sm:text-lg font-bold text-white leading-tight">
                                    {accessState.event?.title || stream.title}
                                  </h2>
                                </div>
                              </div>

                              {formattedEventDate && (
                                <div className="text-right">
                                  <div className="text-[11px] text-zinc-400 flex items-center gap-1 justify-end">
                                    <CalendarDays className="w-3.5 h-3.5 text-zinc-400" />
                                    <span>{formattedEventDate} hs</span>
                                  </div>
                                  {countdownLabel && (
                                    <div className="text-[11px] font-semibold text-amber-300 flex items-center gap-1 justify-end mt-0.5">
                                      <Clock className="w-3 h-3" />
                                      <span>{countdownLabel}</span>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>

                            {isVerifyingPayment && (
                              <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/30 text-xs text-sky-200 flex items-center gap-2">
                                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                                Verificando tu pago con Mercado Pago...
                              </div>
                            )}

                            {accessState.lockReason === 'PASS_IN_USE' && (
                              <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-500/35 text-xs text-amber-200 flex items-start gap-2">
                                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
                                <span>
                                  Este código ya está reproduciendo el evento en otra pantalla. Cierra la otra sesión o espera 20 segundos para volver a conectarte aquí.
                                </span>
                              </div>
                            )}

                            {accessState.accessMode === 'paid' && (
                              <form onSubmit={handleMercadoPagoCheckout} className="space-y-3 bg-white/[0.03] border border-white/10 rounded-xl p-4">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                                    <CreditCard className="w-4 h-4 text-sky-400" /> Comprar entrada con Mercado Pago
                                  </span>
                                  <span className="text-sm font-black text-sky-300 tabular-nums">
                                    {formattedPriceArs} ARS
                                  </span>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                  <input
                                    required
                                    type="text"
                                    placeholder="Tu nombre y apellido"
                                    value={buyerName}
                                    onChange={(e) => setBuyerName(e.target.value)}
                                    className="h-10 rounded-lg bg-zinc-900 border border-white/15 px-3 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-sky-400"
                                  />
                                  <input
                                    required
                                    type="email"
                                    placeholder="Tu email (para recuperar entrada)"
                                    value={buyerEmail}
                                    onChange={(e) => setBuyerEmail(e.target.value)}
                                    className="h-10 rounded-lg bg-zinc-900 border border-white/15 px-3 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-sky-400"
                                  />
                                </div>
                                {checkoutError && (
                                  <p className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/25 rounded-lg px-3 py-2">
                                    {checkoutError}
                                  </p>
                                )}
                                {!accessState.mpConfigured && !checkoutError && (
                                  <p className="text-[11px] text-zinc-400">
                                    Nota: El administrador debe configurar el token de Mercado Pago (<code>MERCADOPAGO_ACCESS_TOKEN</code>) para habilitar cobros online. Si ya tienes un código de invitación, ingrésalo abajo.
                                  </p>
                                )}
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <button
                                    type="submit"
                                    disabled={isCreatingCheckout}
                                    className="h-10 px-5 rounded-lg bg-[#009ee3] hover:bg-[#0089c7] disabled:opacity-60 text-white font-bold text-xs flex items-center gap-2 transition-colors cursor-pointer"
                                  >
                                    {isCreatingCheckout ? (
                                      <Loader2 className="w-4 h-4 animate-spin" />
                                    ) : (
                                      <CreditCard className="w-4 h-4" />
                                    )}
                                    <span>Pagar {formattedPriceArs} con Mercado Pago</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => setShowRecoverForm((v) => !v)}
                                    className="text-[11px] text-sky-300 hover:text-white underline"
                                  >
                                    ¿Ya pagaste? Recuperar código por email
                                  </button>
                                </div>

                                {pendingCheckoutUrl && (
                                  <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/30 space-y-2.5">
                                    <p className="text-[11px] text-sky-200">
                                      Orden generada. Si no se abrió automáticamente, abre Mercado Pago en otra pestaña y luego pulsa verificar:
                                    </p>
                                    <div className="flex flex-wrap items-center gap-2">
                                      <a
                                        href={pendingCheckoutUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-[#009ee3] hover:bg-[#0089c7] text-white text-xs font-bold"
                                      >
                                        <CreditCard className="w-3.5 h-3.5" /> Abrir Checkout Mercado Pago
                                      </a>
                                      {pendingOrderId && (
                                        <button
                                          type="button"
                                          disabled={isVerifyingPayment}
                                          onClick={() => verifyOrderById(pendingOrderId)}
                                          className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                                        >
                                          {isVerifyingPayment ? 'Verificando...' : 'Ya pagué — Verificar entrada'}
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                )}
                              </form>
                            )}

                            {showRecoverForm && (
                              <form onSubmit={handleRecoverPass} className="flex flex-col sm:flex-row gap-2 bg-zinc-900/80 border border-white/10 rounded-xl p-3">
                                <input
                                  required
                                  type="email"
                                  value={recoverEmail}
                                  onChange={(e) => setRecoverEmail(e.target.value)}
                                  placeholder="Email con el que pagaste en Mercado Pago"
                                  className="flex-1 h-9 rounded-lg bg-black/50 border border-white/15 px-3 text-xs text-white placeholder:text-zinc-500 focus:outline-none"
                                />
                                <Button
                                  type="submit"
                                  size="sm"
                                  disabled={isRecoveringPass}
                                  className="h-9 px-4 text-xs bg-sky-600 hover:bg-sky-500 text-white"
                                >
                                  {isRecoveringPass ? 'Buscando...' : 'Recuperar entrada'}
                                </Button>
                              </form>
                            )}

                            {/* Unlock con código de pase / invitación */}
                            <form onSubmit={handleValidatePass} className="space-y-2 pt-1">
                              <label className="text-[11px] font-semibold text-zinc-300 flex items-center gap-1.5">
                                <KeyRound className="w-3.5 h-3.5 text-[#e50914]" />
                                ¿Tienes código de invitación o entrada?
                              </label>
                              <div className="flex flex-col sm:flex-row gap-2">
                                <input
                                  type="text"
                                  value={passInput}
                                  onChange={(e) => setPassInput(e.target.value.toUpperCase())}
                                  placeholder="Ej: SF-XXXX-XXXX"
                                  className="flex-1 h-10 rounded-lg bg-white/5 border border-white/15 px-3 text-xs font-mono text-white placeholder:text-zinc-500 uppercase focus:outline-none focus:border-[#e50914]"
                                />
                                <Button
                                  type="submit"
                                  disabled={isValidatingPass}
                                  className="h-10 px-5 text-xs font-bold bg-[#e50914] hover:bg-[#c80812] text-white shrink-0"
                                >
                                  {isValidatingPass ? 'Validando...' : 'Desbloquear y Ver'}
                                </Button>
                              </div>
                              {passError && (
                                <p className="text-xs text-red-400">{passError}</p>
                              )}
                            </form>
                          </div>
                        </div>
                      ) : (
                        <StreamPlayer 
                          stream={stream} 
                          isLive={isCurrentlyLive} 
                          liveVideoId={playerVideoId} 
                          apiStatus={playerApiStatus}
                          preferChannelLiveEmbed={isApiUnavailable}
                          embedBlocked={embedBlocked}
                          latestVideoId={latestVideoId}
                          latestTitle={latestTitle}
                          muted={false}
                          onRetry={() => checkLiveStream({ force: true })}
                          accessPass={activePassCode || undefined}
                          viewerSessionId={viewerSessionId}
                          idToken={adminIdToken || undefined}
                          onAccessDenied={(reason) => {
                            setAccessState((prev) => ({
                              ...prev,
                              locked: true,
                              lockReason: reason,
                            }));
                          }}
                        />
                      )}
                  </div>
                  <div className="space-y-2 min-w-0">
                      <h1 className="text-2xl md:text-4xl font-black font-headline text-white uppercase tracking-tighter italic line-clamp-2 break-words">
                          {liveProgramTitle || stream.title}
                      </h1>
                      <div className="flex flex-wrap items-center gap-3">
                          <p className="font-black text-lg md:text-xl text-primary uppercase tracking-tighter italic">{stream.streamer}</p>
                          <Badge variant="secondary" className="bg-white/10 text-[10px] uppercase font-black px-3 py-0.5">{stream.category}</Badge>
                      </div>
                  </div>
              </div>

              <aside className="w-full lg:w-[390px] xl:w-[420px] shrink-0">
                  <div className="flex flex-col gap-6 pb-8">
                      <div className="p-6 rounded-2xl bg-black/40 border border-white/10 backdrop-blur-3xl shadow-2xl">
                          <div className="flex items-center justify-between mb-4 gap-2">
                              <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-purple-500 flex items-center gap-2">
                                  <Info className="h-4 w-4" /> Información
                              </h3>
                              {isCurrentlyLive && realViewerCount > 0 && (
                                  <div className="flex items-center bg-red-600/20 border border-red-600/40 px-3 py-1 rounded-full text-red-500 font-black text-[9px] uppercase tracking-widest animate-pulse">
                                      <Users className="h-3 w-3 mr-2 fill-red-500" />
                                      <span>{formatViewerCount(realViewerCount)} espectadores</span>
                                  </div>
                              )}
                          </div>
                          <p className="text-white/90 text-sm leading-relaxed font-semibold italic mb-5">
                              "{stream.description || "Canal oficial transmitiendo en vivo."}"
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                              {stream.tags?.map(tag => (
                                  <Badge key={tag} variant="outline" className="text-purple-400 border-purple-400/40 bg-purple-400/10 text-[9px] uppercase font-black px-2 py-0.5">#{tag}</Badge>
                              ))}
                          </div>
                      </div>

                      <div className="p-6 rounded-2xl bg-black/60 border border-white/10 backdrop-blur-3xl space-y-6">
                          <div className="space-y-4">
                              <div className="flex items-start gap-4 text-purple-400">
                                  <div className="p-2 rounded-full bg-purple-500/10 border border-purple-500/20 shrink-0"><MapPin className="h-5 w-5" /></div>
                                  <div className="flex flex-col flex-1 min-w-0 gap-1.5">
                                      <span className="text-[10px] font-black uppercase opacity-40">Ubicación</span>
                                      {isEditingCity ? (
                                        <form onSubmit={handleSaveManualCity} className="flex items-center gap-1.5">
                                          <input
                                            type="text"
                                            value={cityDraft}
                                            onChange={(e) => setCityDraft(e.target.value)}
                                            placeholder="Tu ciudad (ej. Rosario)"
                                            autoFocus
                                            className="w-full min-w-0 bg-white/10 border border-white/20 rounded-md px-2.5 py-1 text-xs font-semibold text-white placeholder:text-zinc-500 focus:outline-none focus:border-purple-400"
                                          />
                                          <button
                                            type="submit"
                                            aria-label="Guardar ciudad"
                                            className="p-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white shrink-0"
                                          >
                                            <Check className="h-3.5 w-3.5" />
                                          </button>
                                          <button
                                            type="button"
                                            aria-label="Cancelar edición"
                                            onClick={() => setIsEditingCity(false)}
                                            className="p-1.5 rounded-md bg-white/10 hover:bg-white/20 text-zinc-300 shrink-0"
                                          >
                                            <X className="h-3.5 w-3.5" />
                                          </button>
                                        </form>
                                      ) : (
                                        <>
                                          <span className="text-sm font-black text-white truncate">
                                            {userLocation ? `${userLocation.city}, ${userLocation.region}` : 'Detectando...'}
                                          </span>
                                          <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold">
                                            <button
                                              type="button"
                                              onClick={handleRequestPreciseLocation}
                                              disabled={isLocatingGps}
                                              className="inline-flex items-center gap-1 text-purple-300 hover:text-white transition-colors disabled:opacity-50"
                                            >
                                              {isLocatingGps ? (
                                                <Loader2 className="h-3 w-3 animate-spin" />
                                              ) : (
                                                <Crosshair className="h-3 w-3" />
                                              )}
                                              <span>Precisar con GPS</span>
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => {
                                                setCityDraft(userLocation?.city && userLocation.city !== 'Desconocido' ? userLocation.city : '');
                                                setIsEditingCity(true);
                                              }}
                                              className="inline-flex items-center gap-1 text-zinc-400 hover:text-white transition-colors"
                                            >
                                              <Pencil className="h-3 w-3" />
                                              <span>Corregir ciudad</span>
                                            </button>
                                          </div>
                                        </>
                                      )}
                                  </div>
                              </div>
                              <div className="flex items-center gap-4 text-purple-400">
                                  <div className="p-2 rounded-full bg-purple-500/10 border border-purple-500/20"><CalendarDays className="h-5 w-5" /></div>
                                  <div className="flex flex-col"><span className="text-[10px] font-black uppercase opacity-40">Horarios</span><Link href="/schedule" className="text-sm font-black text-white hover:text-primary underline uppercase underline-offset-4">Ver grilla semanal</Link></div>
                              </div>
                          </div>

                          <div className="pt-4 border-t border-white/10 space-y-3">
                              <Popover>
                                  <PopoverTrigger asChild>
                                      <Button className="w-full font-black text-[14px] uppercase tracking-[0.2em] rounded-xl h-14 bg-purple-500/5 hover:bg-purple-500/10 text-purple-200/80 border border-purple-500/10 shadow-xl transition-all">
                                          <Share2 className="mr-2 h-5 w-5" /> Compartir
                                      </Button>
                                  </PopoverTrigger>
                                  <PopoverContent className="w-72 bg-zinc-950 border-white/20 text-white" align="center">
                                      <div className="space-y-4 p-2">
                                          <p className="text-[11px] font-black uppercase tracking-widest opacity-40 text-center">Compartir Canal</p>
                                          <div className="grid grid-cols-2 gap-3">
                                              <Button variant="outline" size="lg" onClick={() => window.open(`https://x.com/intent/post?text=${encodeURIComponent(`Mira a ${stream.streamer} en StreamFLIX!`)}&url=${encodeURIComponent(currentUrl)}`, '_blank')} className="border-white/10 hover:bg-white/10"><XIcon className="h-4 w-4" /></Button>
                                              <Button variant="outline" size="lg" onClick={() => window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(`Mira a ${stream.streamer} en StreamFLIX! ${currentUrl}`)}`, '_blank')} className="border-white/10 hover:bg-white/10 text-green-500"><WhatsappIcon className="h-4 w-4" /></Button>
                                          </div>
                                          <Button variant="outline" className="w-full h-12 text-[10px] font-black uppercase tracking-widest border-white/10" onClick={() => { navigator.clipboard.writeText(currentUrl); toast({ title: '¡Link copiado!' }); }}>Copiar Enlace</Button>
                                      </div>
                                  </PopoverContent>
                              </Popover>
                          </div>
                      </div>
                  </div>
              </aside>
          </div>
        </main>
      </div>
    </div>
  );
}

export default function StreamPage() {
  const params = useParams();
  const id = Array.isArray(params?.id) ? params.id[0] : (params?.id || '');
  if (!id) return null;
  return <StreamPageContent key={id} streamId={id} />;
}
