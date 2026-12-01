'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  Video,
  VideoOff,
  Mic,
  MicOff,
  Monitor,
  Radio,
  Settings2,
  CheckCircle,
  AlertCircle,
  ArrowLeft,
  Share2,
  Copy,
  Users,
  Sparkles,
  Volume2,
  VolumeX,
  RefreshCw,
  Sliders,
  Send,
  Camera,
  Info,
  Lock,
  Globe,
  Ticket,
  ShieldCheck,
  Plus,
  Calendar,
} from 'lucide-react';
import AppHeader from './app-header';
import { useUser } from '@/firebase/auth/use-user';
import { useFirestore } from '@/firebase/provider';
import { collection, addDoc, setDoc, serverTimestamp, doc, updateDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { isMasterAdmin } from '@/lib/admin';
import { RTC_CONFIG } from '@/lib/webrtc-config';
import Peer, { DataConnection, MediaConnection } from 'peerjs';
import {
  startStudioBroadcast,
  sendStudioHeartbeat,
  stopStudioBroadcast,
  getActiveStudioBroadcasts,
  pollBroadcasterOffers,
  sendHostAnswer,
  sendCandidate,
  getCandidates,
  pushRelayChunk,
  pushRelayFrame,
  pushRelayAudio,
  type StudioRequestAuth,
} from '@/lib/studio-service';

function encodeWavMono16(samples: Int16Array, sampleRate: number): ArrayBuffer {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, samples.length * 2, true);
  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    view.setInt16(offset, samples[i], true);
    offset += 2;
  }
  return buffer;
}

export default function BroadcastStudio() {
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<'studio' | 'external'>('studio');

  // Studio State
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const peerConnectionsRef = useRef<Map<string, { pc: RTCPeerConnection; unsubCandidates?: () => void; candInterval?: any; addCandidateDirect?: (c: any) => void }>>(new Map());
  const peerJsCallsRef = useRef<Map<string, { call: MediaConnection; conn?: DataConnection; createdAt: number }>>(new Map());
  const processingViewersRef = useRef<Set<string>>(new Set());
  const pendingPeerCallsRef = useRef<Set<string>>(new Set());
  const sessionPeerRef = useRef<Peer | null>(null);
  const roomPeerRef = useRef<Peer | null>(null);
  const hostPeerIdRef = useRef<string | undefined>(undefined);
  const roomPeerIdRef = useRef<string | undefined>(undefined);
  const relayRecorderRef = useRef<MediaRecorder | null>(null);
  const relayNeedsUniversalRef = useRef<number>(0);
  const relayBroadcastIdRef = useRef<string | null>(null);
  const isPushingFrameRef = useRef<boolean>(false);
  const isPushingAudioRef = useRef<boolean>(false);
  const hostSecretRef = useRef<string | undefined>(undefined);
  const accessModeRef = useRef<'public' | 'private_free' | 'paid'>('public');

  const isAdminUser = isMasterAdmin(user);

  const [isMediaReady, setIsMediaReady] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [cameraEnabled, setCameraEnabled] = useState(true);
  const [micEnabled, setMicEnabled] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);

  // Device lists
  const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([]);
  const [audioDevices, setAudioDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedVideoDevice, setSelectedVideoDevice] = useState<string>('');
  const [selectedAudioDevice, setSelectedAudioDevice] = useState<string>('');

  // Live Broadcast State
  const [isBroadcasting, setIsBroadcasting] = useState(false);
  const [broadcastId, setBroadcastId] = useState<string | null>(null);
  const [broadcastDuration, setBroadcastDuration] = useState(0);
  const [liveViewers, setLiveViewers] = useState(1);
  const [capturedThumbnail, setCapturedThumbnail] = useState<string | null>(null);

  // Private / Paid Event Broadcast State
  const [broadcastAccessMode, setBroadcastAccessMode] = useState<'public' | 'private_free' | 'paid'>('public');
  const [selectedEventId, setSelectedEventId] = useState<string>('');
  const [adminEvents, setAdminEvents] = useState<
    Array<{
      id: string;
      title: string;
      streamer: string;
      category: string;
      description?: string;
      thumbnailUrl?: string;
      accessMode: 'private_free' | 'paid';
      priceArs: number;
      scheduledAt: string;
      status: string;
    }>
  >([]);
  const [privateSharePass, setPrivateSharePass] = useState<string>('');
  const [generatingPass, setGeneratingPass] = useState(false);

  // Form Data
  const [formData, setFormData] = useState({
    streamer: user?.displayName || 'Mi Canal en Vivo',
    title: 'Transmisión en Vivo desde el Estudio',
    category: 'Streaming',
    description: '',
    platform: 'Otro',
    channelOrVideoId: '',
  });

  // Chat in live studio
  const [chatMessages, setChatMessages] = useState<Array<{ user: string; text: string; time: string }>>([
    { user: 'StreamFLIX Bot', text: '¡Bienvenido al panel de control de tu transmisión en vivo!', time: 'Ahora' },
  ]);
  const [newChatMessage, setNewChatMessage] = useState('');

  // External Form submitted
  const [externalSubmitted, setExternalSubmitted] = useState(false);

  // Active other studio broadcasts in progress
  const [activeOtherBroadcast, setActiveOtherBroadcast] = useState<{ id: string; streamer: string; title: string; category: string } | null>(null);

  const getSyncHostAuth = (): StudioRequestAuth => ({
    hostControlSecret: hostSecretRef.current,
  });

  const buildStudioHostAuth = async (): Promise<StudioRequestAuth> => {
    let idToken: string | undefined;
    if (user && isAdminUser) {
      try {
        idToken = await user.getIdToken();
      } catch {}
    }
    return {
      hostControlSecret: hostSecretRef.current,
      idToken,
    };
  };

  // Load scheduled/private Admin events and support ?eventId=... preselection
  useEffect(() => {
    if (!user || !isAdminUser) {
      setAdminEvents([]);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const token = await user.getIdToken();
        const res = await fetch('/api/admin/events', {
          cache: 'no-store',
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok || cancelled) return;
        const data = await res.json();
        const eventsList = Array.isArray(data?.events)
          ? data.events.filter((ev: any) => ev && ev.status !== 'ended' && ev.status !== 'cancelled' && !ev.ephemeralStudio)
          : [];
        if (cancelled) return;
        setAdminEvents(eventsList);

        if (typeof window !== 'undefined') {
          const urlEventId = new URLSearchParams(window.location.search).get('eventId') || '';
          if (urlEventId) {
            const matched = eventsList.find((ev: any) => ev.id === urlEventId);
            if (matched) {
              setSelectedEventId(matched.id);
              setBroadcastAccessMode(matched.accessMode);
              setFormData((prev) => ({
                ...prev,
                streamer: matched.streamer || prev.streamer,
                title: matched.title || prev.title,
                category: matched.category || prev.category,
                description: matched.description || '',
              }));
              if (matched.thumbnailUrl) {
                setCapturedThumbnail(matched.thumbnailUrl);
              }
              if (matched.accessMode === 'private_free' && Array.isArray(data?.passes)) {
                const firstPass = data.passes.find((p: any) => p.eventId === matched.id && !p.revoked);
                if (firstPass?.code) setPrivateSharePass(firstPass.code);
              }
            }
          }
        }
      } catch {}
    })();
    return () => {
      cancelled = true;
    };
  }, [user, isAdminUser]);

  useEffect(() => {
    let isCancelled = false;
    const checkActive = async () => {
      const list = await getActiveStudioBroadcasts();
      if (isCancelled) return;
      const other = list.find((b) => b.id !== broadcastId && b.situation === 'live');
      if (other) {
        setActiveOtherBroadcast({
          id: other.id,
          streamer: other.streamer,
          title: other.title,
          category: other.category,
        });
      } else {
        setActiveOtherBroadcast(null);
      }
    };
    checkActive();
    const interval = setInterval(checkActive, 2500);
    return () => {
      isCancelled = true;
      clearInterval(interval);
    };
  }, [broadcastId]);

  // Sync user display name
  useEffect(() => {
    if (user?.displayName && !formData.streamer) {
      setFormData((prev) => ({ ...prev, streamer: user.displayName || '' }));
    }
  }, [user]);

  const updateLiveViewerCount = () => {
    const count = peerConnectionsRef.current.size + peerJsCallsRef.current.size;
    setLiveViewers(Math.max(1, count));
  };

  const relayRotationTimerRef = useRef<any>(null);

  const stopRelayRecorder = () => {
    if (relayRotationTimerRef.current) {
      clearInterval(relayRotationTimerRef.current);
      relayRotationTimerRef.current = null;
    }
    if (relayRecorderRef.current) {
      try {
        relayRecorderRef.current.onstop = null;
        if (relayRecorderRef.current.state !== 'inactive') {
          relayRecorderRef.current.stop();
        }
      } catch {}
      relayRecorderRef.current = null;
    }
  };

  const captureAndPushSnapshot = (targetBroadcastId: string) => {
    if (isPushingFrameRef.current || relayBroadcastIdRef.current !== targetBroadcastId) return;
    const videoEl = videoRef.current;
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 640;
      canvas.height = 360;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      if (videoEl && videoEl.videoWidth > 0 && cameraEnabled) {
        ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
      } else {
        ctx.fillStyle = '#09090b';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#e50914';
        ctx.font = 'bold 20px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('EN VIVO · STREAMFLIX STUDIO', canvas.width / 2, canvas.height / 2 - 10);
        ctx.fillStyle = '#a1a1aa';
        ctx.font = '14px sans-serif';
        ctx.fillText('Audio en directo (cámara en pausa)', canvas.width / 2, canvas.height / 2 + 20);
      }
      isPushingFrameRef.current = true;
      canvas.toBlob(
        (blob) => {
          if (blob && relayBroadcastIdRef.current === targetBroadcastId) {
            pushRelayFrame(targetBroadcastId, blob, getSyncHostAuth()).finally(() => {
              isPushingFrameRef.current = false;
            });
          } else {
            isPushingFrameRef.current = false;
          }
        },
        'image/jpeg',
        0.74
      );
    } catch {
      isPushingFrameRef.current = false;
    }
  };

  const startRelayRecorder = (targetBroadcastId: string, mediaStream: MediaStream) => {
    stopRelayRecorder();
    if (typeof window === 'undefined') return;
    if (typeof MediaRecorder === 'undefined') {
      // Devices without MediaRecorder fall back immediately to universal frames+audio
      relayNeedsUniversalRef.current = Date.now() + 30000;
      captureAndPushSnapshot(targetBroadcastId);
      return;
    }
    if (!mediaStream || mediaStream.getTracks().length === 0) return;

    const hasVideo = mediaStream.getVideoTracks().length > 0;
    const hasAudio = mediaStream.getAudioTracks().length > 0;
    const candidates = hasVideo && hasAudio
      ? [
          'video/webm;codecs=vp8,opus',
          'video/webm;codecs=vp9,opus',
          'video/webm;codecs=h264,opus',
          'video/webm',
          'video/mp4',
        ]
      : hasVideo
      ? [
          'video/webm;codecs=vp8',
          'video/webm;codecs=vp9',
          'video/webm;codecs=h264',
          'video/webm',
          'video/mp4',
        ]
      : ['audio/webm;codecs=opus', 'audio/webm', 'video/webm'];

    const mimeType = candidates.find((m) => {
      try {
        return MediaRecorder.isTypeSupported(m);
      } catch {
        return false;
      }
    }) || '';

    const sessionId = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    let seq = 0;
    let segmentId = 0;
    let initialFrameSent = false;
    let chunkQueueChain = Promise.resolve();
    let queuedCount = 0;

    const enqueueChunkUpload = (
      currentSeq: number,
      currentSegment: number,
      actualMime: string,
      blob: Blob,
      isKeyframe: boolean
    ) => {
      // Cap backlog on very slow connections without dropping keyframe segment boundaries
      if (queuedCount > 8 && !isKeyframe) return;
      queuedCount += 1;
      chunkQueueChain = chunkQueueChain
        .then(async () => {
          if (relayBroadcastIdRef.current !== targetBroadcastId) return;
          const res = await pushRelayChunk(
            targetBroadcastId,
            sessionId,
            currentSeq,
            actualMime,
            blob,
            isKeyframe,
            getSyncHostAuth(),
            currentSegment
          );
          if (res?.needsUniversalFallback || res?.forceUniversal) {
            const wasActive = Date.now() < relayNeedsUniversalRef.current;
            relayNeedsUniversalRef.current = Date.now() + 20000;
            if (!wasActive) {
              captureAndPushSnapshot(targetBroadcastId);
            }
          }
        })
        .catch(() => {})
        .finally(() => {
          queuedCount = Math.max(0, queuedCount - 1);
        });
    };

    const spawnRecorder = () => {
      if (relayBroadcastIdRef.current !== targetBroadcastId) return;
      if (mediaStream.getTracks().every((t) => t.readyState === 'ended')) return;
      try {
        let recorder: MediaRecorder;
        try {
          recorder = new MediaRecorder(
            mediaStream,
            mimeType
              ? { mimeType, videoBitsPerSecond: 750000, audioBitsPerSecond: 64000 }
              : { videoBitsPerSecond: 750000, audioBitsPerSecond: 64000 }
          );
        } catch {
          recorder = new MediaRecorder(mediaStream);
        }
        const actualMime = recorder.mimeType || mimeType || 'video/webm';
        const thisSegment = segmentId;
        relayRecorderRef.current = recorder;

        let isFirstChunkOfThisRecorder = true;
        recorder.ondataavailable = (ev) => {
          if (!ev.data || ev.data.size === 0) return;
          if (relayBroadcastIdRef.current !== targetBroadcastId) return;

          const currentSeq = seq++;
          const isKeyframe = isFirstChunkOfThisRecorder;
          isFirstChunkOfThisRecorder = false;

          enqueueChunkUpload(currentSeq, thisSegment, actualMime, ev.data, isKeyframe);
        };

        recorder.start(400);
        if (!initialFrameSent) {
          initialFrameSent = true;
          // Push an initial snapshot frame right away so mobile/Safari viewers have instant video
          setTimeout(() => {
            if (relayBroadcastIdRef.current === targetBroadcastId) {
              captureAndPushSnapshot(targetBroadcastId);
            }
          }, 200);
        }
      } catch {
        relayNeedsUniversalRef.current = Date.now() + 25000;
        captureAndPushSnapshot(targetBroadcastId);
      }
    };

    spawnRecorder();

    // Every 8s flush current MediaRecorder cleanly and wait for its final chunk enqueue before spawning next segment
    relayRotationTimerRef.current = setInterval(() => {
      if (relayBroadcastIdRef.current !== targetBroadcastId) return;
      if (mediaStream.getTracks().every((t) => t.readyState === 'ended')) return;
      const cur = relayRecorderRef.current;
      if (!cur || cur.state === 'inactive') {
        segmentId += 1;
        spawnRecorder();
        return;
      }
      cur.onstop = () => {
        // Yield a microtask so cur's final ondataavailable fires and enters chunkQueueChain first
        setTimeout(() => {
          if (relayBroadcastIdRef.current === targetBroadcastId) {
            segmentId += 1;
            spawnRecorder();
          }
        }, 30);
      };
      try {
        cur.stop();
      } catch {
        segmentId += 1;
        spawnRecorder();
      }
    }, 8000);
  };

  const syncTracksToActivePeers = async (mediaStream: MediaStream) => {
    const newVideoTrack = mediaStream.getVideoTracks()[0] || null;
    const newAudioTrack = mediaStream.getAudioTracks()[0] || null;

    const updatePc = async (pc?: RTCPeerConnection | null) => {
      if (!pc) return;
      const transceivers = pc.getTransceivers();
      for (const t of transceivers) {
        const kind = t.receiver?.track?.kind || t.sender?.track?.kind;
        if (kind === 'video' && newVideoTrack) {
          try {
            if (t.direction === 'inactive' || t.direction === 'recvonly') {
              t.direction = 'sendonly';
            }
            await t.sender.replaceTrack(newVideoTrack);
            (t.sender as any).setStreams?.(mediaStream);
          } catch {}
        } else if (kind === 'audio' && newAudioTrack) {
          try {
            if (t.direction === 'inactive' || t.direction === 'recvonly') {
              t.direction = 'sendonly';
            }
            await t.sender.replaceTrack(newAudioTrack);
            (t.sender as any).setStreams?.(mediaStream);
          } catch {}
        }
      }
    };

    for (const entry of peerConnectionsRef.current.values()) {
      await updatePc(entry.pc);
    }
    for (const entry of peerJsCallsRef.current.values()) {
      await updatePc(entry.call?.peerConnection);
    }

    if (relayBroadcastIdRef.current) {
      startRelayRecorder(relayBroadcastIdRef.current, mediaStream);
    }
  };

  // Request & Setup Media Devices (resilient fallback if only cam or only mic is present)
  const startCamera = async (videoId?: string, audioId?: string): Promise<MediaStream | null> => {
    try {
      setMediaError(null);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (audioProcessorRef.current) {
        try { audioProcessorRef.current.disconnect(); } catch {}
        audioProcessorRef.current.onaudioprocess = null;
        audioProcessorRef.current = null;
      }
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close().catch(() => {});
      }

      if (!navigator.mediaDevices?.getUserMedia) {
        setMediaError('Tu navegador no soporta captura de cámara y micrófono en este contexto (se requiere HTTPS).');
        setIsMediaReady(false);
        return null;
      }

      let mediaStream: MediaStream | null = null;
      const primaryConstraints: MediaStreamConstraints = {
        video: videoId
          ? { deviceId: { exact: videoId }, width: { ideal: 1280 }, height: { ideal: 720 } }
          : { width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: audioId ? { deviceId: { exact: audioId } } : true,
      };

      try {
        mediaStream = await navigator.mediaDevices.getUserMedia(primaryConstraints);
      } catch (primaryErr: any) {
        if (primaryErr?.name === 'NotAllowedError' || primaryErr?.name === 'PermissionDeniedError') {
          throw primaryErr;
        }
        // Fallback: relax constraints or try video-only / audio-only
        try {
          mediaStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        } catch {
          try {
            mediaStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
          } catch {
            mediaStream = await navigator.mediaDevices.getUserMedia({ video: false, audio: true });
          }
        }
      }

      if (!mediaStream) return null;

      streamRef.current = mediaStream;

      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        videoRef.current.play().catch(() => {});
      }

      await syncTracksToActivePeers(mediaStream);

      const hasVideo = mediaStream.getVideoTracks().length > 0;
      const hasAudio = mediaStream.getAudioTracks().length > 0;
      setIsMediaReady(true);
      setCameraEnabled(hasVideo);
      setMicEnabled(hasAudio);
      setIsScreenSharing(false);

      const devices = await navigator.mediaDevices.enumerateDevices();
      setVideoDevices(devices.filter((d) => d.kind === 'videoinput'));
      setAudioDevices(devices.filter((d) => d.kind === 'audioinput'));

      // Setup audio analyzer for VU meter + on-demand universal WAV relay audio
      setupAudioCapture(mediaStream);

      return mediaStream;
    } catch (err: any) {
      console.warn('Could not access media devices:', err);
      setMediaError(
        'No se pudo acceder a la cámara o micrófono. Asegúrate de otorgar permisos al navegador o de tener un dispositivo conectado.'
      );
      setIsMediaReady(false);
      return null;
    }
  };

  const setupAudioCapture = (mediaStream: MediaStream) => {
    try {
      if (audioProcessorRef.current) {
        try { audioProcessorRef.current.disconnect(); } catch {}
        audioProcessorRef.current.onaudioprocess = null;
        audioProcessorRef.current = null;
      }
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close().catch(() => {});
      }
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
        animFrameRef.current = null;
      }

      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioContextClass && mediaStream.getAudioTracks().length > 0) {
        const audioCtx = new AudioContextClass();
        audioContextRef.current = audioCtx;
        if (audioCtx.state === 'suspended') {
          audioCtx.resume().catch(() => {});
        }
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 64;
        analyserRef.current = analyser;

        const source = audioCtx.createMediaStreamSource(mediaStream);
        source.connect(analyser);

        try {
          const processor = audioCtx.createScriptProcessor(4096, 1, 1);
          const silentGain = audioCtx.createGain();
          silentGain.gain.value = 0;
          const stride = Math.max(1, Math.round(audioCtx.sampleRate / 16000));
          const outRate = Math.round(audioCtx.sampleRate / stride);
          const targetSamples = Math.round(outRate * 0.42);
          let sampleQueue: number[] = [];

          processor.onaudioprocess = (ev) => {
            const targetId = relayBroadcastIdRef.current;
            if (!targetId || Date.now() > relayNeedsUniversalRef.current) {
              sampleQueue = [];
              return;
            }
            const track = streamRef.current?.getAudioTracks()[0];
            if (!track || !track.enabled) return;

            const input = ev.inputBuffer.getChannelData(0);
            for (let i = 0; i < input.length; i += stride) {
              const s = Math.max(-1, Math.min(1, input[i]));
              sampleQueue.push(s < 0 ? Math.round(s * 0x8000) : Math.round(s * 0x7fff));
            }
            if (sampleQueue.length >= targetSamples && !isPushingAudioRef.current) {
              const pcm = new Int16Array(sampleQueue.splice(0, targetSamples));
              const wavBuf = encodeWavMono16(pcm, outRate);
              isPushingAudioRef.current = true;
              pushRelayAudio(targetId, new Blob([wavBuf], { type: 'audio/wav' }), getSyncHostAuth()).finally(() => {
                isPushingAudioRef.current = false;
              });
            } else if (sampleQueue.length > targetSamples * 3) {
              sampleQueue.splice(0, sampleQueue.length - targetSamples);
            }
          };

          source.connect(processor);
          processor.connect(silentGain);
          silentGain.connect(audioCtx.destination);
          audioProcessorRef.current = processor;
        } catch {}

        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        const updateAudioLevel = () => {
          if (!analyserRef.current) return;
          analyserRef.current.getByteFrequencyData(dataArray);
          let sum = 0;
          for (let i = 0; i < dataArray.length; i++) {
            sum += dataArray[i];
          }
          const avg = sum / dataArray.length;
          setAudioLevel(Math.min(100, Math.round((avg / 128) * 100)));
          animFrameRef.current = requestAnimationFrame(updateAudioLevel);
        };
        updateAudioLevel();
      }
    } catch {}
  };

  // Switch to Screen Share
  const toggleScreenShare = async () => {
    if (isScreenSharing) {
      await startCamera(selectedVideoDevice, selectedAudioDevice);
      return;
    }

    try {
      if (!navigator.mediaDevices.getDisplayMedia) {
        toast({ title: 'Tu navegador no soporta compartir pantalla.' });
        return;
      }
      const displayStream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });

      if (streamRef.current) {
        streamRef.current.getVideoTracks().forEach((t) => t.stop());
      }

      const micAudioTrack = streamRef.current?.getAudioTracks()[0];
      const newStream = new MediaStream();
      displayStream.getVideoTracks().forEach((t) => newStream.addTrack(t));
      if (micAudioTrack) {
        newStream.addTrack(micAudioTrack);
      } else {
        displayStream.getAudioTracks().forEach((t) => newStream.addTrack(t));
      }

      streamRef.current = newStream;
      if (videoRef.current) {
        videoRef.current.srcObject = newStream;
        videoRef.current.play().catch(() => {});
      }
      setIsScreenSharing(true);
      setCameraEnabled(true);

      setupAudioCapture(newStream);
      await syncTracksToActivePeers(newStream);

      displayStream.getVideoTracks()[0].onended = () => {
        startCamera(selectedVideoDevice, selectedAudioDevice);
      };
    } catch {}
  };

  // Toggle Camera
  const toggleCamera = () => {
    if (!streamRef.current) return;
    const videoTrack = streamRef.current.getVideoTracks()[0];
    if (videoTrack) {
      videoTrack.enabled = !videoTrack.enabled;
      setCameraEnabled(videoTrack.enabled);
    }
  };

  // Toggle Microphone
  const toggleMic = () => {
    if (!streamRef.current) return;
    const audioTrack = streamRef.current.getAudioTracks()[0];
    if (audioTrack) {
      audioTrack.enabled = !audioTrack.enabled;
      setMicEnabled(audioTrack.enabled);
      if (!audioTrack.enabled) setAudioLevel(0);
    }
  };

  // Clean up media on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (audioProcessorRef.current) {
        try { audioProcessorRef.current.disconnect(); } catch {}
        audioProcessorRef.current.onaudioprocess = null;
        audioProcessorRef.current = null;
      }
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close().catch(() => {});
      }
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, []);

  // Broadcast timer
  useEffect(() => {
    let timer: NodeJS.Timeout | null = null;

    if (isBroadcasting) {
      timer = setInterval(() => {
        setBroadcastDuration((prev) => prev + 1);
      }, 1000);
    } else {
      setBroadcastDuration(0);
    }

    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isBroadcasting]);

  // Capture compact video frame to create a thumbnail
  const captureVideoSnapshot = (): string => {
    if (!videoRef.current || !videoRef.current.videoWidth) {
      return '/studio-streamflix-hero.jpg';
    }
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 320;
      canvas.height = 180;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        return canvas.toDataURL('image/jpeg', 0.65);
      }
    } catch {}
    return '/studio-streamflix-hero.jpg';
  };

  // Start Live Broadcast
  const handleStartBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();

    if (audioContextRef.current && audioContextRef.current.state === 'suspended') {
      audioContextRef.current.resume().catch(() => {});
    }

    // Ensure camera/mic is initialized BEFORE going live so remote viewers immediately get tracks
    if (!streamRef.current || streamRef.current.getTracks().length === 0) {
      const activeStream = await startCamera(selectedVideoDevice, selectedAudioDevice);
      if (!activeStream || activeStream.getTracks().length === 0) {
        toast({
          title: 'Cámara o micrófono requeridos',
          description: 'Autoriza el acceso a tu cámara/micrófono o usa Compartir Pantalla antes de salir al aire.',
        });
        return;
      }
    }

    const selectedEvent = selectedEventId
      ? adminEvents.find((ev) => ev.id === selectedEventId)
      : undefined;
    const effectiveAccessMode: 'public' | 'private_free' | 'paid' = selectedEvent
      ? selectedEvent.accessMode
      : broadcastAccessMode;

    if (effectiveAccessMode === 'paid' && !selectedEvent) {
      toast({
        title: 'Selecciona un Evento Pago',
        description: 'Crea primero el evento con fecha e importe desde el Panel Admin -> Eventos y Pagos.',
      });
      return;
    }

    const finalStreamer =
      selectedEvent?.streamer || formData.streamer.trim() || user?.displayName || 'Mi Canal en Vivo';
    const finalTitle =
      selectedEvent?.title || formData.title.trim() || 'Transmisión en Vivo desde el Estudio';

    const snapshot = captureVideoSnapshot();
    const effectiveThumb = selectedEvent?.thumbnailUrl || snapshot;
    setCapturedThumbnail(effectiveThumb);

    const requestedBroadcastId = selectedEvent
      ? selectedEvent.id
      : effectiveAccessMode === 'public'
        ? 'studio_streamflix_live'
        : undefined;

    const cleanId = (requestedBroadcastId || `priv_${Date.now()}`).replace(/[^a-zA-Z0-9_-]/g, '_');
    const sessionNonce = Math.random().toString(36).slice(2, 8);
    const sessionPeerId = `sf_host_${cleanId}_${sessionNonce}`;
    const roomPeerId = effectiveAccessMode === 'public' ? `sf_room_${cleanId}` : undefined;

    hostPeerIdRef.current = sessionPeerId;
    roomPeerIdRef.current = roomPeerId;
    accessModeRef.current = effectiveAccessMode;

    const currentOrigin = typeof window !== 'undefined' ? window.location.origin : '';
    const hostAuth = await buildStudioHostAuth();

    // 1. Register on local server (& global cloud discovery only if public)
    const serverBroadcast = await startStudioBroadcast(
      {
        id: requestedBroadcastId,
        title: finalTitle,
        streamer: finalStreamer,
        category: selectedEvent?.category || formData.category,
        description:
          selectedEvent?.description ||
          formData.description.trim() ||
          'Transmisión en vivo desde el Estudio StreamFLIX',
        thumbnailUrl: effectiveThumb,
        hostOrigin: currentOrigin,
        hostPeerId: sessionPeerId,
        roomPeerId,
        accessMode: effectiveAccessMode,
      },
      hostAuth
    );

    if (!serverBroadcast) {
      toast({
        variant: 'destructive',
        title: 'No se pudo iniciar la señal',
        description:
          effectiveAccessMode !== 'public' && !isAdminUser
            ? 'Inicia sesión como administrador para transmitir eventos.'
            : 'Verifica la conexión con el servidor e intenta nuevamente.',
      });
      return;
    }

    hostSecretRef.current = serverBroadcast.hostControlSecret;
    const docId = serverBroadcast.id;
    if (serverBroadcast.initialPassCode) {
      setPrivateSharePass(serverBroadcast.initialPassCode);
    } else if (effectiveAccessMode === 'public') {
      setPrivateSharePass('');
    }

    // Save locally & Firestore ONLY for PUBLIC broadcasts (never expose private/paid streams)
    if (effectiveAccessMode === 'public') {
      const localBroadcastData = {
        id: docId,
        title: finalTitle,
        streamer: finalStreamer,
        category: formData.category,
        description: formData.description.trim() || 'Transmisión en vivo desde el Estudio StreamFLIX',
        viewerCount: 1,
        thumbnailUrl: effectiveThumb,
        platform: 'WebRTC',
        isWebRTC: true,
        broadcastType: 'studio_webrtc',
        status: 'published',
        situation: 'live',
        isLive: true,
        accessMode: 'public',
        hostOrigin: currentOrigin,
        hostPeerId: sessionPeerId,
        roomPeerId,
        lastHeartbeat: Date.now(),
      };
      try {
        localStorage.setItem('streamflix_active_studio_broadcast', JSON.stringify(localBroadcastData));
      } catch {}

      try {
        if (firestore) {
          await setDoc(
            doc(firestore, 'streams', docId),
            {
              id: docId,
              title: finalTitle,
              streamer: finalStreamer,
              category: formData.category,
              description: formData.description.trim() || 'Transmisión en vivo desde el Estudio StreamFLIX',
              viewerCount: 1,
              tags: ['En Vivo', 'Estudio', 'WebRTC', formData.category],
              thumbnailUrl: effectiveThumb,
              platform: 'WebRTC',
              isWebRTC: true,
              broadcastType: 'studio_webrtc',
              status: 'published',
              situation: 'live',
              hostOrigin: currentOrigin,
              hostPeerId: sessionPeerId,
              roomPeerId,
              lastHeartbeat: Date.now(),
              startedAt: serverTimestamp(),
              ownerId: user?.uid || 'studio-host',
              featured: true,
            },
            { merge: true }
          ).catch((err) => {
            console.warn('Firestore studio sync skipped/failed:', err?.message || err);
          });
        }
      } catch {}
    } else {
      try {
        localStorage.removeItem('streamflix_active_studio_broadcast');
      } catch {}
    }

    setBroadcastId(docId);
    setLiveViewers(1);
    setIsBroadcasting(true);
    toast({
      title:
        effectiveAccessMode === 'public'
          ? '🔴 ¡Estás Al Aire en StreamFLIX!'
          : effectiveAccessMode === 'paid'
            ? '🎟️ ¡Evento Pago en Vivo!'
            : '🔒 ¡Transmisión Privada en Vivo!',
      description:
        effectiveAccessMode === 'public'
          ? 'Tu señal WebRTC en vivo ya está lista en la cartelera principal.'
          : 'La señal quedó protegida: solo ingresan espectadores autorizados.',
    });
  };

  // Heartbeat continuo para mantener la señal activa en el servidor y nube
  useEffect(() => {
    if (!isBroadcasting || !broadcastId) return;
    const interval = setInterval(async () => {
      const hb = await sendStudioHeartbeat(
        broadcastId,
        {
          title: formData.title.trim() || 'Transmisión en Vivo desde el Estudio',
          streamer: formData.streamer.trim() || user?.displayName || 'Estudio StreamFLIX',
          category: formData.category,
          thumbnailUrl: capturedThumbnail || '/studio-streamflix-hero.jpg',
          hostPeerId: hostPeerIdRef.current,
          roomPeerId: roomPeerIdRef.current,
        },
        getSyncHostAuth()
      );
      if (hb.needsUniversalFallback) {
        const wasActive = Date.now() < relayNeedsUniversalRef.current;
        relayNeedsUniversalRef.current = Date.now() + 20000;
        if (!wasActive) {
          captureAndPushSnapshot(broadcastId);
        }
      }
      const activePeers = peerConnectionsRef.current.size + peerJsCallsRef.current.size;
      const totalViewers = Math.max(1, activePeers, hb.viewersCount);
      setLiveViewers(totalViewers);
      if (accessModeRef.current === 'public') {
        try {
          const item = localStorage.getItem('streamflix_active_studio_broadcast');
          if (item) {
            const parsed = JSON.parse(item);
            parsed.lastHeartbeat = Date.now();
            parsed.viewerCount = totalViewers;
            if (hostPeerIdRef.current) parsed.hostPeerId = hostPeerIdRef.current;
            if (roomPeerIdRef.current) parsed.roomPeerId = roomPeerIdRef.current;
            localStorage.setItem('streamflix_active_studio_broadcast', JSON.stringify(parsed));
          }
        } catch {}
      }
    }, 3000);
    return () => clearInterval(interval);
  }, [isBroadcasting, broadcastId]);

  // Dual-Engine WebRTC Host Signaling: PeerJS Cloud (cross-PC / cross-URL) + Direct HTTP/BroadcastChannel
  useEffect(() => {
    if (!isBroadcasting || !broadcastId) return;

    let isCancelled = false;
    let bc: BroadcastChannel | null = null;
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      try {
        bc = new BroadcastChannel(`streamflix_studio_${broadcastId}`);
      } catch {}
    }

    // --- ENGINE 1: PEERJS CLOUD HOST (works across PCs/origins; verifies passes for private/paid events) ---
    const verifyPrivatePeerAccess = async (msg: any): Promise<boolean> => {
      if (accessModeRef.current === 'public') return true;
      try {
        const qs = new URLSearchParams({
          eventId: broadcastId,
          viewerId: typeof msg?.viewerId === 'string' ? msg.viewerId : '',
        });
        if (typeof msg?.accessPass === 'string' && msg.accessPass.trim()) {
          qs.set('pass', msg.accessPass.trim().toUpperCase());
        }
        const headers: Record<string, string> = {};
        if (typeof msg?.idToken === 'string' && msg.idToken.trim()) {
          headers['Authorization'] = `Bearer ${msg.idToken.trim()}`;
        }
        const res = await fetch(`/api/events/access-status?${qs.toString()}`, {
          cache: 'no-store',
          headers,
        });
        if (!res.ok) return false;
        const data = await res.json();
        return Boolean(data && !data.locked);
      } catch {
        return false;
      }
    };

    const attachPeerHandlers = (peer: Peer) => {
      peer.on('connection', (conn) => {
        if (isCancelled) {
          conn.close();
          return;
        }

        const serveViewer = () => {
          if (isCancelled || !streamRef.current) return;
          const existing = peerJsCallsRef.current.get(conn.peer);
          if (existing) {
            if (Date.now() - existing.createdAt < 4000) {
              // Call already dialing/establishing for this peer; avoid tearing it down mid-ICE
              return;
            }
            try { existing.call.close(); } catch {}
            peerJsCallsRef.current.delete(conn.peer);
          }

          try {
            const call = peer.call(conn.peer, streamRef.current);
            if (!call) return;

            peerJsCallsRef.current.set(conn.peer, { call, conn, createdAt: Date.now() });
            updateLiveViewerCount();

            const cleanupCall = () => {
              const cur = peerJsCallsRef.current.get(conn.peer);
              if (cur && cur.call === call) {
                peerJsCallsRef.current.delete(conn.peer);
                updateLiveViewerCount();
              }
            };

            call.on('close', cleanupCall);
            call.on('error', cleanupCall);

            // Monitor underlying RTCPeerConnection state
            const checkPcTimer = setInterval(() => {
              if (isCancelled || peerJsCallsRef.current.get(conn.peer)?.call !== call) {
                clearInterval(checkPcTimer);
                return;
              }
              const ice = call.peerConnection?.iceConnectionState;
              if (ice === 'failed' || ice === 'closed') {
                clearInterval(checkPcTimer);
                cleanupCall();
              }
            }, 3000);
          } catch (err) {
            console.warn('PeerJS call to viewer failed:', err);
          }
        };

        conn.on('data', async (msg: any) => {
          if (isCancelled) return;
          if (msg && msg.type === 'watch_request') {
            if (accessModeRef.current === 'public') {
              serveViewer();
            } else {
              const ok = await verifyPrivatePeerAccess(msg);
              if (ok && !isCancelled) {
                serveViewer();
              } else {
                try { conn.close(); } catch {}
              }
            }
          }
        });

        conn.on('open', () => {
          try {
            conn.send({
              type: 'broadcast_meta',
              broadcastId,
              title: formData.title,
              streamer: formData.streamer,
              hostPeerId: hostPeerIdRef.current,
            });
          } catch {}
        });

        conn.on('close', () => {
          const cur = peerJsCallsRef.current.get(conn.peer);
          if (cur) {
            try { cur.call.close(); } catch {}
            peerJsCallsRef.current.delete(conn.peer);
            updateLiveViewerCount();
          }
        });
      });

      peer.on('call', (incomingCall) => {
        if (isCancelled || accessModeRef.current !== 'public' || !streamRef.current) {
          incomingCall.close();
          return;
        }
        try {
          incomingCall.answer(streamRef.current);
          peerJsCallsRef.current.set(incomingCall.peer, { call: incomingCall, createdAt: Date.now() });
          updateLiveViewerCount();
          incomingCall.on('close', () => {
            if (peerJsCallsRef.current.get(incomingCall.peer)?.call === incomingCall) {
              peerJsCallsRef.current.delete(incomingCall.peer);
              updateLiveViewerCount();
            }
          });
          incomingCall.on('error', () => {
            if (peerJsCallsRef.current.get(incomingCall.peer)?.call === incomingCall) {
              peerJsCallsRef.current.delete(incomingCall.peer);
              updateLiveViewerCount();
            }
          });
        } catch {}
      });
    };

    const callViewerViaPeer = (viewerPeerId: string) => {
      if (!viewerPeerId || !streamRef.current || !sessionPeerRef.current?.open) {
        if (viewerPeerId) pendingPeerCallsRef.current.add(viewerPeerId);
        return;
      }
      const existing = peerJsCallsRef.current.get(viewerPeerId);
      if (existing) return;
      pendingPeerCallsRef.current.delete(viewerPeerId);
      try {
        const call = sessionPeerRef.current.call(viewerPeerId, streamRef.current);
        if (call) {
          peerJsCallsRef.current.set(viewerPeerId, { call, createdAt: Date.now() });
          updateLiveViewerCount();
          call.on('close', () => {
            if (peerJsCallsRef.current.get(viewerPeerId)?.call === call) {
              peerJsCallsRef.current.delete(viewerPeerId);
              updateLiveViewerCount();
            }
          });
          call.on('error', () => {
            if (peerJsCallsRef.current.get(viewerPeerId)?.call === call) {
              peerJsCallsRef.current.delete(viewerPeerId);
              updateLiveViewerCount();
            }
          });
        }
      } catch {}
    };

    const initSessionPeer = () => {
      const targetId = hostPeerIdRef.current || `sf_host_${broadcastId}_${Date.now()}`;
      hostPeerIdRef.current = targetId;
      try {
        const peer = new Peer(targetId, { config: RTC_CONFIG, debug: 0 });
        sessionPeerRef.current = peer;
        attachPeerHandlers(peer);
        peer.on('open', () => {
          if (isCancelled) return;
          const pending = Array.from(pendingPeerCallsRef.current);
          for (const vpId of pending) {
            callViewerViaPeer(vpId);
          }
        });
        peer.on('error', (err: any) => {
          if (isCancelled) return;
          if (err?.type === 'disconnected' || err?.type === 'network') {
            try { peer.reconnect(); } catch {}
          }
        });
      } catch {}
    };

    const tryClaimRoomPeer = () => {
      if (isCancelled || roomPeerRef.current) return;
      const roomId = roomPeerIdRef.current || `sf_room_${broadcastId.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
      roomPeerIdRef.current = roomId;
      try {
        const peer = new Peer(roomId, { config: RTC_CONFIG, debug: 0 });
        attachPeerHandlers(peer);
        peer.on('open', () => {
          if (isCancelled) {
            try { peer.destroy(); } catch {}
            return;
          }
          roomPeerRef.current = peer;
        });
        peer.on('error', () => {
          // If room alias is temporarily held by a recently closed tab, destroy quietly and retry later
          try { peer.destroy(); } catch {}
          if (roomPeerRef.current === peer) {
            roomPeerRef.current = null;
          }
        });
      } catch {}
    };

    initSessionPeer();
    if (accessModeRef.current === 'public') {
      tryClaimRoomPeer();
    }
    const roomRetryInterval = setInterval(() => {
      if (!isCancelled && accessModeRef.current === 'public' && !roomPeerRef.current) {
        tryClaimRoomPeer();
      }
    }, 3500);

    // --- ENGINE 2: DIRECT WEBRTC + SAME-ORIGIN HTTP / BROADCASTCHANNEL ---
    const handleNewViewerOffer = async (viewerId: string, offer: RTCSessionDescriptionInit) => {
      if (peerConnectionsRef.current.has(viewerId) || processingViewersRef.current.has(viewerId)) return;
      processingViewersRef.current.add(viewerId);

      try {
        const pc = new RTCPeerConnection(RTC_CONFIG);

        const pendingViewerCandidates: any[] = [];
        const addedViewerCandidates = new Set<string>();
        const queuedHostCandidates: RTCIceCandidateInit[] = [];
        let answerSent = false;

        const drainViewerCandidates = async () => {
          while (pendingViewerCandidates.length > 0) {
            const cand = pendingViewerCandidates.shift();
            if (cand) {
              const key = JSON.stringify(cand);
              if (!addedViewerCandidates.has(key)) {
                addedViewerCandidates.add(key);
                try {
                  await pc.addIceCandidate(new RTCIceCandidate(cand));
                } catch {}
              }
            }
          }
        };

        pc.onicecandidate = (event) => {
          if (event.candidate) {
            const candJson = event.candidate.toJSON();
            try {
              bc?.postMessage({
                type: 'host_candidate',
                viewerId,
                candidate: candJson,
              });
            } catch {}
            if (answerSent) {
              sendCandidate(broadcastId, viewerId, 'host', candJson, undefined, getSyncHostAuth());
            } else {
              queuedHostCandidates.push(candJson);
            }
          }
        };

        pc.onconnectionstatechange = () => {
          const state = pc.connectionState;
          if (state === 'disconnected' || state === 'failed' || state === 'closed') {
            const entry = peerConnectionsRef.current.get(viewerId);
            if (entry?.candInterval) clearInterval(entry.candInterval);
            pc.close();
            peerConnectionsRef.current.delete(viewerId);
            processingViewersRef.current.delete(viewerId);
            updateLiveViewerCount();
          } else if (state === 'connected') {
            updateLiveViewerCount();
          }
        };

        await pc.setRemoteDescription(new RTCSessionDescription(offer));
        await drainViewerCandidates();

        if (streamRef.current) {
          const videoTrack = streamRef.current.getVideoTracks()[0];
          const audioTrack = streamRef.current.getAudioTracks()[0];
          const transceivers = pc.getTransceivers();

          if (transceivers.length > 0) {
            for (const t of transceivers) {
              const kind = t.receiver.track.kind;
              if (kind === 'video' && videoTrack) {
                t.direction = 'sendonly';
                await t.sender.replaceTrack(videoTrack);
                (t.sender as any).setStreams?.(streamRef.current);
              } else if (kind === 'audio' && audioTrack) {
                t.direction = 'sendonly';
                await t.sender.replaceTrack(audioTrack);
                (t.sender as any).setStreams?.(streamRef.current);
              }
            }
          } else {
            streamRef.current.getTracks().forEach((track) => {
              pc.addTrack(track, streamRef.current!);
            });
          }
        }

        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);

        const answerPayload = {
          type: answer.type,
          sdp: answer.sdp,
        };
        try {
          bc?.postMessage({
            type: 'host_answer',
            viewerId,
            answer: answerPayload,
          });
        } catch {}

        const initialHostCands = queuedHostCandidates.splice(0, queuedHostCandidates.length);
        answerSent = true;
        await sendHostAnswer(broadcastId, viewerId, answerPayload, initialHostCands, getSyncHostAuth());

        // Flush any candidates generated during sendHostAnswer await
        while (queuedHostCandidates.length > 0) {
          const c = queuedHostCandidates.shift();
          if (c) sendCandidate(broadcastId, viewerId, 'host', c, undefined, getSyncHostAuth());
        }

        const candInterval = setInterval(async () => {
          if (isCancelled || pc.connectionState === 'closed') return;
          const viewerCands = await getCandidates(broadcastId, viewerId, 'host', undefined, getSyncHostAuth());
          for (const cand of viewerCands) {
            const key = JSON.stringify(cand);
            if (addedViewerCandidates.has(key)) continue;
            if (pc.remoteDescription) {
              addedViewerCandidates.add(key);
              try {
                await pc.addIceCandidate(new RTCIceCandidate(cand));
              } catch {}
            } else {
              pendingViewerCandidates.push(cand);
            }
          }
        }, 350);

        peerConnectionsRef.current.set(viewerId, {
          pc,
          candInterval,
          addCandidateDirect: async (cand: any) => {
            const key = JSON.stringify(cand);
            if (addedViewerCandidates.has(key)) return;
            if (pc.remoteDescription) {
              addedViewerCandidates.add(key);
              try {
                await pc.addIceCandidate(new RTCIceCandidate(cand));
              } catch {}
            } else {
              pendingViewerCandidates.push(cand);
            }
          },
        });

        updateLiveViewerCount();
      } catch (err) {
        console.warn('Error conectando WebRTC directo para espectador:', viewerId, err);
        processingViewersRef.current.delete(viewerId);
      }
    };

    if (bc) {
      bc.onmessage = (event) => {
        if (isCancelled || !event.data) return;
        const { type, viewerId, offer, candidate } = event.data;
        if (type === 'viewer_offer' && viewerId && offer) {
          handleNewViewerOffer(viewerId, offer);
        } else if (type === 'viewer_candidate' && viewerId && candidate) {
          const entry = peerConnectionsRef.current.get(viewerId);
          entry?.addCandidateDirect?.(candidate);
        }
      };
    }

    const pollInterval = setInterval(async () => {
      if (isCancelled) return;
      const offers = await pollBroadcasterOffers(broadcastId, getSyncHostAuth());
      for (const { viewerId, viewerPeerId, offer } of offers) {
        handleNewViewerOffer(viewerId, offer);
        if (viewerPeerId) {
          callViewerViaPeer(viewerPeerId);
        }
      }
    }, 450);

    // --- ENGINE 3: HTTPS LIVE MEDIA RELAY (Works across 4G/5G phones & firewalled PCs) ---
    relayBroadcastIdRef.current = broadcastId;
    if (streamRef.current) {
      startRelayRecorder(broadcastId, streamRef.current);
    }

    const frameInterval = setInterval(() => {
      if (isCancelled) return;
      if (Date.now() > relayNeedsUniversalRef.current) return;
      captureAndPushSnapshot(broadcastId);
    }, 220);

    const handleBeforeUnload = () => {
      stopRelayRecorder();
      try {
        sessionPeerRef.current?.destroy();
        roomPeerRef.current?.destroy();
      } catch {}
      try {
        if (navigator.sendBeacon) {
          const blob = new Blob(
            [JSON.stringify({ broadcastId, hostControlSecret: hostSecretRef.current })],
            { type: 'application/json' }
          );
          navigator.sendBeacon('/api/studio/stop', blob);
        }
      } catch {}
    };
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      isCancelled = true;
      relayBroadcastIdRef.current = null;
      stopRelayRecorder();
      clearInterval(frameInterval);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      clearInterval(pollInterval);
      clearInterval(roomRetryInterval);
      if (bc) {
        try { bc.close(); } catch {}
      }
      peerConnectionsRef.current.forEach((entry) => {
        if (entry.candInterval) clearInterval(entry.candInterval);
        entry.pc?.close?.();
      });
      peerConnectionsRef.current.clear();
      processingViewersRef.current.clear();

      peerJsCallsRef.current.forEach(({ call, conn }) => {
        try { call.close(); } catch {}
        try { conn?.close(); } catch {}
      });
      peerJsCallsRef.current.clear();

      try { sessionPeerRef.current?.destroy(); } catch {}
      sessionPeerRef.current = null;
      try { roomPeerRef.current?.destroy(); } catch {}
      roomPeerRef.current = null;
    };
  }, [isBroadcasting, broadcastId]);

  // End Live Broadcast
  const handleStopBroadcast = async () => {
    relayBroadcastIdRef.current = null;
    stopRelayRecorder();

    peerConnectionsRef.current.forEach((entry) => {
      if (entry.candInterval) clearInterval(entry.candInterval);
      entry.pc.close();
    });
    peerConnectionsRef.current.clear();

    peerJsCallsRef.current.forEach(({ call, conn }) => {
      try { call.close(); } catch {}
      try { conn?.close(); } catch {}
    });
    peerJsCallsRef.current.clear();

    try { sessionPeerRef.current?.destroy(); } catch {}
    sessionPeerRef.current = null;
    try { roomPeerRef.current?.destroy(); } catch {}
    roomPeerRef.current = null;

    if (broadcastId) {
      try {
        localStorage.removeItem('streamflix_active_studio_broadcast');
      } catch {}
      const hostAuth = await buildStudioHostAuth();
      await stopStudioBroadcast(broadcastId, hostAuth);
      if (firestore && accessModeRef.current === 'public') {
        try {
          await updateDoc(doc(firestore, 'streams', broadcastId), {
            situation: 'offline',
            lastOnlineAt: serverTimestamp(),
          }).catch(() => {});
        } catch {}
      }
    }

    hostSecretRef.current = undefined;
    setIsBroadcasting(false);
    toast({
      title: 'Transmisión Finalizada',
      description: `Transmitiste durante ${formatTime(broadcastDuration)} minutos.`,
    });
  };

  const handleGeneratePrivatePass = async () => {
    if (!broadcastId || !user || !isAdminUser) return;
    setGeneratingPass(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch(`/api/admin/events/${encodeURIComponent(broadcastId)}/passes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ quantity: 1, guestName: 'Invitación desde Estudio' }),
      });
      if (res.ok) {
        const data = await res.json();
        const code = data?.passes?.[0]?.code;
        if (code) {
          setPrivateSharePass(code);
          const url = `${window.location.origin}/stream/${broadcastId}?pass=${encodeURIComponent(code)}`;
          try {
            await navigator.clipboard.writeText(url);
            toast({ title: `Código ${code} generado y copiado`, description: 'Listo para enviar a tu invitado.' });
          } catch {
            toast({ title: `Código ${code} generado` });
          }
        }
      }
    } catch {
      toast({ variant: 'destructive', title: 'No se pudo generar el código' });
    } finally {
      setGeneratingPass(false);
    }
  };

  // Format Duration seconds to HH:MM:SS
  const formatTime = (totalSeconds: number) => {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    if (hours > 0) {
      return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    }
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  };

  // Handle external channel submit
  const handleExternalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (firestore) {
        await addDoc(collection(firestore, 'streams'), {
          title: formData.title,
          streamer: formData.streamer,
          category: formData.category,
          platform: formData.platform,
          streamUrl: formData.channelOrVideoId,
          liveVideoId: formData.channelOrVideoId.includes('v=')
            ? formData.channelOrVideoId.split('v=')[1]?.substring(0, 11)
            : formData.channelOrVideoId,
          description: formData.description,
          thumbnailUrl: '/studio-streamflix-hero.jpg',
          status: 'published',
          viewerCount: 25,
          tags: [formData.category, formData.platform],
          startedAt: serverTimestamp(),
          ownerId: user?.uid || 'guest-streamer',
        });
      }
    } catch {}
    setExternalSubmitted(true);
    toast({ title: '¡Canal enlazado con éxito en StreamFLIX!' });
  };

  // Handle Send Chat
  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChatMessage.trim()) return;
    setChatMessages((prev) => [
      ...prev,
      {
        user: formData.streamer || user?.displayName || 'Tú (Host)',
        text: newChatMessage.trim(),
        time: 'Ahora',
      },
    ]);
    setNewChatMessage('');
  };

  return (
    <div className="min-h-screen bg-black text-white selection:bg-primary selection:text-white">
      <AppHeader />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-28 pb-20">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-widest text-zinc-400 hover:text-white mb-6 group transition-colors"
        >
          <ArrowLeft className="h-4 w-4 group-hover:-translate-x-1 transition-transform" /> Volver a StreamFLIX
        </Link>

        {/* HEADER DEL ESTUDIO */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-8 border-b border-white/10 mb-8">
          <div className="flex items-center gap-4">
            <div className="p-3.5 rounded-2xl bg-primary/20 border border-primary/40 text-primary shadow-[0_0_25px_rgba(255,0,0,0.3)]">
              <Radio className={`h-8 w-8 ${isBroadcasting ? 'animate-pulse text-red-500' : ''}`} />
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl sm:text-3xl font-black uppercase italic tracking-tight">
                  Estudio de Transmisión
                </h1>
                {isBroadcasting && (
                  <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-600/90 text-white font-black text-[10px] uppercase tracking-widest animate-pulse shadow-[0_0_15px_rgba(255,0,0,0.5)]">
                    <span className="w-2 h-2 rounded-full bg-white" /> EN VIVO
                  </span>
                )}
              </div>
              <p className="text-zinc-400 text-xs font-bold uppercase tracking-wider mt-1">
                Transmite en directo con tu cámara y micrófono o enlaza tus canales de YouTube/Twitch
              </p>
            </div>
          </div>

          {/* TAB SWITCHER */}
          <div className="flex bg-zinc-900/90 p-1.5 rounded-2xl border border-white/10 self-start md:self-auto">
            <button
              onClick={() => setActiveTab('studio')}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all duration-300 ${
                activeTab === 'studio'
                  ? 'bg-primary text-white shadow-[0_0_20px_rgba(255,0,0,0.4)]'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Video className="w-4 h-4" /> Cámara y Micrófono
            </button>
            <button
              onClick={() => setActiveTab('external')}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all duration-300 ${
                activeTab === 'external'
                  ? 'bg-primary text-white shadow-[0_0_20px_rgba(255,0,0,0.4)]'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Share2 className="w-4 h-4" /> Enlazar YouTube / Twitch
            </button>
          </div>
        </div>

        {/* ALERTA DE TRANSMISIÓN ACTIVA PARA USUARIOS CONECTADOS DESDE OTRA PC */}
        {activeOtherBroadcast && !isBroadcasting && (
          <div className="mb-8 p-6 rounded-3xl bg-gradient-to-r from-red-950/80 via-zinc-950 to-zinc-900 border-2 border-red-600/50 shadow-[0_0_30px_rgba(255,0,0,0.3)] animate-in fade-in slide-in-from-top-4 duration-500">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-red-500 font-black text-xs uppercase tracking-widest">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-600 animate-ping" />
                  <span>¡Hay una transmisión activa en vivo en este momento!</span>
                </div>
                <h3 className="text-xl font-black text-white italic tracking-tight uppercase">
                  {activeOtherBroadcast.title}
                </h3>
                <p className="text-xs text-zinc-400">
                  Emitido por <span className="text-white font-bold">{activeOtherBroadcast.streamer}</span> ({activeOtherBroadcast.category})
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href={`/stream/${activeOtherBroadcast.id}`}
                  className="h-12 px-6 bg-red-600 hover:bg-red-700 text-white font-black uppercase text-xs tracking-wider rounded-xl shadow-lg flex items-center gap-2 transition-all transform hover:scale-105 active:scale-95"
                >
                  <Radio className="w-4 h-4 animate-pulse" /> SINTONIZAR / VER TRANSMISIÓN
                </Link>
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-white/10 text-[11px] text-zinc-400 flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-primary shrink-0" />
              <span>
                <strong>¿Te conectaste desde otra PC para ver?</strong> Haz clic en el botón rojo de arriba para ingresar como espectador. El panel de abajo es únicamente para conductores que quieran transmitir con su propia cámara.
              </span>
            </div>
          </div>
        )}

        {/* TAB 1: ESTUDIO EN VIVO CON CÁMARA Y MICRÓFONO */}
        {activeTab === 'studio' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            {/* LADO IZQUIERDO: PANTALLA DE VÍDEO Y CONTROLES */}
            <div className="lg:col-span-7 xl:col-span-8 space-y-6">
              
              {/* MONITOR DE VIDEO */}
              <div className="relative aspect-video w-full rounded-3xl overflow-hidden bg-zinc-950 border border-white/10 shadow-2xl group flex items-center justify-center">
                
                {/* Video Feed */}
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted // Always mute local preview to prevent audio screech
                  className={`w-full h-full object-cover transition-opacity duration-300 ${
                    isMediaReady && cameraEnabled ? 'opacity-100' : 'opacity-0 absolute'
                  }`}
                />

                {/* Camera Off / Waiting State */}
                {(!isMediaReady || !cameraEnabled) && (
                  <div className="flex flex-col items-center justify-center text-center p-8 z-10 space-y-4">
                    <div className="w-20 h-20 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-zinc-400 shadow-inner">
                      {isMediaReady ? (
                        <VideoOff className="w-9 h-9 text-zinc-500" />
                      ) : (
                        <Camera className="w-9 h-9 text-primary animate-pulse" />
                      )}
                    </div>
                    <div>
                      <h3 className="text-lg font-black uppercase italic text-white tracking-wide">
                        {isMediaReady ? 'Cámara Desactivada' : 'Estudio de Transmisión Preparado'}
                      </h3>
                      <p className="text-zinc-400 text-xs max-w-sm mt-1">
                        {isMediaReady
                          ? 'Tu cámara está silenciada. Pulsa el botón de cámara para activarla.'
                          : 'Haz clic abajo en "Habilitar Cámara y Micrófono" para encender la vista previa.'}
                      </p>
                    </div>

                    {!isMediaReady && (
                      <button
                        onClick={() => startCamera(selectedVideoDevice, selectedAudioDevice)}
                        className="px-6 py-3 rounded-full bg-primary hover:bg-primary/90 text-white font-black text-xs uppercase tracking-widest transition-all shadow-[0_0_25px_rgba(255,0,0,0.4)] cursor-pointer active:scale-95 flex items-center gap-2"
                      >
                        <Video className="w-4 h-4" /> Habilitar Cámara y Micrófono
                      </button>
                    )}
                  </div>
                )}

                {/* OVERLAY HUD EN VIVO / VISTA PREVIA */}
                <div className="absolute top-4 left-4 right-4 flex items-center justify-between z-20 pointer-events-none">
                  {isBroadcasting ? (
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-600 text-white font-black text-[10px] uppercase tracking-widest shadow-[0_0_15px_rgba(255,0,0,0.6)] animate-pulse">
                        <span className="w-2 h-2 rounded-full bg-white" /> AL AIRE
                      </div>
                      <div className="px-3 py-1 rounded-full bg-black/70 backdrop-blur-md border border-white/10 text-white font-mono text-[11px] font-bold">
                        {formatTime(broadcastDuration)}
                      </div>
                    </div>
                  ) : (
                    <div className="px-3 py-1 rounded-full bg-black/70 backdrop-blur-md border border-white/10 text-zinc-300 font-bold text-[10px] uppercase tracking-wider flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-amber-400" /> Vista Previa del Estudio
                    </div>
                  )}

                  {/* Info resolución y espectadores */}
                  <div className="flex items-center gap-2">
                    {isBroadcasting && (
                      <div className="px-3 py-1 rounded-full bg-black/70 backdrop-blur-md border border-white/10 text-white text-[10px] font-black uppercase flex items-center gap-1.5">
                        <Users className="w-3 h-3 text-primary" /> {liveViewers} Viendo
                      </div>
                    )}
                    <div className="px-2.5 py-1 rounded-full bg-black/70 backdrop-blur-md border border-white/10 text-zinc-400 text-[10px] font-mono">
                      1080p 60fps
                    </div>
                  </div>
                </div>

                {/* MEDIDOR DE AUDIO VU METER EN VIVO (Bottom HUD) */}
                <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between z-20 pointer-events-none">
                  <div className="flex items-center gap-3 bg-black/75 backdrop-blur-md border border-white/10 px-3.5 py-2 rounded-xl">
                    <div className="flex items-center gap-1">
                      {micEnabled ? (
                        <Mic className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <MicOff className="w-3.5 h-3.5 text-red-500" />
                      )}
                      <span className="text-[10px] font-black uppercase text-zinc-400">MIC:</span>
                    </div>

                    {/* Barras de volumen activas */}
                    <div className="flex items-center gap-1 w-24 sm:w-32 h-3 bg-white/10 rounded-full px-1 overflow-hidden">
                      <div
                        className={`h-1.5 rounded-full transition-all duration-75 ${
                          audioLevel > 70
                            ? 'bg-red-500'
                            : audioLevel > 35
                            ? 'bg-amber-400'
                            : 'bg-emerald-400'
                        }`}
                        style={{ width: micEnabled ? `${Math.max(4, audioLevel)}%` : '0%' }}
                      />
                    </div>
                  </div>

                  {isScreenSharing && (
                    <div className="bg-sky-500/20 border border-sky-400/40 text-sky-400 text-[10px] font-black uppercase px-3 py-1.5 rounded-xl backdrop-blur-md flex items-center gap-1.5">
                      <Monitor className="w-3 h-3" /> Transmitiendo Pantalla
                    </div>
                  )}
                </div>
              </div>

              {/* BARRA DE CONTROLES RÁPIDOS */}
              <div className="bg-zinc-950 border border-white/10 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4 shadow-xl">
                <div className="flex items-center gap-3">
                  {/* Toggle Micrófono */}
                  <button
                    onClick={toggleMic}
                    disabled={!isMediaReady}
                    className={`h-12 w-12 rounded-xl border flex items-center justify-center transition-all cursor-pointer ${
                      micEnabled
                        ? 'bg-white/10 border-white/20 text-white hover:bg-white/20 hover:border-white/40'
                        : 'bg-red-600/20 border-red-500/50 text-red-500 hover:bg-red-600/30'
                    }`}
                    title={micEnabled ? 'Silenciar Micrófono' : 'Activar Micrófono'}
                  >
                    {micEnabled ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
                  </button>

                  {/* Toggle Cámara */}
                  <button
                    onClick={toggleCamera}
                    disabled={!isMediaReady}
                    className={`h-12 w-12 rounded-xl border flex items-center justify-center transition-all cursor-pointer ${
                      cameraEnabled
                        ? 'bg-white/10 border-white/20 text-white hover:bg-white/20 hover:border-white/40'
                        : 'bg-red-600/20 border-red-500/50 text-red-500 hover:bg-red-600/30'
                    }`}
                    title={cameraEnabled ? 'Apagar Cámara' : 'Encender Cámara'}
                  >
                    {cameraEnabled ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
                  </button>

                  {/* Toggle Compartir Pantalla */}
                  <button
                    onClick={toggleScreenShare}
                    disabled={!isMediaReady}
                    className={`h-12 px-4 rounded-xl border flex items-center gap-2 transition-all cursor-pointer text-xs font-black uppercase tracking-wider ${
                      isScreenSharing
                        ? 'bg-sky-500 text-white border-sky-400 shadow-[0_0_20px_rgba(56,189,248,0.4)]'
                        : 'bg-white/10 border-white/20 text-white hover:bg-white/20 hover:border-white/40'
                    }`}
                  >
                    <Monitor className="w-4 h-4" />
                    <span className="hidden sm:inline">{isScreenSharing ? 'Detener Pantalla' : 'Compartir Pantalla'}</span>
                  </button>
                </div>

                {/* Dispositivos y Reconectar */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => startCamera(selectedVideoDevice, selectedAudioDevice)}
                    className="p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-400 hover:text-white transition-all cursor-pointer text-xs flex items-center gap-1.5"
                    title="Reiniciar Cámara / Micrófono"
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span className="hidden sm:inline font-bold">Reiniciar</span>
                  </button>
                </div>
              </div>

              {/* SELECTORES DE DISPOSITIVOS */}
              {isMediaReady && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-zinc-950/60 border border-white/5 rounded-2xl p-4 text-xs">
                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-wider text-zinc-400 mb-1.5">
                      Cámara Web
                    </label>
                    <select
                      value={selectedVideoDevice}
                      onChange={(e) => {
                        setSelectedVideoDevice(e.target.value);
                        startCamera(e.target.value, selectedAudioDevice);
                      }}
                      className="w-full bg-zinc-900 border border-white/10 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-primary"
                    >
                      {videoDevices.map((dev, i) => (
                        <option key={dev.deviceId || i} value={dev.deviceId}>
                          {dev.label || `Cámara ${i + 1}`}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-wider text-zinc-400 mb-1.5">
                      Micrófono de Entrada
                    </label>
                    <select
                      value={selectedAudioDevice}
                      onChange={(e) => {
                        setSelectedAudioDevice(e.target.value);
                        startCamera(selectedVideoDevice, e.target.value);
                      }}
                      className="w-full bg-zinc-900 border border-white/10 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-primary"
                    >
                      {audioDevices.map((dev, i) => (
                        <option key={dev.deviceId || i} value={dev.deviceId}>
                          {dev.label || `Micrófono ${i + 1}`}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {/* ALERTA DE PERMISOS */}
              {mediaError && (
                <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-amber-400" />
                  <div className="space-y-1">
                    <strong className="block font-bold">Permiso de Dispositivos Requerido</strong>
                    <span>{mediaError}</span>
                  </div>
                </div>
              )}
            </div>

            {/* LADO DERECHO: FORMULARIO Y CONTROL ROOM */}
            <div className="lg:col-span-5 xl:col-span-4 space-y-6">
              
              {/* PANEL DE CONTROL DE EMISIÓN */}
              <div className="bg-zinc-950 border border-white/10 rounded-3xl p-6 shadow-2xl space-y-6">
                
                <div>
                  <h3 className="text-lg font-black uppercase italic tracking-tight text-white flex items-center gap-2">
                    <Sliders className="w-5 h-5 text-primary" /> Datos de la Transmisión
                  </h3>
                  <p className="text-zinc-400 text-xs mt-1">
                    Configura la información que se mostrará en la cartelera de StreamFLIX.
                  </p>
                </div>

                {!isBroadcasting ? (
                  <form onSubmit={handleStartBroadcast} className="space-y-4">
                    {/* MODO DE ACCESO / PRIVACIDAD */}
                    <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-3">
                      <label className="block text-[10px] font-black uppercase tracking-widest text-zinc-400">
                        Visibilidad y Acceso
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedEventId('');
                            setBroadcastAccessMode('public');
                          }}
                          className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                            broadcastAccessMode === 'public' && !selectedEventId
                              ? 'bg-emerald-500/15 border-emerald-500/60 text-white'
                              : 'bg-zinc-900/70 border-white/10 text-zinc-400 hover:text-white'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 text-xs font-bold">
                            <Globe className="w-3.5 h-3.5 text-emerald-400" /> Pública
                          </div>
                          <span className="text-[10px] text-zinc-400 block mt-0.5">Visible en cartelera</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedEventId('');
                            setBroadcastAccessMode('private_free');
                          }}
                          className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                            broadcastAccessMode === 'private_free' && !selectedEventId
                              ? 'bg-amber-500/15 border-amber-500/60 text-white'
                              : 'bg-zinc-900/70 border-white/10 text-zinc-400 hover:text-white'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 text-xs font-bold">
                            <Lock className="w-3.5 h-3.5 text-amber-400" /> Privada Gratis
                          </div>
                          <span className="text-[10px] text-zinc-400 block mt-0.5">Solo con link / código</span>
                        </button>
                      </div>

                      {isAdminUser && (
                        <div className="pt-2 border-t border-white/10 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1">
                              <Ticket className="w-3 h-3 text-[#e50914]" /> Evento Programado / Pago
                            </span>
                            <Link
                              href="/admin"
                              className="text-[10px] font-semibold text-[#e50914] hover:underline"
                            >
                              Gestionar en Admin
                            </Link>
                          </div>
                          {adminEvents.length > 0 ? (
                            <select
                              value={selectedEventId}
                              onChange={(e) => {
                                const evId = e.target.value;
                                setSelectedEventId(evId);
                                if (!evId) {
                                  setBroadcastAccessMode('public');
                                  return;
                                }
                                const ev = adminEvents.find((item) => item.id === evId);
                                if (ev) {
                                  setBroadcastAccessMode(ev.accessMode);
                                  setFormData((prev) => ({
                                    ...prev,
                                    streamer: ev.streamer,
                                    title: ev.title,
                                    category: ev.category,
                                    description: ev.description || '',
                                  }));
                                }
                              }}
                              className="w-full bg-zinc-900 border border-white/15 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-primary"
                            >
                              <option value="">-- Transmisión libre (sin evento previo) --</option>
                              {adminEvents.map((ev) => (
                                <option key={ev.id} value={ev.id}>
                                  {ev.accessMode === 'paid'
                                    ? `🎟️ Pago ($${ev.priceArs} ARS) — ${ev.title}`
                                    : `🔒 Privado — ${ev.title}`}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <p className="text-[11px] text-zinc-500">
                              Para eventos con cobro por Mercado Pago, créalos en Admin -&gt; Eventos y Pagos.
                            </p>
                          )}
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-black uppercase tracking-widest text-zinc-400 mb-1.5">
                        Nombre del Canal / Host
                      </label>
                      <input
                        required
                        value={formData.streamer}
                        onChange={(e) => setFormData({ ...formData, streamer: e.target.value })}
                        placeholder="Ej: Nacho en Vivo o MiCanal"
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-primary placeholder-zinc-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-black uppercase tracking-widest text-zinc-400 mb-1.5">
                        Título de la Transmisión
                      </label>
                      <input
                        required
                        value={formData.title}
                        onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                        placeholder="Ej: Charlando con la comunidad en directo"
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-primary placeholder-zinc-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-black uppercase tracking-widest text-zinc-400 mb-1.5">
                        Categoría
                      </label>
                      <select
                        value={formData.category}
                        onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                        className="w-full bg-zinc-900 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-primary"
                      >
                        <option value="Streaming">Streaming</option>
                        <option value="TV Noticias">TV Noticias</option>
                        <option value="TV Abierta">TV Abierta</option>
                        <option value="Deportes">Deportes</option>
                        <option value="Radio">Radio</option>
                        <option value="Streamers">Streamers</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-black uppercase tracking-widest text-zinc-400 mb-1.5">
                        Descripción (Opcional)
                      </label>
                      <textarea
                        rows={2}
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        placeholder="Breve reseña sobre lo que vas a transmitir hoy..."
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-primary placeholder-zinc-500"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full h-14 bg-red-600 hover:bg-red-700 text-white font-black uppercase tracking-[0.2em] rounded-2xl shadow-[0_0_30px_rgba(255,0,0,0.5)] transition-all flex items-center justify-center gap-3 cursor-pointer active:scale-95 text-xs sm:text-sm"
                    >
                      <Radio className="h-5 w-5 animate-pulse" />{' '}
                      {broadcastAccessMode === 'paid'
                        ? 'INICIAR EVENTO PAGO'
                        : broadcastAccessMode === 'private_free'
                          ? 'INICIAR VIVO PRIVADO'
                          : 'INICIAR TRANSMISIÓN EN VIVO'}
                    </button>
                  </form>
                ) : (
                  /* ESTADO EN VIVO ACTIVO */
                  <div className="space-y-6">
                    <div className="p-4 rounded-2xl bg-red-600/10 border border-red-600/30 text-center space-y-2">
                      <div className="flex items-center justify-center gap-2 text-red-500 font-black uppercase tracking-widest text-xs animate-pulse">
                        <span className="w-2.5 h-2.5 rounded-full bg-red-600" />{' '}
                        {accessModeRef.current === 'paid'
                          ? 'EVENTO PAGO AL AIRE'
                          : accessModeRef.current === 'private_free'
                            ? 'VIVO PRIVADO AL AIRE'
                            : 'SEÑAL AL AIRE'}
                      </div>
                      <h4 className="text-lg font-black text-white">{formData.title}</h4>
                      <p className="text-zinc-400 text-xs">Por {formData.streamer} • {formData.category}</p>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-center">
                      <div className="bg-white/5 border border-white/10 p-3 rounded-2xl">
                        <span className="text-[10px] font-black uppercase text-zinc-400 block">Tiempo al aire</span>
                        <span className="text-lg font-black font-mono text-white">{formatTime(broadcastDuration)}</span>
                      </div>
                      <div className="bg-white/5 border border-white/10 p-3 rounded-2xl">
                        <span className="text-[10px] font-black uppercase text-zinc-400 block">Audiencia</span>
                        <span className="text-lg font-black font-mono text-emerald-400">{liveViewers} Viendo</span>
                      </div>
                    </div>

                    {/* Acceso / Invitación para transmisiones Privadas o Pagas */}
                    {accessModeRef.current !== 'public' && broadcastId && (
                      <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                            <ShieldCheck className="w-4 h-4" />
                            {accessModeRef.current === 'paid' ? 'Acceso Pago / Cortesía' : 'Acceso Privado por Código'}
                          </span>
                          {isAdminUser && (
                            <button
                              type="button"
                              onClick={handleGeneratePrivatePass}
                              disabled={generatingPass}
                              className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <Plus className="w-3 h-3" /> {generatingPass ? 'Generando...' : 'Nuevo código'}
                            </button>
                          )}
                        </div>
                        {privateSharePass ? (
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between bg-black/50 border border-white/10 rounded-xl px-3 py-2">
                              <span className="text-xs font-mono font-bold text-white tracking-wider">{privateSharePass}</span>
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard.writeText(privateSharePass);
                                  toast({ title: 'Código copiado' });
                                }}
                                className="text-[11px] text-amber-300 hover:text-white font-semibold cursor-pointer"
                              >
                                Copiar código
                              </button>
                            </div>
                            <p className="text-[10px] text-zinc-300">
                              Cada código habilita 1 pantalla simultánea. El enlace directo ya incluye el pase.
                            </p>
                          </div>
                        ) : (
                          <p className="text-[11px] text-zinc-300">
                            {accessModeRef.current === 'paid'
                              ? 'Los espectadores abonan con Mercado Pago desde el link del evento o ingresan con código de cortesía.'
                              : 'Genera un código o copia el enlace desde el panel Admin para invitar a un espectador.'}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Copiar Link */}
                    {(() => {
                      const hpParam =
                        accessModeRef.current === 'public' && hostPeerIdRef.current
                          ? `?hp=${encodeURIComponent(hostPeerIdRef.current)}`
                          : privateSharePass
                            ? `?pass=${encodeURIComponent(privateSharePass)}`
                            : '';
                      const isPrivateDev =
                        typeof window !== 'undefined' && window.location.hostname.startsWith('ais-dev-');
                      const publicOrigin =
                        typeof window !== 'undefined'
                          ? isPrivateDev
                            ? window.location.origin.replace('://ais-dev-', '://ais-pre-')
                            : window.location.origin
                          : '';
                      const publicBroadcastUrl =
                        typeof window !== 'undefined' && isPrivateDev
                          ? `${publicOrigin}${window.location.pathname}${window.location.search}`
                          : '';
                      const shareUrl =
                        publicOrigin && broadcastId
                          ? `${publicOrigin}/stream/${broadcastId}${hpParam}`
                          : '';
                      return (
                        <div className="space-y-2">
                          <span className="text-[10px] font-black uppercase tracking-wider text-zinc-400 block">
                            {accessModeRef.current === 'paid'
                              ? 'Link público del evento (lleva a Checkout Mercado Pago):'
                              : accessModeRef.current === 'private_free'
                                ? 'Link de acceso privado (compartir solo con invitados):'
                                : 'Enlace para compartir con espectadores (otra PC / celular):'}
                          </span>
                          {isPrivateDev && (
                            <div className="text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-xl px-3 py-2.5 leading-relaxed space-y-2">
                              <p>
                                Estás en el editor privado (<code>ais-dev</code>). Para que celulares y otras PCs vean sin restricciones, abre el Estudio en el enlace público antes de transmitir:
                              </p>
                              {publicBroadcastUrl && (
                                <a
                                  href={publicBroadcastUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-bold text-[11px]"
                                >
                                  Abrir Estudio en URL Pública
                                </a>
                              )}
                            </div>
                          )}
                          <div className="flex items-center gap-2">
                            <input
                              readOnly
                              value={shareUrl}
                              className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs text-zinc-300 font-mono focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                if (shareUrl) {
                                  navigator.clipboard.writeText(shareUrl);
                                  toast({ title: '¡Enlace copiado al portapapeles!' });
                                }
                              }}
                              className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 text-white transition-all cursor-pointer"
                              title="Copiar Link"
                            >
                              <Copy className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })()}

                    {/* GUÍA DE CONEXIÓN DESDE OTRA PC */}
                    <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs space-y-2">
                      <div className="flex items-center gap-2 font-black uppercase tracking-wider text-amber-400">
                        <Info className="w-4 h-4 shrink-0" /> ¿Cómo ver desde otra PC o celular?
                      </div>
                      <p className="text-zinc-300 text-[11px] leading-relaxed">
                        Esta pantalla es tu <strong>Estudio de Emisión</strong>. Comparte el enlace de arriba con quienes quieras que miren desde otra computadora o celular.
                      </p>
                    </div>

                    {/* Ver en reproductor */}
                    {broadcastId && (
                      <Link
                        href={
                          privateSharePass
                            ? `/stream/${broadcastId}?pass=${encodeURIComponent(privateSharePass)}`
                            : `/stream/${broadcastId}`
                        }
                        target="_blank"
                        className="w-full h-11 bg-white/10 hover:bg-white/20 text-white font-black uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-2 text-xs border border-white/10"
                      >
                        <Video className="w-4 h-4" /> Abrir reproductor en pestaña nueva
                      </Link>
                    )}

                    {/* Botón Finalizar */}
                    <button
                      onClick={handleStopBroadcast}
                      className="w-full h-13 bg-zinc-800 hover:bg-red-950 hover:text-red-400 border border-red-500/40 text-white font-black uppercase tracking-widest rounded-2xl transition-all flex items-center justify-center gap-2 text-xs cursor-pointer active:scale-95"
                    >
                      FINALIZAR TRANSMISIÓN
                    </button>
                  </div>
                )}
              </div>

              {/* CHAT DEL ESTUDIO EN TIEMPO REAL */}
              {isBroadcasting && (
                <div className="bg-zinc-950 border border-white/10 rounded-3xl p-5 shadow-2xl flex flex-col h-72">
                  <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-3">
                    <span className="text-xs font-black uppercase tracking-wider text-white flex items-center gap-2">
                      <Users className="w-3.5 h-3.5 text-primary" /> Chat de la Transmisión
                    </span>
                    <span className="text-[10px] text-zinc-400 font-mono">En Vivo</span>
                  </div>

                  <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 text-xs">
                    {chatMessages.map((msg, idx) => (
                      <div key={idx} className="bg-white/[0.03] p-2 rounded-xl border border-white/5">
                        <div className="flex items-center justify-between text-[10px] mb-1">
                          <strong className="text-primary font-black">{msg.user}</strong>
                          <span className="text-zinc-500">{msg.time}</span>
                        </div>
                        <p className="text-zinc-300 text-xs">{msg.text}</p>
                      </div>
                    ))}
                  </div>

                  <form onSubmit={handleSendChat} className="mt-3 flex items-center gap-2">
                    <input
                      value={newChatMessage}
                      onChange={(e) => setNewChatMessage(e.target.value)}
                      placeholder="Escribe en el chat en vivo..."
                      className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-primary"
                    />
                    <button
                      type="submit"
                      className="p-2.5 rounded-xl bg-primary hover:bg-primary/80 text-white transition-all cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </form>
                </div>
              )}

            </div>
          </div>
        )}

        {/* TAB 2: ENLAZAR CANAL EXTERNO (YouTube / Twitch / Kick) */}
        {activeTab === 'external' && (
          <div className="max-w-3xl mx-auto bg-zinc-950 border border-white/10 rounded-3xl p-8 md:p-12 shadow-2xl">
            {externalSubmitted ? (
              <div className="text-center py-12 space-y-4">
                <CheckCircle className="h-16 w-16 text-emerald-500 mx-auto" />
                <h2 className="text-2xl font-black uppercase italic">¡Canal Enlazado Correctamente!</h2>
                <p className="text-zinc-400 text-sm max-w-md mx-auto">
                  Tu señal externa se ha registrado en StreamFLIX. Ya se encuentra publicada en la cartelera principal.
                </p>
                <div className="flex items-center justify-center gap-4 pt-4">
                  <button
                    onClick={() => setExternalSubmitted(false)}
                    className="px-6 py-2.5 bg-white/10 hover:bg-white/20 text-white font-black uppercase text-xs rounded-full border border-white/10 transition-colors"
                  >
                    Transmitir Otro Canal
                  </button>
                  <Link
                    href="/"
                    className="px-6 py-2.5 bg-primary hover:bg-primary/90 text-white font-black uppercase text-xs rounded-full transition-colors"
                  >
                    Ver en Portada
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleExternalSubmit} className="space-y-6">
                <div>
                  <h3 className="text-xl font-black uppercase italic text-white mb-1">
                    Enlazar Transmisión Externa
                  </h3>
                  <p className="text-zinc-400 text-xs font-bold uppercase tracking-wider mb-6">
                    Publica transmisiones de YouTube Live, canales de Twitch o directos de Kick
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-xs font-black uppercase tracking-widest text-zinc-400 mb-2">
                      Nombre del Canal / Streamer
                    </label>
                    <input
                      required
                      value={formData.streamer}
                      onChange={(e) => setFormData({ ...formData, streamer: e.target.value })}
                      placeholder="Ej: LUZU TV o MiCanal"
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-primary placeholder-zinc-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-black uppercase tracking-widest text-zinc-400 mb-2">
                      Título de la Transmisión
                    </label>
                    <input
                      required
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      placeholder="Ej: Programa Especial en Directo"
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-primary placeholder-zinc-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-xs font-black uppercase tracking-widest text-zinc-400 mb-2">
                      Categoría
                    </label>
                    <select
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      className="w-full bg-zinc-900 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-primary"
                    >
                      <option value="Streaming">Streaming</option>
                      <option value="TV Noticias">TV Noticias</option>
                      <option value="TV Abierta">TV Abierta</option>
                      <option value="Deportes">Deportes</option>
                      <option value="Radio">Radio</option>
                      <option value="Streamers">Streamers</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-black uppercase tracking-widest text-zinc-400 mb-2">
                      Plataforma de Origen
                    </label>
                    <select
                      value={formData.platform}
                      onChange={(e) => setFormData({ ...formData, platform: e.target.value })}
                      className="w-full bg-zinc-900 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-primary"
                    >
                      <option value="YouTube">YouTube</option>
                      <option value="Twitch">Twitch</option>
                      <option value="Kick">Kick</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-black uppercase tracking-widest text-zinc-400 mb-2">
                    ID o Enlace del Video / Canal en Vivo
                  </label>
                  <input
                    required
                    value={formData.channelOrVideoId}
                    onChange={(e) => setFormData({ ...formData, channelOrVideoId: e.target.value })}
                    placeholder="Ej: https://www.youtube.com/watch?v=... o nombre de canal en Twitch"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-primary placeholder-zinc-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black uppercase tracking-widest text-zinc-400 mb-2">
                    Descripción
                  </label>
                  <textarea
                    rows={3}
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Información sobre tu transmisión, panelistas, redes sociales..."
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-primary placeholder-zinc-500"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full h-14 bg-primary hover:bg-primary/90 text-white font-black uppercase tracking-[0.2em] rounded-2xl shadow-[0_10px_30px_rgba(255,0,0,0.3)] transition-all flex items-center justify-center gap-3 cursor-pointer active:scale-95"
                >
                  <Radio className="h-5 w-5 animate-pulse" /> Publicar Canal en Vivo
                </button>
              </form>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
