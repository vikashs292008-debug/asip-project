import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MessageSquare, Bell, Sparkles } from 'lucide-react';
import { MessagesPage } from '../MessagesPage';
import { NotificationsPage } from '../NotificationsPage';
import { useAuth } from '../../context/AuthContext';
import { demoStore } from '../../services/demoStore';

export type MessagesTab = 'inbox' | 'notifications';

export const MessagesHubPage: React.FC<{ initialTab?: MessagesTab }> = ({
  initialTab = 'inbox',
}) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const activeTab = (searchParams.get('tab') as MessagesTab) || initialTab;
  const [, setTick] = useState(0);

  useEffect(() => {
    return demoStore.subscribe(() => setTick((t) => t + 1));
  }, []);

  const unreadNotifs = user
    ? demoStore.getState().notifications.filter((n) => n.recipient_id === user.id && !n.read_at).length
    : 0;

  const setTab = (tab: MessagesTab) => setSearchParams({ tab });

  return (
    <div className="min-h-screen app-canvas pb-20">
      <div className="border-b border-white/[0.08] surface-panel border-x-0 border-t-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-4 space-y-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-[#C7FF4A] font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Module 6 • Communication Center</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight font-display">
              Direct Messaging &amp; Notification Center
            </h1>
          </div>

          <div className="flex items-center gap-1.5" role="tablist" aria-label="Communication sections">
            <button
              role="tab"
              aria-selected={activeTab === 'inbox'}
              onClick={() => setTab('inbox')}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                activeTab === 'inbox' ? 'bg-[#C7FF4A] text-[#09090B]' : 'surface-inset text-zinc-400 hover:text-white'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Direct Messages</span>
            </button>
            <button
              role="tab"
              aria-selected={activeTab === 'notifications'}
              onClick={() => setTab('notifications')}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                activeTab === 'notifications' ? 'bg-[#C7FF4A] text-[#09090B]' : 'surface-inset text-zinc-400 hover:text-white'
              }`}
            >
              <Bell className="w-3.5 h-3.5" />
              <span>Notifications</span>
              {unreadNotifs > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-black/20 text-[10px] font-mono tabular-nums">
                  {unreadNotifs}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {activeTab === 'inbox' ? <MessagesPage /> : <NotificationsPage />}
    </div>
  );
};
