import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  MessageSquare,
  Send,
  CheckCheck,
  Code2,
  Play,
  Pause,
  Video,
  Phone,
  Copy,
  Check,
  Volume2,
  X,
  ShieldCheck,
  Lock,
  Search,
  RefreshCw,
  UserPlus,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCall } from '../context/CallContext';
import { useToast } from '../context/ToastContext';
import { demoStore } from '../services/demoStore';
import { supabaseService } from '../services/supabaseService';
import { isSupabaseConfigured } from '../lib/supabase';

export const MessagesPage: React.FC = () => {
  const { user, authMode } = useAuth();
  const { startCall } = useCall();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const isSafeguardedSandbox = !user || authMode !== 'supabase' || !isSupabaseConfigured;
  const state = demoStore.getState();

  const [activeConvId, setActiveConvId] = useState<string | null>(searchParams.get('conv'));
  const [inputText, setInputText] = useState('');
  const [contactSearch, setContactSearch] = useState('');
  const [showNewChatPicker, setShowNewChatPicker] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [showCodeComposer, setShowCodeComposer] = useState(false);
  const [codeSnippet, setCodeSnippet] = useState('');
  const [playingVoiceId, setPlayingVoiceId] = useState<string | null>(null);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const [storeTick, forceUpdate] = useState(0);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Subscribe cleanly to reactive store updates + sync latest contacts/messages on mount
  useEffect(() => {
    const unsub = demoStore.subscribe(() => forceUpdate((n) => n + 1));
    void demoStore.syncIfStale(user?.id, 3000);
    return unsub;
  }, [user?.id]);

  // Open target conversation or peer automatically when ?conv= or ?peer= is provided
  useEffect(() => {
    const requestedConv = searchParams.get('conv');
    const requestedPeer = searchParams.get('peer');
    if (requestedPeer && user && requestedPeer !== user.id) {
      const conv = demoStore.getOrCreateConversation(user.id, requestedPeer);
      setActiveConvId(conv.id);
      return;
    }
    if (requestedConv) {
      setActiveConvId(requestedConv);
    }
  }, [searchParams, user]);

  // Sync active conversation messages from Postgres + subscribe to real-time updates
  useEffect(() => {
    if (!activeConvId) return;
    void demoStore.syncConversationMessages(activeConvId);
    return supabaseService.subscribeToConversationMessages(activeConvId, (msg) => {
      demoStore.receiveExternalMessage(msg);
      forceUpdate((n) => n + 1);
    });
  }, [activeConvId]);

  const handleManualSync = async () => {
    setIsSyncing(true);
    await demoStore.syncWithSupabase(user?.id);
    if (activeConvId) {
      await demoStore.syncConversationMessages(activeConvId);
    }
    setIsSyncing(false);
    forceUpdate((n) => n + 1);
  };

  // Conversations where user is either student or mentor (ignoring deleted/missing users)
  const myConversations = useMemo(() => {
    return state.conversations
      .filter((c) => c.student_id === user?.id || c.mentor_id === user?.id)
      .map((c) => {
        const otherUserId = c.student_id === user?.id ? c.mentor_id : c.student_id;
        const otherUser = state.profiles.find((p) => p.id === otherUserId);
        if (!otherUser) return null;
        const req = state.requests.find((r) => r.id === c.mentorship_request_id);
        const lastMsg = state.messages
          .filter((m) => m.conversation_id === c.id)
          .slice(-1)[0];

        return {
          ...c,
          otherUser,
          topic: req?.topic || 'Direct Chat',
          lastMsgText: lastMsg?.body || 'Say hello to start chatting...',
          lastMsgTime: lastMsg?.created_at || c.last_message_at || c.created_at,
        };
      })
      .filter((c): c is NonNullable<typeof c> => Boolean(c))
      .sort((a, b) => b.lastMsgTime.localeCompare(a.lastMsgTime));
  }, [state.conversations, state.messages, state.requests, state.profiles, user?.id, storeTick]);

  // All active directory members you can message or call directly
  const availableContacts = useMemo(() => {
    const q = contactSearch.trim().toLowerCase();
    return state.profiles.filter((p) => {
      if (p.id === user?.id) return false;
      if (!q) return true;
      return (
        p.full_name.toLowerCase().includes(q) ||
        (p.headline || '').toLowerCase().includes(q) ||
        (p.department || '').toLowerCase().includes(q)
      );
    });
  }, [contactSearch, state.profiles, user?.id, storeTick]);

  useEffect(() => {
    if (!activeConvId && myConversations.length > 0 && !searchParams.get('peer')) {
      setActiveConvId(myConversations[0].id);
    }
  }, [myConversations, activeConvId, searchParams]);

  const activeConversation = myConversations.find((c) => c.id === activeConvId);
  const activeMessages = useMemo(() => {
    if (!activeConvId) return [];
    return state.messages.filter((m) => m.conversation_id === activeConvId);
  }, [state.messages, activeConvId, storeTick]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeMessages.length]);

  const startDirectChat = (peerId: string) => {
    if (!user) return;
    const conv = demoStore.getOrCreateConversation(user.id, peerId);
    setActiveConvId(conv.id);
    setShowNewChatPicker(false);
    setSearchParams({ tab: 'inbox', conv: conv.id, peer: peerId });
    forceUpdate((n) => n + 1);
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConvId || !user || !inputText.trim() || isSafeguardedSandbox) return;

    demoStore.sendMessage(activeConvId, user.id, inputText.trim());
    setInputText('');
    forceUpdate((n) => n + 1);
  };

  const handleSendCodeCard = () => {
    if (!activeConvId || !user || !codeSnippet.trim() || isSafeguardedSandbox) return;
    demoStore.sendMessage(activeConvId, user.id, `\`\`\`ts\n${codeSnippet.trim()}\n\`\`\``);
    setCodeSnippet('');
    setShowCodeComposer(false);
    forceUpdate((n) => n + 1);
  };

  const handleCopyCode = (id: string, text: string) => {
    const clean = text.replace(/^```[\w]*\n?/, '').replace(/\n?```$/, '');
    navigator.clipboard.writeText(clean);
    setCopiedMsgId(id);
    setTimeout(() => setCopiedMsgId(null), 1800);
  };

  const renderMessageContent = (msgId: string, body: string, isMe: boolean) => {
    if (body.startsWith('[VOICE_NOTE:')) {
      const match = body.match(/\[VOICE_NOTE:(\d+s)\]/);
      const dur = match ? match[1] : '4s';
      const isPlaying = playingVoiceId === msgId;
      return (
        <div className="flex items-center gap-3 min-w-[200px]">
          <button
            type="button"
            onClick={() => {
              if (isPlaying) {
                setPlayingVoiceId(null);
              } else {
                setPlayingVoiceId(msgId);
                setTimeout(() => setPlayingVoiceId(null), 3000);
              }
            }}
            className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
              isMe ? 'bg-[#07110b] text-[#a5f3a8]' : 'bg-[#22c55e] text-[#07110b]'
            }`}
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
          </button>
          <div className="flex-1">
            <div className="flex items-center gap-0.5 h-4">
              {[40, 70, 50, 90, 60, 85, 45, 75, 55, 80, 35, 65].map((h, i) => (
                <div
                  key={i}
                  className={`w-1 rounded-full transition-all ${
                    isPlaying ? 'animate-pulse' : ''
                  } ${isMe ? 'bg-[#07110b]/70' : 'bg-[#22c55e]/70'}`}
                  style={{ height: `${h}%` }}
                />
              ))}
            </div>
            <div className={`text-[10px] font-mono mt-0.5 flex items-center gap-1 ${isMe ? 'text-[#07110b]/80' : 'text-[var(--text-muted)]'}`}>
              <Volume2 className="w-3 h-3" />
              <span>Voice Note • {dur}</span>
            </div>
          </div>
        </div>
      );
    }

    if (body.startsWith('```') && body.endsWith('```')) {
      const clean = body.replace(/^```[\w]*\n?/, '').replace(/\n?```$/, '');
      return (
        <div className="rounded-xl bg-[#07110b] border border-white/15 overflow-hidden my-1 max-w-full">
          <div className="flex items-center justify-between px-3 py-1.5 bg-black/50 border-b border-white/10 text-[10px] font-mono text-zinc-400">
            <span className="flex items-center gap-1 text-[#a5f3a8]">
              <Code2 className="w-3 h-3" />
              <span>CODE SNIPPET</span>
            </span>
            <button
              type="button"
              onClick={() => handleCopyCode(msgId, body)}
              className="hover:text-white flex items-center gap-1"
            >
              {copiedMsgId === msgId ? <Check className="w-3 h-3 text-[#a5f3a8]" /> : <Copy className="w-3 h-3" />}
              <span>{copiedMsgId === msgId ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
          <pre className="p-3 text-[11px] font-mono text-[#f0fdf4] overflow-x-auto whitespace-pre-wrap break-words">
            {clean}
          </pre>
        </div>
      );
    }

    return <p className="whitespace-pre-wrap break-words [word-break:break-word]">{body}</p>;
  };

  return (
    <div className="py-6 overflow-x-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="surface-panel rounded-2xl shadow-2xl overflow-hidden flex flex-col md:flex-row h-[min(78vh,740px)] min-h-[520px]">
          {/* Left Column: Conversations & Directory People */}
          <div className="w-full md:w-80 border-b md:border-b-0 md:border-r border-[var(--border-subtle)] flex flex-col max-h-72 md:max-h-none shrink-0">
            <div className="p-4 border-b border-[var(--border-subtle)] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-[var(--text-accent)]" />
                  <span>DreamConnect Chat</span>
                </h2>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void handleManualSync()}
                    title="Sync contacts & messages"
                    className="p-1.5 rounded-lg surface-inset text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowNewChatPicker((s) => !s)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#22c55e] hover:bg-[#16a34a] text-[#07110b] text-[11px] font-bold cursor-pointer"
                  >
                    <UserPlus className="w-3 h-3" />
                    <span>{showNewChatPicker ? 'Threads' : 'New Chat'}</span>
                  </button>
                </div>
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-[var(--text-muted)]" />
                <input
                  type="text"
                  value={contactSearch}
                  onChange={(e) => {
                    setContactSearch(e.target.value);
                    if (e.target.value.trim()) setShowNewChatPicker(true);
                  }}
                  placeholder="Find member to chat or call..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs surface-inset rounded-xl focus:outline-none text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-[var(--border-subtle)]">
              {showNewChatPicker ? (
                availableContacts.length === 0 ? (
                  <div className="p-6 text-center text-xs text-[var(--text-muted)]">
                    No active contacts match your search.
                  </div>
                ) : (
                  availableContacts.map((person) => {
                    const connStatus = user ? demoStore.getConnectionStatus(user.id, person.id) : 'none';
                    const isConn = connStatus === 'connected';
                    const incomingReq =
                      connStatus === 'pending_received' && user
                        ? demoStore.getPendingInvitations(user.id).find((c) => c.requester_id === person.id)
                        : null;

                    return (
                      <div
                        key={person.id}
                        className="p-3 flex items-center justify-between gap-2.5 hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => isConn && startDirectChat(person.id)}
                          className={`flex items-center gap-2.5 min-w-0 flex-1 text-left ${
                            isConn ? 'cursor-pointer' : 'cursor-default'
                          }`}
                        >
                          <img
                            src={
                              person.avatar_path ||
                              'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120'
                            }
                            alt={person.full_name}
                            className="w-9 h-9 rounded-full object-cover border border-[var(--border-subtle)] shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[var(--text-primary)] truncate">
                              {person.full_name}
                            </p>
                            <p className="text-[11px] text-[var(--text-muted)] truncate">
                              {person.headline || person.department}
                            </p>
                          </div>
                        </button>

                        <div className="flex items-center gap-1 shrink-0">
                          {isConn ? (
                            <>
                              <button
                                type="button"
                                onClick={() => startDirectChat(person.id)}
                                title="Message"
                                className="p-1.5 rounded-lg surface-inset text-[var(--text-accent)] hover:opacity-80 cursor-pointer"
                              >
                                <MessageSquare className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => void startCall(person, 'audio')}
                                title="Audio Call"
                                className="p-1.5 rounded-lg surface-inset text-emerald-500 hover:opacity-80 cursor-pointer"
                              >
                                <Phone className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => void startCall(person, 'video')}
                                title="Video Call"
                                className="p-1.5 rounded-lg surface-inset text-sky-400 hover:opacity-80 cursor-pointer"
                              >
                                <Video className="w-3.5 h-3.5" />
                              </button>
                            </>
                          ) : connStatus === 'pending_received' && incomingReq ? (
                            <button
                              type="button"
                              onClick={() => {
                                demoStore.acceptConnection(incomingReq.id);
                                toast.celebrate(`Connected with ${person.full_name}! Chat & Calls unlocked.`);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-[#22c55e] text-[#07110b] text-[11px] font-bold cursor-pointer"
                            >
                              Accept
                            </button>
                          ) : connStatus === 'pending_sent' ? (
                            <button
                              type="button"
                              onClick={() => {
                                if (!user) return;
                                demoStore.cancelConnectionRequest(user.id, person.id);
                                toast.info(`Cancelled connection request to ${person.full_name}`);
                              }}
                              className="px-2 py-1 rounded-lg surface-inset border border-amber-500/40 text-[10px] font-mono text-amber-300 hover:bg-amber-500/15 cursor-pointer"
                            >
                              Undo
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                if (!user) return;
                                demoStore.sendConnectionRequest(user.id, person.id);
                                toast.info(`Connection request sent to ${person.full_name}`);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg surface-inset text-[11px] font-semibold text-[var(--text-accent)] hover:opacity-85 cursor-pointer"
                            >
                              <UserPlus className="w-3 h-3" />
                              <span>Connect</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )
              ) : myConversations.length === 0 ? (
                <div className="p-5 text-center space-y-3">
                  <p className="text-xs text-[var(--text-muted)]">
                    No active conversations yet. Pick any DreamConnect contact to start chatting or calling.
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowNewChatPicker(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#22c55e] text-[#07110b] text-xs font-bold cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Browse Contacts ({availableContacts.length})</span>
                  </button>
                </div>
              ) : (
                myConversations.map((c) => {
                  const isActive = c.id === activeConvId;
                  return (
                    <div
                      key={c.id}
                      onClick={() => setActiveConvId(c.id)}
                      className={`p-3.5 flex items-start gap-3 cursor-pointer transition-colors ${
                        isActive
                          ? 'bg-emerald-500/10 border-l-4 border-[#22c55e]'
                          : 'hover:bg-black/5 dark:hover:bg-white/5'
                      }`}
                    >
                      <div className="relative shrink-0">
                        <img
                          src={
                            c.otherUser?.avatar_path ||
                            'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'
                          }
                          alt={c.otherUser?.full_name}
                          className="w-10 h-10 rounded-full object-cover border border-[var(--border-subtle)]"
                        />
                        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-[#07110b]" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-xs font-bold text-[var(--text-primary)] truncate">
                            {c.otherUser?.full_name}
                          </h4>
                          <span className="text-[10px] text-[var(--text-muted)] font-mono shrink-0">
                            {new Date(c.lastMsgTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="text-[11px] text-[var(--text-accent)] font-mono truncate mt-0.5">
                          {c.topic}
                        </p>
                        <p className="text-[11px] text-[var(--text-secondary)] truncate mt-0.5">
                          {c.lastMsgText}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Column: Chat History & Input */}
          <div className="flex-1 flex flex-col min-w-0 min-h-0">
            {activeConversation ? (
              <>
                {/* Chat Header */}
                <div className="p-4 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={
                        activeConversation.otherUser?.avatar_path ||
                        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'
                      }
                      alt={activeConversation.otherUser?.full_name}
                      className="w-10 h-10 rounded-full object-cover border border-[var(--border-subtle)] shrink-0"
                    />
                    <div className="min-w-0">
                      <Link
                        to={`/in/${activeConversation.otherUser.id}`}
                        className="text-sm font-bold text-[var(--text-primary)] hover:underline truncate block"
                      >
                        {activeConversation.otherUser?.full_name}
                      </Link>
                      <p className="text-[11px] text-[var(--text-secondary)] truncate">
                        {activeConversation.otherUser?.headline || activeConversation.topic}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {(() => {
                      const peerConnected = user
                        ? demoStore.isConnectedWith(user.id, activeConversation.otherUser.id)
                        : false;
                      return (
                        <>
                          <button
                            type="button"
                            disabled={!peerConnected}
                            onClick={() => void startCall(activeConversation.otherUser, 'audio')}
                            title={peerConnected ? 'Start Audio Call' : 'Connect first to enable Audio Call'}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg surface-inset text-xs font-semibold text-emerald-500 hover:opacity-85 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Audio Call</span>
                          </button>
                          <button
                            type="button"
                            disabled={!peerConnected}
                            onClick={() => void startCall(activeConversation.otherUser, 'video')}
                            title={peerConnected ? 'Start Video Call' : 'Connect first to enable Video Call'}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#22c55e] hover:bg-[#16a34a] disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold text-[#07110b] transition-all cursor-pointer"
                          >
                            <Video className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Video Call</span>
                          </button>
                        </>
                      );
                    })()}
                  </div>
                </div>

                {/* Messages Body */}
                <div className="flex-1 p-4 overflow-y-auto space-y-3">
                  {activeMessages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center text-xs text-[var(--text-muted)]">
                      <p>
                        Start a live conversation or call with{' '}
                        <strong className="text-[var(--text-primary)]">
                          {activeConversation.otherUser.full_name}
                        </strong>
                        .
                      </p>
                    </div>
                  ) : (
                    activeMessages.map((msg) => {
                      const isMe = msg.sender_id === user?.id;

                      return (
                        <div
                          key={msg.id}
                          className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                        >
                          <div
                            className={`max-w-[85%] sm:max-w-[75%] p-3 rounded-2xl text-xs leading-relaxed ${
                              isMe
                                ? 'bg-[#22c55e] text-[#07110b] font-medium rounded-br-xs'
                                : 'surface-inset text-[var(--text-primary)] rounded-bl-xs'
                            }`}
                          >
                            {renderMessageContent(msg.id, msg.body, isMe)}
                          </div>
                          <div className="flex items-center gap-1 text-[10px] text-[var(--text-muted)] font-mono mt-1 px-1">
                            <span>
                              {new Date(msg.created_at).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                            {isMe && <CheckCheck className="w-3 h-3 text-[#22c55e]" />}
                          </div>
                        </div>
                      );
                    })
                  )}

                  <div ref={messagesEndRef} />
                </div>

                {/* Code Snippet Drawer */}
                {showCodeComposer && (
                  <div className="p-3 border-t border-[var(--border-subtle)] space-y-2">
                    <div className="flex items-center justify-between text-xs font-mono text-[var(--text-accent)]">
                      <span>Attach Formatted Code Snippet</span>
                      <button
                        type="button"
                        onClick={() => setShowCodeComposer(false)}
                        className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <textarea
                      rows={3}
                      value={codeSnippet}
                      onChange={(e) => setCodeSnippet(e.target.value)}
                      placeholder="Paste code or SQL query to share..."
                      className="w-full p-2.5 rounded-xl surface-inset text-xs font-mono focus:outline-none resize-none"
                    />
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={handleSendCodeCard}
                        disabled={!codeSnippet.trim()}
                        className="px-3.5 py-1.5 rounded-lg bg-[#22c55e] text-[#07110b] font-bold text-xs disabled:opacity-40 cursor-pointer"
                      >
                        Send Code Card
                      </button>
                    </div>
                  </div>
                )}

                {/* ASIP Safeguarding Lock OR Connection Gate OR Direct Chat Input */}
                {isSafeguardedSandbox ? (
                  <div className="p-4 border-t border-emerald-500/30 bg-emerald-950/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-2.5 text-xs">
                      <Lock className="w-4 h-4 text-[#a5f3a8] shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                          <ShieldCheck className="w-3.5 h-3.5 text-[#a5f3a8]" />
                          Unmoderated Direct Messaging Locked (ASIP Demo Mode)
                        </p>
                        <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                          In sandbox/ASIP demo mode, direct messaging is locked so guidance flows through Facilitator
                          Moderation. Signed-in DreamConnect cloud accounts can chat and call directly after connecting.
                        </p>
                      </div>
                    </div>
                    <Link
                      to="/asip?phase=phase2"
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#22c55e] hover:bg-[#16a34a] text-[#07110b] text-xs font-bold shrink-0 transition-colors"
                    >
                      Go to Phase 2 Moderated Requests
                    </Link>
                  </div>
                ) : !demoStore.isConnectedWith(user?.id, activeConversation.otherUser.id) ? (
                  (() => {
                    const peerId = activeConversation.otherUser.id;
                    const peerName = activeConversation.otherUser.full_name;
                    const status = user ? demoStore.getConnectionStatus(user.id, peerId) : 'none';
                    const incoming =
                      status === 'pending_received' && user
                        ? demoStore.getPendingInvitations(user.id).find((c) => c.requester_id === peerId)
                        : null;

                    return (
                      <div className="p-4 border-t border-amber-500/30 bg-amber-950/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-start gap-2.5 text-xs">
                          <Lock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                          <div>
                            <p className="font-semibold text-[var(--text-primary)]">
                              Connect First to Chat &amp; Call with {peerName}
                            </p>
                            <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                              Direct messaging, audio calls, and video calls unlock automatically once your connection request is accepted.
                            </p>
                          </div>
                        </div>

                        {status === 'pending_received' && incoming ? (
                          <button
                            type="button"
                            onClick={() => {
                              demoStore.acceptConnection(incoming.id);
                              toast.celebrate(`Connected with ${peerName}! Chat & Calls are now unlocked.`);
                            }}
                            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#22c55e] hover:bg-[#16a34a] text-[#07110b] text-xs font-bold shrink-0 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Accept Request</span>
                          </button>
                        ) : status === 'pending_sent' ? (
                          <button
                            type="button"
                            onClick={() => {
                              if (!user) return;
                              demoStore.cancelConnectionRequest(user.id, peerId);
                              toast.info(`Cancelled connection request to ${peerName}`);
                            }}
                            className="inline-flex items-center justify-center px-3.5 py-2 rounded-xl surface-inset border border-amber-500/40 text-xs font-mono text-amber-300 hover:bg-amber-500/15 shrink-0 cursor-pointer"
                          >
                            Request Pending • Undo
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              if (!user) return;
                              demoStore.sendConnectionRequest(user.id, peerId);
                              toast.info(`Connection request sent to ${peerName}`);
                            }}
                            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#22c55e] hover:bg-[#16a34a] text-[#07110b] text-xs font-bold shrink-0 cursor-pointer"
                          >
                            <UserPlus className="w-3.5 h-3.5" />
                            <span>Send Connect Request</span>
                          </button>
                        )}
                      </div>
                    );
                  })()
                ) : (
                  <form
                    onSubmit={handleSendMessage}
                    className="p-3 border-t border-[var(--border-subtle)] flex items-center gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => setShowCodeComposer(!showCodeComposer)}
                      className={`p-2.5 rounded-xl border transition-colors shrink-0 cursor-pointer ${
                        showCodeComposer
                          ? 'bg-[#22c55e] text-[#07110b] border-[#22c55e]'
                          : 'surface-inset text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                      title="Attach Code Snippet"
                    >
                      <Code2 className="w-4 h-4" />
                    </button>

                    <input
                      type="text"
                      value={inputText}
                      onChange={(e) => setInputText(e.target.value)}
                      placeholder="Write a message..."
                      className="flex-1 min-w-0 px-4 py-2.5 text-xs surface-inset rounded-xl focus:outline-none placeholder:text-[var(--text-muted)]"
                    />
                    <button
                      type="submit"
                      disabled={!inputText.trim()}
                      aria-label="Send message"
                      className="p-2.5 bg-[#22c55e] text-[#07110b] rounded-xl hover:bg-[#16a34a] disabled:opacity-40 transition-colors shrink-0 cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </form>
                )}
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-[var(--text-muted)] text-xs space-y-3">
                <MessageSquare className="w-12 h-12 opacity-40" />
                <span>Select a conversation or click New Chat to message &amp; call any DreamConnect user.</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
