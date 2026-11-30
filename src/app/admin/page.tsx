'use client';

import React, { useEffect, useMemo, useState } from 'react';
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
} from 'lucide-react';
import {
  collection,
  doc,
  onSnapshot,
  updateDoc,
  deleteDoc,
  addDoc,
  serverTimestamp,
} from 'firebase/firestore';
import AppHeader from '@/components/app-header';
import LoginDialog from '@/components/login-dialog';
import { useUser } from '@/firebase/auth/use-user';
import { useFirestore, useMemoFirebase } from '@/firebase/provider';
import { useDoc } from '@/firebase/firestore/use-doc';
import { isMasterAdmin } from '@/lib/admin';
import type { Stream, UserProfile, UserActivity } from '@/lib/data';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

type AdminTab = 'streams' | 'studio' | 'audience' | 'users';

interface ActiveStudioBroadcast {
  id: string;
  title?: string;
  streamer?: string;
  category?: string;
  viewerCount?: number;
  hasLiveRelay?: boolean;
  startedAt?: number;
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

  const [activeTab, setActiveTab] = useState<AdminTab>('streams');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'pending' | 'rejected'>('all');

  const [firestoreStreams, setFirestoreStreams] = useState<Stream[]>([]);
  const [streamsError, setStreamsError] = useState<string | null>(null);
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [usersError, setUsersError] = useState<string | null>(null);
  const [audienceLogs, setAudienceLogs] = useState<UserActivity[]>([]);
  const [audienceError, setAudienceError] = useState<string | null>(null);
  const [studioBroadcasts, setStudioBroadcasts] = useState<ActiveStudioBroadcast[]>([]);
  const [loadingStudio, setLoadingStudio] = useState(false);

  // Form para agregar canal nuevo
  const [showAddForm, setShowAddForm] = useState(false);
  const [isSavingNew, setIsSavingNew] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newStreamer, setNewStreamer] = useState('');
  const [newCategory, setNewCategory] = useState('Streaming');
  const [newPlatform, setNewPlatform] = useState<Stream['platform']>('YouTube');
  const [newChannelId, setNewChannelId] = useState('');
  const [newStreamUrl, setNewStreamUrl] = useState('');
  const [newThumbnailUrl, setNewThumbnailUrl] = useState('');

  const fetchStudioBroadcasts = async () => {
    setLoadingStudio(true);
    try {
      const res = await fetch('/api/studio/active');
      if (res.ok) {
        const data = await res.json();
        setStudioBroadcasts(Array.isArray(data?.broadcasts) ? data.broadcasts : []);
      }
    } catch {
      // ignore transient network errors
    } finally {
      setLoadingStudio(false);
    }
  };

  useEffect(() => {
    if (!isAdmin) return;
    fetchStudioBroadcasts();
    const timer = setInterval(fetchStudioBroadcasts, 15000);
    return () => clearInterval(timer);
  }, [isAdmin]);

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
      (err) => {
        setStreamsError(err.message);
      }
    );

    const unsubUsers = onSnapshot(
      collection(firestore, 'users'),
      (snap) => {
        setUsersError(null);
        setUsersList(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<UserProfile, 'id'>) }))
        );
      },
      (err) => {
        setUsersError(err.message);
      }
    );

    const unsubAudience = onSnapshot(
      collection(firestore, 'audience_logs_v2'),
      (snap) => {
        setAudienceError(null);
        const rows = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<UserActivity, 'id'>),
        }));
        rows.sort((a, b) => {
          const ta = (a.lastViewed as any)?.toMillis?.() || 0;
          const tb = (b.lastViewed as any)?.toMillis?.() || 0;
          return tb - ta;
        });
        setAudienceLogs(rows.slice(0, 60));
      },
      (err) => {
        setAudienceError(err.message);
      }
    );

    return () => {
      unsubStreams();
      unsubUsers();
      unsubAudience();
    };
  }, [isAdmin, firestore]);

  const filteredStreams = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return firestoreStreams.filter((s) => {
      const currentStatus = s.status || 'published';
      if (statusFilter !== 'all' && currentStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        (s.title || '').toLowerCase().includes(q) ||
        (s.streamer || '').toLowerCase().includes(q) ||
        (s.category || '').toLowerCase().includes(q)
      );
    });
  }, [firestoreStreams, searchQuery, statusFilter]);

  const handleUpdateStream = async (id: string, patch: Partial<Stream>) => {
    if (!firestore) return;
    try {
      await updateDoc(doc(firestore, 'streams', id), patch as any);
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
      const res = await fetch('/api/studio/stop', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      if (res.ok) {
        toast({ title: 'Transmisión detenida' });
        fetchStudioBroadcasts();
      }
    } catch {
      toast({ variant: 'destructive', title: 'Error al detener transmisión' });
    }
  };

  const handleToggleUserAdmin = async (targetUser: UserProfile) => {
    if (!firestore) return;
    try {
      await updateDoc(doc(firestore, 'users', targetUser.id), {
        isAdmin: !targetUser.isAdmin,
      });
      toast({
        title: !targetUser.isAdmin ? 'Permiso Admin otorgado' : 'Permiso Admin quitado',
        description: targetUser.email || targetUser.username,
      });
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Error al actualizar usuario',
        description: err?.message || 'Error de permisos en Firestore.',
      });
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

  return (
    <div className="min-h-screen bg-black text-white flex flex-col">
      <AppHeader />

      <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 lg:px-10 pt-24 pb-20">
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
                Inicia sesión con tu cuenta autorizada (<span className="text-zinc-200">cpolidoris@gmail.com</span> o{' '}
                <span className="text-zinc-200">cpolidoris2@gmail.com</span>) para gestionar canales, transmisiones y audiencia.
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
          <div className="space-y-8">
            {/* Header del Panel */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-6">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#e50914] uppercase tracking-wider">
                  <ShieldCheck className="w-4 h-4" /> Administración StreamFLIX
                </div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Panel de Control</h1>
                <p className="text-xs text-zinc-400">
                  Conectado como <span className="text-zinc-200 font-medium">{user.email}</span>
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  onClick={() => setShowAddForm((v) => !v)}
                  className="h-9 px-4 text-xs font-semibold bg-[#e50914] hover:bg-[#c80812] text-white"
                >
                  <Plus className="w-4 h-4 mr-1.5" /> Nuevo Canal
                </Button>
                <Button
                  variant="outline"
                  onClick={fetchStudioBroadcasts}
                  className="h-9 px-3 text-xs border-white/15 bg-white/5 hover:bg-white/10 text-zinc-200"
                >
                  <RefreshCw className={cn('w-3.5 h-3.5 mr-1.5', loadingStudio && 'animate-spin')} />
                  Actualizar
                </Button>
              </div>
            </div>

            {/* Métricas rápidas */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl bg-zinc-950 border border-white/10">
                <div className="text-xs text-zinc-400 flex items-center gap-1.5">
                  <Tv className="w-3.5 h-3.5 text-[#e50914]" /> Canales Firestore
                </div>
                <div className="text-2xl font-bold mt-1 tabular-nums">{firestoreStreams.length}</div>
              </div>
              <div className="p-4 rounded-xl bg-zinc-950 border border-white/10">
                <div className="text-xs text-zinc-400 flex items-center gap-1.5">
                  <Radio className="w-3.5 h-3.5 text-emerald-400" /> Estudio en Vivo
                </div>
                <div className="text-2xl font-bold mt-1 tabular-nums">{studioBroadcasts.length}</div>
              </div>
              <div className="p-4 rounded-xl bg-zinc-950 border border-white/10">
                <div className="text-xs text-zinc-400 flex items-center gap-1.5">
                  <BarChart3 className="w-3.5 h-3.5 text-sky-400" /> Registros Audiencia
                </div>
                <div className="text-2xl font-bold mt-1 tabular-nums">{audienceLogs.length}</div>
              </div>
              <div className="p-4 rounded-xl bg-zinc-950 border border-white/10">
                <div className="text-xs text-zinc-400 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-amber-400" /> Usuarios
                </div>
                <div className="text-2xl font-bold mt-1 tabular-nums">{usersList.length}</div>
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
                <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
                  <Input
                    placeholder="URL de miniatura / logo (opcional)"
                    value={newThumbnailUrl}
                    onChange={(e) => setNewThumbnailUrl(e.target.value)}
                    className="bg-white/5 border-white/10 text-xs flex-1"
                  />
                  <Button
                    type="submit"
                    disabled={isSavingNew}
                    className="h-10 px-5 text-xs font-semibold bg-[#e50914] hover:bg-[#c80812]"
                  >
                    {isSavingNew ? 'Guardando...' : 'Guardar Canal'}
                  </Button>
                </div>
              </form>
            )}

            {/* Tabs */}
            <div className="flex items-center gap-2 overflow-x-auto border-b border-white/10 pb-2">
              {[
                { id: 'streams', label: 'Canales Firestore', count: firestoreStreams.length },
                { id: 'studio', label: 'Estudio en Vivo', count: studioBroadcasts.length },
                { id: 'audience', label: 'Audiencia y Geo', count: audienceLogs.length },
                { id: 'users', label: 'Usuarios', count: usersList.length },
              ].map((t) => (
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
              ))}
            </div>

            {/* Contenido de Tabs */}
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
                    No hay canales guardados en Firestore que coincidan con el filtro.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-3">
                    {filteredStreams.map((s) => {
                      const status = s.status || 'published';
                      return (
                        <div
                          key={s.id}
                          className="p-4 rounded-xl bg-zinc-950 border border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-4"
                        >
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

                          <div className="flex items-center gap-2 flex-wrap shrink-0">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                handleUpdateStream(s.id, { featured: !s.featured })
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
                                  handleUpdateStream(s.id, { status: 'published' })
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
                                  handleUpdateStream(s.id, { status: 'rejected' })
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

                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleDeleteStream(s.id, s.streamer)}
                              className="h-8 px-2.5 text-xs border-red-500/30 bg-red-500/10 text-red-300 hover:bg-red-500/20"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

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
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                          <span className="font-semibold text-sm">{b.streamer || b.id}</span>
                          {b.hasLiveRelay && (
                            <span className="text-[11px] px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300">
                              Relay HTTPS Activo
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-zinc-400">{b.title || 'Transmisión en vivo'}</p>
                      </div>
                      <div className="flex items-center gap-2">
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

            {activeTab === 'audience' && (
              <div className="space-y-3">
                {audienceError && (
                  <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300">
                    Firestore audience_logs_v2: {audienceError}
                  </div>
                )}
                {audienceLogs.length === 0 ? (
                  <div className="p-10 rounded-2xl bg-zinc-950 border border-white/10 text-center text-xs text-zinc-400">
                    Sin registros recientes de audiencia.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {audienceLogs.map((log) => (
                      <div
                        key={log.id}
                        className="p-4 rounded-xl bg-zinc-950 border border-white/10 flex items-center justify-between gap-4"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="font-semibold text-sm text-white truncate">
                            {log.streamerName || log.streamId}
                          </div>
                          {log.programName && (
                            <p className="text-xs text-zinc-400 truncate">{log.programName}</p>
                          )}
                          <div className="text-[11px] text-zinc-400 flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-[#e50914]" />
                            <span>
                              {[log.location?.city, log.location?.region, log.location?.country]
                                .filter(Boolean)
                                .join(', ') || 'Ubicación desconocida'}
                            </span>
                          </div>
                        </div>
                        <div className="text-right shrink-0 text-xs text-zinc-400 tabular-nums">
                          <div>{log.viewCount || 1} vistas</div>
                          <div>{Math.round((log.watchTimeSeconds || 0) / 60)} min</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'users' && (
              <div className="space-y-3">
                {usersError && (
                  <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300">
                    Firestore users: {usersError}
                  </div>
                )}
                {usersList.length === 0 ? (
                  <div className="p-10 rounded-2xl bg-zinc-950 border border-white/10 text-center text-xs text-zinc-400">
                    No hay perfiles de usuario visibles en Firestore.
                  </div>
                ) : (
                  usersList.map((u) => (
                    <div
                      key={u.id}
                      className="p-4 rounded-xl bg-zinc-950 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm text-white truncate">
                            {u.username || 'Sin nombre'}
                          </span>
                          {u.isAdmin && (
                            <span className="text-[10px] px-2 py-0.5 rounded bg-[#e50914]/20 text-[#e50914] font-semibold">
                              Admin
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-zinc-400 truncate">{u.email}</p>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleToggleUserAdmin(u)}
                        className="h-8 px-3 text-xs border-white/10 bg-white/5 hover:bg-white/10"
                      >
                        {u.isAdmin ? 'Quitar Admin' : 'Hacer Admin'}
                      </Button>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
