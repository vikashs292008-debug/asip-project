import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  Calendar,
  MessageSquare,
  UserPlus,
  Star,
  Check,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { demoStore } from '../services/demoStore';
import { useToast } from '../context/ToastContext';

export const NotificationsPage: React.FC = () => {
  const { user } = useAuth();
  const toast = useToast();
  const [, setStoreTick] = useState(0);
  const [filterTab, setFilterTab] = useState<'all' | 'network' | 'mentorship' | 'jobs'>('all');

  useEffect(() => {
    void demoStore.syncIfStale(user?.id, 3000);
    return demoStore.subscribe(() => setStoreTick((t) => t + 1));
  }, [user?.id]);

  const state = demoStore.getState();
  const currentUserId = user?.id || '20000000-0000-0000-0000-000000000001';

  const userNotifications = state.notifications.filter(
    (n) => n.recipient_id === currentUserId || !n.recipient_id
  );

  const filteredNotifs = userNotifications.filter((n) => {
    if (filterTab === 'all') return true;
    if (filterTab === 'network') {
      return n.type.includes('connection') || n.type.includes('endorsed') || n.type.includes('recommendation');
    }
    if (filterTab === 'mentorship') {
      return n.type.includes('request') || n.type.includes('session') || n.type.includes('feedback');
    }
    if (filterTab === 'jobs') {
      return n.type.includes('job') || n.type.includes('application') || n.type.includes('referral');
    }
    return true;
  });

  const handleMarkAllRead = () => {
    demoStore.markAllNotificationsAsRead(currentUserId);
    toast.info('All notifications marked as read.');
  };

  const getNotifIcon = (type: string) => {
    if (type.includes('connection')) return <UserPlus className="w-4 h-4 text-[#C7FF4A]" />;
    if (type.includes('session') || type.includes('request')) return <Calendar className="w-4 h-4 text-emerald-400" />;
    if (type.includes('message')) return <MessageSquare className="w-4 h-4 text-cyan-400" />;
    if (type.includes('endorsed') || type.includes('recommendation')) return <Star className="w-4 h-4 text-amber-400" />;
    return <Bell className="w-4 h-4 text-[#C7FF4A]" />;
  };

  return (
    <div className="min-h-screen bg-[#050505] text-[#F5F5F5] py-8 overflow-x-hidden selection:bg-[#C7FF4A] selection:text-[#050505]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#0C0C0C] p-6 rounded-2xl border border-[#262626] shadow-xl">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2.5">
              <Bell className="w-6 h-6 text-[#C7FF4A]" />
              <span>Notifications</span>
            </h1>
            <p className="text-xs text-[#A1A1AA] mt-1">
              Real-time alerts across your Atria network connections, mentorship sessions, and job referrals.
            </p>
          </div>

          <button
            type="button"
            onClick={handleMarkAllRead}
            className="text-xs font-mono font-semibold text-[#C7FF4A] hover:underline flex items-center gap-1.5 self-start sm:self-center cursor-pointer"
          >
            <Check className="w-4 h-4" />
            <span>Mark all as read</span>
          </button>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {[
            { id: 'all', label: 'All Notifications' },
            { id: 'network', label: 'Network & Endorsements' },
            { id: 'mentorship', label: 'Mentorship Sessions' },
            { id: 'jobs', label: 'Jobs & Referrals' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterTab(tab.id as any)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold shrink-0 transition-all cursor-pointer ${
                filterTab === tab.id
                  ? 'bg-[#C7FF4A] text-[#050505]'
                  : 'bg-[#0C0C0C] border border-[#262626] text-[#A1A1AA] hover:text-white hover:bg-[#141414]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="bg-[#0C0C0C] rounded-2xl border border-[#262626] shadow-xl overflow-hidden divide-y divide-[#1C1C1C]">
          {filteredNotifs.length === 0 ? (
            <div className="p-12 text-center text-[#71717A] space-y-2">
              <Bell className="w-8 h-8 mx-auto text-[#3F3F46]" />
              <p className="text-sm font-bold text-white">No notifications in this category</p>
              <p className="text-xs text-[#A1A1AA]">You are all caught up!</p>
            </div>
          ) : (
            filteredNotifs.map((n) => {
              const isUnread = !n.read_at;

              return (
                <div
                  key={n.id}
                  className={`p-4 sm:p-5 flex items-start gap-4 transition-colors ${
                    isUnread
                      ? 'bg-[#141414]/80 border-l-2 border-[#C7FF4A]'
                      : 'hover:bg-[#141414]/50'
                  }`}
                >
                  <div className="w-10 h-10 rounded-xl bg-[#141414] border border-[#262626] flex items-center justify-center shrink-0">
                    {getNotifIcon(n.type)}
                  </div>

                  <div className="flex-1 space-y-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-bold text-white truncate">{n.title}</h4>
                      <span className="text-[10px] font-mono text-[#71717A] shrink-0">
                        {new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>

                    <p className="text-xs text-[#A1A1AA] leading-relaxed">{n.body}</p>

                    <div className="pt-2 flex flex-wrap items-center gap-2">
                      {n.type.includes('connection') ? (
                        (() => {
                          const pendingInv = demoStore
                            .getPendingInvitations(currentUserId)
                            .find((inv) => inv.id === n.related_entity_id);
                          if (pendingInv) {
                            return (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    demoStore.acceptConnection(pendingInv.id);
                                    demoStore.markNotificationAsRead(n.id);
                                    toast.celebrate('Connection accepted! Chat & Calls unlocked.');
                                  }}
                                  className="px-3 py-1 rounded-lg text-xs font-bold bg-[#22c55e] text-[#07110b] hover:bg-[#16a34a] cursor-pointer"
                                >
                                  Accept Connection
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    demoStore.ignoreConnection(pendingInv.id);
                                    demoStore.markNotificationAsRead(n.id);
                                    toast.info('Connection request ignored.');
                                  }}
                                  className="px-3 py-1 rounded-lg text-xs font-semibold bg-[#141414] border border-[#262626] text-[#A1A1AA] hover:text-white cursor-pointer"
                                >
                                  Ignore
                                </button>
                              </>
                            );
                          }
                          return (
                            <Link
                              to="/find-people"
                              className="px-3 py-1 rounded-lg text-xs font-bold bg-[#C7FF4A] text-[#050505] hover:bg-[#b8f53a]"
                            >
                              Find People &amp; Network
                            </Link>
                          );
                        })()
                      ) : n.related_entity_type === 'call' ? (
                        <Link
                          to="/messages"
                          className="px-3 py-1 rounded-lg text-xs font-bold bg-[#22c55e] text-[#07110b] hover:bg-[#16a34a]"
                        >
                          Open Chat / Call Back
                        </Link>
                      ) : n.type.includes('session') ? (
                        <Link
                          to="/mentorship?tab=sessions"
                          className="px-3 py-1 rounded-lg text-xs font-bold bg-[#C7FF4A] text-[#050505] hover:bg-[#b8f53a]"
                        >
                          View Session
                        </Link>
                      ) : n.type.includes('message') ? (
                        <Link
                          to="/messages"
                          className="px-3 py-1 rounded-lg text-xs font-bold bg-[#C7FF4A] text-[#050505] hover:bg-[#b8f53a]"
                        >
                          Open Chat
                        </Link>
                      ) : (
                        <Link
                          to="/community"
                          className="text-xs font-bold text-[#C7FF4A] hover:underline flex items-center gap-1"
                        >
                          <span>Open Community</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
