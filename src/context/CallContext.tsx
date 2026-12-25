import React, { createContext, useContext, useState, useRef, useEffect, useCallback } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { demoStore } from '../services/demoStore';
import { supabaseService } from '../services/supabaseService';
import { backendApi } from '../services/apiClient';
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
  email?: string;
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
  notificationPermission: NotificationPermission | 'unsupported';
  requestNotificationPermission: () => Promise<NotificationPermission | 'unsupported'>;
  startCall: (
    peer: Pick<Profile, 'id' | 'full_name' | 'avatar_path' | 'headline' | 'email'>,
    mode?: CallMode
  ) => Promise<void>;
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

function escapeHtml(raw: string): string {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function playGentleRingTone() {
  if (typeof window === 'undefined') return;
  const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
  if (!AudioCtx) return;
  try {
    const ctx = new AudioCtx();
    const playTone = (freq: number, start: number, dur: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.08, start + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + dur);
    };
    const now = ctx.currentTime;
    playTone(659.25, now, 0.28);
    playTone(880, now + 0.3, 0.36);
    setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 900);
  } catch {
    // Autoplay blocked before user gesture
  }
}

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
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission | 'unsupported'>(
    () => (typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported')
  );

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const roomChannelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const callStateRef = useRef<ActiveCallState | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const pendingIceRef = useRef<RTCIceCandidateInit[]>([]);
  const heartbeatRef = useRef<number | null>(null);
  const handledUrlCallRef = useRef<string | null>(null);

  useEffect(() => {
    callStateRef.current = callState;
  }, [callState]);

  useEffect(() => {
    localStreamRef.current = localStream;
  }, [localStream]);

  const requestNotificationPermission = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotificationPermission('unsupported');
      return 'unsupported' as const;
    }
    try {
      const perm = await Notification.requestPermission();
      setNotificationPermission(perm);
      return perm;
    } catch {
      return notificationPermission;
    }
  }, [notificationPermission]);

  const fireIncomingDesktopAlert = useCallback(
    (callerName: string, mode: CallMode, callId: string) => {
      if (typeof window === 'undefined' || !('Notification' in window)) return;
      if (Notification.permission !== 'granted') return;
      try {
        const notif = new Notification(
          `Incoming DreamConnect ${mode === 'audio' ? 'Voice' : 'Video'} Call`,
          {
            body: `${callerName} is calling you now. Click to answer.`,
            tag: `dreamconnect-call-${callId}`,
            requireInteraction: true,
          }
        );
        notif.onclick = () => {
          window.focus();
          notif.close();
        };
      } catch {
        // Ignore browser notification failure
      }
    },
    []
  );

  // Audible chime + tab title alert while ringing
  useEffect(() => {
    if (callState?.status !== 'ringing') return;
    const origTitle = document.title;
    playGentleRingTone();
    document.title = `📞 Incoming Call from ${callState.peer.full_name} — DreamConnect`;
    const toneInterval = window.setInterval(() => {
      playGentleRingTone();
    }, 2600);
    return () => {
      window.clearInterval(toneInterval);
      document.title = origTitle;
    };
  }, [callState?.peer.full_name, callState?.status]);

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

  const clearHeartbeat = useCallback(() => {
    if (heartbeatRef.current) {
      window.clearInterval(heartbeatRef.current);
      heartbeatRef.current = null;
    }
  }, []);

  const cleanupCallResources = useCallback(() => {
    clearHeartbeat();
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
  }, [clearHeartbeat]);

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
      if (current) {
        const nextDbStatus = current.status === 'connected' ? 'ended' : 'missed';
        void supabaseService.updateCallInviteStatus(current.callId, nextDbStatus);
        if (notifyPeer) {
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
          clearHeartbeat();
          setCallState((prev) => (prev ? { ...prev, status: 'connected' } : prev));
        }
      };

      pcRef.current = pc;
      return pc;
    },
    [clearHeartbeat, user?.id]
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
          clearHeartbeat();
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
          clearHeartbeat();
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
    [clearHeartbeat, endCall, toast, user?.id]
  );

  // Helper to populate incoming ring screen cleanly (from Broadcast, Postgres `call_invites`, or URL link)
  const triggerIncomingRing = useCallback(
    (params: {
      callId: string;
      roomId: string;
      mode: CallMode;
      callerId: string;
      callerName?: string;
      callerAvatar?: string;
      callerHeadline?: string;
    }) => {
      if (callStateRef.current) return;
      const storedCaller = demoStore.getProfile(params.callerId);
      const callerName = params.callerName || storedCaller?.full_name || 'DreamConnect Member';
      setCallState({
        callId: params.callId,
        roomId: params.roomId,
        mode: params.mode,
        status: 'ringing',
        peer: {
          id: params.callerId,
          full_name: callerName,
          avatar_path: params.callerAvatar || storedCaller?.avatar_path,
          headline: params.callerHeadline || storedCaller?.headline,
        },
        isCaller: false,
      });
      fireIncomingDesktopAlert(callerName, params.mode, params.callId);
    },
    [fireIncomingDesktopAlert]
  );

  // Check active `call_invites` in Postgres & deep link (?answerCall=...) when user opens or returns to website
  const checkActivePendingCalls = useCallback(async () => {
    if (!user?.id || !isSupabaseConfigured || authMode !== 'supabase') return;
    if (callStateRef.current) return;

    if (typeof window !== 'undefined') {
      const qs = new URLSearchParams(window.location.search);
      const ansCallId = qs.get('answerCall');
      const callerId = qs.get('caller');
      const roomId = qs.get('room');
      const mode = qs.get('mode') === 'audio' ? 'audio' : 'video';
      if (ansCallId && callerId && roomId && handledUrlCallRef.current !== ansCallId) {
        handledUrlCallRef.current = ansCallId;
        triggerIncomingRing({ callId: ansCallId, roomId, mode, callerId });
        return;
      }
    }

    const activeInvites = await supabaseService.getPendingCallInvitesForUser(user.id);
    if (activeInvites.length > 0 && !callStateRef.current) {
      const inv = activeInvites[0];
      triggerIncomingRing({
        callId: inv.id,
        roomId: inv.room_id,
        mode: inv.mode === 'audio' ? 'audio' : 'video',
        callerId: inv.caller_id,
      });
    }
  }, [authMode, triggerIncomingRing, user?.id]);

  // Listen for incoming calls via Realtime Broadcast + Postgres `call_invites` + focus checks
  useEffect(() => {
    if (!user?.id || !isSupabaseConfigured || authMode !== 'supabase') return;

    void checkActivePendingCalls();

    const handleFocus = () => {
      void checkActivePendingCalls();
    };
    window.addEventListener('focus', handleFocus);

    const myChannel = supabase
      .channel(`dreamconnect_call_${user.id}`, {
        config: { broadcast: { self: false } },
      })
      .on('broadcast', { event: 'call-invite' }, ({ payload }) => {
        if (!payload) return;
        triggerIncomingRing({
          callId: payload.callId,
          roomId: payload.roomId,
          mode: payload.mode === 'audio' ? 'audio' : 'video',
          callerId: payload.from,
          callerName: payload.callerName,
          callerAvatar: payload.callerAvatar,
          callerHeadline: payload.callerHeadline,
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
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'call_invites' },
        (payload) => {
          const row = payload.new as any;
          if (!row) return;
          if (row.callee_id === user.id && row.status === 'ringing' && !callStateRef.current) {
            triggerIncomingRing({
              callId: row.id,
              roomId: row.room_id,
              mode: row.mode === 'audio' ? 'audio' : 'video',
              callerId: row.caller_id,
            });
          } else if (
            callStateRef.current &&
            row.id === callStateRef.current.callId &&
            (row.status === 'ended' || row.status === 'missed' || row.status === 'declined')
          ) {
            endCall(false);
          }
        }
      )
      .subscribe();

    return () => {
      window.removeEventListener('focus', handleFocus);
      void supabase.removeChannel(myChannel);
    };
  }, [authMode, checkActivePendingCalls, endCall, toast, triggerIncomingRing, user?.id]);

  const startCall = useCallback(
    async (
      peer: Pick<Profile, 'id' | 'full_name' | 'avatar_path' | 'headline' | 'email'>,
      mode: CallMode = 'video'
    ) => {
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

      if (notificationPermission === 'default') {
        void requestNotificationPermission();
      }

      const callId = crypto.randomUUID();
      const sortedIds = [user.id, peer.id].sort();
      const roomId = `${sortedIds[0]}_${sortedIds[1]}_${callId.slice(0, 8)}`;
      const callerName = profile?.full_name || user.email?.split('@')[0] || 'DreamConnect Member';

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
          email: peer.email,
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

      const invitePayload = {
        callId,
        roomId,
        mode,
        from: user.id,
        callerName,
        callerAvatar: profile?.avatar_path || '',
        callerHeadline: profile?.headline || '',
      };

      // 1. Persist call invite in Supabase for offline / returning users
      void supabaseService.createCallInvite({
        id: callId,
        room_id: roomId,
        caller_id: user.id,
        callee_id: peer.id,
        mode,
      });

      // 2. Log notification in recipient's DreamConnect bell & Postgres
      demoStore.addNotification({
        recipient_id: peer.id,
        type: 'session_scheduled',
        title: `Incoming ${mode === 'video' ? 'Video' : 'Voice'} Call from ${callerName}`,
        body: `Open DreamConnect to answer or call ${callerName} back.`,
        related_entity_type: 'call',
        related_entity_id: callId,
      });

      // 3. Send real-time invite + repeat heartbeat every 4s for 60s so user opening link catches it live
      await sendUserSignal(peer.id, 'call-invite', invitePayload);
      clearHeartbeat();
      let ticks = 0;
      heartbeatRef.current = window.setInterval(() => {
        ticks += 1;
        const cur = callStateRef.current;
        if (!cur || cur.callId !== callId || cur.status !== 'calling' || ticks > 15) {
          clearHeartbeat();
          return;
        }
        void sendUserSignal(peer.id, 'call-invite', invitePayload);
      }, 4000);

      // 4. Send instant Email Call Alert when peer is out of the website
      const targetEmail = peer.email?.trim();
      if (targetEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail) && !targetEmail.includes('.archived.')) {
        const origin = typeof window !== 'undefined' ? window.location.origin : 'https://atria-community-in.vercel.app';
        const answerUrl = `${origin}/messages?answerCall=${encodeURIComponent(callId)}&caller=${encodeURIComponent(
          user.id
        )}&room=${encodeURIComponent(roomId)}&mode=${mode}`;
        void backendApi.sendEmail({
          to: targetEmail,
          subject: `${callerName} is calling you on DreamConnect`,
          html: `
            <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;background:#07110b;color:#f0fdf4;border:1px solid #22c55e;border-radius:16px;">
              <h2 style="color:#a5f3a8;margin:0 0 10px;">Incoming DreamConnect ${mode === 'video' ? 'Video' : 'Voice'} Call</h2>
              <p style="margin:0 0 18px;color:#d1fae5;font-size:14px;">
                <strong>${escapeHtml(callerName)}</strong> is calling you on DreamConnect right now.
              </p>
              <a href="${answerUrl}" style="display:inline-block;padding:12px 22px;background:#22c55e;color:#07110b;font-weight:700;text-decoration:none;border-radius:10px;font-size:14px;">
                Answer Call on DreamConnect
              </a>
              <p style="margin:18px 0 0;font-size:12px;color:#86efac;">
                If the call already ended before you open the link, you can message or call ${escapeHtml(callerName)} back directly inside DreamConnect.
              </p>
            </div>
          `,
        });
      }
    },
    [
      acquireUserMedia,
      authMode,
      clearHeartbeat,
      createPeerConnection,
      notificationPermission,
      profile?.avatar_path,
      profile?.full_name,
      profile?.headline,
      requestNotificationPermission,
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
      void supabaseService.updateCallInviteStatus(current.callId, 'accepted');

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
      void supabaseService.updateCallInviteStatus(current.callId, 'declined');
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
        notificationPermission,
        requestNotificationPermission,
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
