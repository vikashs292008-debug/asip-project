import React, { useEffect, useRef } from 'react';
import {
  Phone,
  PhoneOff,
  Video,
  VideoOff,
  Mic,
  MicOff,
  MonitorUp,
  Volume2,
  ShieldCheck,
} from 'lucide-react';
import { useCall } from '../../context/CallContext';

export const GlobalCallOverlay: React.FC = () => {
  const {
    callState,
    localStream,
    remoteStream,
    isMicMuted,
    isCameraOff,
    isScreenSharing,
    mediaNotice,
    elapsedSeconds,
    acceptIncomingCall,
    declineIncomingCall,
    endCall,
    toggleMic,
    toggleCamera,
    toggleScreenShare,
  } = useCall();

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = localStream || null;
    }
  }, [localStream, callState?.status]);

  useEffect(() => {
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = remoteStream || null;
    }
    if (remoteAudioRef.current) {
      remoteAudioRef.current.srcObject = remoteStream || null;
    }
  }, [remoteStream, callState?.status]);

  if (!callState) return null;

  const mins = String(Math.floor(elapsedSeconds / 60)).padStart(2, '0');
  const secs = String(elapsedSeconds % 60).padStart(2, '0');

  if (callState.status === 'ringing') {
    return (
      <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/70 backdrop-blur-md">
        <div className="w-full max-w-sm rounded-3xl surface-panel border border-emerald-400/35 p-6 text-center shadow-2xl space-y-5">
          <div className="relative inline-block">
            <img
              src={
                callState.peer.avatar_path ||
                'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'
              }
              alt={callState.peer.full_name}
              className="w-24 h-24 rounded-full object-cover border-4 border-[#a5f3a8]/60 shadow-lg mx-auto"
            />
            <span className="absolute bottom-1 right-1 w-5 h-5 rounded-full bg-[#22c55e] border-2 border-[#07110b] animate-ping" />
          </div>

          <div className="space-y-1">
            <p className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-accent)]">
              Incoming DreamConnect {callState.mode === 'audio' ? 'Voice' : 'Video'} Call
            </p>
            <h3 className="text-xl font-bold text-[var(--text-primary)]">{callState.peer.full_name}</h3>
            {callState.peer.headline && (
              <p className="text-xs text-[var(--text-secondary)] truncate">{callState.peer.headline}</p>
            )}
          </div>

          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={declineIncomingCall}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-red-500 hover:bg-red-600 text-white text-xs font-bold cursor-pointer transition-colors"
            >
              <PhoneOff className="w-4 h-4" />
              <span>Decline</span>
            </button>
            <button
              type="button"
              onClick={() => void acceptIncomingCall('audio')}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer transition-colors"
            >
              <Phone className="w-4 h-4" />
              <span>Audio</span>
            </button>
            <button
              type="button"
              onClick={() => void acceptIncomingCall('video')}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-[#22c55e] hover:bg-[#16a34a] text-[#07110b] text-xs font-bold cursor-pointer transition-colors"
            >
              <Video className="w-4 h-4" />
              <span>Video</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const hasRemoteVideo = (remoteStream?.getVideoTracks().length || 0) > 0;
  const hasLocalVideo = (localStream?.getVideoTracks().length || 0) > 0 && !isCameraOff;

  return (
    <div className="fixed inset-0 z-[70] bg-black/85 backdrop-blur-lg flex flex-col text-white">
      <audio ref={remoteAudioRef} autoPlay playsInline className="hidden" />

      {/* Header */}
      <div className="px-4 sm:px-6 py-3.5 border-b border-white/10 flex items-center justify-between bg-[#07110b]/90">
        <div className="flex items-center gap-3 min-w-0">
          <img
            src={
              callState.peer.avatar_path ||
              'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120'
            }
            alt={callState.peer.full_name}
            className="w-9 h-9 rounded-full object-cover border border-[#a5f3a8]/40 shrink-0"
          />
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-white truncate">{callState.peer.full_name}</h3>
            <p className="text-[11px] font-mono text-[#a5f3a8] flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>
                {callState.status === 'calling'
                  ? 'Ringing peer...'
                  : `DreamConnect WebRTC • ${mins}:${secs}`}
              </span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => endCall(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-500 hover:bg-red-600 text-white text-xs font-bold cursor-pointer transition-colors"
        >
          <PhoneOff className="w-4 h-4" />
          <span>End Call</span>
        </button>
      </div>

      {/* Media Notice */}
      {mediaNotice && (
        <div className="px-4 py-2 text-center text-xs bg-amber-500/15 text-amber-200 border-b border-amber-500/30">
          {mediaNotice}
        </div>
      )}

      {/* Main Stage */}
      <div className="flex-1 relative flex items-center justify-center p-4 sm:p-6 overflow-hidden">
        {hasRemoteVideo ? (
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            className="w-full h-full max-w-5xl rounded-2xl object-cover bg-black border border-white/10 shadow-2xl"
          />
        ) : (
          <div className="flex flex-col items-center justify-center text-center space-y-4">
            <div className="relative">
              <img
                src={
                  callState.peer.avatar_path ||
                  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200'
                }
                alt={callState.peer.full_name}
                className="w-32 h-32 sm:w-40 sm:h-40 rounded-full object-cover border-4 border-[#a5f3a8]/50 shadow-2xl"
              />
              <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#07110b] border border-[#a5f3a8]/40 text-[11px] font-mono text-[#a5f3a8]">
                <Volume2 className="w-3.5 h-3.5 animate-pulse" />
                <span>{callState.status === 'calling' ? 'Calling...' : 'Voice Active'}</span>
              </span>
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">{callState.peer.full_name}</h2>
              <p className="text-xs text-zinc-400 mt-1">
                {callState.status === 'calling'
                  ? 'Waiting for peer to answer on DreamConnect...'
                  : 'Audio stream active • Keep your tab open to talk live'}
              </p>
            </div>
          </div>
        )}

        {/* Local Self-View PiP */}
        <div className="absolute bottom-6 right-6 w-36 sm:w-52 aspect-video rounded-2xl overflow-hidden bg-[#07110b] border border-white/20 shadow-2xl flex items-center justify-center">
          {hasLocalVideo ? (
            <video
              ref={localVideoRef}
              autoPlay
              muted
              playsInline
              className="w-full h-full object-cover scale-x-[-1]"
            />
          ) : (
            <div className="flex flex-col items-center justify-center text-zinc-400 text-[11px] gap-1">
              <VideoOff className="w-5 h-5" />
              <span>You {isMicMuted ? '(Muted)' : ''}</span>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Controls */}
      <div className="px-4 py-4 border-t border-white/10 bg-[#07110b]/90 flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={toggleMic}
          title={isMicMuted ? 'Unmute Mic' : 'Mute Mic'}
          className={`p-3.5 rounded-2xl border transition-colors cursor-pointer ${
            isMicMuted
              ? 'bg-red-500/20 border-red-500/40 text-red-300'
              : 'bg-white/10 border-white/15 text-white hover:bg-white/15'
          }`}
        >
          {isMicMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
        </button>

        <button
          type="button"
          onClick={toggleCamera}
          title={isCameraOff ? 'Turn Camera On' : 'Turn Camera Off'}
          className={`p-3.5 rounded-2xl border transition-colors cursor-pointer ${
            isCameraOff
              ? 'bg-red-500/20 border-red-500/40 text-red-300'
              : 'bg-white/10 border-white/15 text-white hover:bg-white/15'
          }`}
        >
          {isCameraOff ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
        </button>

        <button
          type="button"
          onClick={() => void toggleScreenShare()}
          title="Share Screen"
          className={`p-3.5 rounded-2xl border transition-colors cursor-pointer ${
            isScreenSharing
              ? 'bg-[#22c55e] text-[#07110b] border-[#a5f3a8]'
              : 'bg-white/10 border-white/15 text-white hover:bg-white/15'
          }`}
        >
          <MonitorUp className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={() => endCall(true)}
          title="Hang Up"
          className="px-5 py-3.5 rounded-2xl bg-red-500 hover:bg-red-600 text-white font-bold text-xs flex items-center gap-2 cursor-pointer transition-colors"
        >
          <PhoneOff className="w-5 h-5" />
          <span>End</span>
        </button>
      </div>
    </div>
  );
};
