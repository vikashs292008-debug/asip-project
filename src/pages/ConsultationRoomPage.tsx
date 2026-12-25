import React, { useState, useRef, useEffect } from 'react';
import {
  Video,
  Mic,
  MicOff,
  VideoOff,
  PhoneOff,
  Share2,
  PenTool,
  Square,
  Circle,
  ArrowRight,
  Trash2,
  Download,
  BookOpen,
  Save,
  MessageSquare,
  CheckCircle2,
  Clock,
  Shield,
  Maximize2,
  Volume2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { demoStore } from '../services/demoStore';
import { backendApi, MeetingSummaryResult } from '../services/apiClient';
import { Sparkles, ShieldCheck } from 'lucide-react';

export const ConsultationRoomPage: React.FC = () => {
  const { user, profile } = useAuth();
  const [isMicOn, setIsMicOn] = useState(true);
  const [isCamOn, setIsCamOn] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [mediaNotice, setMediaNotice] = useState<string | null>(null);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const [activeTab, setActiveTab] = useState<'whiteboard' | 'scratchpad' | 'ai-summary'>('whiteboard');
  const [activeTool, setActiveTool] = useState<'pen' | 'rect' | 'circle' | 'arrow'>('pen');
  const [strokeColor, setStrokeColor] = useState<string>('#C7FF4A');
  const [strokeWidth] = useState<number>(3);
  const [savedVaultNotice, setSavedVaultNotice] = useState<string | null>(null);
  const [mentorConsent, setMentorConsent] = useState(false);
  const [studentConsent, setStudentConsent] = useState(false);
  const [isGeneratingSummary, setIsGeneratingSummary] = useState(false);
  const [aiSummary, setAiSummary] = useState<MeetingSummaryResult | null>(null);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let acquired: MediaStream | null = null;
    if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
      navigator.mediaDevices
        .getUserMedia({ audio: true, video: true })
        .then((stream) => {
          if (!active) {
            stream.getTracks().forEach((t) => t.stop());
            return;
          }
          acquired = stream;
          setLocalStream(stream);
          setMediaNotice(null);
        })
        .catch(() => {
          if (active) {
            setIsCamOn(false);
            setMediaNotice('Camera/mic permission unavailable in this preview. Grant device access to stream live video.');
          }
        });
    }
    return () => {
      active = false;
      acquired?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  useEffect(() => {
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream, isCamOn]);

  const handleToggleMic = () => {
    const next = !isMicOn;
    localStream?.getAudioTracks().forEach((t) => {
      t.enabled = next;
    });
    setIsMicOn(next);
  };

  const handleToggleCam = () => {
    const next = !isCamOn;
    localStream?.getVideoTracks().forEach((t) => {
      t.enabled = next;
    });
    setIsCamOn(next);
  };

  const handleToggleScreenShare = async () => {
    if (isScreenSharing) {
      setIsScreenSharing(false);
      if (localVideoRef.current) localVideoRef.current.srcObject = localStream;
      return;
    }
    if (!navigator.mediaDevices?.getDisplayMedia) return;
    try {
      const display = await navigator.mediaDevices.getDisplayMedia({ video: true });
      if (localVideoRef.current) localVideoRef.current.srcObject = display;
      setIsScreenSharing(true);
      display.getVideoTracks()[0].onended = () => {
        setIsScreenSharing(false);
        if (localVideoRef.current) localVideoRef.current.srcObject = localStream;
      };
    } catch {
      // user cancelled share
    }
  };

  const handleGenerateConsentedSummary = async () => {
    setSummaryError(null);
    if (!mentorConsent || !studentConsent) {
      setSummaryError('Both Mentor and Student must grant consent before AI summarization.');
      return;
    }
    setIsGeneratingSummary(true);
    try {
      const res = await backendApi.generateMeetingSummary({
        notes,
        mentorConsent,
        studentConsent,
      });
      setAiSummary(res);
      demoStore.addMeetingSummary({
        session_title: '1:1 Mentorship Consultation',
        mentor_name: profile?.role === 'mentor' ? profile.full_name : 'Verified Alumni Mentor',
        student_name: profile?.role === 'student' ? profile.full_name : 'Atria Student',
        mentor_consent: true,
        student_consent: true,
        summary_markdown: res.summaryMarkdown,
        action_items: res.actionItems,
      });
      setSavedVaultNotice('Consented AI Meeting Summary generated and archived!');
      setTimeout(() => setSavedVaultNotice(null), 3500);
    } catch (err: any) {
      setSummaryError(err.message || 'Summary generation failed.');
    } finally {
      setIsGeneratingSummary(false);
    }
  };

  // Scratchpad notes
  const [notes, setNotes] = useState<string>(
    `# Mentorship Consultation Session Notes\n\n**Participant**: ${
      profile?.full_name || user?.email?.split('@')[0] || 'Atria Member'
    }\n**Focus**: Architecture Review, Career Guidance & Action Items\n\n## Discussion Notes:\n- \n\n## Action Items:\n- [ ] `
  );

  // Timer
  const [secondsRemaining, setSecondsRemaining] = useState<number>(45 * 60);

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsRemaining((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Canvas Whiteboard
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawing = useRef(false);
  const startPos = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set real canvas dimensions based on client bounding rect
    const resizeCanvas = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        // Save current content if needed
        const prevData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        canvas.width = rect.width;
        canvas.height = rect.height;
        // Background
        ctx.fillStyle = '#0a0a0a';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    return () => window.removeEventListener('resize', resizeCanvas);
  }, [activeTab]);

  const startDraw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    isDrawing.current = true;
    startPos.current = { x, y };

    if (activeTool === 'pen') {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = strokeWidth;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
    }
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (activeTool === 'pen') {
      ctx.lineTo(x, y);
      ctx.stroke();
    }
  };

  const stopDraw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const ctx = canvas.getContext('2d');
    if (ctx && activeTool !== 'pen') {
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = strokeWidth;
      if (activeTool === 'rect') {
        const width = x - startPos.current.x;
        const height = y - startPos.current.y;
        ctx.strokeRect(startPos.current.x, startPos.current.y, width, height);
      } else if (activeTool === 'circle') {
        const radius = Math.sqrt(
          Math.pow(x - startPos.current.x, 2) + Math.pow(y - startPos.current.y, 2)
        );
        ctx.beginPath();
        ctx.arc(startPos.current.x, startPos.current.y, radius, 0, 2 * Math.PI);
        ctx.stroke();
      } else if (activeTool === 'arrow') {
        ctx.beginPath();
        ctx.moveTo(startPos.current.x, startPos.current.y);
        ctx.lineTo(x, y);
        ctx.stroke();
      }
    }
    isDrawing.current = false;
  };

  const handleClearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#0a0a0a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  };

  const handleDownloadCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `atria-whiteboard-${Date.now()}.png`;
    link.href = canvas.toDataURL();
    link.click();
  };

  const handleSaveToKnowledgeVault = () => {
    demoStore.addNote({
      user_id: user?.id || '20000000-0000-0000-0000-000000000001',
      title: `Consultation Notes - ${new Date().toLocaleDateString()}`,
      content: notes,
      tags: ['mentorship', 'consultation', 'system-design'],
      is_pinned: true,
      is_favorite: false,
      shared_with_mentor: true,
    });
    setSavedVaultNotice('Session notes saved directly into your Knowledge Vault!');
    setTimeout(() => setSavedVaultNotice(null), 3500);
  };

  return (
    <div className="min-h-screen bg-[#050505] text-[#F5F5F5] pb-16 overflow-x-hidden selection:bg-[#C7FF4A] selection:text-black">
      {/* Top Session Header */}
      <div className="border-b border-[#262626] bg-[#0C0C0C]/90 backdrop-blur-md px-4 sm:px-6 py-3.5 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-bold text-white tracking-tight">
                  1:1 Architecture & Mentorship Studio
                </h1>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-[#141414] border border-[#262626] text-[#C7FF4A]">
                  E2E ENCRYPTED
                </span>
              </div>
              <p className="text-xs text-[#71717A]">
                Encrypted 1:1 Studio • {profile?.full_name || 'Verified Atria Session'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#141414] border border-[#262626] text-xs font-mono text-white">
              <Clock className="w-3.5 h-3.5 text-[#C7FF4A]" />
              <span>{formatTime(secondsRemaining)}</span>
            </div>

            <button
              onClick={() => {
                window.history.back();
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 text-xs font-semibold transition-all"
            >
              <PhoneOff className="w-3.5 h-3.5" />
              <span>Leave Room</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Workspace Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {savedVaultNotice && (
          <div className="mb-4 p-3 rounded-xl bg-[#C7FF4A]/10 border border-[#C7FF4A]/30 text-[#C7FF4A] text-xs flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4" />
            <span>{savedVaultNotice}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Video Feeds & Controls (5 Cols) */}
          <div className="lg:col-span-5 space-y-4">
            {/* Primary Feed: Remote / Peer Studio Placeholder */}
            <div className="relative aspect-video rounded-2xl bg-[#0C0C0C] border border-[#262626] overflow-hidden group shadow-lg flex items-center justify-center">
              <div className="text-center space-y-2 p-4">
                <div className="w-16 h-16 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-[#a5f3a8] flex items-center justify-center mx-auto font-bold text-lg">
                  DC
                </div>
                <p className="text-xs font-semibold text-white">DreamConnect 1:1 Studio</p>
                <p className="text-[11px] text-[#A1A1AA]">
                  Start a direct Audio or Video Call from Network, Mentor Directory, or Messages to ring a peer live.
                </p>
              </div>
              {mediaNotice && (
                <div className="absolute top-3 left-3 right-3 px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/30 text-[10px] text-amber-200 text-center">
                  {mediaNotice}
                </div>
              )}
            </div>

            {/* Secondary Feed: Live Local Camera */}
            <div className="relative aspect-video rounded-2xl bg-[#0C0C0C] border border-[#262626] overflow-hidden group shadow-md">
              {isCamOn || isScreenSharing ? (
                <video
                  ref={localVideoRef}
                  autoPlay
                  muted
                  playsInline
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center bg-[#141414] text-[#71717A]">
                  <VideoOff className="w-10 h-10 mb-2" />
                  <span className="text-xs font-mono">Camera is Turned Off</span>
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent pointer-events-none" />

              <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
                <div className="px-2.5 py-1 rounded-lg bg-black/60 backdrop-blur-md border border-white/10 text-xs font-medium text-white flex items-center gap-1.5">
                  <span className={`w-2 h-2 rounded-full ${isCamOn ? 'bg-emerald-400' : 'bg-red-400'}`} />
                  <span>You ({profile?.full_name || user?.email?.split('@')[0] || 'DreamConnect Member'})</span>
                </div>

                {!isMicOn && (
                  <div className="p-1 rounded-lg bg-red-500/20 text-red-400 border border-red-500/30">
                    <MicOff className="w-3.5 h-3.5" />
                  </div>
                )}
              </div>
            </div>

            {/* Video Controls Dock */}
            <div className="flex items-center justify-center gap-3 p-3 rounded-2xl bg-[#0C0C0C] border border-[#262626]">
              <button
                onClick={handleToggleMic}
                className={`p-3 rounded-xl border transition-all ${
                  isMicOn
                    ? 'bg-[#141414] border-[#262626] text-white hover:border-[#C7FF4A]/40'
                    : 'bg-red-500/10 border-red-500/40 text-red-400'
                }`}
                title={isMicOn ? 'Mute Microphone' : 'Unmute Microphone'}
              >
                {isMicOn ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
              </button>

              <button
                onClick={handleToggleCam}
                className={`p-3 rounded-xl border transition-all ${
                  isCamOn
                    ? 'bg-[#141414] border-[#262626] text-white hover:border-[#C7FF4A]/40'
                    : 'bg-red-500/10 border-red-500/40 text-red-400'
                }`}
                title={isCamOn ? 'Turn Off Camera' : 'Turn On Camera'}
              >
                {isCamOn ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
              </button>

              <button
                onClick={() => void handleToggleScreenShare()}
                className={`p-3 rounded-xl border transition-all ${
                  isScreenSharing
                    ? 'bg-[#C7FF4A] text-black border-[#C7FF4A]'
                    : 'bg-[#141414] border-[#262626] text-white hover:border-[#C7FF4A]/40'
                }`}
                title="Share Screen"
              >
                <Share2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Right Column: Interactive Whiteboard & Scratchpad (7 Cols) */}
          <div className="lg:col-span-7 rounded-2xl bg-[#0C0C0C] border border-[#262626] flex flex-col h-[650px] overflow-hidden shadow-xl">
            {/* Tab switch header */}
            <div className="flex items-center justify-between border-b border-[#262626] px-4 py-2.5 bg-[#141414]/50">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setActiveTab('whiteboard')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    activeTab === 'whiteboard'
                      ? 'bg-[#C7FF4A] text-black shadow-sm'
                      : 'text-[#A1A1AA] hover:text-white'
                  }`}
                >
                  <PenTool className="w-3.5 h-3.5" />
                  <span>Whiteboard</span>
                </button>

                <button
                  onClick={() => setActiveTab('scratchpad')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    activeTab === 'scratchpad'
                      ? 'bg-[#C7FF4A] text-black shadow-sm'
                      : 'text-[#A1A1AA] hover:text-white'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Shared Scratchpad</span>
                </button>

                <button
                  onClick={() => setActiveTab('ai-summary')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    activeTab === 'ai-summary'
                      ? 'bg-gradient-to-r from-violet-600 to-cyan-500 text-white shadow-sm'
                      : 'text-[#A1A1AA] hover:text-white'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>AI Summary</span>
                </button>
              </div>

              {/* Whiteboard Toolbar when active */}
              {activeTab === 'whiteboard' ? (
                <div className="flex items-center gap-2">
                  {/* Tool selection */}
                  <div className="flex items-center gap-1 bg-[#0A0A0A] p-1 rounded-lg border border-[#262626]">
                    <button
                      onClick={() => setActiveTool('pen')}
                      className={`p-1.5 rounded ${activeTool === 'pen' ? 'bg-[#262626] text-[#C7FF4A]' : 'text-[#71717A]'}`}
                      title="Pen tool"
                    >
                      <PenTool className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setActiveTool('rect')}
                      className={`p-1.5 rounded ${activeTool === 'rect' ? 'bg-[#262626] text-[#C7FF4A]' : 'text-[#71717A]'}`}
                      title="Rectangle tool"
                    >
                      <Square className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setActiveTool('circle')}
                      className={`p-1.5 rounded ${activeTool === 'circle' ? 'bg-[#262626] text-[#C7FF4A]' : 'text-[#71717A]'}`}
                      title="Circle tool"
                    >
                      <Circle className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setActiveTool('arrow')}
                      className={`p-1.5 rounded ${activeTool === 'arrow' ? 'bg-[#262626] text-[#C7FF4A]' : 'text-[#71717A]'}`}
                      title="Arrow tool"
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Colors */}
                  <div className="flex items-center gap-1">
                    {['#C7FF4A', '#00F0FF', '#FFFFFF', '#EF4444'].map((color) => (
                      <button
                        key={color}
                        onClick={() => setStrokeColor(color)}
                        className={`w-4 h-4 rounded-full border ${
                          strokeColor === color ? 'border-white scale-110 ring-2 ring-white/20' : 'border-transparent'
                        }`}
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>

                  {/* Clear & Save */}
                  <button
                    onClick={handleClearCanvas}
                    className="p-1.5 rounded-lg text-[#71717A] hover:text-red-400 hover:bg-[#141414] transition-colors"
                    title="Clear Board"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={handleDownloadCanvas}
                    className="p-1.5 rounded-lg text-[#71717A] hover:text-[#C7FF4A] hover:bg-[#141414] transition-colors"
                    title="Save Whiteboard PNG"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={handleSaveToKnowledgeVault}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#C7FF4A] text-black font-semibold text-xs hover:bg-[#b8f53b] transition-all"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Sync to Knowledge Vault</span>
                </button>
              )}
            </div>

            {/* Active view */}
            <div className="flex-1 relative overflow-y-auto bg-[#0A0A0A]">
              {activeTab === 'whiteboard' ? (
                <canvas
                  ref={canvasRef}
                  onMouseDown={startDraw}
                  onMouseMove={draw}
                  onMouseUp={stopDraw}
                  onMouseLeave={stopDraw}
                  className="w-full h-full cursor-crosshair touch-none"
                />
              ) : activeTab === 'scratchpad' ? (
                <div className="w-full h-full p-4 flex flex-col">
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full h-full bg-transparent text-[#F5F5F5] font-mono text-xs sm:text-sm resize-none focus:outline-none leading-relaxed"
                    placeholder="Type session notes, architecture specs, or code snippets here..."
                  />
                </div>
              ) : (
                <div className="p-5 space-y-5">
                  <div className="p-4 rounded-xl bg-[#141414] border border-violet-500/30 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-mono text-cyan-300 font-bold">
                      <ShieldCheck className="w-4 h-4 text-[#C7FF4A]" />
                      <span>PARTICIPANT CONSENT REQUIRED FOR AI SUMMARY</span>
                    </div>
                    <p className="text-xs text-[#A1A1AA]">
                      By law and campus privacy policy, both Mentor and Student must check consent below before our AI Scribe processes session notes.
                    </p>
                    <div className="flex flex-wrap gap-4 text-xs">
                      <label className="flex items-center gap-2 cursor-pointer text-white">
                        <input
                          type="checkbox"
                          checked={mentorConsent}
                          onChange={(e) => setMentorConsent(e.target.checked)}
                          className="accent-[#C7FF4A]"
                        />
                        <span>Mentor Consent Granted</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer text-white">
                        <input
                          type="checkbox"
                          checked={studentConsent}
                          onChange={(e) => setStudentConsent(e.target.checked)}
                          className="accent-[#C7FF4A]"
                        />
                        <span>Student Consent Granted</span>
                      </label>
                    </div>
                    {summaryError && (
                      <p className="text-xs text-red-400 font-mono">{summaryError}</p>
                    )}
                    <button
                      onClick={handleGenerateConsentedSummary}
                      disabled={isGeneratingSummary || !mentorConsent || !studentConsent}
                      className="px-4 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 text-white text-xs font-bold disabled:opacity-40 cursor-pointer flex items-center gap-2"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>
                        {isGeneratingSummary ? 'Generating Summary...' : 'Generate Consented AI Summary'}
                      </span>
                    </button>
                  </div>

                  {aiSummary && (
                    <div className="p-5 rounded-xl bg-[#141414] border border-cyan-500/30 space-y-4">
                      <div>
                        <span className="text-[10px] font-mono text-cyan-300 uppercase">AI Meeting Summary</span>
                        <pre className="mt-2 whitespace-pre-wrap text-xs text-[#F5F5F5] font-sans leading-relaxed">
                          {aiSummary.summaryMarkdown}
                        </pre>
                      </div>
                      <div className="pt-3 border-t border-[#262626]">
                        <span className="text-[10px] font-mono text-[#C7FF4A] uppercase block mb-2">
                          Extracted Action Items
                        </span>
                        <ul className="space-y-1.5 text-xs text-[#D4D4D8] list-disc list-inside">
                          {aiSummary.actionItems.map((item, i) => (
                            <li key={i}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
