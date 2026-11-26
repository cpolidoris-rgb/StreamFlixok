'use client';

import React, { useEffect, useRef, useState } from 'react';
import type { Stream } from '@/lib/data';
import { RTC_CONFIG } from '@/lib/webrtc-config';
import Peer, { DataConnection, MediaConnection } from 'peerjs';
import {
  getStudioBroadcast,
  sendViewerOffer,
  pollViewerAnswer,
  sendCandidate,
  getCandidates,
  disconnectViewer,
} from '@/lib/studio-service';
import {
  Radio,
  Volume2,
  VolumeX,
  Maximize2,
  Loader2,
  AlertCircle,
  Wifi,
} from 'lucide-react';

interface WebRTCPlayerProps {
  stream: Stream;
  streamId: string;
  muted?: boolean;
}

export default function WebRTCPlayer({ stream, streamId, muted = true }: WebRTCPlayerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const viewerPeerRef = useRef<Peer | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const activeEngineRef = useRef<'none' | 'peerjs' | 'direct'>('none');
  const streamStartedRef = useRef(false);

  const [connectionState, setConnectionState] = useState<
    'connecting' | 'connected' | 'waiting_host' | 'failed' | 'ended'
  >('connecting');
  const [isAudioMuted, setIsAudioMuted] = useState<boolean>(muted);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [streamStarted, setStreamStarted] = useState(false);
  const [retryNonce, setRetryNonce] = useState(0);

  const markStreamConnected = (source: 'peerjs' | 'direct') => {
    if (activeEngineRef.current === 'none') {
      activeEngineRef.current = source;
    }
    streamStartedRef.current = true;
    setStreamStarted(true);
    setConnectionState('connected');
  };

  const attachRemoteMediaStream = async (
    remoteStream: MediaStream,
    source: 'peerjs' | 'direct'
  ) => {
    if (activeEngineRef.current !== 'none' && activeEngineRef.current !== source) {
      return;
    }
    const videoEl = videoRef.current;
    if (!videoEl) return;

    if (videoEl.srcObject !== remoteStream) {
      videoEl.srcObject = remoteStream;
    }

    // Try desired mute state first; if browser blocks unmuted autoplay, fallback cleanly to muted + banner
    const desiredMuted = muted;
    videoEl.muted = desiredMuted;
    setIsAudioMuted(desiredMuted);

    try {
      await videoEl.play();
      activeEngineRef.current = source;
      if (videoEl.readyState >= 2 || source === 'peerjs') {
        markStreamConnected(source);
      }
    } catch {
      try {
        videoEl.muted = true;
        setIsAudioMuted(true);
        await videoEl.play();
        activeEngineRef.current = source;
        if (videoEl.readyState >= 2 || source === 'peerjs') {
          markStreamConnected(source);
        }
      } catch {}
    }
  };

  useEffect(() => {
    if (!streamId) return;

    let isCancelled = false;
    activeEngineRef.current = 'none';
    streamStartedRef.current = false;
    setStreamStarted(false);
    setConnectionState('connecting');

    let pollInterval: any = null;
    let candInterval: any = null;
    let discoveryInterval: any = null;
    let waitTimeout: any = null;
    let bc: BroadcastChannel | null = null;

    const viewerId = 'viewer_' + Math.random().toString(36).substring(2, 9) + '_' + Date.now();
    const cleanId = streamId.replace(/[^a-zA-Z0-9_-]/g, '_');
    const fallbackRoomPeerId = `sf_room_${cleanId}`;

    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      try {
        bc = new BroadcastChannel(`streamflix_studio_${streamId}`);
      } catch {}
    }

    // --- ENGINE 1: PEERJS CLOUD VIEWER (bridges ais-dev <-> ais-pre & different networks) ---
    let peerJsStarted = false;
    let activeMediaCall: MediaConnection | null = null;
    let activeDataConn: DataConnection | null = null;
    let dialedTargets = new Set<string>();
    let fallbackTimer: any = null;

    const dialPeerTarget = (peer: Peer, targetId: string) => {
      if (isCancelled || !targetId || dialedTargets.has(targetId) || activeEngineRef.current === 'direct') {
        return;
      }
      dialedTargets.add(targetId);

      try {
        const conn = peer.connect(targetId, { reliable: true });
        activeDataConn = conn;

        conn.on('open', () => {
          if (isCancelled) {
            conn.close();
            return;
          }
          try {
            conn.send({ type: 'watch_request', viewerId });
          } catch {}
        });

        conn.on('error', () => {
          dialedTargets.delete(targetId);
        });
      } catch {}
    };

    const startPeerJsEngine = (initialHostPeerId?: string, initialRoomPeerId?: string) => {
      if (peerJsStarted || isCancelled) return;
      peerJsStarted = true;

      try {
        const peer = new Peer({ config: RTC_CONFIG, debug: 0 });
        viewerPeerRef.current = peer;

        peer.on('call', (incomingCall) => {
          if (isCancelled || activeEngineRef.current === 'direct') {
            incomingCall.close();
            return;
          }

          activeMediaCall = incomingCall;
          try {
            incomingCall.answer();
          } catch {}

          incomingCall.on('stream', (remoteStream) => {
            if (isCancelled) return;
            attachRemoteMediaStream(remoteStream, 'peerjs');
          });

          incomingCall.on('close', () => {
            if (!isCancelled && activeEngineRef.current === 'peerjs') {
              activeEngineRef.current = 'none';
              streamStartedRef.current = false;
              setStreamStarted(false);
              setConnectionState('waiting_host');
            }
          });

          incomingCall.on('error', () => {
            if (!isCancelled && activeEngineRef.current === 'peerjs') {
              activeEngineRef.current = 'none';
              setConnectionState('waiting_host');
            }
          });
        });

        peer.on('open', () => {
          if (isCancelled) return;
          const primaryTarget = initialHostPeerId || initialRoomPeerId || fallbackRoomPeerId;
          dialPeerTarget(peer, primaryTarget);

          const secondaryTarget = initialRoomPeerId || fallbackRoomPeerId;
          if (primaryTarget !== secondaryTarget) {
            fallbackTimer = setTimeout(() => {
              if (!isCancelled && !streamStartedRef.current && activeEngineRef.current === 'none') {
                dialPeerTarget(peer, secondaryTarget);
              }
            }, 2500);
          }
        });

        peer.on('error', (err: any) => {
          if (isCancelled) return;
          // If hostPeerId wasn't reachable yet, try room alias if not yet tried
          if (err?.type === 'peer-unavailable' && !streamStartedRef.current) {
            dialPeerTarget(peer, fallbackRoomPeerId);
          }
        });
      } catch {}
    };

    // --- ENGINE 2: DIRECT WEBRTC + BROADCASTCHANNEL + SAME-ORIGIN HTTP ---
    const directRemoteStream = new MediaStream();

    const initDirectEngine = async () => {
      try {
        const pc = new RTCPeerConnection(RTC_CONFIG);
        pcRef.current = pc;

        pc.addTransceiver('video', { direction: 'recvonly' });
        pc.addTransceiver('audio', { direction: 'recvonly' });

        pc.ontrack = (event) => {
          if (isCancelled || activeEngineRef.current === 'peerjs') return;
          if (!directRemoteStream.getTracks().some((t) => t.id === event.track.id)) {
            directRemoteStream.addTrack(event.track);
          }
          attachRemoteMediaStream(directRemoteStream, 'direct');
        };

        pc.oniceconnectionstatechange = () => {
          if (isCancelled || activeEngineRef.current === 'peerjs') return;
          const iceState = pc.iceConnectionState;
          if (iceState === 'connected' || iceState === 'completed') {
            if (directRemoteStream.getTracks().length > 0) {
              markStreamConnected('direct');
            }
          } else if (iceState === 'failed') {
            if (activeEngineRef.current === 'direct') {
              activeEngineRef.current = 'none';
              setConnectionState('waiting_host');
            }
          }
        };

        pc.onconnectionstatechange = () => {
          if (isCancelled || activeEngineRef.current === 'peerjs') return;
          const state = pc.connectionState;
          if (state === 'connected') {
            if (directRemoteStream.getTracks().length > 0) {
              markStreamConnected('direct');
            }
          } else if (state === 'disconnected' || state === 'failed') {
            if (activeEngineRef.current === 'direct') {
              activeEngineRef.current = 'none';
              setConnectionState('waiting_host');
            }
          } else if (state === 'closed') {
            if (activeEngineRef.current === 'direct') {
              setConnectionState('ended');
            }
          }
        };

        // Queue local ICE candidates until sendViewerOffer confirms so server never drops early candidates
        const queuedViewerCandidates: RTCIceCandidateInit[] = [];
        let offerSent = false;

        pc.onicecandidate = (event) => {
          if (event.candidate && !isCancelled) {
            const candJson = event.candidate.toJSON();
            try {
              bc?.postMessage({
                type: 'viewer_candidate',
                viewerId,
                candidate: candJson,
              });
            } catch {}
            if (offerSent) {
              sendCandidate(streamId, viewerId, 'viewer', candJson);
            } else {
              queuedViewerCandidates.push(candJson);
            }
          }
        };

        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);

        if (isCancelled) return;

        // Brief yield so initial host/srflx ICE candidates bundle directly with the offer
        await new Promise((r) => setTimeout(r, 120));
        if (isCancelled) return;

        const offerPayload = {
          type: offer.type,
          sdp: offer.sdp,
        };

        try {
          bc?.postMessage({
            type: 'viewer_offer',
            viewerId,
            offer: offerPayload,
          });
        } catch {}

        const initialCandidates = queuedViewerCandidates.splice(0, queuedViewerCandidates.length);
        offerSent = true;
        await sendViewerOffer(streamId, viewerId, offerPayload, undefined, initialCandidates);

        // Flush any candidates gathered while sendViewerOffer was in flight
        while (queuedViewerCandidates.length > 0) {
          const c = queuedViewerCandidates.shift();
          if (c) sendCandidate(streamId, viewerId, 'viewer', c);
        }

        const pendingHostCandidates: any[] = [];
        const addedHostCandidates = new Set<string>();

        const drainPendingCandidates = async () => {
          while (pendingHostCandidates.length > 0) {
            const cand = pendingHostCandidates.shift();
            if (cand) {
              const key = JSON.stringify(cand);
              if (!addedHostCandidates.has(key)) {
                addedHostCandidates.add(key);
                try {
                  await pc.addIceCandidate(new RTCIceCandidate(cand));
                } catch {}
              }
            }
          }
        };

        const applyHostAnswer = async (answer: RTCSessionDescriptionInit) => {
          if (pc.signalingState === 'stable') return;
          try {
            await pc.setRemoteDescription(new RTCSessionDescription(answer));
            if (pollInterval) clearInterval(pollInterval);
            await drainPendingCandidates();
          } catch (err) {
            console.warn('Error setting host answer in viewer:', err);
          }
        };

        const applyHostCandidate = async (cand: any) => {
          const key = JSON.stringify(cand);
          if (addedHostCandidates.has(key)) return;
          if (pc.remoteDescription) {
            addedHostCandidates.add(key);
            try {
              await pc.addIceCandidate(new RTCIceCandidate(cand));
            } catch {}
          } else {
            pendingHostCandidates.push(cand);
          }
        };

        if (bc) {
          bc.onmessage = (event) => {
            if (isCancelled || !event.data) return;
            const { type, viewerId: targetViewerId, answer, candidate } = event.data;
            if (targetViewerId !== viewerId) return;

            if (type === 'host_answer' && answer) {
              applyHostAnswer(answer);
            } else if (type === 'host_candidate' && candidate) {
              applyHostCandidate(candidate);
            }
          };
        }

        pollInterval = setInterval(async () => {
          if (isCancelled || (pc.signalingState as string) === 'stable') return;
          const answer = await pollViewerAnswer(streamId, viewerId);
          if (answer) {
            await applyHostAnswer(answer);
          }
        }, 350);

        candInterval = setInterval(async () => {
          if (isCancelled || pc.connectionState === 'closed') return;
          const hostCandidates = await getCandidates(streamId, viewerId, 'viewer');
          for (const cand of hostCandidates) {
            await applyHostCandidate(cand);
          }
        }, 350);
      } catch (err) {
        console.error('Direct WebRTC viewer init failed:', err);
      }
    };

    // Start PeerJS using known or freshly discovered hostPeerId, and launch Direct WebRTC in parallel
    const bootstrapConnections = async () => {
      let knownHostPeerId = stream.hostPeerId;
      let knownRoomPeerId = stream.roomPeerId || fallbackRoomPeerId;

      if (!knownHostPeerId) {
        try {
          const latest = await getStudioBroadcast(streamId, { force: true });
          if (latest?.hostPeerId) knownHostPeerId = latest.hostPeerId;
          if (latest?.roomPeerId) knownRoomPeerId = latest.roomPeerId;
        } catch {}
      }

      if (isCancelled) return;
      startPeerJsEngine(knownHostPeerId, knownRoomPeerId);
      initDirectEngine();

      // Poll discovery while waiting so if broadcaster goes live later or restarts, we dial the new hostPeerId automatically
      discoveryInterval = setInterval(async () => {
        if (isCancelled || streamStartedRef.current) return;
        const latest = await getStudioBroadcast(streamId, { force: true });
        if (isCancelled || streamStartedRef.current) return;
        const peer = viewerPeerRef.current;
        if (peer && peer.open && latest?.hostPeerId && !dialedTargets.has(latest.hostPeerId)) {
          dialPeerTarget(peer, latest.hostPeerId);
        }
      }, 4000);
    };

    bootstrapConnections();

    waitTimeout = setTimeout(() => {
      if (!isCancelled && !streamStartedRef.current) {
        setConnectionState((prev) => (prev === 'connecting' ? 'waiting_host' : prev));
      }
    }, 10000);

    return () => {
      isCancelled = true;
      if (pollInterval) clearInterval(pollInterval);
      if (candInterval) clearInterval(candInterval);
      if (discoveryInterval) clearInterval(discoveryInterval);
      if (fallbackTimer) clearTimeout(fallbackTimer);
      if (waitTimeout) clearTimeout(waitTimeout);
      if (bc) {
        try { bc.close(); } catch {}
      }
      if (activeMediaCall) {
        try { activeMediaCall.close(); } catch {}
      }
      if (activeDataConn) {
        try { activeDataConn.close(); } catch {}
      }
      if (viewerPeerRef.current) {
        try { viewerPeerRef.current.destroy(); } catch {}
        viewerPeerRef.current = null;
      }
      if (pcRef.current) {
        try { pcRef.current.close(); } catch {}
        pcRef.current = null;
      }
      disconnectViewer(streamId, viewerId);
    };
  }, [streamId, retryNonce]);

  // Automatic background reconnect every 6s when waiting for host to go live
  useEffect(() => {
    if (connectionState !== 'waiting_host' || streamStarted) return;
    const autoRetry = setInterval(() => {
      setRetryNonce((n) => n + 1);
    }, 6000);
    return () => clearInterval(autoRetry);
  }, [connectionState, streamStarted]);

  // Handle Unmute
  const toggleMute = () => {
    if (!videoRef.current) return;
    const nextMuted = !videoRef.current.muted;
    videoRef.current.muted = nextMuted;
    setIsAudioMuted(nextMuted);
    if (!nextMuted) {
      videoRef.current.play().catch(() => {});
    }
  };

  // Fullscreen
  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full bg-black flex items-center justify-center overflow-hidden group select-none"
    >
      {/* Snapshot / Poster Background while stream connects */}
      {!streamStarted && stream.thumbnailUrl && (
        <div
          className="absolute inset-0 bg-cover bg-center opacity-75 filter blur-xs transition-opacity duration-700 z-10"
          style={{ backgroundImage: `url(${stream.thumbnailUrl})` }}
        />
      )}

      {/* Video Element */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={isAudioMuted}
        onLoadedData={() => {
          if (videoRef.current) {
            videoRef.current.play().catch(() => {});
            if (activeEngineRef.current !== 'none' && videoRef.current.readyState >= 2) {
              markStreamConnected(activeEngineRef.current);
            }
          }
        }}
        onPlaying={() => {
          if (activeEngineRef.current !== 'none') {
            markStreamConnected(activeEngineRef.current);
          }
        }}
        className="w-full h-full object-contain bg-black relative z-20"
      />

      {/* OVERLAY: CARGANDO / CONECTANDO */}
      {connectionState === 'connecting' && !streamStarted && (
        <div className="absolute inset-0 bg-zinc-950/90 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center z-30">
          <div className="p-4 rounded-full bg-primary/20 border border-primary/40 text-primary mb-4 animate-pulse">
            <Radio className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-black uppercase italic tracking-tight text-white mb-2">
            Conectando con la cámara en vivo...
          </h3>
          <p className="text-zinc-400 text-xs max-w-sm">
            Estableciendo señal WebRTC P2P de ultra baja latencia con <strong className="text-white">{stream.streamer}</strong>.
          </p>
          <div className="mt-4 flex items-center gap-2 text-[10px] font-mono text-zinc-500">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" /> Negociando conexión directa
          </div>
        </div>
      )}

      {/* OVERLAY: ESPERANDO AL EMISOR */}
      {connectionState === 'waiting_host' && !streamStarted && (
        <div className="absolute inset-0 bg-zinc-950/95 flex flex-col items-center justify-center p-6 text-center z-30">
          <div className="p-4 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-400 mb-4">
            <AlertCircle className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-black uppercase italic tracking-tight text-white mb-2">
            Esperando señal del Host
          </h3>
          <p className="text-zinc-400 text-xs max-w-sm mb-4">
            Asegúrate de que la transmisión siga iniciada en la PC emisora. Reconectando automáticamente...
          </p>
          <button
            type="button"
            onClick={() => setRetryNonce((n) => n + 1)}
            className="px-5 py-2.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white font-black text-xs uppercase tracking-wider transition-all cursor-pointer"
          >
            Reintentar Conexión
          </button>
        </div>
      )}

      {/* BANNER / BOTÓN PARA ACTIVAR AUDIO EN VIVO */}
      {isAudioMuted && streamStarted && (
        <div className="absolute bottom-16 left-1/2 -translate-x-1/2 z-40 pointer-events-auto">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (videoRef.current) {
                videoRef.current.muted = false;
                videoRef.current.play().catch(() => {});
                setIsAudioMuted(false);
              }
            }}
            className="px-6 py-3 rounded-full bg-red-600 hover:bg-red-500 text-white font-black text-xs uppercase tracking-widest flex items-center gap-2.5 shadow-[0_0_35px_rgba(255,0,0,0.8)] hover:scale-105 active:scale-95 transition-all cursor-pointer border border-white/30 animate-bounce"
          >
            <Volume2 className="w-4 h-4" /> Activar Audio en Vivo
          </button>
        </div>
      )}

      {/* HUD SUPERIOR: BADGE EN VIVO + P2P WEBRTC */}
      <div className="absolute top-4 left-4 right-4 flex items-center justify-between z-20 pointer-events-none">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-600 text-white font-black text-[10px] uppercase tracking-widest shadow-[0_0_15px_rgba(255,0,0,0.6)] animate-pulse">
            <span className="w-2 h-2 rounded-full bg-white" /> EN VIVO
          </div>
          <div className="px-3 py-1 rounded-full bg-black/75 backdrop-blur-md border border-white/10 text-emerald-400 font-black text-[10px] uppercase tracking-wider flex items-center gap-1.5">
            <Wifi className="w-3 h-3" /> WebRTC P2P Directo
          </div>
        </div>

        <div className="px-3 py-1 rounded-full bg-black/75 backdrop-blur-md border border-white/10 text-zinc-300 font-mono text-[10px]">
          Latencia &lt; 0.2s
        </div>
      </div>

      {/* HUD INFERIOR: CONTROLES DE REPRODUCCIÓN */}
      <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black via-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-20 flex items-center justify-between pointer-events-auto">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={toggleMute}
            className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 text-white transition-all cursor-pointer"
            title={isAudioMuted ? 'Activar Sonido' : 'Silenciar'}
          >
            {isAudioMuted ? <VolumeX className="w-5 h-5 text-red-400" /> : <Volume2 className="w-5 h-5" />}
          </button>
          <span className="text-xs font-black uppercase tracking-wider text-white">
            {stream.streamer}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={toggleFullscreen}
            className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 text-white transition-all cursor-pointer"
            title="Pantalla Completa"
          >
            <Maximize2 className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
