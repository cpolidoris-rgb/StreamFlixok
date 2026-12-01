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
  fetchRelayChunks,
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
  accessPass?: string;
  viewerSessionId?: string;
  idToken?: string;
  onAccessDenied?: (reason: string) => void;
}

function base64ToUint8Array(b64: string): Uint8Array {
  const binary = atob(b64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export default function WebRTCPlayer({
  stream,
  streamId,
  muted = true,
  accessPass,
  viewerSessionId,
  idToken,
  onAccessDenied,
}: WebRTCPlayerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const viewerPeerRef = useRef<Peer | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const activeEngineRef = useRef<'none' | 'peerjs' | 'direct' | 'relay-mse' | 'relay-universal'>('none');
  const streamStartedRef = useRef(false);
  const isAudioMutedRef = useRef<boolean>(muted);
  const dialLatestHostRef = useRef<((targetHostId?: string) => void) | null>(null);
  const universalAudioCtxRef = useRef<AudioContext | null>(null);
  const universalAudioNextTimeRef = useRef<number>(0);

  const [activeEngine, setActiveEngine] = useState<'none' | 'peerjs' | 'direct' | 'relay-mse' | 'relay-universal'>('none');
  const [connectionState, setConnectionState] = useState<
    'connecting' | 'connected' | 'waiting_host' | 'failed' | 'ended'
  >('connecting');
  const [transportLabel, setTransportLabel] = useState<string>('WebRTC P2P Directo');
  const [universalFrameUrl, setUniversalFrameUrl] = useState<string | null>(null);
  const [isAudioMuted, setIsAudioMuted] = useState<boolean>(muted);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [streamStarted, setStreamStarted] = useState(false);
  const [retryNonce, setRetryNonce] = useState(0);

  const setEngine = (next: 'none' | 'peerjs' | 'direct' | 'relay-mse' | 'relay-universal') => {
    activeEngineRef.current = next;
    setActiveEngine(next);
  };

  useEffect(() => {
    isAudioMutedRef.current = isAudioMuted;
  }, [isAudioMuted]);

  const ensureUniversalAudioContext = async (allowResume = false): Promise<AudioContext | null> => {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!universalAudioCtxRef.current || universalAudioCtxRef.current.state === 'closed') {
      universalAudioCtxRef.current = new AudioCtx();
      universalAudioNextTimeRef.current = 0;
    }
    const ctx = universalAudioCtxRef.current;
    if (allowResume && ctx.state === 'suspended') {
      try { await ctx.resume(); } catch {}
    }
    return ctx;
  };

  const markStreamConnected = (source: 'peerjs' | 'direct' | 'relay-mse' | 'relay-universal') => {
    if (
      activeEngineRef.current === 'none' ||
      activeEngineRef.current === source ||
      (activeEngineRef.current === 'relay-mse' && source === 'relay-universal') ||
      ((activeEngineRef.current === 'relay-mse' || activeEngineRef.current === 'relay-universal') &&
        (source === 'peerjs' || source === 'direct'))
    ) {
      setEngine(source);
    }
    if (source === 'relay-mse') {
      setTransportLabel('Señal HD en Vivo (HTTPS)');
    } else if (source === 'relay-universal') {
      setTransportLabel('Señal Móvil en Vivo (HTTPS)');
    } else {
      setTransportLabel('WebRTC P2P Directo');
    }
    streamStartedRef.current = true;
    setStreamStarted(true);
    setConnectionState('connected');
  };

  const attachRemoteMediaStream = async (
    remoteStream: MediaStream,
    source: 'peerjs' | 'direct',
    isIceConnected = false
  ) => {
    if (!isIceConnected) return;
    if (
      activeEngineRef.current !== 'none' &&
      activeEngineRef.current !== source &&
      activeEngineRef.current !== 'relay-mse' &&
      activeEngineRef.current !== 'relay-universal'
    ) {
      return;
    }
    const videoEl = videoRef.current;
    if (!videoEl) return;

    setEngine(source);

    if (videoEl.srcObject !== remoteStream) {
      videoEl.removeAttribute('src');
      videoEl.srcObject = remoteStream;
    }

    const desiredMuted = streamStartedRef.current ? isAudioMutedRef.current : muted;
    videoEl.muted = desiredMuted;
    setIsAudioMuted(desiredMuted);

    try {
      await videoEl.play();
      if (videoEl.readyState >= 2 || remoteStream.getVideoTracks().length === 0) {
        markStreamConnected(source);
      }
    } catch {
      try {
        videoEl.muted = true;
        setIsAudioMuted(true);
        await videoEl.play();
        if (videoEl.readyState >= 2 || remoteStream.getVideoTracks().length === 0) {
          markStreamConnected(source);
        }
      } catch {}
    }
  };

  useEffect(() => {
    if (!streamId) return;

    let isCancelled = false;
    setEngine('none');
    streamStartedRef.current = false;
    setStreamStarted(false);
    setUniversalFrameUrl(null);
    setConnectionState('connecting');

    let pollInterval: any = null;
    let candInterval: any = null;
    let discoveryInterval: any = null;
    let relayStartTimer: any = null;
    let relayLoopTimer: any = null;
    let waitTimeout: any = null;
    let bc: BroadcastChannel | null = null;

    const viewerId =
      viewerSessionId ||
      'viewer_' + Math.random().toString(36).substring(2, 9) + '_' + Date.now();
    const studioAuth = { accessPass, viewerSessionId: viewerId, idToken };
    const cleanId = streamId.replace(/[^a-zA-Z0-9_-]/g, '_');
    const isProtectedStream = Boolean(
      stream.accessMode === 'private_free' ||
        stream.accessMode === 'paid' ||
        stream.isPrivate ||
        streamId.startsWith('evt_') ||
        streamId.startsWith('studio_priv_')
    );
    const fallbackRoomPeerId = isProtectedStream ? '' : `sf_room_${cleanId}`;

    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      try {
        bc = new BroadcastChannel(`streamflix_studio_${streamId}`);
      } catch {}
    }

    // --- ENGINE 1: PEERJS CLOUD VIEWER ---
    let peerJsStarted = false;
    let activeMediaCall: MediaConnection | null = null;
    let activeDataConn: DataConnection | null = null;
    let viewerPeerId: string | undefined;
    const dialedTargets = new Set<string>();
    let fallbackTimer: any = null;

    const dialPeerTarget = (peer: Peer, targetId: string) => {
      if (isCancelled || !targetId || dialedTargets.has(targetId) || activeEngineRef.current === 'direct') {
        return;
      }
      dialedTargets.add(targetId);

      try {
        const conn = peer.connect(targetId, { serialization: 'json' });
        activeDataConn = conn;

        conn.on('open', () => {
          if (isCancelled) {
            conn.close();
            return;
          }
          try {
            conn.send({
              type: 'watch_request',
              viewerId,
              accessPass: accessPass || undefined,
              idToken: idToken || undefined,
            });
          } catch {}
        });

        conn.on('close', () => {
          if (!streamStartedRef.current) {
            dialedTargets.delete(targetId);
          }
        });

        conn.on('error', () => {
          dialedTargets.delete(targetId);
        });
      } catch {
        dialedTargets.delete(targetId);
      }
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

          let peerStreamRef: MediaStream | null = null;
          let peerAttached = false;

          const tryAttachPeerStream = () => {
            if (isCancelled || peerAttached || !peerStreamRef || peerStreamRef.getTracks().length === 0) return;
            const ice = incomingCall.peerConnection?.iceConnectionState;
            const conn = incomingCall.peerConnection?.connectionState;
            if (ice === 'connected' || ice === 'completed' || conn === 'connected') {
              peerAttached = true;
              cleanupMse();
              attachRemoteMediaStream(peerStreamRef, 'peerjs', true);
            }
          };

          const peerIceCheck = setInterval(() => {
            if (isCancelled || peerAttached || activeMediaCall !== incomingCall) {
              clearInterval(peerIceCheck);
              return;
            }
            tryAttachPeerStream();
          }, 250);

          incomingCall.on('stream', (remoteStream) => {
            if (isCancelled) return;
            peerStreamRef = remoteStream;
            if (incomingCall.peerConnection) {
              incomingCall.peerConnection.addEventListener('iceconnectionstatechange', tryAttachPeerStream);
              incomingCall.peerConnection.addEventListener('connectionstatechange', tryAttachPeerStream);
            }
            tryAttachPeerStream();
          });

          incomingCall.on('close', () => {
            clearInterval(peerIceCheck);
            if (activeMediaCall !== incomingCall) return;
            activeMediaCall = null;
            if (!isCancelled && activeEngineRef.current === 'peerjs') {
              setEngine('none');
              streamStartedRef.current = false;
              setStreamStarted(false);
              setConnectionState('waiting_host');
            }
          });
        });

        peer.on('open', (assignedId) => {
          if (isCancelled) return;
          viewerPeerId = assignedId;
          // Notify server signaling with our PeerJS ID in case Direct offer fired before PeerJS opened
          if (pcRef.current?.localDescription) {
            sendViewerOffer(
              streamId,
              viewerId,
              { type: pcRef.current.localDescription.type, sdp: pcRef.current.localDescription.sdp },
              undefined,
              undefined,
              assignedId,
              studioAuth
            );
          }
          const primaryTarget = initialHostPeerId || initialRoomPeerId || fallbackRoomPeerId;
          dialPeerTarget(peer, primaryTarget);

          const secondaryTarget = initialRoomPeerId || fallbackRoomPeerId;
          if (secondaryTarget && primaryTarget !== secondaryTarget) {
            fallbackTimer = setTimeout(() => {
              if (!isCancelled && !streamStartedRef.current && activeEngineRef.current === 'none') {
                dialPeerTarget(peer, secondaryTarget);
              }
            }, 2200);
          }

          dialLatestHostRef.current = (targetHostId?: string) => {
            if (!isCancelled && targetHostId && peer.open && activeEngineRef.current !== 'direct' && activeEngineRef.current !== 'peerjs') {
              dialPeerTarget(peer, targetHostId);
            }
          };
        });

        peer.on('error', (err: any) => {
          if (isCancelled) return;
          if (err?.type === 'peer-unavailable') {
            const msg = String(err?.message || '');
            for (const target of Array.from(dialedTargets)) {
              if (!msg || msg.includes(target)) {
                dialedTargets.delete(target);
              }
            }
            if (!streamStartedRef.current && fallbackRoomPeerId) {
              dialPeerTarget(peer, fallbackRoomPeerId);
            }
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

        let directAttached = false;
        const tryAttachDirect = () => {
          if (isCancelled || directAttached || activeEngineRef.current === 'peerjs') return;
          if (directRemoteStream.getTracks().length === 0) return;
          const iceState = pc.iceConnectionState;
          const connState = pc.connectionState;
          if (iceState === 'connected' || iceState === 'completed' || connState === 'connected') {
            directAttached = true;
            cleanupMse();
            attachRemoteMediaStream(directRemoteStream, 'direct', true);
          }
        };

        pc.ontrack = (event) => {
          if (isCancelled || activeEngineRef.current === 'peerjs') return;
          if (!directRemoteStream.getTracks().some((t) => t.id === event.track.id)) {
            directRemoteStream.addTrack(event.track);
          }
          if (directAttached && videoRef.current) {
            videoRef.current.play().catch(() => {});
          }
          tryAttachDirect();
        };

        pc.oniceconnectionstatechange = () => {
          if (isCancelled || activeEngineRef.current === 'peerjs') return;
          const iceState = pc.iceConnectionState;
          if (iceState === 'connected' || iceState === 'completed') {
            tryAttachDirect();
          } else if (iceState === 'failed') {
            if (activeEngineRef.current === 'direct') {
              setEngine('none');
            }
          }
        };

        pc.onconnectionstatechange = () => {
          if (isCancelled || activeEngineRef.current === 'peerjs') return;
          const state = pc.connectionState;
          if (state === 'connected') {
            tryAttachDirect();
          }
        };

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
              sendCandidate(streamId, viewerId, 'viewer', candJson, undefined, studioAuth);
            } else {
              queuedViewerCandidates.push(candJson);
            }
          }
        };

        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);

        if (isCancelled) return;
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
        await sendViewerOffer(
          streamId,
          viewerId,
          offerPayload,
          undefined,
          initialCandidates,
          viewerPeerId,
          studioAuth
        );

        while (queuedViewerCandidates.length > 0) {
          const c = queuedViewerCandidates.shift();
          if (c) sendCandidate(streamId, viewerId, 'viewer', c, undefined, studioAuth);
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
          } catch {}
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
          const answer = await pollViewerAnswer(streamId, viewerId, undefined, studioAuth);
          if (answer) {
            await applyHostAnswer(answer);
          }
        }, 350);

        candInterval = setInterval(async () => {
          if (isCancelled || pc.connectionState === 'closed') return;
          const hostCandidates = await getCandidates(streamId, viewerId, 'viewer', undefined, studioAuth);
          for (const cand of hostCandidates) {
            await applyHostCandidate(cand);
          }
        }, 350);
      } catch (err) {
        console.error('Direct WebRTC viewer init failed:', err);
      }
    };

    // --- ENGINE 3: HTTPS SERVER LIVE RELAY (Works behind 4G/5G CGNAT & strict firewalls) ---
    let mediaSource: MediaSource | null = null;
    let sourceBuffer: SourceBuffer | null = null;
    let mseObjectUrl: string | null = null;
    let relaySession = '';
    let relayAfter = -1;
    let relayAudioAfter = -1;
    let relayMode: 'mse' | 'universal' = 'mse';
    const appendQueue: Uint8Array[] = [];
    let isAppending = false;
    let prevFrameUrl: string | null = null;
    let mseFirstChunkAt = 0;
    let mseResetRetries = 0;
    let lastObservedVideoTime = -1;
    let lastVideoAdvanceAt = 0;
    let lastQueuedInitB64 = '';
    let relayIsActive = false;
    let discoveredHostOrigin = stream.hostOrigin || '';

    const isP2pActive = () =>
      activeEngineRef.current === 'peerjs' ||
      activeEngineRef.current === 'direct' ||
      Boolean(videoRef.current?.srcObject);

    const cleanupMse = () => {
      appendQueue.length = 0;
      isAppending = false;
      sourceBuffer = null;
      lastQueuedInitB64 = '';
      if (videoRef.current) {
        videoRef.current.onerror = null;
      }
      if (mediaSource && mediaSource.readyState === 'open') {
        try { mediaSource.endOfStream(); } catch {}
      }
      mediaSource = null;
      if (mseObjectUrl) {
        try { URL.revokeObjectURL(mseObjectUrl); } catch {}
        mseObjectUrl = null;
      }
      if (activeEngineRef.current === 'relay-mse') {
        setEngine('none');
      }
    };

    const recoverOrFallbackMse = () => {
      if (isCancelled) return;
      cleanupMse();
      if (mseResetRetries < 2) {
        mseResetRetries += 1;
        relaySession = '';
        relayAfter = -1;
        mseFirstChunkAt = 0;
      } else {
        relayMode = 'universal';
      }
    };

    const flushMseQueue = () => {
      if (isCancelled || isAppending || !sourceBuffer || sourceBuffer.updating || appendQueue.length === 0) {
        return;
      }
      if (!mediaSource || mediaSource.readyState !== 'open') {
        recoverOrFallbackMse();
        return;
      }
      const nextChunk = appendQueue.shift();
      if (!nextChunk) return;
      try {
        isAppending = true;
        const copy = new Uint8Array(nextChunk.byteLength);
        copy.set(nextChunk);
        sourceBuffer.appendBuffer(copy.buffer);
      } catch {
        isAppending = false;
        recoverOrFallbackMse();
      }
    };

    const initMsePipeline = (mimeType: string) => {
      if (isP2pActive()) return false;
      cleanupMse();
      const videoEl = videoRef.current;
      if (!videoEl || typeof window === 'undefined' || typeof MediaSource === 'undefined') {
        return false;
      }

      const supportedMime = MediaSource.isTypeSupported(mimeType)
        ? mimeType
        : MediaSource.isTypeSupported('video/webm;codecs=vp8,opus')
        ? 'video/webm;codecs=vp8,opus'
        : MediaSource.isTypeSupported('video/webm')
        ? 'video/webm'
        : '';

      if (!supportedMime) {
        return false;
      }

      const ms = new MediaSource();
      mediaSource = ms;
      mseObjectUrl = URL.createObjectURL(ms);
      if (videoEl.srcObject) {
        // Never overwrite an active P2P stream
        try { URL.revokeObjectURL(mseObjectUrl); } catch {}
        mseObjectUrl = null;
        mediaSource = null;
        return false;
      }
      videoEl.src = mseObjectUrl;
      const desiredMuted = streamStartedRef.current ? isAudioMutedRef.current : muted;
      videoEl.muted = desiredMuted;
      setIsAudioMuted(desiredMuted);
      videoEl.onerror = () => {
        if (mediaSource === ms) {
          recoverOrFallbackMse();
        }
      };

      ms.addEventListener('sourceopen', () => {
        if (isCancelled || mediaSource !== ms) return;
        try {
          const sb = ms.addSourceBuffer(supportedMime);
          sb.mode = 'sequence';
          sourceBuffer = sb;

          sb.addEventListener('updateend', () => {
            isAppending = false;
            if (isCancelled) return;

            // Only seek to live edge AFTER video actually decoded a keyframe (readyState >= 2)
            const v = videoRef.current;
            if (v && sb.buffered.length > 0 && !sb.updating) {
              const end = sb.buffered.end(sb.buffered.length - 1);
              const start = sb.buffered.start(0);
              if (v.readyState >= 2) {
                if (end - v.currentTime > 4.5) {
                  try { v.currentTime = Math.max(start, end - 0.8); } catch {}
                }
                markStreamConnected('relay-mse');
              } else if (v.currentTime < start) {
                try { v.currentTime = start; } catch {}
              }
              if (v.paused) {
                v.play().catch(() => {
                  v.muted = true;
                  setIsAudioMuted(true);
                  v.play().catch(() => {});
                });
              }
              if (v.currentTime - start > 18 && !sb.updating) {
                try {
                  isAppending = true;
                  sb.remove(start, v.currentTime - 10);
                  return;
                } catch {
                  isAppending = false;
                }
              }
            }
            flushMseQueue();
          });

          sb.addEventListener('error', () => {
            isAppending = false;
            if (mediaSource === ms) {
              recoverOrFallbackMse();
            }
          });

          flushMseQueue();
        } catch {
          recoverOrFallbackMse();
        }
      });

      ms.addEventListener('error', () => {
        if (mediaSource === ms) {
          recoverOrFallbackMse();
        }
      });

      return true;
    };

    const startHttpsRelay = () => {
      if (isCancelled || isP2pActive()) return;

      const pollRelay = async () => {
        if (isCancelled) return;
        if (isP2pActive()) {
          cleanupMse();
          return;
        }

        const res = await fetchRelayChunks(
          streamId,
          viewerId,
          relaySession,
          relayAfter,
          relayMode,
          relayAudioAfter,
          studioAuth,
          discoveredHostOrigin || stream.hostOrigin
        );
        if (isCancelled || !res) {
          relayIsActive = false;
          relayLoopTimer = setTimeout(pollRelay, 600);
          return;
        }

        if (res.locked) {
          relayIsActive = false;
          cleanupMse();
          onAccessDenied?.(res.error || 'ACCESS_REQUIRED');
          return;
        }

        relayIsActive = Boolean(res.active);

        if (!res.active) {
          if (activeEngineRef.current === 'relay-mse' || activeEngineRef.current === 'relay-universal') {
            setConnectionState('waiting_host');
          }
          relayLoopTimer = setTimeout(pollRelay, 900);
          return;
        }

        if (res.forceUniversal && relayMode !== 'universal') {
          cleanupMse();
          relayMode = 'universal';
          relayLoopTimer = setTimeout(pollRelay, 60);
          return;
        }

        if (relayMode === 'universal') {
          if (res.frameB64) {
            const byteChars = atob(res.frameB64);
            const byteNums = new Uint8Array(byteChars.length);
            for (let i = 0; i < byteChars.length; i++) byteNums[i] = byteChars.charCodeAt(i);
            const blob = new Blob([byteNums], { type: 'image/jpeg' });
            const nextUrl = URL.createObjectURL(blob);
            if (prevFrameUrl) {
              try { URL.revokeObjectURL(prevFrameUrl); } catch {}
            }
            prevFrameUrl = nextUrl;
            setUniversalFrameUrl(nextUrl);
            markStreamConnected('relay-universal');
          }
          if (Array.isArray(res.audioChunks) && res.audioChunks.length > 0) {
            for (const ac of res.audioChunks) {
              if (ac.seq > relayAudioAfter) relayAudioAfter = ac.seq;
            }
            if (!isAudioMutedRef.current) {
              const ctx = await ensureUniversalAudioContext(false);
              if (ctx && ctx.state === 'suspended') {
                setIsAudioMuted(true);
              } else if (ctx && ctx.state === 'running') {
                for (const ac of res.audioChunks) {
                  try {
                    const wavBytes = base64ToUint8Array(ac.b64);
                    const ab = new ArrayBuffer(wavBytes.byteLength);
                    new Uint8Array(ab).set(wavBytes);
                    const audioBuf = await ctx.decodeAudioData(ab);
                    if (isCancelled || isAudioMutedRef.current) break;
                    const srcNode = ctx.createBufferSource();
                    srcNode.buffer = audioBuf;
                    srcNode.connect(ctx.destination);
                    const nowTime = ctx.currentTime;
                    if (universalAudioNextTimeRef.current < nowTime || universalAudioNextTimeRef.current > nowTime + 2.5) {
                      universalAudioNextTimeRef.current = nowTime + 0.04;
                    }
                    srcNode.start(universalAudioNextTimeRef.current);
                    universalAudioNextTimeRef.current += audioBuf.duration;
                  } catch {}
                }
              }
            }
          }
          relayLoopTimer = setTimeout(pollRelay, res.frameB64 ? 220 : 180);
          return;
        }

        // MSE mode
        if (res.reset || !mediaSource || (res.sessionId && res.sessionId !== relaySession)) {
          relaySession = res.sessionId || '';
          relayAfter = -1;
          mseFirstChunkAt = 0;
          lastObservedVideoTime = -1;
          lastVideoAdvanceAt = Date.now();
          lastQueuedInitB64 = '';
          const ok = initMsePipeline(res.mimeType || 'video/webm;codecs=vp8,opus');
          if (!ok) {
            relayMode = 'universal';
            relayLoopTimer = setTimeout(pollRelay, 80);
            return;
          }
          if (res.initB64) {
            lastQueuedInitB64 = res.initB64;
            appendQueue.push(base64ToUint8Array(res.initB64));
          }
        }

        if (Array.isArray(res.chunks) && res.chunks.length > 0) {
          if (!mseFirstChunkAt) mseFirstChunkAt = Date.now();
          for (const ch of res.chunks) {
            if (ch.seq > relayAfter || res.reset) {
              if (ch.initB64 && ch.initB64 !== lastQueuedInitB64) {
                lastQueuedInitB64 = ch.initB64;
                appendQueue.push(base64ToUint8Array(ch.initB64));
              }
              appendQueue.push(base64ToUint8Array(ch.b64));
              if (ch.seq > relayAfter) relayAfter = ch.seq;
            }
          }
          flushMseQueue();
        }

        const v = videoRef.current;
        if (v && streamStartedRef.current && activeEngineRef.current === 'relay-mse') {
          if (v.currentTime !== lastObservedVideoTime) {
            lastObservedVideoTime = v.currentTime;
            lastVideoAdvanceAt = Date.now();
            mseResetRetries = 0;
          } else if (Date.now() - lastVideoAdvanceAt > 7500) {
            recoverOrFallbackMse();
            relayLoopTimer = setTimeout(pollRelay, 150);
            return;
          }
        }

        // If MSE received chunks for >4.5s without decoding video, automatically fall back to universal frames
        if (
          mseFirstChunkAt > 0 &&
          !streamStartedRef.current &&
          Date.now() - mseFirstChunkAt > 4500 &&
          (!videoRef.current || videoRef.current.readyState < 2)
        ) {
          cleanupMse();
          relayMode = 'universal';
          relayLoopTimer = setTimeout(pollRelay, 100);
          return;
        }

        relayLoopTimer = setTimeout(pollRelay, 350);
      };

      pollRelay();
    };

    const bootstrapConnections = async () => {
      let knownHostPeerId = stream.hostPeerId;
      let knownRoomPeerId = stream.roomPeerId || fallbackRoomPeerId;

      if (!knownHostPeerId || !discoveredHostOrigin) {
        try {
          const latest = await getStudioBroadcast(streamId, { force: true, ...studioAuth });
          if (latest?.hostPeerId) knownHostPeerId = latest.hostPeerId;
          if (latest?.roomPeerId) knownRoomPeerId = latest.roomPeerId;
          if (latest?.hostOrigin) discoveredHostOrigin = latest.hostOrigin;
        } catch {}
      }

      if (isCancelled) return;
      startPeerJsEngine(knownHostPeerId, knownRoomPeerId);
      initDirectEngine();

      // Engage HTTPS Live Media Relay automatically if WebRTC P2P hasn't connected in 1.5s
      relayStartTimer = setTimeout(() => {
        if (!isCancelled && !streamStartedRef.current && !isP2pActive()) {
          startHttpsRelay();
        }
      }, 1500);

      discoveryInterval = setInterval(async () => {
        if (isCancelled || streamStartedRef.current) return;
        const latest = await getStudioBroadcast(streamId, { force: true, ...studioAuth });
        if (isCancelled || streamStartedRef.current) return;
        if (latest?.hostOrigin) discoveredHostOrigin = latest.hostOrigin;
        const peer = viewerPeerRef.current;
        if (peer && peer.open && latest?.hostPeerId && !dialedTargets.has(latest.hostPeerId)) {
          dialPeerTarget(peer, latest.hostPeerId);
        }
      }, 4000);
    };

    bootstrapConnections();

    waitTimeout = setTimeout(() => {
      const iceState = pcRef.current?.iceConnectionState;
      const p2pPending = iceState === 'checking' || iceState === 'connected' || iceState === 'completed';
      if (
        !isCancelled &&
        !streamStartedRef.current &&
        !relayIsActive &&
        !p2pPending &&
        (!mseFirstChunkAt || Date.now() - mseFirstChunkAt > 5000)
      ) {
        setConnectionState((prev) => (prev === 'connecting' ? 'waiting_host' : prev));
      }
    }, 16000);

    return () => {
      isCancelled = true;
      if (pollInterval) clearInterval(pollInterval);
      if (candInterval) clearInterval(candInterval);
      if (discoveryInterval) clearInterval(discoveryInterval);
      if (relayStartTimer) clearTimeout(relayStartTimer);
      if (relayLoopTimer) clearTimeout(relayLoopTimer);
      if (fallbackTimer) clearTimeout(fallbackTimer);
      if (waitTimeout) clearTimeout(waitTimeout);
      if (prevFrameUrl) {
        try { URL.revokeObjectURL(prevFrameUrl); } catch {}
      }
      dialLatestHostRef.current = null;
      cleanupMse();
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
      if (universalAudioCtxRef.current && universalAudioCtxRef.current.state !== 'closed') {
        universalAudioCtxRef.current.close().catch(() => {});
        universalAudioCtxRef.current = null;
      }
      disconnectViewer(streamId, viewerId, undefined, studioAuth);
    };
  }, [streamId, retryNonce, accessPass, viewerSessionId, idToken]);

  // Dial newly discovered hostPeerId immediately when Firestore / discovery updates
  useEffect(() => {
    if (stream.hostPeerId) {
      dialLatestHostRef.current?.(stream.hostPeerId);
    }
  }, [stream.hostPeerId]);

  // Automatic gentle reconnect when truly waiting for host (no active stream)
  useEffect(() => {
    if (connectionState !== 'waiting_host' || streamStarted) return;
    const autoRetry = setInterval(() => {
      setRetryNonce((n) => n + 1);
    }, 10000);
    return () => clearInterval(autoRetry);
  }, [connectionState, streamStarted]);

  // Handle Unmute
  const toggleMute = async () => {
    if (activeEngineRef.current === 'relay-universal' || activeEngine === 'relay-universal') {
      const nextMuted = !isAudioMuted;
      if (!nextMuted) {
        await ensureUniversalAudioContext(true);
      }
      setIsAudioMuted(nextMuted);
      return;
    }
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

      {/* Universal Mobile Fallback Frame View (iOS Safari behind 4G/5G NAT) */}
      {universalFrameUrl && activeEngine === 'relay-universal' && (
        <img
          src={universalFrameUrl}
          alt={stream.title}
          className="w-full h-full object-contain bg-black relative z-20"
        />
      )}

      {/* Video Element */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={isAudioMuted}
        onLoadedData={() => {
          const v = videoRef.current;
          if (v) {
            v.play().catch(() => {
              v.muted = true;
              setIsAudioMuted(true);
              v.play().catch(() => {});
            });
            if (v.readyState >= 2) {
              const source =
                activeEngineRef.current !== 'none'
                  ? activeEngineRef.current
                  : v.srcObject
                  ? 'direct'
                  : 'relay-mse';
              markStreamConnected(source);
            }
          }
        }}
        onPlaying={() => {
          const source =
            activeEngineRef.current !== 'none'
              ? activeEngineRef.current
              : videoRef.current?.srcObject
              ? 'direct'
              : 'relay-mse';
          markStreamConnected(source);
        }}
        className={`w-full h-full object-contain bg-black relative z-20 ${
          universalFrameUrl && activeEngine === 'relay-universal' ? 'hidden' : ''
        }`}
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
            Estableciendo señal en directo con <strong className="text-white">{stream.streamer}</strong>.
          </p>
          <div className="mt-4 flex items-center gap-2 text-[10px] font-mono text-zinc-500">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" /> Conectando por P2P y Relay HTTPS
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
            onClick={async (e) => {
              e.stopPropagation();
              if (activeEngineRef.current === 'relay-universal' || activeEngine === 'relay-universal') {
                await ensureUniversalAudioContext(true);
                setIsAudioMuted(false);
                return;
              }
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

      {/* HUD SUPERIOR: BADGE EN VIVO + TIPO DE TRANSPORTE */}
      <div className="absolute top-4 left-4 right-4 flex items-center justify-between z-20 pointer-events-none">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-600 text-white font-black text-[10px] uppercase tracking-widest shadow-[0_0_15px_rgba(255,0,0,0.6)] animate-pulse">
            <span className="w-2 h-2 rounded-full bg-white" /> EN VIVO
          </div>
          <div className="px-3 py-1 rounded-full bg-black/75 backdrop-blur-md border border-white/10 text-emerald-400 font-black text-[10px] uppercase tracking-wider flex items-center gap-1.5">
            <Wifi className="w-3 h-3" /> {transportLabel}
          </div>
        </div>

        <div className="px-3 py-1 rounded-full bg-black/75 backdrop-blur-md border border-white/10 text-zinc-300 font-mono text-[10px]">
          En Vivo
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
