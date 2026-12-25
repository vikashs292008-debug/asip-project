import React, { createContext, useContext, useState, useRef, useEffect, useCallback } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { demoStore } from '../services/demoStore';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import type { Profile } from '../types/database';

export type CallMode = 'audio' | 'video';
export type CallStatus = 'idle' | 'calling' | 'ringing' | 'connected';

export interface CallPeer {
  id: string;
  full_name: string;
  avatar_path?: string;
  headline?: string;
}

interface ActiveCallState {
  callId: string;
  roomId: string;
  mode: CallMode;
  status: CallStatus;
  peer: CallPeer;
  isCaller: boolean;
}

interface CallContextValue {
  callState: ActiveCallState | null;
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  isMicMuted: boolean;
  isCameraOff: boolean;
  isScreenSharing: boolean;
  mediaNotice: string | null;
  elapsedSeconds: number;
  startCall: (peer: Pick<Profile, 'id' | 'full_name' | 'avatar_path' | 'headline'>, mode?: CallMode) => Promise<void>;
  acceptIncomingCall: (overrideMode?: CallMode) => Promise<void>;
  declineIncomingCall: () => void;
  endCall: (notifyPeer?: boolean) => void;
  toggleMic: () => void;
  toggleCamera: () => void;
  toggleScreenShare: () => Promise<void>;
}

const CallContext = createContext<CallContextValue | undefined>(undefined);

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

export const CallProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, profile, authMode } = useAuth();
  const toast = useToast();

  const [callState, setCallState] = useState<ActiveCallState | null>(null);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [isMicMuted, setIsMicMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [mediaNotice, setMediaNotice] = useState<string | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const roomChannelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const callStateRef = useRef<ActiveCallState | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const pendingIceRef = useRef<RTCIceCandidateInit[]>([]);

  useEffect(() => {
    callStateRef.current = callState;
  }, [callState]);

  useEffect(() => {
    localStreamRef.current = localStream;
  }, [localStream]);

  // Timer during connected call
  useEffect(() => {
    if (callState?.status !== 'connected') {
      setElapsedSeconds(0);
      return;
    }
    const timer = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [callState?.status]);

  const cleanupCallResources = useCallback(() => {
    if (pcRef.current) {
      try {
        pcRef.current.onicecandidate = null;
        pcRef.current.ontrack = null;
        pcRef.current.onconnectionstatechange = null;
        pcRef.current.close();
      } catch {
        // ignore close failure
      }
      pcRef.current = null;
    }

    if (roomChannelRef.current && isSupabaseConfigured) {
      try {
        void supabase.removeChannel(roomChannelRef.current);
      } catch {
        // ignore remove error
      }
      roomChannelRef.current = null;
    }

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {
          // ignore
        }
      });
    }

    pendingIceRef.current = [];
    setLocalStream(null);
    setRemoteStream(null);
    setIsMicMuted(false);
    setIsCameraOff(false);
    setIsScreenSharing(false);
    setMediaNotice(null);
  }, []);

  const sendUserSignal = useCallback(
    async (targetUserId: string, event: string, payload: Record<string, any>) => {
      if (!isSupabaseConfigured) return;
      const ch = supabase.channel(`dreamconnect_call_${targetUserId}`, {
        config: { broadcast: { self: false } },
      });
      await new Promise<void>((resolve) => {
        const timeout = window.setTimeout(resolve, 1200);
        ch.subscribe((status) => {
          if (status === 'SUBSCRIBED') {
            window.clearTimeout(timeout);
            resolve();
          }
        });
      });
      await ch.send({ type: 'broadcast', event, payload });
      window.setTimeout(() => {
        void supabase.removeChannel(ch);
      }, 1000);
    },
    []
  );

  const endCall = useCallback(
    (notifyPeer = true) => {
      const current = callStateRef.current;
      if (notifyPeer && current) {
        if (roomChannelRef.current) {
          void roomChannelRef.current.send({
            type: 'broadcast',
            event: 'hangup',
            payload: { callId: current.callId, from: user?.id },
          });
        }
        void sendUserSignal(current.peer.id, 'call-ended', {
          callId: current.callId,
          from: user?.id,
        });
      }
      cleanupCallResources();
      setCallState(null);
    },
    [cleanupCallResources, sendUserSignal, user?.id]
  );

  const acquireUserMedia = useCallback(async (mode: CallMode): Promise<MediaStream | null> => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setMediaNotice('Camera/microphone API unavailable in this browser context. Connected in listen-only mode.');
      return null;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: mode === 'video' ? { width: { ideal: 1280 }, height: { ideal: 720 } } : false,
      });
      setMediaNotice(null);
      return stream;
    } catch {
      if (mode === 'video') {
        try {
          const audioOnly = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
          setIsCameraOff(true);
          setMediaNotice('Camera unavailable or denied — joined using microphone audio.');
          return audioOnly;
        } catch {
          // continue cleanly
        }
      }
      setIsMicMuted(true);
      setIsCameraOff(true);
      setMediaNotice('Microphone/camera permission unavailable — joined in listen-only mode.');
      return null;
    }
  }, []);

  const createPeerConnection = useCallback(
    (roomChannel: ReturnType<typeof supabase.channel>, stream: MediaStream | null, callId: string) => {
      const pc = new RTCPeerConnection(RTC_CONFIG);

      if (stream) {
        stream.getTracks().forEach((track) => {
          pc.addTrack(track, stream);
        });
      } else {
        // Ensure SDP negotiation succeeds even in listen-only mode
        pc.addTransceiver('audio', { direction: 'recvonly' });
        pc.addTransceiver('video', { direction: 'recvonly' });
      }

      const remote = new MediaStream();
      setRemoteStream(remote);

      pc.ontrack = (event) => {
        event.streams?.[0]?.getTracks().forEach((track) => remote.addTrack(track));
        if (!event.streams?.[0] && event.track) {
          remote.addTrack(event.track);
        }
        setRemoteStream(new MediaStream(remote.getTracks()));
      };

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          void roomChannel.send({
            type: 'broadcast',
            event: 'ice-candidate',
            payload: { callId, from: user?.id, candidate: event.candidate.toJSON() },
          });
        }
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'connected') {
          setCallState((prev) => (prev ? { ...prev, status: 'connected' } : prev));
        }
      };

      pcRef.current = pc;
      return pc;
    },
    [user?.id]
  );

  const subscribeToRoomSignaling = useCallback(
    (roomId: string, callId: string, isCaller: boolean) => {
      if (!isSupabaseConfigured) return null;
      const roomChannel = supabase.channel(`dreamconnect_rtc_${roomId}`, {
        config: { broadcast: { self: false } },
      });

      roomChannel
        .on('broadcast', { event: 'peer-joined' }, async () => {
          if (!isCaller || !pcRef.current) return;
          try {
            const offer = await pcRef.current.createOffer();
            await pcRef.current.setLocalDescription(offer);
            await roomChannel.send({
              type: 'broadcast',
              event: 'sdp-offer',
              payload: { callId, from: user?.id, sdp: offer },
            });
          } catch (err) {
            console.warn('[DreamConnect Call] createOffer failed:', err);
          }
        })
        .on('broadcast', { event: 'sdp-offer' }, async ({ payload }) => {
          if (!payload || payload.callId !== callId || !pcRef.current) return;
          try {
            await pcRef.current.setRemoteDescription(new RTCSessionDescription(payload.sdp));
            for (const cand of pendingIceRef.current) {
              await pcRef.current.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
            }
            pendingIceRef.current = [];
            const answer = await pcRef.current.createAnswer();
            await pcRef.current.setLocalDescription(answer);
            await roomChannel.send({
              type: 'broadcast',
              event: 'sdp-answer',
              payload: { callId, from: user?.id, sdp: answer },
            });
            setCallState((prev) => (prev ? { ...prev, status: 'connected' } : prev));
          } catch (err) {
            console.warn('[DreamConnect Call] sdp-offer handling error:', err);
          }
        })
        .on('broadcast', { event: 'sdp-answer' }, async ({ payload }) => {
          if (!payload || payload.callId !== callId || !pcRef.current) return;
          try {
            await pcRef.current.setRemoteDescription(new RTCSessionDescription(payload.sdp));
            for (const cand of pendingIceRef.current) {
              await pcRef.current.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
            }
            pendingIceRef.current = [];
            setCallState((prev) => (prev ? { ...prev, status: 'connected' } : prev));
          } catch (err) {
            console.warn('[DreamConnect Call] sdp-answer handling error:', err);
          }
        })
        .on('broadcast', { event: 'ice-candidate' }, async ({ payload }) => {
          if (!payload || payload.callId !== callId || !payload.candidate) return;
          if (!pcRef.current || !pcRef.current.remoteDescription) {
            pendingIceRef.current.push(payload.candidate);
            return;
          }
          await pcRef.current.addIceCandidate(new RTCIceCandidate(payload.candidate)).catch(() => {});
        })
        .on('broadcast', { event: 'hangup' }, ({ payload }) => {
          if (!payload || payload.callId !== callId) return;
          toast.info('Call ended by peer.');
          endCall(false);
        });

      roomChannelRef.current = roomChannel;
      return roomChannel;
    },
    [endCall, toast, user?.id]
  );

  // Listen for incoming calls on the signed-in user's personal signal channel
  useEffect(() => {
    if (!user?.id || !isSupabaseConfigured || authMode !== 'supabase') return;

    const myChannel = supabase
      .channel(`dreamconnect_call_${user.id}`, {
        config: { broadcast: { self: false } },
      })
      .on('broadcast', { event: 'call-invite' }, ({ payload }) => {
        if (!payload || callStateRef.current) return;
        setCallState({
          callId: payload.callId,
          roomId: payload.roomId,
          mode: payload.mode === 'audio' ? 'audio' : 'video',
          status: 'ringing',
          peer: {
            id: payload.from,
            full_name: payload.callerName || 'DreamConnect Member',
            avatar_path: payload.callerAvatar,
            headline: payload.callerHeadline,
          },
          isCaller: false,
        });
      })
      .on('broadcast', { event: 'call-ended' }, ({ payload }) => {
        const cur = callStateRef.current;
        if (cur && payload?.callId === cur.callId) {
          toast.info(`${cur.peer.full_name} ended the call.`);
          endCall(false);
        }
      })
      .on('broadcast', { event: 'call-declined' }, ({ payload }) => {
        const cur = callStateRef.current;
        if (cur && payload?.callId === cur.callId) {
          toast.info(`${cur.peer.full_name} is unavailable or declined the call.`);
          endCall(false);
        }
      })
      .subscribe();

    return () => {
      void supabase.removeChannel(myChannel);
    };
  }, [authMode, endCall, toast, user?.id]);

  const startCall = useCallback(
    async (peer: Pick<Profile, 'id' | 'full_name' | 'avatar_path' | 'headline'>, mode: CallMode = 'video') => {
      if (!user) {
        toast.error('Please sign in to call members.');
        return;
      }
      if (!isSupabaseConfigured || authMode !== 'supabase') {
        toast.info('Calling works for signed-in DreamConnect cloud accounts. ASIP Evaluator demo stays local.');
        return;
      }
      if (peer.id === user.id) {
        toast.info('Select another DreamConnect member to start a call.');
        return;
      }
      if (!demoStore.isConnectedWith(user.id, peer.id)) {
        toast.error(
          `Connect with ${peer.full_name} first. Audio and video calls unlock after your connection is accepted.`,
          'Connection Required'
        );
        return;
      }
      if (callStateRef.current) {
        toast.info('Finish your current call before starting a new one.');
        return;
      }

      const callId = crypto.randomUUID();
      const sortedIds = [user.id, peer.id].sort();
      const roomId = `${sortedIds[0]}_${sortedIds[1]}_${callId.slice(0, 8)}`;

      setCallState({
        callId,
        roomId,
        mode,
        status: 'calling',
        peer: {
          id: peer.id,
          full_name: peer.full_name,
          avatar_path: peer.avatar_path,
          headline: peer.headline,
        },
        isCaller: true,
      });

      const stream = await acquireUserMedia(mode);
      setLocalStream(stream);
      setIsCameraOff(mode === 'audio');

      const roomCh = subscribeToRoomSignaling(roomId, callId, true);
      if (roomCh) {
        createPeerConnection(roomCh, stream, callId);
        await new Promise<void>((resolve) => {
          const timeout = window.setTimeout(resolve, 1500);
          roomCh.subscribe((status) => {
            if (status === 'SUBSCRIBED') {
              window.clearTimeout(timeout);
              resolve();
            }
          });
        });
      }

      await sendUserSignal(peer.id, 'call-invite', {
        callId,
        roomId,
        mode,
        from: user.id,
        callerName: profile?.full_name || user.email?.split('@')[0] || 'DreamConnect Member',
        callerAvatar: profile?.avatar_path || '',
        callerHeadline: profile?.headline || '',
      });
    },
    [
      acquireUserMedia,
      authMode,
      createPeerConnection,
      profile?.avatar_path,
      profile?.full_name,
      profile?.headline,
      sendUserSignal,
      subscribeToRoomSignaling,
      toast,
      user,
    ]
  );

  const acceptIncomingCall = useCallback(
    async (overrideMode?: CallMode) => {
      const current = callStateRef.current;
      if (!current || current.status !== 'ringing') return;

      const activeMode = overrideMode || current.mode;
      const stream = await acquireUserMedia(activeMode);
      setLocalStream(stream);
      setIsCameraOff(activeMode === 'audio');

      setCallState((prev) => (prev ? { ...prev, mode: activeMode, status: 'connected' } : prev));

      const roomCh = subscribeToRoomSignaling(current.roomId, current.callId, false);
      if (roomCh) {
        createPeerConnection(roomCh, stream, current.callId);
        await new Promise<void>((resolve) => {
          const timeout = window.setTimeout(resolve, 1500);
          roomCh.subscribe((status) => {
            if (status === 'SUBSCRIBED') {
              window.clearTimeout(timeout);
              resolve();
            }
          });
        });
        await roomCh.send({
          type: 'broadcast',
          event: 'peer-joined',
          payload: { callId: current.callId, from: user?.id },
        });
      }
    },
    [acquireUserMedia, createPeerConnection, subscribeToRoomSignaling, user?.id]
  );

  const declineIncomingCall = useCallback(() => {
    const current = callStateRef.current;
    if (current) {
      void sendUserSignal(current.peer.id, 'call-declined', {
        callId: current.callId,
        from: user?.id,
      });
    }
    cleanupCallResources();
    setCallState(null);
  }, [cleanupCallResources, sendUserSignal, user?.id]);

  const toggleMic = useCallback(() => {
    const stream = localStreamRef.current;
    if (!stream) {
      setIsMicMuted((m) => !m);
      return;
    }
    const nextMuted = !isMicMuted;
    stream.getAudioTracks().forEach((t) => {
      t.enabled = !nextMuted;
    });
    setIsMicMuted(nextMuted);
  }, [isMicMuted]);

  const toggleCamera = useCallback(() => {
    const stream = localStreamRef.current;
    if (!stream) {
      setIsCameraOff((c) => !c);
      return;
    }
    const nextOff = !isCameraOff;
    stream.getVideoTracks().forEach((t) => {
      t.enabled = !nextOff;
    });
    setIsCameraOff(nextOff);
  }, [isCameraOff]);

  const toggleScreenShare = useCallback(async () => {
    if (!pcRef.current) return;
    if (isScreenSharing) {
      const videoTrack = localStreamRef.current?.getVideoTracks()[0];
      const sender = pcRef.current.getSenders().find((s) => s.track?.kind === 'video');
      if (sender && videoTrack) {
        await sender.replaceTrack(videoTrack).catch(() => {});
      }
      setIsScreenSharing(false);
      return;
    }
    if (!navigator.mediaDevices?.getDisplayMedia) {
      toast.info('Screen sharing is not supported on this device/browser.');
      return;
    }
    try {
      const display = await navigator.mediaDevices.getDisplayMedia({ video: true });
      const screenTrack = display.getVideoTracks()[0];
      const sender = pcRef.current.getSenders().find((s) => s.track?.kind === 'video');
      if (sender && screenTrack) {
        await sender.replaceTrack(screenTrack);
        screenTrack.onended = () => {
          const origTrack = localStreamRef.current?.getVideoTracks()[0];
          if (sender && origTrack) void sender.replaceTrack(origTrack);
          setIsScreenSharing(false);
        };
        setIsScreenSharing(true);
      }
    } catch {
      // user cancelled share picker
    }
  }, [isScreenSharing, toast]);

  return (
    <CallContext.Provider
      value={{
        callState,
        localStream,
        remoteStream,
        isMicMuted,
        isCameraOff,
        isScreenSharing,
        mediaNotice,
        elapsedSeconds,
        startCall,
        acceptIncomingCall,
        declineIncomingCall,
        endCall,
        toggleMic,
        toggleCamera,
        toggleScreenShare,
      }}
    >
      {children}
    </CallContext.Provider>
  );
};

export function useCall() {
  const ctx = useContext(CallContext);
  if (!ctx) throw new Error('useCall must be used inside CallProvider');
  return ctx;
}
