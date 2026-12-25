import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Users,
  UserPlus,
  Search,
  GraduationCap,
  Building2,
  CheckCircle2,
  MessageSquare,
  Phone,
  Video,
  RefreshCw,
  Undo2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCall } from '../context/CallContext';
import { demoStore } from '../services/demoStore';
import { useToast } from '../context/ToastContext';
import { Badge } from '../components/common/Badge';

export const MyNetworkPage: React.FC = () => {
  const { user, role } = useAuth();
  const { startCall } = useCall();
  const navigate = useNavigate();
  const toast = useToast();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDept, setSelectedDept] = useState('all');
  const [selectedCompany, setSelectedCompany] = useState('all');
  const [isSyncing, setIsSyncing] = useState(false);
  const [, setStoreTick] = useState(0);

  useEffect(() => {
    void demoStore.syncIfStale(user?.id, 3000);
    return demoStore.subscribe(() => setStoreTick((t) => t + 1));
  }, [user?.id]);

  const state = demoStore.getState();
  const currentUserId = user?.id || '20000000-0000-0000-0000-000000000001';

  const pendingInvitations = demoStore.getPendingInvitations(currentUserId);
  const myConnections = demoStore.getConnections(currentUserId).filter((c) => c.status === 'accepted');

  const handleAccept = (connId: string) => {
    demoStore.acceptConnection(connId);
    toast.celebrate('Connection accepted! You can now message each other directly.');
  };

  const handleIgnore = (connId: string) => {
    demoStore.ignoreConnection(connId);
    toast.info('Invitation removed.');
  };

  const handleConnect = (targetUserId: string) => {
    demoStore.sendConnectionRequest(currentUserId, targetUserId);
    toast.info('Connection request sent!');
  };

  const candidates = state.profiles.filter((p) => {
    if (p.id === currentUserId) return false;

    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      const matchName = p.full_name.toLowerCase().includes(q);
      const matchHeadline = (p.headline || '').toLowerCase().includes(q);
      const matchDept = p.department.toLowerCase().includes(q);
      if (!matchName && !matchHeadline && !matchDept) return false;
    }

    if (selectedDept !== 'all' && p.department !== selectedDept) return false;

    if (selectedCompany !== 'all') {
      const mp = state.mentorProfiles.find((m) => m.profile_id === p.id);
      if (!mp || !mp.current_company.toLowerCase().includes(selectedCompany.toLowerCase())) {
        return false;
      }
    }

    return true;
  });

  const departments = [
    'Computer Science & Engineering',
    'Information Science & Engineering',
    'Electronics & Communication',
    'Mechanical Engineering',
  ];

  const topCompanies = ['Google', 'Microsoft', 'Amazon', 'Cisco', 'Anthropic', 'Stripe'];

  return (
    <div className="min-h-screen bg-[#050505] text-[#F5F5F5] py-6 overflow-x-hidden selection:bg-[#C7FF4A] selection:text-[#050505]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

          {/* ================= LEFT SIDEBAR ================= */}
          <div className="lg:col-span-3 space-y-4">
            <div className="bg-[#0C0C0C] rounded-2xl border border-[#262626] p-4 shadow-xl">
              <h3 className="text-xs font-mono uppercase tracking-wider font-bold text-[#A1A1AA] mb-3">
                Manage My Network
              </h3>

              <div className="space-y-1 text-xs">
                <div className="flex items-center justify-between py-2 px-2.5 rounded-xl font-semibold text-white hover:bg-[#141414] cursor-pointer transition-colors">
                  <span className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-[#C7FF4A]" />
                    <span>Connections</span>
                  </span>
                  <span className="font-mono font-bold text-[#C7FF4A] tabular-nums">
                    {myConnections.length}
                  </span>
                </div>

                <div className="flex items-center justify-between py-2 px-2.5 rounded-xl text-[#A1A1AA] hover:text-white hover:bg-[#141414] cursor-pointer transition-colors">
                  <span className="flex items-center gap-2">
                    <GraduationCap className="w-4 h-4 text-[#71717A]" />
                    <span>Atria Members</span>
                  </span>
                  <span className="font-mono font-semibold text-white tabular-nums">{state.profiles.length}</span>
                </div>

                <div className="flex items-center justify-between py-2 px-2.5 rounded-xl text-[#A1A1AA] hover:text-white hover:bg-[#141414] cursor-pointer transition-colors">
                  <span className="flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-[#71717A]" />
                    <span>Partner Companies</span>
                  </span>
                  <span className="font-mono font-semibold text-white tabular-nums">
                    {new Set(state.mentorProfiles.map((m) => m.current_company).filter(Boolean)).size}
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-[#0C0C0C] rounded-2xl border border-[#262626] p-4 shadow-xl space-y-3">
              <h4 className="text-xs font-mono font-bold text-[#A1A1AA] uppercase tracking-wider">
                Filter by Company
              </h4>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedCompany('all')}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                    selectedCompany === 'all'
                      ? 'bg-[#C7FF4A] text-[#050505]'
                      : 'bg-[#141414] border border-[#262626] text-[#A1A1AA] hover:text-white hover:border-[#3f3f46]'
                  }`}
                >
                  All
                </button>
                {topCompanies.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setSelectedCompany(c)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                      selectedCompany === c
                        ? 'bg-[#C7FF4A] text-[#050505]'
                        : 'bg-[#141414] border border-[#262626] text-[#A1A1AA] hover:text-white hover:border-[#3f3f46]'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* ================= MAIN COLUMN ================= */}
          <div className="lg:col-span-9 space-y-6">
            {pendingInvitations.length > 0 && (
              <div className="bg-[#0C0C0C] rounded-2xl border border-[#C7FF4A]/30 p-5 shadow-xl">
                <div className="flex items-center justify-between mb-4 pb-2 border-b border-[#262626]">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#C7FF4A] animate-pulse" />
                    <span>Invitations ({pendingInvitations.length})</span>
                  </h3>
                  <span className="text-xs text-[#71717A] font-mono">Respond to requests</span>
                </div>

                <div className="space-y-3">
                  {pendingInvitations.map((inv) => {
                    const requester = state.profiles.find((p) => p.id === inv.requester_id);

                    return (
                      <div
                        key={inv.id}
                        className="p-3.5 rounded-xl bg-[#141414] border border-[#262626] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="flex items-start gap-3">
                          <Link to={`/in/${requester?.id || ''}`}>
                            <img
                              src={
                                requester?.avatar_path ||
                                'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150'
                              }
                              alt={requester?.full_name}
                              className="w-12 h-12 rounded-xl object-cover shrink-0 border border-[#262626]"
                            />
                          </Link>
                          <div>
                            <Link
                              to={`/in/${requester?.id || ''}`}
                              className="text-sm font-bold text-white hover:text-[#C7FF4A] flex items-center gap-1"
                            >
                              <span>{requester?.full_name || 'Atria Member'}</span>
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#C7FF4A]" />
                            </Link>
                            <p className="text-xs text-[#A1A1AA]">
                              {requester?.headline || 'Atria Institute of Technology'}
                            </p>
                            {inv.note && (
                              <p className="text-xs text-[#C7FF4A] bg-[#0C0C0C] px-2.5 py-1 rounded-md mt-1.5 border border-[#262626] italic">
                                "{inv.note}"
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                          <button
                            type="button"
                            onClick={() => handleIgnore(inv.id)}
                            className="px-3.5 py-1.5 rounded-xl border border-[#262626] bg-[#0C0C0C] text-xs font-semibold text-[#A1A1AA] hover:text-white hover:bg-[#1C1C1C] transition-colors cursor-pointer"
                          >
                            Ignore
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAccept(inv.id)}
                            className="px-4 py-1.5 rounded-xl bg-[#C7FF4A] text-[#050505] text-xs font-bold hover:bg-[#b8f53a] transition-colors cursor-pointer"
                          >
                            Accept
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="bg-[#0C0C0C] rounded-2xl border border-[#262626] p-5 shadow-xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <span>DreamConnect Alumni &amp; Peers Network</span>
                    <Badge variant="default" size="sm">
                      {candidates.length} Members
                    </Badge>
                    <button
                      type="button"
                      onClick={() => {
                        setIsSyncing(true);
                        void demoStore.syncWithSupabase(user?.id).finally(() => setIsSyncing(false));
                      }}
                      title="Refresh active Supabase contacts"
                      className="p-1.5 rounded-lg bg-[#141414] border border-[#262626] text-[#A1A1AA] hover:text-white cursor-pointer"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                    </button>
                  </h3>
                  <p className="text-xs text-[#A1A1AA] mt-0.5">
                    Matched by graduating class, engineering department, and industry roles
                  </p>
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 absolute left-3 top-2.5 text-[#71717A]" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search by name, role, company..."
                    className="w-full pl-9 pr-3 py-2 text-xs bg-[#141414] border border-[#262626] rounded-xl text-white placeholder-[#71717A] focus:outline-none focus:border-[#C7FF4A]"
                  />
                </div>
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-3 mb-5 border-b border-[#262626]">
                <button
                  type="button"
                  onClick={() => setSelectedDept('all')}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold shrink-0 transition-all cursor-pointer ${
                    selectedDept === 'all'
                      ? 'bg-[#C7FF4A] text-[#050505]'
                      : 'bg-[#141414] border border-[#262626] text-[#A1A1AA] hover:text-white'
                  }`}
                >
                  All Branches
                </button>
                {departments.map((dept) => (
                  <button
                    key={dept}
                    type="button"
                    onClick={() => setSelectedDept(dept)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold shrink-0 transition-all cursor-pointer ${
                      selectedDept === dept
                        ? 'bg-[#C7FF4A] text-[#050505]'
                        : 'bg-[#141414] border border-[#262626] text-[#A1A1AA] hover:text-white'
                    }`}
                  >
                    {dept.replace(' Engineering', '')}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {candidates.map((alum) => {
                  const mentor = state.mentorProfiles.find((m) => m.profile_id === alum.id);
                  const connStatus = demoStore.getConnectionStatus(currentUserId, alum.id);

                  return (
                    <div
                      key={alum.id}
                      className="bg-[#141414] rounded-2xl border border-[#262626] hover:border-[#C7FF4A]/40 overflow-hidden transition-all flex flex-col text-center hover-lift"
                    >
                      <div className="h-16 bg-gradient-to-r from-[#1C1C1C] via-[#141414] to-[#1C1C1C] border-b border-[#262626]" />

                      <div className="px-4 pb-4 -mt-8 flex-1 flex flex-col items-center">
                        <Link to={`/in/${alum.id}`}>
                          <img
                            src={
                              alum.avatar_path ||
                              'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'
                            }
                            alt={alum.full_name}
                            className="w-16 h-16 rounded-2xl object-cover border-2 border-[#0C0C0C] shadow-md mx-auto bg-[#0C0C0C] hover:opacity-90 transition-opacity"
                          />
                        </Link>

                        <Link
                          to={`/in/${alum.id}`}
                          className="mt-2 text-sm font-bold text-white hover:text-[#C7FF4A] flex items-center justify-center gap-1 line-clamp-1"
                        >
                          <span>{alum.full_name}</span>
                          <CheckCircle2 className="w-3 h-3 text-[#C7FF4A]" />
                        </Link>

                        <p className="text-[11px] text-[#A1A1AA] font-medium line-clamp-2 mt-0.5 min-h-[32px]">
                          {alum.headline || `Atria ${alum.department}`}
                        </p>

                        <div className="mt-2 flex items-center gap-1 text-[10px] font-mono text-[#71717A]">
                          <GraduationCap className="w-3.5 h-3.5" />
                          <span>Class of {alum.graduation_year || 2024}</span>
                        </div>

                        {mentor && (
                          <div className="mt-1 text-[10px] font-mono font-semibold text-[#C7FF4A]">
                            Open to Mentorship
                          </div>
                        )}

                        <div className="mt-4 pt-3 border-t border-[#262626] w-full space-y-2">
                          {connStatus === 'pending_received' ? (
                            (() => {
                              const incomingConn = demoStore
                                .getPendingInvitations(currentUserId)
                                .find((c) => c.requester_id === alum.id);
                              return (
                                <div className="grid grid-cols-2 gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => incomingConn && handleIgnore(incomingConn.id)}
                                    className="py-2 px-3 rounded-xl border border-[#262626] bg-[#0C0C0C] text-xs font-semibold text-[#A1A1AA] hover:text-white cursor-pointer"
                                  >
                                    Ignore
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => incomingConn && handleAccept(incomingConn.id)}
                                    className="py-2 px-3 rounded-xl bg-[#C7FF4A] text-[#050505] text-xs font-bold hover:bg-[#b8f53a] cursor-pointer"
                                  >
                                    Accept
                                  </button>
                                </div>
                              );
                            })()
                          ) : connStatus === 'pending_sent' ? (
                            <button
                              type="button"
                              onClick={() => {
                                demoStore.cancelConnectionRequest(currentUserId, alum.id);
                                toast.info(`Cancelled connection request to ${alum.full_name}`);
                              }}
                              className="w-full py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 bg-amber-500/10 text-amber-300 border border-amber-500/30 hover:bg-amber-500/20 transition-all cursor-pointer"
                            >
                              <Undo2 className="w-3.5 h-3.5" />
                              <span>Request Sent • Undo</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleConnect(alum.id)}
                              disabled={connStatus === 'connected'}
                              className={`w-full py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                                connStatus === 'connected'
                                  ? 'bg-[#0C0C0C] text-[#a5f3a8] border border-emerald-500/30 cursor-default'
                                  : 'bg-[#0C0C0C] border border-[#C7FF4A]/40 text-[#C7FF4A] hover:bg-[#C7FF4A] hover:text-[#050505]'
                              }`}
                            >
                              <UserPlus className="w-3.5 h-3.5" />
                              <span>{connStatus === 'connected' ? 'Connected' : 'Connect'}</span>
                            </button>
                          )}

                          {connStatus === 'connected' ? (
                            <div className="grid grid-cols-3 gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  const conv = demoStore.getOrCreateConversation(currentUserId, alum.id);
                                  const base = role === 'mentor' ? '/mentor/messages' : '/student/messages';
                                  navigate(`${base}?conv=${conv.id}&peer=${alum.id}`);
                                }}
                                className="py-1.5 px-2 rounded-lg bg-[#0C0C0C] border border-[#262626] hover:border-[#22c55e] text-[11px] font-semibold text-[#a5f3a8] flex items-center justify-center gap-1 cursor-pointer"
                              >
                                <MessageSquare className="w-3 h-3" />
                                <span>Chat</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => void startCall(alum, 'audio')}
                                className="py-1.5 px-2 rounded-lg bg-[#0C0C0C] border border-[#262626] hover:border-emerald-500 text-[11px] font-semibold text-emerald-400 flex items-center justify-center gap-1 cursor-pointer"
                              >
                                <Phone className="w-3 h-3" />
                                <span>Call</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => void startCall(alum, 'video')}
                                className="py-1.5 px-2 rounded-lg bg-[#0C0C0C] border border-[#262626] hover:border-sky-400 text-[11px] font-semibold text-sky-400 flex items-center justify-center gap-1 cursor-pointer"
                              >
                                <Video className="w-3 h-3" />
                                <span>Video</span>
                              </button>
                            </div>
                          ) : (
                            <p className="text-[10px] font-mono text-[#71717A] text-center">
                              Chat &amp; Calls unlock after connecting
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};
