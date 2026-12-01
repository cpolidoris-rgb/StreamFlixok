'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  Tv,
  Radio,
  Users,
  BarChart3,
  Plus,
  Trash2,
  Star,
  CheckCircle2,
  XCircle,
  ExternalLink,
  RefreshCw,
  Search,
  Lock,
  StopCircle,
  Loader2,
  MapPin,
  Clock,
  Calendar,
  Download,
  Globe,
  Smartphone,
  Monitor,
  Tablet,
  Eye,
  Filter,
  Upload,
  Image as ImageIcon,
  Ticket,
  Copy,
  KeyRound,
  DollarSign,
  Ban,
  EyeOff,
  Pencil,
  X,
} from 'lucide-react';
import {
  collection,
  doc,
  onSnapshot,
  updateDoc,
  setDoc,
  deleteDoc,
  addDoc,
  serverTimestamp,
} from 'firebase/firestore';
import AppHeader from '@/components/app-header';
import LoginDialog from '@/components/login-dialog';
import { useUser } from '@/firebase/auth/use-user';
import { useFirestore, useMemoFirebase } from '@/firebase/provider';
import { useDoc } from '@/firebase/firestore/use-doc';
import { isMasterAdmin, MASTER_ADMIN_EMAIL } from '@/lib/admin';
import { DEFAULT_STREAMS } from '@/data/defaultStreams';
import { enrichStream, normalizeImageUrl } from '@/lib/stream-catalog';
import type { Stream, UserProfile } from '@/lib/data';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

type AdminTab = 'analytics' | 'events' | 'streams' | 'studio' | 'users';
type DatePreset = 'today' | '7d' | '30d' | 'all' | 'custom';

interface AdminEventItem {
  id: string;
  title: string;
  streamer: string;
  category: string;
  description: string;
  thumbnailUrl: string;
  accessMode: 'private_free' | 'paid';
  priceArs: number;
  scheduledAt: string;
  showOnHome: boolean;
  status: 'scheduled' | 'live' | 'ended' | 'cancelled';
  endedByAdmin?: boolean;
  ephemeralStudio?: boolean;
  createdAt: number;
  updatedAt: number;
  isLiveNow?: boolean;
  passesCount?: number;
  paidTicketsCount?: number;
  revenueArs?: number;
}

interface AdminPassItem {
  code: string;
  eventId: string;
  type: 'invite' | 'paid';
  buyerName?: string;
  buyerEmail?: string;
  orderId?: string;
  revoked: boolean;
  inUseNow?: boolean;
  createdAt: number;
}

interface AdminOrderItem {
  id: string;
  eventId: string;
  eventTitle: string;
  buyerName: string;
  buyerEmail: string;
  amountArs: number;
  currency: 'ARS';
  status: 'pending' | 'approved' | 'rejected' | 'cancelled';
  mpPaymentId?: string;
  passCode?: string;
  createdAt: number;
  paidAt?: number;
}

interface ActiveStudioBroadcast {
  id: string;
  title?: string;
  streamer?: string;
  category?: string;
  viewerCount?: number;
  hasLiveRelay?: boolean;
  startedAt?: number;
  accessMode?: 'public' | 'private_free' | 'paid';
}

interface AnalyticsSummaryResponse {
  totals: {
    totalViews: number;
    uniqueVisitors: number;
    totalWatchSeconds: number;
    avgWatchSeconds: number;
    activeNow: number;
    activeChannels: number;
  };
  byGeo: {
    byCountry: Array<{ country: string; views: number; uniqueVisitors: number; watchSeconds: number; sharePct: number }>;
    byRegion: Array<{ region: string; country: string; views: number; uniqueVisitors: number; watchSeconds: number; sharePct: number }>;
    byCity: Array<{ city: string; region: string; country: string; views: number; uniqueVisitors: number; watchSeconds: number; sharePct: number }>;
  };
  byChannel: Array<{
    streamId: string;
    streamerName: string;
    category: string;
    views: number;
    uniqueVisitors: number;
    watchSeconds: number;
    avgWatchSeconds: number;
    lastSeenAt: number;
    topCity: string;
  }>;
  byCategory: Array<{ category: string; views: number; watchSeconds: number; sharePct: number }>;
  byDate: Array<{ date: string; views: number; uniqueVisitors: number; watchSeconds: number }>;
  byHour: Array<{ hour: number; views: number; watchSeconds: number }>;
  byDevice: Array<{ deviceType: string; views: number; watchSeconds: number; sharePct: number }>;
  recentSessions: Array<{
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
    deviceType: string;
    startedAt: number;
    lastSeenAt: number;
    dateKey: string;
    hourOfDay: number;
    watchSeconds: number;
    isActiveNow: boolean;
  }>;
  filterOptions: {
    channels: Array<{ id: string; name: string }>;
    categories: string[];
    countries: string[];
    regions: string[];
    cities: string[];
  };
}

const STREAM_CATEGORIES = [
  'Streaming',
  'TV Noticias',
  'TV Abierta',
  'Deportes',
  'Radio',
  'Streamers',
];

const STREAM_PLATFORMS: Stream['platform'][] = [
  'YouTube',
  'Twitch',
  'Kick',
  'Spotify',
  'WebRTC',
  'Otro',
];

function getArgDateKey(offsetDays = 0): string {
  const target = Date.now() + offsetDays * 86400000;
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Argentina/Buenos_Aires',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date(target));
  } catch {
    return new Date(target).toISOString().slice(0, 10);
  }
}

function formatDuration(totalSec: number): string {
  const sec = Math.max(0, Math.round(totalSec || 0));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m`;
  if (m > 0) return `${m}m ${String(s).padStart(2, '0')}s`;
  return `${s}s`;
}

function formatDateTimeArg(ts: number): string {
  try {
    return new Intl.DateTimeFormat('es-AR', {
      timeZone: 'America/Argentina/Buenos_Aires',
      day: '2-digit',
      month: '2-digit',
      year: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date(ts));
  } catch {
    return new Date(ts).toLocaleString();
  }
}

function toArgDatetimeLocal(tsOrIso?: string | number): string {
  const date = tsOrIso !== undefined ? new Date(tsOrIso) : new Date(Date.now() + 2 * 3600 * 1000);
  const safeDate = Number.isNaN(date.getTime()) ? new Date(Date.now() + 2 * 3600 * 1000) : date;
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Argentina/Buenos_Aires',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(safeDate);
    const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
    const hh = map.hour === '24' ? '00' : map.hour;
    return `${map.year}-${map.month}-${map.day}T${hh}:${map.minute}`;
  } catch {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${safeDate.getFullYear()}-${pad(safeDate.getMonth() + 1)}-${pad(safeDate.getDate())}T${pad(safeDate.getHours())}:${pad(safeDate.getMinutes())}`;
  }
}

function parseArgDatetimeLocalToIso(localStr: string): string {
  const trimmed = localStr.trim();
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(trimmed)) {
    const d = new Date(`${trimmed}:00-03:00`);
    if (!Number.isNaN(d.getTime())) return d.toISOString();
  }
  const fallback = new Date(trimmed);
  if (!Number.isNaN(fallback.getTime())) return fallback.toISOString();
  return new Date(Date.now() + 3600 * 1000).toISOString();
}

async function compressThumbnailFile(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('El archivo debe ser una imagen (JPG, PNG o WebP).');
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
    reader.readAsDataURL(file);
  });

  if (file.type === 'image/svg+xml' || rawDataUrl.length < 90_000) {
    return rawDataUrl;
  }

  return await new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxW = 800;
      const maxH = 450;
      const scale = Math.min(1, maxW / (img.width || maxW), maxH / (img.height || maxH));
      const w = Math.max(1, Math.round((img.width || maxW) * scale));
      const h = Math.max(1, Math.round((img.height || maxH) * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(rawDataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      resolve(canvas.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = () => resolve(rawDataUrl);
    img.src = rawDataUrl;
  });
}

export default function AdminPage() {
  const { user, isLoading: isUserLoading } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();

  const userProfileRef = useMemoFirebase(() => {
    if (!firestore || !user?.uid) return null;
    return doc(firestore, 'users', user.uid);
  }, [firestore, user?.uid]);
  const { data: userProfile } = useDoc<UserProfile>(userProfileRef);

  const isAdmin = isMasterAdmin(user, userProfile);

  const [activeTab, setActiveTab] = useState<AdminTab>('analytics');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'pending' | 'rejected'>('all');

  // Filtros de Estadísticas & GEO
  const [datePreset, setDatePreset] = useState<DatePreset>('30d');
  const [dateFrom, setDateFrom] = useState<string>(() => getArgDateKey(-29));
  const [dateTo, setDateTo] = useState<string>(() => getArgDateKey(0));
  const [filterChannel, setFilterChannel] = useState('ALL');
  const [filterCategory, setFilterCategory] = useState('ALL');
  const [filterCountry, setFilterCountry] = useState('ALL');
  const [filterRegion, setFilterRegion] = useState('ALL');
  const [filterCity, setFilterCity] = useState('ALL');
  const [analytics, setAnalytics] = useState<AnalyticsSummaryResponse | null>(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);

  const [firestoreStreams, setFirestoreStreams] = useState<Stream[]>([]);
  const [streamsError, setStreamsError] = useState<string | null>(null);
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [usersError, setUsersError] = useState<string | null>(null);
  const [studioBroadcasts, setStudioBroadcasts] = useState<ActiveStudioBroadcast[]>([]);
  const [loadingStudio, setLoadingStudio] = useState(false);

  // Form para agregar canal nuevo
  const [showAddForm, setShowAddForm] = useState(false);
  const [isSavingNew, setIsSavingNew] = useState(false);
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const [updatingCoverId, setUpdatingCoverId] = useState<string | null>(null);
  const [confirmCleanUsers, setConfirmCleanUsers] = useState(false);
  const [isCleaningUsers, setIsCleaningUsers] = useState(false);
  const autoCleanedUsersRef = useRef(false);
  const [newTitle, setNewTitle] = useState('');
  const [newStreamer, setNewStreamer] = useState('');
  const [newCategory, setNewCategory] = useState('Streaming');
  const [newPlatform, setNewPlatform] = useState<Stream['platform']>('YouTube');
  const [newChannelId, setNewChannelId] = useState('');
  const [newStreamUrl, setNewStreamUrl] = useState('');
  const [newThumbnailUrl, setNewThumbnailUrl] = useState('');

  // Eventos Privados y Pagos (Mercado Pago)
  const [mpConfigured, setMpConfigured] = useState(false);
  const [adminEvents, setAdminEvents] = useState<AdminEventItem[]>([]);
  const [adminPasses, setAdminPasses] = useState<AdminPassItem[]>([]);
  const [adminOrders, setAdminOrders] = useState<AdminOrderItem[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(false);
  const [creatingEvent, setCreatingEvent] = useState(false);
  const [uploadingEventCover, setUploadingEventCover] = useState(false);
  const [eventTitle, setEventTitle] = useState('');
  const [eventStreamer, setEventStreamer] = useState('');
  const [eventCategory, setEventCategory] = useState('Streaming');
  const [eventAccessMode, setEventAccessMode] = useState<'paid' | 'private_free'>('paid');
  const [eventPriceArs, setEventPriceArs] = useState('3500');
  const [eventScheduledAt, setEventScheduledAt] = useState(() => toArgDatetimeLocal(Date.now() + 2 * 3600 * 1000));
  const [eventShowOnHome, setEventShowOnHome] = useState(true);
  const [eventThumbnailUrl, setEventThumbnailUrl] = useState('');
  const [eventDescription, setEventDescription] = useState('');
  const [inviteGuestName, setInviteGuestName] = useState('');

  // Modal de edición de evento
  const [editingEvent, setEditingEvent] = useState<AdminEventItem | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editStreamer, setEditStreamer] = useState('');
  const [editCategory, setEditCategory] = useState('Streaming');
  const [editAccessMode, setEditAccessMode] = useState<'paid' | 'private_free'>('paid');
  const [editPriceArs, setEditPriceArs] = useState('3500');
  const [editScheduledAt, setEditScheduledAt] = useState('');
  const [editStatus, setEditStatus] = useState<AdminEventItem['status']>('scheduled');
  const [editShowOnHome, setEditShowOnHome] = useState(true);
  const [editThumbnailUrl, setEditThumbnailUrl] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [savingEditEvent, setSavingEditEvent] = useState(false);
  const [uploadingEditCover, setUploadingEditCover] = useState(false);

  const getAdminAuthHeaders = useCallback(async (): Promise<Record<string, string>> => {
    if (!user) return {};
    try {
      const token = await user.getIdToken();
      return token ? { Authorization: `Bearer ${token}` } : {};
    } catch {
      return {};
    }
  }, [user]);

  const applyDatePreset = (preset: DatePreset) => {
    setDatePreset(preset);
    const today = getArgDateKey(0);
    if (preset === 'today') {
      setDateFrom(today);
      setDateTo(today);
    } else if (preset === '7d') {
      setDateFrom(getArgDateKey(-6));
      setDateTo(today);
    } else if (preset === '30d') {
      setDateFrom(getArgDateKey(-29));
      setDateTo(today);
    } else if (preset === 'all') {
      setDateFrom('');
      setDateTo('');
    }
  };

  const buildAnalyticsQueryString = useCallback(() => {
    const params = new URLSearchParams();
    if (dateFrom) params.set('from', dateFrom);
    if (dateTo) params.set('to', dateTo);
    if (filterChannel !== 'ALL') params.set('channel', filterChannel);
    if (filterCategory !== 'ALL') params.set('category', filterCategory);
    if (filterCountry !== 'ALL') params.set('country', filterCountry);
    if (filterRegion !== 'ALL') params.set('region', filterRegion);
    if (filterCity !== 'ALL') params.set('city', filterCity);
    return params.toString();
  }, [dateFrom, dateTo, filterChannel, filterCategory, filterCountry, filterRegion, filterCity]);

  const fetchAnalytics = useCallback(async () => {
    setLoadingAnalytics(true);
    try {
      const qs = buildAnalyticsQueryString();
      const res = await fetch(`/api/analytics/summary${qs ? `?${qs}` : ''}`, { cache: 'no-store' });
      if (res.ok) {
        setAnalytics(await res.json());
      }
    } catch {
      // ignore transient network errors
    } finally {
      setLoadingAnalytics(false);
    }
  }, [buildAnalyticsQueryString]);

  const fetchStudioBroadcasts = useCallback(async () => {
    setLoadingStudio(true);
    try {
      const headers = await getAdminAuthHeaders();
      const res = await fetch('/api/studio/active?includePrivate=1', {
        cache: 'no-store',
        headers,
      });
      if (res.ok) {
        const data = await res.json();
        setStudioBroadcasts(Array.isArray(data?.broadcasts) ? data.broadcasts : []);
      }
    } catch {
      // ignore transient network errors
    } finally {
      setLoadingStudio(false);
    }
  }, [getAdminAuthHeaders]);

  const syncEventToFirestore = useCallback(
    async (ev: AdminEventItem) => {
      if (!firestore || !ev?.id || ev.ephemeralStudio || !ev.id.startsWith('evt_')) return;
      try {
        const isHidden = !ev.showOnHome || ev.status === 'cancelled' || (ev.status === 'ended' && ev.endedByAdmin);
        await setDoc(
          doc(firestore, 'streams', ev.id),
          {
            id: ev.id,
            ownerId: 'master_admin',
            title: ev.title,
            streamer: ev.streamer,
            category: ev.category || 'Streaming',
            description: ev.description || '',
            thumbnailUrl: ev.thumbnailUrl || '/studio-streamflix-hero.jpg',
            accessMode: ev.accessMode,
            priceArs: ev.accessMode === 'paid' ? Number(ev.priceArs || 0) : 0,
            scheduledAt: ev.scheduledAt,
            showOnHome: Boolean(ev.showOnHome),
            endedByAdmin: Boolean(ev.endedByAdmin),
            eventStatus: ev.isLiveNow ? 'live' : ev.status,
            isPrivate: true,
            isWebRTC: true,
            broadcastType: 'studio_webrtc',
            platform: 'WebRTC',
            isLive: Boolean(ev.isLiveNow),
            situation: ev.isLiveNow ? 'live' : 'offline',
            status: isHidden ? 'rejected' : 'published',
            createdAtMs: ev.createdAt || Date.now(),
            updatedAtMs: ev.updatedAt || Date.now(),
          },
          { merge: true }
        );
      } catch {}
    },
    [firestore]
  );

  const deleteEventFromFirestore = useCallback(
    async (eventId: string) => {
      if (!firestore || !eventId) return;
      try {
        await deleteDoc(doc(firestore, 'streams', eventId));
      } catch {}
    },
    [firestore]
  );

  const fetchAdminEvents = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingEvents(true);
    try {
      const headers = await getAdminAuthHeaders();
      const res = await fetch('/api/admin/events', {
        cache: 'no-store',
        headers,
      });
      if (res.ok) {
        const data = await res.json();
        const evList: AdminEventItem[] = Array.isArray(data?.events) ? data.events : [];
        setMpConfigured(Boolean(data?.mpConfigured));
        setAdminEvents(evList);
        setAdminPasses(Array.isArray(data?.passes) ? data.passes : []);
        setAdminOrders(Array.isArray(data?.orders) ? data.orders : []);
        for (const ev of evList) {
          if (!ev.ephemeralStudio && ev.id.startsWith('evt_')) {
            syncEventToFirestore(ev);
          }
        }
      }
    } catch {
      // ignore transient errors
    } finally {
      setLoadingEvents(false);
    }
  }, [isAdmin, getAdminAuthHeaders, syncEventToFirestore]);

  useEffect(() => {
    if (!isAdmin) return;
    fetchAnalytics();
    fetchStudioBroadcasts();
    fetchAdminEvents();
    const timer = setInterval(() => {
      fetchAnalytics();
      fetchStudioBroadcasts();
      fetchAdminEvents();
    }, 15000);
    return () => clearInterval(timer);
  }, [isAdmin, fetchAnalytics, fetchStudioBroadcasts, fetchAdminEvents]);

  useEffect(() => {
    if (!isAdmin || !firestore) return;

    const unsubStreams = onSnapshot(
      collection(firestore, 'streams'),
      (snap) => {
        setStreamsError(null);
        setFirestoreStreams(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Stream, 'id'>) }))
        );
      },
      (err) => setStreamsError(err.message)
    );

    const unsubUsers = onSnapshot(
      collection(firestore, 'users'),
      (snap) => {
        setUsersError(null);
        setUsersList(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<UserProfile, 'id'>) }))
        );
      },
      (err) => setUsersError(err.message)
    );

    return () => {
      unsubStreams();
      unsubUsers();
    };
  }, [isAdmin, firestore]);

  const mergedChannels = useMemo(() => {
    const byId = new Map<string, Stream & { inFirestore?: boolean }>();
    for (const s of firestoreStreams) {
      if (!s?.id || String(s.id).startsWith('evt_')) continue;
      byId.set(s.id, { ...enrichStream(s), inFirestore: true });
    }
    for (const d of DEFAULT_STREAMS) {
      if (!byId.has(d.id)) {
        byId.set(d.id, { ...enrichStream(d), inFirestore: false });
      }
    }
    return Array.from(byId.values());
  }, [firestoreStreams]);

  const channelThumbMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const ch of mergedChannels) {
      const thumb = normalizeImageUrl(ch.thumbnailUrl);
      if (thumb) {
        map.set(ch.id, thumb);
        if (ch.streamer) map.set(ch.streamer.toLowerCase(), thumb);
      }
    }
    return map;
  }, [mergedChannels]);

  const filteredStreams = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return mergedChannels.filter((s) => {
      const currentStatus = s.status || 'published';
      if (statusFilter !== 'all' && currentStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        (s.title || '').toLowerCase().includes(q) ||
        (s.streamer || '').toLowerCase().includes(q) ||
        (s.category || '').toLowerCase().includes(q)
      );
    });
  }, [mergedChannels, searchQuery, statusFilter]);

  // Limpieza automática en Firestore: mantener únicamente a cpolidoris2@gmail.com como admin
  useEffect(() => {
    if (!isAdmin || !firestore || usersList.length === 0 || autoCleanedUsersRef.current) return;
    autoCleanedUsersRef.current = true;

    const toDelete = usersList.filter(
      (u) => (u.email || '').trim().toLowerCase() !== MASTER_ADMIN_EMAIL
    );
    const adminDocs = usersList.filter(
      (u) => (u.email || '').trim().toLowerCase() === MASTER_ADMIN_EMAIL && !u.isAdmin
    );

    if (toDelete.length === 0 && adminDocs.length === 0) return;

    (async () => {
      let deletedCount = 0;
      for (const u of toDelete) {
        try {
          await deleteDoc(doc(firestore, 'users', u.id));
          deletedCount += 1;
        } catch {}
      }
      for (const a of adminDocs) {
        try {
          await updateDoc(doc(firestore, 'users', a.id), { isAdmin: true });
        } catch {}
      }
      if (deletedCount > 0) {
        toast({
          title: 'Usuarios depurados',
          description: `Se eliminaron ${deletedCount} perfiles de Firestore. Solo quedó ${MASTER_ADMIN_EMAIL} como admin.`,
        });
      }
    })();
  }, [isAdmin, firestore, usersList, toast]);

  const handleUpdateStream = async (stream: Stream & { inFirestore?: boolean }, patch: Partial<Stream>) => {
    if (!firestore) return;
    try {
      if (stream.inFirestore) {
        await updateDoc(doc(firestore, 'streams', stream.id), patch as any);
      } else {
        await setDoc(
          doc(firestore, 'streams', stream.id),
          {
            ...stream,
            ...patch,
            status: patch.status ?? stream.status ?? 'published',
          },
          { merge: true }
        );
      }
      toast({ title: 'Canal actualizado' });
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'No se pudo actualizar',
        description: err?.message || 'Error de permisos en Firestore.',
      });
    }
  };

  const handleDeleteStream = async (id: string, name: string) => {
    if (!firestore) return;
    try {
      await deleteDoc(doc(firestore, 'streams', id));
      toast({ title: 'Canal eliminado', description: name });
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'No se pudo eliminar',
        description: err?.message || 'Error de permisos en Firestore.',
      });
    }
  };

  const handleStopStudioBroadcast = async (id: string) => {
    try {
      const authHeaders = await getAdminAuthHeaders();
      const res = await fetch('/api/studio/stop', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders,
        },
        body: JSON.stringify({ broadcastId: id }),
      });
      if (res.ok) {
        toast({ title: 'Transmisión detenida' });
        fetchStudioBroadcasts();
        fetchAdminEvents();
      }
    } catch {
      toast({ variant: 'destructive', title: 'Error al detener transmisión' });
    }
  };

  const handleEventCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingEventCover(true);
    try {
      const dataUrl = await compressThumbnailFile(file);
      setEventThumbnailUrl(dataUrl);
      toast({ title: 'Portada del evento cargada', description: file.name });
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Error al procesar imagen',
        description: err?.message || 'Selecciona una imagen válida.',
      });
    } finally {
      setUploadingEventCover(false);
    }
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventTitle.trim() || !eventStreamer.trim()) return;
    setCreatingEvent(true);
    try {
      const authHeaders = await getAdminAuthHeaders();
      const scheduledIso = eventScheduledAt
        ? parseArgDatetimeLocalToIso(eventScheduledAt)
        : new Date(Date.now() + 3600 * 1000).toISOString();
      const res = await fetch('/api/admin/events', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders,
        },
        body: JSON.stringify({
          title: eventTitle.trim(),
          streamer: eventStreamer.trim(),
          category: eventCategory,
          description: eventDescription.trim(),
          accessMode: eventAccessMode,
          priceArs: eventAccessMode === 'paid' ? Number(eventPriceArs) : 0,
          scheduledAt: scheduledIso,
          showOnHome: eventShowOnHome,
          thumbnailUrl: eventThumbnailUrl.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({
          variant: 'destructive',
          title: 'No se pudo crear el evento',
          description: data?.error || 'Revisa los campos e intenta nuevamente.',
        });
        return;
      }
      if (data?.event) {
        await syncEventToFirestore(data.event);
      }
      toast({
        title: eventAccessMode === 'paid' ? 'Evento Pago creado' : 'Evento Privado creado',
        description: data?.initialPass?.code
          ? `Pase inicial generado: ${data.initialPass.code}`
          : 'Listo para promocionar y transmitir desde el Estudio.',
      });
      setEventTitle('');
      setEventStreamer('');
      setEventDescription('');
      setEventThumbnailUrl('');
      fetchAdminEvents();
    } catch {
      toast({ variant: 'destructive', title: 'Error de conexión al crear evento' });
    } finally {
      setCreatingEvent(false);
    }
  };

  const handleUpdateEventPatch = async (
    ev: AdminEventItem,
    patch: { showOnHome?: boolean; status?: AdminEventItem['status'] }
  ) => {
    try {
      const authHeaders = await getAdminAuthHeaders();
      const res = await fetch(`/api/admin/events/${encodeURIComponent(ev.id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders,
        },
        body: JSON.stringify(patch),
      });
      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        if (data?.event) {
          await syncEventToFirestore(data.event);
        }
        toast({ title: 'Evento actualizado' });
        fetchAdminEvents();
      }
    } catch {
      toast({ variant: 'destructive', title: 'No se pudo actualizar el evento' });
    }
  };

  const openEditEvent = (ev: AdminEventItem) => {
    setEditingEvent(ev);
    setEditTitle(ev.title || '');
    setEditStreamer(ev.streamer || '');
    setEditCategory(ev.category || 'Streaming');
    setEditAccessMode(ev.accessMode === 'private_free' ? 'private_free' : 'paid');
    setEditPriceArs(String(ev.priceArs && ev.priceArs > 0 ? ev.priceArs : 3500));
    setEditScheduledAt(toArgDatetimeLocal(ev.scheduledAt));
    setEditStatus(ev.status === 'ended' && !ev.endedByAdmin ? 'scheduled' : ev.status);
    setEditShowOnHome(Boolean(ev.showOnHome));
    setEditThumbnailUrl(ev.thumbnailUrl || '');
    setEditDescription(ev.description || '');
  };

  const handleEditEventCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingEditCover(true);
    try {
      const dataUrl = await compressThumbnailFile(file);
      setEditThumbnailUrl(dataUrl);
      toast({ title: 'Portada actualizada', description: file.name });
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Error al procesar imagen',
        description: err?.message || 'Selecciona una imagen válida.',
      });
    } finally {
      setUploadingEditCover(false);
    }
  };

  const handleSaveEventEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEvent) return;
    if (!editTitle.trim() || !editStreamer.trim()) {
      toast({ variant: 'destructive', title: 'Completa título y canal/organizador' });
      return;
    }
    setSavingEditEvent(true);
    try {
      const authHeaders = await getAdminAuthHeaders();
      const scheduledIso = parseArgDatetimeLocalToIso(editScheduledAt);
      const res = await fetch(`/api/admin/events/${encodeURIComponent(editingEvent.id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders,
        },
        body: JSON.stringify({
          title: editTitle.trim(),
          streamer: editStreamer.trim(),
          category: editCategory,
          description: editDescription.trim(),
          accessMode: editAccessMode,
          priceArs: editAccessMode === 'paid' ? Number(editPriceArs) : 0,
          scheduledAt: scheduledIso,
          status: editStatus,
          showOnHome: editShowOnHome,
          thumbnailUrl: editThumbnailUrl.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast({
          variant: 'destructive',
          title: 'No se pudo guardar los cambios',
          description: data?.error || 'Revisa los datos ingresados.',
        });
        return;
      }
      if (data?.event) {
        await syncEventToFirestore(data.event);
      }
      toast({ title: 'Evento guardado', description: editTitle.trim() });
      setEditingEvent(null);
      fetchAdminEvents();
    } catch {
      toast({ variant: 'destructive', title: 'Error de red al guardar evento' });
    } finally {
      setSavingEditEvent(false);
    }
  };

  const handleDeleteEvent = async (ev: AdminEventItem) => {
    try {
      const authHeaders = await getAdminAuthHeaders();
      const res = await fetch(`/api/admin/events/${encodeURIComponent(ev.id)}`, {
        method: 'DELETE',
        headers: authHeaders,
      });
      if (res.ok) {
        await deleteEventFromFirestore(ev.id);
        toast({ title: 'Evento eliminado', description: ev.title });
        fetchAdminEvents();
      }
    } catch {
      toast({ variant: 'destructive', title: 'No se pudo eliminar el evento' });
    }
  };

  const handleCreateInvitePass = async (eventId: string) => {
    try {
      const authHeaders = await getAdminAuthHeaders();
      const res = await fetch(`/api/admin/events/${encodeURIComponent(eventId)}/passes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders,
        },
        body: JSON.stringify({
          quantity: 1,
          guestName: inviteGuestName.trim() || 'Invitado directo',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ variant: 'destructive', title: 'Error al generar código', description: data?.error });
        return;
      }
      const createdCode = data?.passes?.[0]?.code;
      setInviteGuestName('');
      if (createdCode && typeof window !== 'undefined') {
        const directUrl = `${window.location.origin}/stream/${eventId}?pass=${encodeURIComponent(createdCode)}`;
        try {
          await navigator.clipboard.writeText(directUrl);
          toast({
            title: `Invitación ${createdCode} copiada`,
            description: 'Enlace de acceso directo copiado al portapapeles.',
          });
        } catch {
          toast({ title: `Invitación creada: ${createdCode}` });
        }
      }
      fetchAdminEvents();
    } catch {
      toast({ variant: 'destructive', title: 'Error de red generando invitación' });
    }
  };

  const handleRevokePass = async (code: string) => {
    try {
      const authHeaders = await getAdminAuthHeaders();
      const res = await fetch(`/api/admin/passes/${encodeURIComponent(code)}`, {
        method: 'DELETE',
        headers: authHeaders,
      });
      if (res.ok) {
        toast({ title: `Código ${code} revocado` });
        fetchAdminEvents();
      }
    } catch {
      toast({ variant: 'destructive', title: 'No se pudo revocar el código' });
    }
  };

  const handleDeleteUser = async (targetUser: UserProfile) => {
    if (!firestore) return;
    if ((targetUser.email || '').trim().toLowerCase() === MASTER_ADMIN_EMAIL) {
      toast({
        variant: 'destructive',
        title: 'Acción bloqueada',
        description: `${MASTER_ADMIN_EMAIL} es el único administrador principal.`,
      });
      return;
    }
    try {
      await deleteDoc(doc(firestore, 'users', targetUser.id));
      toast({
        title: 'Usuario eliminado',
        description: targetUser.email || targetUser.username || targetUser.id,
      });
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'No se pudo eliminar el usuario',
        description: err?.message || 'Error de permisos en Firestore.',
      });
    }
  };

  const handleCleanOtherUsers = async () => {
    if (!firestore) return;
    setIsCleaningUsers(true);
    try {
      const targets = usersList.filter(
        (u) => (u.email || '').trim().toLowerCase() !== MASTER_ADMIN_EMAIL
      );
      let deleted = 0;
      for (const u of targets) {
        await deleteDoc(doc(firestore, 'users', u.id));
        deleted += 1;
      }
      setConfirmCleanUsers(false);
      toast({
        title: 'Limpieza completada',
        description:
          deleted > 0
            ? `Se eliminaron ${deleted} usuarios. Solo quedó ${MASTER_ADMIN_EMAIL}.`
            : `No había otros usuarios para eliminar.`,
      });
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'No se pudieron eliminar todos los usuarios',
        description: err?.message || 'Verifica permisos en Firestore.',
      });
    } finally {
      setIsCleaningUsers(false);
    }
  };

  const handleNewCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setIsUploadingCover(true);
    try {
      const dataUrl = await compressThumbnailFile(file);
      setNewThumbnailUrl(dataUrl);
      toast({ title: 'Portada cargada', description: file.name });
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Error al cargar imagen',
        description: err?.message || 'Selecciona una imagen válida.',
      });
    } finally {
      setIsUploadingCover(false);
    }
  };

  const handleChannelCoverUpload = async (
    stream: Stream & { inFirestore?: boolean },
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUpdatingCoverId(stream.id);
    try {
      const dataUrl = await compressThumbnailFile(file);
      await handleUpdateStream(stream, { thumbnailUrl: dataUrl });
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Error al subir portada',
        description: err?.message || 'No se pudo procesar la imagen.',
      });
    } finally {
      setUpdatingCoverId(null);
    }
  };

  const handleAddChannel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firestore || !newTitle.trim() || !newStreamer.trim()) return;
    setIsSavingNew(true);
    try {
      await addDoc(collection(firestore, 'streams'), {
        title: newTitle.trim(),
        streamer: newStreamer.trim(),
        category: newCategory,
        platform: newPlatform,
        platformChannelId: newChannelId.trim(),
        streamUrl: newStreamUrl.trim(),
        thumbnailUrl:
          newThumbnailUrl.trim() ||
          'https://images.unsplash.com/photo-1598899134739-24c46f58b8c0?auto=format&fit=crop&w=1200&q=80',
        viewerCount: 0,
        tags: [newCategory],
        status: 'published',
        featured: false,
        isLive: true,
        ownerId: user?.uid || 'admin',
        startedAt: serverTimestamp(),
      });
      toast({ title: 'Canal agregado correctamente' });
      setNewTitle('');
      setNewStreamer('');
      setNewChannelId('');
      setNewStreamUrl('');
      setNewThumbnailUrl('');
      setShowAddForm(false);
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'No se pudo guardar el canal',
        description: err?.message || 'Error de permisos en Firestore.',
      });
    } finally {
      setIsSavingNew(false);
    }
  };

  const handleExportCsv = () => {
    const qs = buildAnalyticsQueryString();
    window.location.href = `/api/analytics/export.csv${qs ? `?${qs}` : ''}`;
  };

  const resetAnalyticsFilters = () => {
    applyDatePreset('30d');
    setFilterChannel('ALL');
    setFilterCategory('ALL');
    setFilterCountry('ALL');
    setFilterRegion('ALL');
    setFilterCity('ALL');
  };

  const maxHourViews = useMemo(() => {
    if (!analytics?.byHour?.length) return 1;
    return Math.max(1, ...analytics.byHour.map((h) => h.views));
  }, [analytics?.byHour]);

  const maxDateViews = useMemo(() => {
    if (!analytics?.byDate?.length) return 1;
    return Math.max(1, ...analytics.byDate.map((d) => d.views));
  }, [analytics?.byDate]);

  return (
    <div className="min-h-screen bg-black text-white flex flex-col">
      <AppHeader />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-10 pt-24 pb-20">
        {isUserLoading ? (
          <div className="flex items-center justify-center py-24 text-zinc-400 gap-3">
            <Loader2 className="w-5 h-5 animate-spin text-[#e50914]" />
            <span className="text-sm">Verificando credenciales...</span>
          </div>
        ) : !user ? (
          <div className="max-w-md mx-auto mt-12 p-8 rounded-2xl bg-zinc-950 border border-white/10 text-center space-y-5">
            <div className="w-12 h-12 rounded-xl bg-[#e50914]/15 border border-[#e50914]/30 flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6 text-[#e50914]" />
            </div>
            <div className="space-y-2">
              <h1 className="text-xl font-bold tracking-tight">Panel de Administración</h1>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Inicia sesión con la cuenta administradora (<span className="text-zinc-200">{MASTER_ADMIN_EMAIL}</span>) para ver estadísticas GEO, audiencia por canal y gestión.
              </p>
            </div>
            <div className="flex justify-center">
              <LoginDialog />
            </div>
          </div>
        ) : !isAdmin ? (
          <div className="max-w-md mx-auto mt-12 p-8 rounded-2xl bg-zinc-950 border border-red-500/20 text-center space-y-4">
            <div className="w-12 h-12 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center justify-center mx-auto">
              <XCircle className="w-6 h-6 text-red-400" />
            </div>
            <h1 className="text-xl font-bold">Acceso Restringido</h1>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Iniciaste sesión como <span className="text-white font-semibold">{user.email}</span>, pero esta cuenta no tiene permisos de administrador.
            </p>
            <Button asChild variant="outline" className="border-white/15 bg-white/5 hover:bg-white/10 text-xs">
              <Link href="/">Volver al Inicio</Link>
            </Button>
          </div>
        ) : (
          <div className="space-y-7">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-5">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#e50914] uppercase tracking-wider">
                  <ShieldCheck className="w-4 h-4" /> Administración & Pauta Publicitaria
                </div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Panel de Control StreamFLIX</h1>
                <p className="text-xs text-zinc-400">
                  Sesión activa: <span className="text-zinc-200 font-medium">{user.email}</span> • Datos 100% reales en tiempo real
                </p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <Button
                  onClick={() => setShowAddForm((v) => !v)}
                  className="h-9 px-4 text-xs font-semibold bg-[#e50914] hover:bg-[#c80812] text-white"
                >
                  <Plus className="w-4 h-4 mr-1.5" /> Nuevo Canal
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    fetchAnalytics();
                    fetchStudioBroadcasts();
                    fetchAdminEvents();
                  }}
                  className="h-9 px-3 text-xs border-white/15 bg-white/5 hover:bg-white/10 text-zinc-200"
                >
                  <RefreshCw className={cn('w-3.5 h-3.5 mr-1.5', (loadingAnalytics || loadingStudio || loadingEvents) && 'animate-spin')} />
                  Actualizar
                </Button>
              </div>
            </div>

            {/* Formulario agregar canal */}
            {showAddForm && (
              <form
                onSubmit={handleAddChannel}
                className="p-5 rounded-2xl bg-zinc-950 border border-white/15 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold">Agregar nuevo canal a Firestore</h2>
                  <button
                    type="button"
                    onClick={() => setShowAddForm(false)}
                    className="text-xs text-zinc-400 hover:text-white"
                  >
                    Cerrar
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <Input
                    required
                    placeholder="Nombre del canal / Streamer"
                    value={newStreamer}
                    onChange={(e) => setNewStreamer(e.target.value)}
                    className="bg-white/5 border-white/10 text-xs"
                  />
                  <Input
                    required
                    placeholder="Título del programa o transmisión"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    className="bg-white/5 border-white/10 text-xs"
                  />
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="h-10 rounded-md bg-zinc-900 border border-white/10 px-3 text-xs text-white"
                  >
                    {STREAM_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <select
                    value={newPlatform}
                    onChange={(e) => setNewPlatform(e.target.value as Stream['platform'])}
                    className="h-10 rounded-md bg-zinc-900 border border-white/10 px-3 text-xs text-white"
                  >
                    {STREAM_PLATFORMS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                  <Input
                    placeholder="ID de canal / Handle (ej: @LuzuTV)"
                    value={newChannelId}
                    onChange={(e) => setNewChannelId(e.target.value)}
                    className="bg-white/5 border-white/10 text-xs"
                  />
                  <Input
                    placeholder="URL de señal / embed (opcional)"
                    value={newStreamUrl}
                    onChange={(e) => setNewStreamUrl(e.target.value)}
                    className="bg-white/5 border-white/10 text-xs"
                  />
                </div>
                {/* Imagen de portada / miniatura */}
                <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-zinc-200 flex items-center gap-1.5">
                      <ImageIcon className="w-4 h-4 text-[#e50914]" /> Miniatura / Imagen de Portada
                    </span>
                    <div className="flex items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-medium text-white cursor-pointer transition-colors">
                        {isUploadingCover ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Upload className="w-3.5 h-3.5 text-[#e50914]" />
                        )}
                        <span>{isUploadingCover ? 'Procesando...' : 'Subir imagen desde dispositivo'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleNewCoverUpload}
                          className="hidden"
                        />
                      </label>
                      {newThumbnailUrl && (
                        <button
                          type="button"
                          onClick={() => setNewThumbnailUrl('')}
                          className="text-[11px] text-zinc-400 hover:text-white px-2 py-1"
                        >
                          Quitar
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
                    <div className="w-32 h-18 aspect-video rounded-lg overflow-hidden bg-zinc-900 border border-white/10 shrink-0 flex items-center justify-center">
                      {newThumbnailUrl ? (
                        <img
                          src={newThumbnailUrl}
                          alt="Vista previa de portada"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <ImageIcon className="w-5 h-5 text-zinc-600" />
                      )}
                    </div>
                    <div className="flex-1 w-full space-y-2">
                      <Input
                        placeholder="O pega una URL de miniatura / portada (opcional)"
                        value={newThumbnailUrl.startsWith('data:') ? '' : newThumbnailUrl}
                        onChange={(e) => setNewThumbnailUrl(e.target.value)}
                        className="bg-white/5 border-white/10 text-xs w-full"
                      />
                      {newThumbnailUrl.startsWith('data:') && (
                        <p className="text-[11px] text-emerald-400">
                          Imagen local cargada y optimizada lista para guardar.
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex justify-end">
                  <Button
                    type="submit"
                    disabled={isSavingNew || isUploadingCover}
                    className="h-10 px-6 text-xs font-semibold bg-[#e50914] hover:bg-[#c80812]"
                  >
                    {isSavingNew ? 'Guardando...' : 'Guardar Canal'}
                  </Button>
                </div>
              </form>
            )}

            {/* Tabs principales */}
            <div className="flex items-center gap-2 overflow-x-auto border-b border-white/10 pb-2">
              {[
                {
                  id: 'analytics',
                  label: 'Estadísticas GEO y Canales',
                  icon: BarChart3,
                  count: analytics?.totals.totalViews ?? 0,
                },
                {
                  id: 'events',
                  label: 'Eventos y Pagos',
                  icon: Ticket,
                  count: adminEvents.length,
                },
                {
                  id: 'streams',
                  label: 'Canales',
                  icon: Tv,
                  count: mergedChannels.length,
                },
                {
                  id: 'studio',
                  label: 'Estudio en Vivo',
                  icon: Radio,
                  count: studioBroadcasts.length,
                },
                {
                  id: 'users',
                  label: 'Usuarios',
                  icon: Users,
                  count: usersList.length,
                },
              ].map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id as AdminTab)}
                    className={cn(
                      'px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors flex items-center gap-2',
                      activeTab === t.id
                        ? 'bg-white text-black'
                        : 'text-zinc-400 hover:text-white hover:bg-white/10'
                    )}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{t.label}</span>
                    <span
                      className={cn(
                        'px-1.5 py-0.5 rounded text-[10px] tabular-nums',
                        activeTab === t.id ? 'bg-black/15 text-black' : 'bg-white/10 text-zinc-300'
                      )}
                    >
                      {t.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* TAB 1: ESTADÍSTICAS GEO Y CANALES */}
            {activeTab === 'analytics' && (
              <div className="space-y-6">
                {/* Barra de Filtros de Período y Segmentación */}
                <div className="p-4 rounded-2xl bg-zinc-950 border border-white/10 space-y-4">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs font-semibold text-zinc-300 flex items-center gap-1.5 mr-2">
                        <Calendar className="w-3.5 h-3.5 text-[#e50914]" /> Período:
                      </span>
                      {(
                        [
                          { id: 'today', label: 'Hoy' },
                          { id: '7d', label: 'Últimos 7 días' },
                          { id: '30d', label: 'Últimos 30 días' },
                          { id: 'all', label: 'Todo el historial' },
                        ] as const
                      ).map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => applyDatePreset(p.id)}
                          className={cn(
                            'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors',
                            datePreset === p.id
                              ? 'bg-[#e50914] text-white'
                              : 'bg-white/5 text-zinc-300 hover:bg-white/10'
                          )}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] text-zinc-400">Desde:</span>
                        <input
                          type="date"
                          value={dateFrom}
                          onChange={(e) => {
                            setDatePreset('custom');
                            setDateFrom(e.target.value);
                          }}
                          className="h-8 rounded-lg bg-zinc-900 border border-white/10 px-2.5 text-xs text-white"
                        />
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] text-zinc-400">Hasta:</span>
                        <input
                          type="date"
                          value={dateTo}
                          onChange={(e) => {
                            setDatePreset('custom');
                            setDateTo(e.target.value);
                          }}
                          className="h-8 rounded-lg bg-zinc-900 border border-white/10 px-2.5 text-xs text-white"
                        />
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={handleExportCsv}
                        className="h-8 px-3 text-xs border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20"
                      >
                        <Download className="w-3.5 h-3.5 mr-1.5" /> Exportar CSV
                      </Button>
                    </div>
                  </div>

                  {/* Filtros por Canal / Categoría / GEO */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 pt-2 border-t border-white/10">
                    <div className="flex items-center gap-1.5 text-xs text-zinc-400 lg:col-span-1">
                      <Filter className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                      <span>Segmentar por:</span>
                    </div>
                    <select
                      value={filterChannel}
                      onChange={(e) => setFilterChannel(e.target.value)}
                      className="h-9 rounded-lg bg-zinc-900 border border-white/10 px-2.5 text-xs text-white"
                    >
                      <option value="ALL">Todos los canales</option>
                      {(analytics?.filterOptions.channels || []).map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <select
                      value={filterCategory}
                      onChange={(e) => setFilterCategory(e.target.value)}
                      className="h-9 rounded-lg bg-zinc-900 border border-white/10 px-2.5 text-xs text-white"
                    >
                      <option value="ALL">Todas las categorías</option>
                      {(analytics?.filterOptions.categories || []).map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    <select
                      value={filterCountry}
                      onChange={(e) => setFilterCountry(e.target.value)}
                      className="h-9 rounded-lg bg-zinc-900 border border-white/10 px-2.5 text-xs text-white"
                    >
                      <option value="ALL">Todos los países</option>
                      {(analytics?.filterOptions.countries || []).map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    <select
                      value={filterRegion}
                      onChange={(e) => setFilterRegion(e.target.value)}
                      className="h-9 rounded-lg bg-zinc-900 border border-white/10 px-2.5 text-xs text-white"
                    >
                      <option value="ALL">Todas las provincias</option>
                      {(analytics?.filterOptions.regions || []).map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                    <div className="flex gap-2">
                      <select
                        value={filterCity}
                        onChange={(e) => setFilterCity(e.target.value)}
                        className="h-9 flex-1 min-w-0 rounded-lg bg-zinc-900 border border-white/10 px-2.5 text-xs text-white"
                      >
                        <option value="ALL">Todas las ciudades</option>
                        {(analytics?.filterOptions.cities || []).map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                      {(filterChannel !== 'ALL' ||
                        filterCategory !== 'ALL' ||
                        filterCountry !== 'ALL' ||
                        filterRegion !== 'ALL' ||
                        filterCity !== 'ALL') && (
                        <button
                          type="button"
                          onClick={resetAnalyticsFilters}
                          className="px-2.5 h-9 rounded-lg bg-white/10 hover:bg-white/15 text-[11px] text-zinc-200 shrink-0"
                        >
                          Limpiar
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* KPIs Reales */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="p-4 rounded-xl bg-zinc-950 border border-white/10">
                    <div className="text-xs text-zinc-400 flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                        Viendo Ahora
                      </span>
                      <span className="text-[10px] text-zinc-500">últimos 45s</span>
                    </div>
                    <div className="text-2xl font-bold mt-1.5 tabular-nums">
                      {analytics?.totals.activeNow ?? 0}
                    </div>
                    <div className="text-[11px] text-zinc-500 mt-0.5">
                      en {analytics?.totals.activeChannels ?? 0} canales activos
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-zinc-950 border border-white/10">
                    <div className="text-xs text-zinc-400 flex items-center gap-1.5">
                      <Eye className="w-3.5 h-3.5 text-[#e50914]" /> Vistas Totales
                    </div>
                    <div className="text-2xl font-bold mt-1.5 tabular-nums">
                      {analytics?.totals.totalViews ?? 0}
                    </div>
                    <div className="text-[11px] text-zinc-500 mt-0.5">
                      sesiones reales en el período
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-zinc-950 border border-white/10">
                    <div className="text-xs text-zinc-400 flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-sky-400" /> Visitantes Únicos
                    </div>
                    <div className="text-2xl font-bold mt-1.5 tabular-nums">
                      {analytics?.totals.uniqueVisitors ?? 0}
                    </div>
                    <div className="text-[11px] text-zinc-500 mt-0.5">
                      usuarios/dispositivos distintos
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-zinc-950 border border-white/10">
                    <div className="text-xs text-zinc-400 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-amber-400" /> Tiempo Total Visto
                    </div>
                    <div className="text-2xl font-bold mt-1.5 tabular-nums">
                      {formatDuration(analytics?.totals.totalWatchSeconds ?? 0)}
                    </div>
                    <div className="text-[11px] text-zinc-500 mt-0.5">
                      promedio: {formatDuration(analytics?.totals.avgWatchSeconds ?? 0)} / vista
                    </div>
                  </div>
                </div>

                {!analytics || analytics.totals.totalViews === 0 ? (
                  <div className="p-10 rounded-2xl bg-zinc-950 border border-dashed border-white/15 text-center space-y-2">
                    <MapPin className="w-8 h-8 text-[#e50914] mx-auto opacity-80" />
                    <h3 className="text-sm font-semibold text-white">
                      Aún no hay visualizaciones reales registradas en este período
                    </h3>
                    <p className="text-xs text-zinc-400 max-w-lg mx-auto leading-relaxed">
                      Para garantizar datos 100% reales sin cifras ficticias, los contadores comienzan en cero. Cada vez que un espectador abre cualquier canal, se registra su ciudad, provincia, país, fecha, hora y duración exacta de permanencia.
                    </p>
                  </div>
                ) : (
                  <>
                    {/* GEO PARA PAUTA PUBLICITARIA: CIUDAD / PROVINCIA / PAÍS */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                      {/* Por Ciudad */}
                      <div className="p-5 rounded-2xl bg-zinc-950 border border-white/10 space-y-4">
                        <div className="flex items-center justify-between">
                          <h2 className="text-sm font-bold flex items-center gap-2">
                            <MapPin className="w-4 h-4 text-[#e50914]" /> Audiencia por Ciudad
                          </h2>
                          <span className="text-[11px] text-zinc-500">
                            {analytics.byGeo.byCity.length} ciudades
                          </span>
                        </div>
                        <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
                          {analytics.byGeo.byCity.map((item) => (
                            <div key={`${item.city}-${item.region}`} className="space-y-1">
                              <div className="flex items-center justify-between text-xs gap-2">
                                <span className="font-medium text-white truncate">
                                  {item.city}
                                  <span className="text-zinc-500 font-normal"> · {item.region}</span>
                                </span>
                                <span className="text-zinc-300 tabular-nums shrink-0">
                                  {item.views} ({item.sharePct}%)
                                </span>
                              </div>
                              <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
                                <div
                                  className="h-full bg-[#e50914] rounded-full"
                                  style={{ width: `${Math.max(4, item.sharePct)}%` }}
                                />
                              </div>
                              <div className="flex justify-between text-[10px] text-zinc-500 tabular-nums">
                                <span>{item.uniqueVisitors} únicos</span>
                                <span>{formatDuration(item.watchSeconds)} vistos</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Por Provincia / Región */}
                      <div className="p-5 rounded-2xl bg-zinc-950 border border-white/10 space-y-4">
                        <div className="flex items-center justify-between">
                          <h2 className="text-sm font-bold flex items-center gap-2">
                            <MapPin className="w-4 h-4 text-sky-400" /> Por Provincia / Región
                          </h2>
                          <span className="text-[11px] text-zinc-500">
                            {analytics.byGeo.byRegion.length} regiones
                          </span>
                        </div>
                        <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
                          {analytics.byGeo.byRegion.map((item) => (
                            <div key={`${item.region}-${item.country}`} className="space-y-1">
                              <div className="flex items-center justify-between text-xs gap-2">
                                <span className="font-medium text-white truncate">
                                  {item.region}
                                  <span className="text-zinc-500 font-normal"> · {item.country}</span>
                                </span>
                                <span className="text-zinc-300 tabular-nums shrink-0">
                                  {item.views} ({item.sharePct}%)
                                </span>
                              </div>
                              <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
                                <div
                                  className="h-full bg-sky-400 rounded-full"
                                  style={{ width: `${Math.max(4, item.sharePct)}%` }}
                                />
                              </div>
                              <div className="flex justify-between text-[10px] text-zinc-500 tabular-nums">
                                <span>{item.uniqueVisitors} únicos</span>
                                <span>{formatDuration(item.watchSeconds)} vistos</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Por País + Dispositivo */}
                      <div className="p-5 rounded-2xl bg-zinc-950 border border-white/10 space-y-5">
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <h2 className="text-sm font-bold flex items-center gap-2">
                              <Globe className="w-4 h-4 text-emerald-400" /> Por País
                            </h2>
                            <span className="text-[11px] text-zinc-500">
                              {analytics.byGeo.byCountry.length} países
                            </span>
                          </div>
                          <div className="space-y-2.5 max-h-[160px] overflow-y-auto pr-1">
                            {analytics.byGeo.byCountry.map((item) => (
                              <div key={item.country} className="space-y-1">
                                <div className="flex items-center justify-between text-xs">
                                  <span className="font-medium text-white truncate">{item.country}</span>
                                  <span className="text-zinc-300 tabular-nums">
                                    {item.views} ({item.sharePct}%) · {formatDuration(item.watchSeconds)}
                                  </span>
                                </div>
                                <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
                                  <div
                                    className="h-full bg-emerald-400 rounded-full"
                                    style={{ width: `${Math.max(4, item.sharePct)}%` }}
                                  />
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="pt-3 border-t border-white/10 space-y-2.5">
                          <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                            Por Dispositivo
                          </h3>
                          <div className="grid grid-cols-3 gap-2">
                            {analytics.byDevice.map((d) => {
                              const DevIcon =
                                d.deviceType === 'Mobile'
                                  ? Smartphone
                                  : d.deviceType === 'Tablet'
                                    ? Tablet
                                    : Monitor;
                              return (
                                <div
                                  key={d.deviceType}
                                  className="p-2.5 rounded-xl bg-white/[0.03] border border-white/10 text-center space-y-1"
                                >
                                  <DevIcon className="w-4 h-4 mx-auto text-zinc-300" />
                                  <div className="text-[11px] font-semibold">{d.deviceType}</div>
                                  <div className="text-xs font-bold tabular-nums text-white">
                                    {d.sharePct}%
                                  </div>
                                  <div className="text-[10px] text-zinc-500 tabular-nums">
                                    {d.views} vistas
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* CANALES MÁS VISTOS */}
                    <div className="p-5 rounded-2xl bg-zinc-950 border border-white/10 space-y-4">
                      <div className="flex items-center justify-between">
                        <h2 className="text-sm font-bold flex items-center gap-2">
                          <Tv className="w-4 h-4 text-[#e50914]" /> Rendimiento por Canal Visto
                        </h2>
                        <span className="text-[11px] text-zinc-400">
                          Ordenado por tiempo total de visualización
                        </span>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead>
                            <tr className="border-b border-white/10 text-zinc-400">
                              <th className="py-2.5 pr-4 font-medium">Canal</th>
                              <th className="py-2.5 px-3 font-medium">Categoría</th>
                              <th className="py-2.5 px-3 font-medium text-right">Vistas</th>
                              <th className="py-2.5 px-3 font-medium text-right">Únicos</th>
                              <th className="py-2.5 px-3 font-medium text-right">Tiempo Total</th>
                              <th className="py-2.5 px-3 font-medium text-right">Prom./Vista</th>
                              <th className="py-2.5 px-3 font-medium">Ciudad Principal</th>
                              <th className="py-2.5 pl-3 font-medium text-right">Última Vista</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/5">
                            {analytics.byChannel.map((ch) => {
                              const thumb =
                                channelThumbMap.get(ch.streamId) ||
                                channelThumbMap.get((ch.streamerName || '').toLowerCase()) ||
                                '';
                              return (
                                <tr key={ch.streamId} className="hover:bg-white/[0.02]">
                                  <td className="py-2.5 pr-4 font-semibold text-white">
                                    <Link href={`/stream/${ch.streamId}`} className="flex items-center gap-2.5 hover:underline">
                                      <div className="w-11 h-7 rounded bg-zinc-900 border border-white/10 overflow-hidden shrink-0 flex items-center justify-center">
                                        {thumb ? (
                                          <img src={thumb} alt={ch.streamerName} className="w-full h-full object-cover" />
                                        ) : (
                                          <Tv className="w-3.5 h-3.5 text-zinc-600" />
                                        )}
                                      </div>
                                      <span className="truncate">{ch.streamerName}</span>
                                    </Link>
                                  </td>
                                  <td className="py-2.5 px-3 text-zinc-400">{ch.category}</td>
                                <td className="py-2.5 px-3 text-right tabular-nums">{ch.views}</td>
                                <td className="py-2.5 px-3 text-right tabular-nums">{ch.uniqueVisitors}</td>
                                <td className="py-2.5 px-3 text-right font-semibold text-emerald-300 tabular-nums">
                                  {formatDuration(ch.watchSeconds)}
                                </td>
                                <td className="py-2.5 px-3 text-right text-zinc-300 tabular-nums">
                                  {formatDuration(ch.avgWatchSeconds)}
                                </td>
                                <td className="py-2.5 px-3 text-zinc-300">{ch.topCity}</td>
                                <td className="py-2.5 pl-3 text-right text-zinc-400 tabular-nums whitespace-nowrap">
                                  {formatDateTimeArg(ch.lastSeenAt)}
                                </td>
                              </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* EVOLUCIÓN POR FECHA Y HORARIOS PICO */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                      {/* Por Fecha */}
                      <div className="p-5 rounded-2xl bg-zinc-950 border border-white/10 space-y-4">
                        <h2 className="text-sm font-bold flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-amber-400" /> Evolución Diaria por Fecha
                        </h2>
                        <div className="space-y-2.5 max-h-[280px] overflow-y-auto pr-1">
                          {analytics.byDate.map((d) => (
                            <div key={d.date} className="space-y-1">
                              <div className="flex items-center justify-between text-xs tabular-nums">
                                <span className="font-medium text-zinc-200">{d.date}</span>
                                <span className="text-zinc-400">
                                  {d.views} vistas · {d.uniqueVisitors} únicos ·{' '}
                                  <span className="text-white font-medium">
                                    {formatDuration(d.watchSeconds)}
                                  </span>
                                </span>
                              </div>
                              <div className="h-2 rounded-full bg-white/5 overflow-hidden">
                                <div
                                  className="h-full bg-amber-400 rounded-full"
                                  style={{ width: `${Math.max(4, Math.round((d.views / maxDateViews) * 100))}%` }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Franja Horaria */}
                      <div className="p-5 rounded-2xl bg-zinc-950 border border-white/10 space-y-4">
                        <div className="flex items-center justify-between">
                          <h2 className="text-sm font-bold flex items-center gap-2">
                            <Clock className="w-4 h-4 text-sky-400" /> Franja Horaria (Hora Argentina)
                          </h2>
                          <span className="text-[11px] text-zinc-500">00h – 23h</span>
                        </div>
                        <div className="h-44 flex items-end gap-1 pt-4">
                          {analytics.byHour.map((h) => {
                            const heightPct = h.views > 0 ? Math.max(8, Math.round((h.views / maxHourViews) * 100)) : 3;
                            return (
                              <div
                                key={h.hour}
                                className="flex-1 flex flex-col items-center justify-end h-full group"
                                title={`${String(h.hour).padStart(2, '0')}h: ${h.views} vistas (${formatDuration(h.watchSeconds)})`}
                              >
                                <div
                                  className={cn(
                                    'w-full rounded-t transition-colors',
                                    h.views > 0 ? 'bg-sky-400 group-hover:bg-[#e50914]' : 'bg-white/10'
                                  )}
                                  style={{ height: `${heightPct}%` }}
                                />
                              </div>
                            );
                          })}
                        </div>
                        <div className="flex justify-between text-[10px] text-zinc-500 tabular-nums">
                          <span>00h</span>
                          <span>06h</span>
                          <span>12h</span>
                          <span>18h</span>
                          <span>23h</span>
                        </div>
                      </div>
                    </div>

                    {/* SESIONES REALES DETALLADAS */}
                    <div className="p-5 rounded-2xl bg-zinc-950 border border-white/10 space-y-4">
                      <div className="flex items-center justify-between">
                        <h2 className="text-sm font-bold">
                          Registro Detallado de Visualizaciones Reales ({analytics.recentSessions.length})
                        </h2>
                        <span className="text-[11px] text-zinc-500">Últimas 100 sesiones filtradas</span>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead>
                            <tr className="border-b border-white/10 text-zinc-400">
                              <th className="py-2 pr-3 font-medium">Fecha / Hora</th>
                              <th className="py-2 px-3 font-medium">Canal / Programa</th>
                              <th className="py-2 px-3 font-medium">Ubicación (Geo)</th>
                              <th className="py-2 px-3 font-medium">Dispositivo</th>
                              <th className="py-2 px-3 font-medium text-right">Tiempo Visto</th>
                              <th className="py-2 pl-3 font-medium text-right">Estado</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/5">
                            {analytics.recentSessions.map((s) => (
                              <tr key={s.sessionId} className="hover:bg-white/[0.02]">
                                <td className="py-2 pr-3 text-zinc-300 tabular-nums whitespace-nowrap">
                                  {formatDateTimeArg(s.startedAt)}
                                </td>
                                <td className="py-2 px-3">
                                  <div className="font-medium text-white">{s.streamerName}</div>
                                  {s.programName && (
                                    <div className="text-[11px] text-zinc-400 truncate max-w-[220px]">
                                      {s.programName}
                                    </div>
                                  )}
                                </td>
                                <td className="py-2 px-3 text-zinc-300">
                                  <div>
                                    {s.city}, {s.region}
                                  </div>
                                  <div className="text-[10px] text-zinc-500">
                                    {s.country} ({s.locationSource})
                                  </div>
                                </td>
                                <td className="py-2 px-3 text-zinc-400">{s.deviceType}</td>
                                <td className="py-2 px-3 text-right font-semibold tabular-nums text-white">
                                  {formatDuration(s.watchSeconds)}
                                </td>
                                <td className="py-2 pl-3 text-right whitespace-nowrap">
                                  {s.isActiveNow ? (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 text-[10px] font-semibold">
                                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                                      Viendo ahora
                                    </span>
                                  ) : (
                                    <span className="text-[11px] text-zinc-500">Finalizada</span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* TAB 2: EVENTOS PRIVADOS Y PAGOS (MERCADO PAGO) */}
            {activeTab === 'events' && (
              <div className="space-y-6">
                {/* Estado Mercado Pago */}
                <div
                  className={cn(
                    'p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3',
                    mpConfigured
                      ? 'bg-emerald-500/10 border-emerald-500/30'
                      : 'bg-amber-500/10 border-amber-500/30'
                  )}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs font-bold">
                      {mpConfigured ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                          <span className="text-emerald-300">Mercado Pago Checkout Pro Conectado</span>
                        </>
                      ) : (
                        <>
                          <KeyRound className="w-4 h-4 text-amber-400" />
                          <span className="text-amber-300">Mercado Pago pendiente de configuración</span>
                        </>
                      )}
                    </div>
                    <p className="text-[11px] text-zinc-300 leading-relaxed">
                      {mpConfigured
                        ? 'Los compradores abonan con tarjeta, transferencia o saldo en Mercado Pago y reciben su código único de entrada automáticamente.'
                        : 'Para cobrar entradas reales, agrega la variable MERCADOPAGO_ACCESS_TOKEN en las variables de entorno del servidor. Mientras tanto puedes crear eventos y generar pases de invitación manuales.'}
                    </p>
                  </div>
                </div>

                {/* KPIs Eventos & Ventas */}
                {(() => {
                  const approvedOrders = adminOrders.filter((o) => o.status === 'approved');
                  const totalRevenue = approvedOrders.reduce((acc, o) => acc + (o.amountArs || 0), 0);
                  const activePassesCount = adminPasses.filter((p) => !p.revoked).length;
                  return (
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                      <div className="p-4 rounded-xl bg-zinc-950 border border-white/10">
                        <span className="text-xs text-zinc-400">Eventos Creados</span>
                        <div className="text-2xl font-bold mt-1 tabular-nums">{adminEvents.length}</div>
                      </div>
                      <div className="p-4 rounded-xl bg-zinc-950 border border-white/10">
                        <span className="text-xs text-zinc-400">Entradas Vendidas (MP)</span>
                        <div className="text-2xl font-bold mt-1 tabular-nums text-sky-400">{approvedOrders.length}</div>
                      </div>
                      <div className="p-4 rounded-xl bg-zinc-950 border border-white/10">
                        <span className="text-xs text-zinc-400">Recaudación Total</span>
                        <div className="text-2xl font-bold mt-1 tabular-nums text-emerald-400">
                          ${totalRevenue.toLocaleString('es-AR')} ARS
                        </div>
                      </div>
                      <div className="p-4 rounded-xl bg-zinc-950 border border-white/10">
                        <span className="text-xs text-zinc-400">Pases Vigentes</span>
                        <div className="text-2xl font-bold mt-1 tabular-nums">{activePassesCount}</div>
                      </div>
                    </div>
                  );
                })()}

                {/* Formulario Crear Evento Privado o Pago */}
                <form
                  onSubmit={handleCreateEvent}
                  className="p-5 rounded-2xl bg-zinc-950 border border-white/15 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold flex items-center gap-2">
                      <Plus className="w-4 h-4 text-[#e50914]" /> Crear Evento Privado o Pago
                    </h2>
                    <span className="text-[11px] text-zinc-400">Horario Argentina (ART)</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    <Input
                      required
                      placeholder="Título del evento (ej: Show Acústico Exclusivo)"
                      value={eventTitle}
                      onChange={(e) => setEventTitle(e.target.value)}
                      className="bg-white/5 border-white/10 text-xs"
                    />
                    <Input
                      required
                      placeholder="Canal / Artista / Organizador"
                      value={eventStreamer}
                      onChange={(e) => setEventStreamer(e.target.value)}
                      className="bg-white/5 border-white/10 text-xs"
                    />
                    <select
                      value={eventCategory}
                      onChange={(e) => setEventCategory(e.target.value)}
                      className="h-10 rounded-md bg-zinc-900 border border-white/10 px-3 text-xs text-white"
                    >
                      {STREAM_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>

                    <select
                      value={eventAccessMode}
                      onChange={(e) => {
                        const mode = e.target.value as 'paid' | 'private_free';
                        setEventAccessMode(mode);
                        setEventShowOnHome(mode === 'paid');
                      }}
                      className="h-10 rounded-md bg-zinc-900 border border-white/10 px-3 text-xs text-white"
                    >
                      <option value="paid">Evento Pago (Mercado Pago)</option>
                      <option value="private_free">Privado Gratuito (Solo invitación)</option>
                    </select>

                    {eventAccessMode === 'paid' && (
                      <div className="relative">
                        <DollarSign className="w-3.5 h-3.5 text-emerald-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <Input
                          type="number"
                          min="1"
                          step="1"
                          required
                          placeholder="Importe en pesos ARS"
                          value={eventPriceArs}
                          onChange={(e) => setEventPriceArs(e.target.value)}
                          className="pl-8 bg-white/5 border-white/10 text-xs"
                        />
                      </div>
                    )}

                    <input
                      type="datetime-local"
                      required
                      value={eventScheduledAt}
                      onChange={(e) => setEventScheduledAt(e.target.value)}
                      className="h-10 rounded-md bg-zinc-900 border border-white/10 px-3 text-xs text-white"
                    />
                  </div>

                  {/* Portada del evento */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-center">
                    <div className="flex items-center gap-3">
                      <div className="w-24 aspect-video rounded-lg overflow-hidden bg-zinc-900 border border-white/10 shrink-0 flex items-center justify-center">
                        {eventThumbnailUrl ? (
                          <img src={eventThumbnailUrl} alt="Portada evento" className="w-full h-full object-cover" />
                        ) : (
                          <ImageIcon className="w-5 h-5 text-zinc-600" />
                        )}
                      </div>
                      <div className="space-y-1.5 flex-1">
                        <label className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-medium text-white cursor-pointer">
                          {uploadingEventCover ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5 text-[#e50914]" />}
                          <span>{uploadingEventCover ? 'Procesando...' : 'Subir portada del evento'}</span>
                          <input type="file" accept="image/*" onChange={handleEventCoverUpload} className="hidden" />
                        </label>
                        <Input
                          placeholder="O pega URL de portada (opcional)"
                          value={eventThumbnailUrl.startsWith('data:') ? '' : eventThumbnailUrl}
                          onChange={(e) => setEventThumbnailUrl(e.target.value)}
                          className="bg-white/5 border-white/10 text-xs h-8"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <textarea
                        rows={2}
                        placeholder="Descripción del evento para la página de entrada..."
                        value={eventDescription}
                        onChange={(e) => setEventDescription(e.target.value)}
                        className="w-full rounded-md bg-white/5 border border-white/10 px-3 py-2 text-xs text-white placeholder:text-zinc-500"
                      />
                      <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={eventShowOnHome}
                          onChange={(e) => setEventShowOnHome(e.target.checked)}
                          className="rounded border-white/20"
                        />
                        Mostrar tarjeta promocional en Portada Principal (recomendado para Eventos Pagos)
                      </label>
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <Button
                      type="submit"
                      disabled={creatingEvent || uploadingEventCover}
                      className="h-10 px-6 text-xs font-semibold bg-[#e50914] hover:bg-[#c80812]"
                    >
                      {creatingEvent ? 'Creando evento...' : 'Crear Evento'}
                    </Button>
                  </div>
                </form>

                {/* Lista de Eventos */}
                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <h2 className="text-sm font-bold">Eventos Programados y Privados ({adminEvents.length})</h2>
                    <Input
                      placeholder="Nombre opcional para próxima invitación (ej: Juan Pérez)"
                      value={inviteGuestName}
                      onChange={(e) => setInviteGuestName(e.target.value)}
                      className="sm:max-w-xs bg-zinc-950 border-white/10 text-xs h-8"
                    />
                  </div>

                  {adminEvents.length === 0 ? (
                    <div className="p-8 rounded-2xl bg-zinc-950 border border-white/10 text-center text-xs text-zinc-400">
                      Todavía no creaste eventos pagos ni privados. Usa el formulario superior para programar uno.
                    </div>
                  ) : (
                    adminEvents.map((ev) => {
                      const thumb = normalizeImageUrl(ev.thumbnailUrl);
                      return (
                        <div
                          key={ev.id}
                          className="p-4 rounded-xl bg-zinc-950 border border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <div className="w-24 h-14 rounded-lg overflow-hidden bg-zinc-900 border border-white/10 shrink-0 flex items-center justify-center">
                              {thumb ? (
                                <img src={thumb} alt={ev.title} className="w-full h-full object-cover" />
                              ) : (
                                <Ticket className="w-5 h-5 text-zinc-600" />
                              )}
                            </div>
                            <div className="min-w-0 space-y-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-semibold text-sm text-white truncate">{ev.title}</span>
                                {ev.accessMode === 'paid' ? (
                                  <span className="text-[11px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-semibold">
                                    ${ev.priceArs.toLocaleString('es-AR')} ARS
                                  </span>
                                ) : (
                                  <span className="text-[11px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-semibold">
                                    Privado Gratis
                                  </span>
                                )}
                                <span
                                  className={cn(
                                    'text-[11px] px-2 py-0.5 rounded font-medium',
                                    ev.isLiveNow || ev.status === 'live'
                                      ? 'bg-red-500/20 text-red-300'
                                      : ev.status === 'ended'
                                        ? 'bg-zinc-700/50 text-zinc-400'
                                        : 'bg-sky-500/15 text-sky-300'
                                  )}
                                >
                                  {ev.isLiveNow || ev.status === 'live'
                                    ? 'En Vivo Ahora'
                                    : ev.status === 'ended'
                                      ? 'Finalizado'
                                      : 'Programado'}
                                </span>
                                {ev.showOnHome ? (
                                  <span className="text-[10px] px-2 py-0.5 rounded bg-white/10 text-zinc-200">
                                    En Portada
                                  </span>
                                ) : (
                                  <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/15 text-amber-300">
                                    Oculto en Portada
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-zinc-400 truncate">
                                {ev.streamer} • {formatDateTimeArg(new Date(ev.scheduledAt).getTime())} ART •{' '}
                                {ev.passesCount || 0} pases • {ev.paidTicketsCount || 0} pagos (${(ev.revenueArs || 0).toLocaleString('es-AR')} ARS)
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 flex-wrap shrink-0">
                            <Button
                              size="sm"
                              asChild
                              className="h-8 px-3 text-xs bg-[#e50914] hover:bg-[#c80812] text-white"
                            >
                              <Link href={`/broadcast?eventId=${encodeURIComponent(ev.id)}`}>
                                <Radio className="w-3.5 h-3.5 mr-1.5" /> Transmitir este evento
                              </Link>
                            </Button>

                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleCreateInvitePass(ev.id)}
                              className="h-8 px-2.5 text-xs border-amber-500/30 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20"
                            >
                              <KeyRound className="w-3.5 h-3.5 mr-1" /> Invitación
                            </Button>

                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                const url = `${window.location.origin}/stream/${ev.id}`;
                                navigator.clipboard.writeText(url);
                                toast({ title: 'Enlace del evento copiado' });
                              }}
                              className="h-8 px-2.5 text-xs border-white/10 bg-white/5 hover:bg-white/10"
                              title="Copiar enlace de entrada"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </Button>

                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => openEditEvent(ev)}
                              className="h-8 px-2.5 text-xs border-sky-500/30 bg-sky-500/10 text-sky-200 hover:bg-sky-500/20"
                            >
                              <Pencil className="w-3.5 h-3.5 mr-1" /> Editar
                            </Button>

                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleUpdateEventPatch(ev, { showOnHome: !ev.showOnHome })}
                              className="h-8 px-2.5 text-xs border-white/10 bg-white/5 hover:bg-white/10"
                            >
                              {ev.showOnHome ? <EyeOff className="w-3.5 h-3.5 mr-1" /> : <Eye className="w-3.5 h-3.5 mr-1" />}
                              {ev.showOnHome ? 'Ocultar Home' : 'Promocionar'}
                            </Button>

                            {ev.status === 'ended' || ev.status === 'cancelled' ? (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  handleUpdateEventPatch(ev, { status: 'scheduled', showOnHome: true })
                                }
                                className="h-8 px-2.5 text-xs border-emerald-500/30 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25"
                              >
                                Reactivar en Portada
                              </Button>
                            ) : (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleUpdateEventPatch(ev, { status: 'ended' })}
                                className="h-8 px-2.5 text-xs border-white/10 bg-white/5 hover:bg-white/10"
                              >
                                Finalizar
                              </Button>
                            )}

                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleDeleteEvent(ev)}
                              className="h-8 px-2.5 text-xs border-red-500/30 bg-red-500/10 text-red-300 hover:bg-red-500/20"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Modal de Edición de Evento */}
                {editingEvent && (
                  <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
                    <form
                      onSubmit={handleSaveEventEdit}
                      className="w-full max-w-2xl rounded-2xl bg-zinc-950 border border-white/15 p-5 sm:p-6 space-y-4 shadow-2xl my-auto"
                    >
                      <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
                        <div>
                          <h3 className="text-base font-bold text-white flex items-center gap-2">
                            <Pencil className="w-4 h-4 text-sky-400" /> Editar Evento
                          </h3>
                          <p className="text-[11px] text-zinc-400">
                            Corrige fecha y hora (ART), precio, portada, descripción o estado de visibilidad.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setEditingEvent(null)}
                          className="h-8 w-8 rounded-lg bg-white/5 hover:bg-white/15 flex items-center justify-center text-zinc-300 cursor-pointer"
                          aria-label="Cerrar"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[11px] text-zinc-400">Título del evento</label>
                          <Input
                            required
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            className="bg-white/5 border-white/10 text-xs"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] text-zinc-400">Canal / Artista / Organizador</label>
                          <Input
                            required
                            value={editStreamer}
                            onChange={(e) => setEditStreamer(e.target.value)}
                            className="bg-white/5 border-white/10 text-xs"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[11px] text-zinc-400">Categoría</label>
                          <select
                            value={editCategory}
                            onChange={(e) => setEditCategory(e.target.value)}
                            className="w-full h-10 rounded-md bg-zinc-900 border border-white/10 px-3 text-xs text-white"
                          >
                            {STREAM_CATEGORIES.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="space-y-1">
                          <label className="text-[11px] text-zinc-400">Modalidad</label>
                          <select
                            value={editAccessMode}
                            onChange={(e) => setEditAccessMode(e.target.value as 'paid' | 'private_free')}
                            className="w-full h-10 rounded-md bg-zinc-900 border border-white/10 px-3 text-xs text-white"
                          >
                            <option value="paid">Evento Pago (Mercado Pago)</option>
                            <option value="private_free">Privado Gratuito (Solo invitación)</option>
                          </select>
                        </div>

                        {editAccessMode === 'paid' && (
                          <div className="space-y-1">
                            <label className="text-[11px] text-zinc-400">Importe en pesos (ARS)</label>
                            <div className="relative">
                              <DollarSign className="w-3.5 h-3.5 text-emerald-400 absolute left-3 top-1/2 -translate-y-1/2" />
                              <Input
                                type="number"
                                min="1"
                                step="1"
                                required
                                value={editPriceArs}
                                onChange={(e) => setEditPriceArs(e.target.value)}
                                className="pl-8 bg-white/5 border-white/10 text-xs"
                              />
                            </div>
                          </div>
                        )}

                        <div className="space-y-1">
                          <label className="text-[11px] text-zinc-400">Fecha y Hora (Horario Argentina ART)</label>
                          <input
                            type="datetime-local"
                            required
                            value={editScheduledAt}
                            onChange={(e) => setEditScheduledAt(e.target.value)}
                            className="w-full h-10 rounded-md bg-zinc-900 border border-white/10 px-3 text-xs text-white"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[11px] text-zinc-400">Estado del evento</label>
                          <select
                            value={editStatus}
                            onChange={(e) => setEditStatus(e.target.value as AdminEventItem['status'])}
                            className="w-full h-10 rounded-md bg-zinc-900 border border-white/10 px-3 text-xs text-white"
                          >
                            <option value="scheduled">Programado (visible para comprar entrada)</option>
                            <option value="live">En Vivo Ahora</option>
                            <option value="ended">Finalizado (oculto en portada)</option>
                            <option value="cancelled">Cancelado</option>
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-center pt-1">
                        <div className="flex items-center gap-3">
                          <div className="w-24 aspect-video rounded-lg overflow-hidden bg-zinc-900 border border-white/10 shrink-0 flex items-center justify-center">
                            {editThumbnailUrl ? (
                              <img src={editThumbnailUrl} alt="Portada" className="w-full h-full object-cover" />
                            ) : (
                              <ImageIcon className="w-5 h-5 text-zinc-600" />
                            )}
                          </div>
                          <div className="space-y-1.5 flex-1">
                            <label className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-medium text-white cursor-pointer">
                              {uploadingEditCover ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5 text-[#e50914]" />}
                              <span>{uploadingEditCover ? 'Procesando...' : 'Cambiar portada'}</span>
                              <input type="file" accept="image/*" onChange={handleEditEventCoverUpload} className="hidden" />
                            </label>
                            <Input
                              placeholder="O pega URL de portada"
                              value={editThumbnailUrl.startsWith('data:') ? '' : editThumbnailUrl}
                              onChange={(e) => setEditThumbnailUrl(e.target.value)}
                              className="bg-white/5 border-white/10 text-xs h-8"
                            />
                          </div>
                        </div>

                        <div className="space-y-2">
                          <textarea
                            rows={2}
                            placeholder="Descripción del evento..."
                            value={editDescription}
                            onChange={(e) => setEditDescription(e.target.value)}
                            className="w-full rounded-md bg-white/5 border border-white/10 px-3 py-2 text-xs text-white placeholder:text-zinc-500"
                          />
                          <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={editShowOnHome}
                              onChange={(e) => setEditShowOnHome(e.target.checked)}
                              className="rounded border-white/20"
                            />
                            Mostrar en Portada Principal y Carrusel
                          </label>
                        </div>
                      </div>

                      <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setEditingEvent(null)}
                          className="h-9 px-4 text-xs border-white/15 bg-white/5 hover:bg-white/10"
                        >
                          Cancelar
                        </Button>
                        <Button
                          type="submit"
                          disabled={savingEditEvent || uploadingEditCover}
                          className="h-9 px-5 text-xs font-semibold bg-sky-600 hover:bg-sky-500 text-white"
                        >
                          {savingEditEvent ? 'Guardando...' : 'Guardar Cambios'}
                        </Button>
                      </div>
                    </form>
                  </div>
                )}

                {/* Códigos Emitidos + Ventas Mercado Pago */}
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                  <div className="p-5 rounded-2xl bg-zinc-950 border border-white/10 space-y-3">
                    <h3 className="text-sm font-bold flex items-center gap-2">
                      <KeyRound className="w-4 h-4 text-amber-400" /> Códigos de Acceso Emitidos ({adminPasses.length})
                    </h3>
                    {adminPasses.length === 0 ? (
                      <p className="text-xs text-zinc-500 py-4">No se emitieron códigos todavía.</p>
                    ) : (
                      <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                        {adminPasses.map((p) => {
                          const ev = adminEvents.find((item) => item.id === p.eventId);
                          return (
                            <div
                              key={p.code}
                              className="p-3 rounded-xl bg-white/[0.03] border border-white/10 flex items-center justify-between gap-3 text-xs"
                            >
                              <div className="min-w-0 space-y-0.5">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-mono font-bold text-white">{p.code}</span>
                                  <span
                                    className={cn(
                                      'text-[10px] px-1.5 py-0.5 rounded font-semibold',
                                      p.type === 'paid' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-sky-500/20 text-sky-300'
                                    )}
                                  >
                                    {p.type === 'paid' ? 'Pago MP' : 'Invitación'}
                                  </span>
                                  {p.revoked ? (
                                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-red-500/20 text-red-300">Revocado</span>
                                  ) : p.inUseNow ? (
                                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300">En uso ahora</span>
                                  ) : (
                                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-zinc-300">Disponible</span>
                                  )}
                                </div>
                                <div className="text-[11px] text-zinc-400 truncate">
                                  {ev?.title || p.eventId} • {p.buyerName || 'Invitado'} {p.buyerEmail ? `(${p.buyerEmail})` : ''}
                                </div>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                {!p.revoked && (
                                  <>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => {
                                        const url = `${window.location.origin}/stream/${p.eventId}?pass=${encodeURIComponent(p.code)}`;
                                        navigator.clipboard.writeText(url);
                                        toast({ title: 'Enlace con código copiado' });
                                      }}
                                      className="h-7 px-2 text-[11px] border-white/10 bg-white/5"
                                    >
                                      <Copy className="w-3 h-3" />
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => handleRevokePass(p.code)}
                                      className="h-7 px-2 text-[11px] border-red-500/30 bg-red-500/10 text-red-300 hover:bg-red-500/20"
                                      title="Revocar código"
                                    >
                                      <Ban className="w-3 h-3" />
                                    </Button>
                                  </>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="p-5 rounded-2xl bg-zinc-950 border border-white/10 space-y-3">
                    <h3 className="text-sm font-bold flex items-center gap-2">
                      <DollarSign className="w-4 h-4 text-emerald-400" /> Órdenes Mercado Pago ({adminOrders.length})
                    </h3>
                    {adminOrders.length === 0 ? (
                      <p className="text-xs text-zinc-500 py-4">Aún no hay intentos ni cobros registrados.</p>
                    ) : (
                      <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                        {adminOrders.map((o) => (
                          <div
                            key={o.id}
                            className="p-3 rounded-xl bg-white/[0.03] border border-white/10 flex items-center justify-between gap-3 text-xs"
                          >
                            <div className="min-w-0 space-y-0.5">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-semibold text-white truncate">{o.buyerName}</span>
                                <span className="text-emerald-300 font-semibold">${o.amountArs.toLocaleString('es-AR')} ARS</span>
                                <span
                                  className={cn(
                                    'text-[10px] px-1.5 py-0.5 rounded font-semibold',
                                    o.status === 'approved'
                                      ? 'bg-emerald-500/20 text-emerald-300'
                                      : o.status === 'pending'
                                        ? 'bg-amber-500/20 text-amber-300'
                                        : 'bg-red-500/20 text-red-300'
                                  )}
                                >
                                  {o.status === 'approved' ? 'Aprobado' : o.status === 'pending' ? 'Pendiente' : 'Rechazado'}
                                </span>
                              </div>
                              <div className="text-[11px] text-zinc-400 truncate">
                                {o.eventTitle} • {o.buyerEmail} {o.passCode ? `• Pase: ${o.passCode}` : ''}
                              </div>
                            </div>
                            <span className="text-[10px] text-zinc-500 tabular-nums shrink-0">
                              {formatDateTimeArg(o.paidAt || o.createdAt)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: CANALES */}
            {activeTab === 'streams' && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row gap-3 justify-between">
                  <div className="relative flex-1 max-w-md">
                    <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <Input
                      placeholder="Buscar por canal, título o categoría..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-9 bg-zinc-950 border-white/10 text-xs"
                    />
                  </div>
                  <div className="flex items-center gap-1.5">
                    {(['all', 'published', 'pending', 'rejected'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setStatusFilter(st)}
                        className={cn(
                          'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors',
                          statusFilter === st
                            ? 'bg-white/15 text-white'
                            : 'text-zinc-400 hover:text-white hover:bg-white/5'
                        )}
                      >
                        {st === 'all'
                          ? 'Todos'
                          : st === 'published'
                            ? 'Publicados'
                            : st === 'pending'
                              ? 'Pendientes'
                              : 'Ocultos'}
                      </button>
                    ))}
                  </div>
                </div>

                {streamsError && (
                  <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300">
                    Firestore streams: {streamsError}
                  </div>
                )}

                {filteredStreams.length === 0 ? (
                  <div className="p-10 rounded-2xl bg-zinc-950 border border-white/10 text-center text-xs text-zinc-400">
                    No hay canales que coincidan con el filtro.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-3">
                    {filteredStreams.map((s) => {
                      const status = s.status || 'published';
                      const thumb = normalizeImageUrl(s.thumbnailUrl);
                      return (
                        <div
                          key={s.id}
                          className="p-4 rounded-xl bg-zinc-950 border border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-4"
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <div className="w-24 h-14 rounded-lg overflow-hidden bg-zinc-900 border border-white/10 shrink-0 flex items-center justify-center">
                              {thumb ? (
                                <img
                                  src={thumb}
                                  alt={s.streamer}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <Tv className="w-5 h-5 text-zinc-600" />
                              )}
                            </div>

                            <div className="min-w-0 space-y-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-semibold text-sm text-white truncate">
                                  {s.streamer}
                                </span>
                                <span className="text-[11px] px-2 py-0.5 rounded bg-white/10 text-zinc-300">
                                  {s.category || 'Sin categoría'}
                                </span>
                                <span
                                  className={cn(
                                    'text-[11px] px-2 py-0.5 rounded font-medium',
                                    status === 'published'
                                      ? 'bg-emerald-500/15 text-emerald-300'
                                      : status === 'rejected'
                                        ? 'bg-red-500/15 text-red-300'
                                        : 'bg-amber-500/15 text-amber-300'
                                  )}
                                >
                                  {status === 'published'
                                    ? 'Publicado'
                                    : status === 'rejected'
                                      ? 'Oculto'
                                      : 'Pendiente'}
                                </span>
                                {s.featured && (
                                  <span className="text-[11px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-medium">
                                    Destacado
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-zinc-400 truncate">{s.title}</p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 flex-wrap shrink-0">
                            <label className="inline-flex items-center gap-1 h-8 px-2.5 rounded-md border border-white/10 bg-white/5 hover:bg-white/10 text-xs text-zinc-200 cursor-pointer transition-colors">
                              {updatingCoverId === s.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Upload className="w-3.5 h-3.5 text-zinc-300" />
                              )}
                              <span>Portada</span>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => handleChannelCoverUpload(s, e)}
                                className="hidden"
                              />
                            </label>

                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                handleUpdateStream(s, { featured: !s.featured })
                              }
                              className="h-8 px-2.5 text-xs border-white/10 bg-white/5 hover:bg-white/10"
                            >
                              <Star
                                className={cn(
                                  'w-3.5 h-3.5 mr-1',
                                  s.featured ? 'text-amber-400 fill-amber-400' : 'text-zinc-400'
                                )}
                              />
                              {s.featured ? 'Quitar Top' : 'Destacar'}
                            </Button>

                            {status !== 'published' ? (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  handleUpdateStream(s, { status: 'published' })
                                }
                                className="h-8 px-2.5 text-xs border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Publicar
                              </Button>
                            ) : (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  handleUpdateStream(s, { status: 'rejected' })
                                }
                                className="h-8 px-2.5 text-xs border-white/10 bg-white/5 hover:bg-white/10 text-zinc-300"
                              >
                                <XCircle className="w-3.5 h-3.5 mr-1" /> Ocultar
                              </Button>
                            )}

                            <Button
                              size="sm"
                              variant="outline"
                              asChild
                              className="h-8 px-2.5 text-xs border-white/10 bg-white/5 hover:bg-white/10"
                            >
                              <Link href={`/stream/${s.id}`}>
                                <ExternalLink className="w-3.5 h-3.5" />
                              </Link>
                            </Button>

                            {s.inFirestore && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleDeleteStream(s.id, s.streamer)}
                                className="h-8 px-2.5 text-xs border-red-500/30 bg-red-500/10 text-red-300 hover:bg-red-500/20"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </Button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: ESTUDIO EN VIVO */}
            {activeTab === 'studio' && (
              <div className="space-y-3">
                {studioBroadcasts.length === 0 ? (
                  <div className="p-10 rounded-2xl bg-zinc-950 border border-white/10 text-center text-xs text-zinc-400">
                    No hay transmisiones activas en el Estudio en este momento.
                  </div>
                ) : (
                  studioBroadcasts.map((b) => (
                    <div
                      key={b.id}
                      className="p-4 rounded-xl bg-zinc-950 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-20 h-12 rounded-lg overflow-hidden bg-zinc-900 border border-white/10 shrink-0">
                          <img
                            src="/studio-streamflix-hero.jpg"
                            alt={b.streamer || b.id}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                            <span className="font-semibold text-sm truncate">{b.streamer || b.id}</span>
                            {b.accessMode === 'paid' && (
                              <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-semibold">
                                Evento Pago
                              </span>
                            )}
                            {b.accessMode === 'private_free' && (
                              <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-semibold">
                                Privado
                              </span>
                            )}
                            {b.hasLiveRelay && (
                              <span className="text-[11px] px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300">
                                Relay HTTPS Activo
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-zinc-400 truncate">{b.title || 'Transmisión en vivo'}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Button
                          size="sm"
                          variant="outline"
                          asChild
                          className="h-8 px-3 text-xs border-white/10 bg-white/5 hover:bg-white/10"
                        >
                          <Link href={`/stream/${b.id}`}>Ver señal</Link>
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleStopStudioBroadcast(b.id)}
                          className="h-8 px-3 text-xs border-red-500/30 bg-red-500/10 text-red-300 hover:bg-red-500/20"
                        >
                          <StopCircle className="w-3.5 h-3.5 mr-1" /> Detener
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* TAB 4: USUARIOS */}
            {activeTab === 'users' && (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-zinc-950 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="text-xs font-semibold text-white">
                      Administrador único autorizado: <span className="text-[#e50914]">{MASTER_ADMIN_EMAIL}</span>
                    </div>
                    <p className="text-[11px] text-zinc-400">
                      Cualquier otro perfil de usuario en Firestore se elimina desde aquí (si queda alguno en Firebase Auth, elimínalo también en Authentication -&gt; Users).
                    </p>
                  </div>
                  {usersList.some((u) => (u.email || '').trim().toLowerCase() !== MASTER_ADMIN_EMAIL) && (
                    <div className="flex items-center gap-2 shrink-0">
                      {confirmCleanUsers ? (
                        <>
                          <Button
                            size="sm"
                            disabled={isCleaningUsers}
                            onClick={handleCleanOtherUsers}
                            className="h-8 px-3 text-xs bg-[#e50914] hover:bg-[#c80812] text-white"
                          >
                            {isCleaningUsers ? 'Eliminando...' : 'Confirmar eliminación'}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setConfirmCleanUsers(false)}
                            className="h-8 px-3 text-xs border-white/15 bg-white/5"
                          >
                            Cancelar
                          </Button>
                        </>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setConfirmCleanUsers(true)}
                          className="h-8 px-3 text-xs border-red-500/30 bg-red-500/10 text-red-300 hover:bg-red-500/20"
                        >
                          <Trash2 className="w-3.5 h-3.5 mr-1.5" /> Eliminar todos menos {MASTER_ADMIN_EMAIL}
                        </Button>
                      )}
                    </div>
                  )}
                </div>

                {usersError && (
                  <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300">
                    Firestore users: {usersError}
                  </div>
                )}

                {usersList.length === 0 ? (
                  <div className="p-10 rounded-2xl bg-zinc-950 border border-white/10 text-center text-xs text-zinc-400">
                    No hay perfiles de usuario registrados en Firestore.
                  </div>
                ) : (
                  usersList.map((u) => {
                    const isMasterEmail =
                      (u.email || '').trim().toLowerCase() === MASTER_ADMIN_EMAIL;
                    return (
                      <div
                        key={u.id}
                        className="p-4 rounded-xl bg-zinc-950 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-0.5 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-sm text-white truncate">
                              {u.username || 'Sin nombre'}
                            </span>
                            {isMasterEmail ? (
                              <span className="text-[10px] px-2 py-0.5 rounded bg-[#e50914]/20 text-[#e50914] font-semibold">
                                Admin Único
                              </span>
                            ) : (
                              <span className="text-[10px] px-2 py-0.5 rounded bg-white/10 text-zinc-400 font-medium">
                                Usuario
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-zinc-400 truncate">{u.email}</p>
                        </div>
                        {!isMasterEmail && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleDeleteUser(u)}
                            className="h-8 px-3 text-xs border-red-500/30 bg-red-500/10 text-red-300 hover:bg-red-500/20"
                          >
                            <Trash2 className="w-3.5 h-3.5 mr-1.5" /> Eliminar
                          </Button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
