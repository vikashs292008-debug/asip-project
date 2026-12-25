// ============================================================================
// AlumniConnect Floating Toast & Confetti Celebration Provider
// ============================================================================

import React, { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, AlertTriangle, Info, XCircle, X, Sparkles } from 'lucide-react';
import confetti from 'canvas-confetti';

export type ToastType = 'success' | 'error' | 'info' | 'warning' | 'celebrate';

export interface ToastItem {
  id: string;
  type: ToastType;
  title?: string;
  message: string;
}

interface ToastContextType {
  toast: {
    success: (message: string, title?: string) => void;
    error: (message: string, title?: string) => void;
    info: (message: string, title?: string) => void;
    warning: (message: string, title?: string) => void;
    celebrate: (message: string, title?: string) => void;
  };
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (type: ToastType, message: string, title?: string) => {
      const id = 'toast-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
      setToasts((prev) => [...prev, { id, type, title, message }]);

      if (type === 'celebrate') {
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#312e81', '#0d9488', '#f59e0b', '#ec4899', '#6366f1'],
        });
      }

      setTimeout(() => {
        removeToast(id);
      }, 4500);
    },
    [removeToast]
  );

  const toastMethods = {
    success: (msg: string, title?: string) => addToast('success', msg, title),
    error: (msg: string, title?: string) => addToast('error', msg, title),
    info: (msg: string, title?: string) => addToast('info', msg, title),
    warning: (msg: string, title?: string) => addToast('warning', msg, title),
    celebrate: (msg: string, title?: string) => addToast('celebrate', msg, title),
  };

  return (
    <ToastContext.Provider value={{ toast: toastMethods }}>
      {children}

      {/* Floating Toast Container */}
      <div className="fixed bottom-20 lg:bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-[calc(100%-2.5rem)] pointer-events-none">
        {toasts.map((t) => {
          const bgColors = {
            success: 'surface-readable border-emerald-500/45 text-[var(--text-primary)]',
            error: 'surface-readable border-rose-500/45 text-[var(--text-primary)]',
            info: 'surface-readable border-[var(--border-strong)] text-[var(--text-primary)]',
            warning: 'surface-readable border-amber-500/45 text-[var(--text-primary)]',
            celebrate: 'surface-readable border-[#22c55e]/50 text-[var(--text-primary)] shadow-2xl',
          };

          const icons = {
            success: <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />,
            error: <XCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />,
            info: <Info className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />,
            warning: <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />,
            celebrate: <Sparkles className="w-5 h-5 text-[#C7FF4A] shrink-0 mt-0.5 animate-bounce" />,
          };

          return (
            <div
              key={t.id}
              className={`pointer-events-auto p-4 rounded-xl border shadow-md flex items-start gap-3 transition-all animate-scale-up ${bgColors[t.type]}`}
            >
              {icons[t.type]}
              <div className="flex-1 min-w-0">
                {t.title && <h4 className="text-xs font-bold leading-none mb-1">{t.title}</h4>}
                <p className="text-xs leading-relaxed font-medium">{t.message}</p>
              </div>
              <button
                onClick={() => removeToast(t.id)}
                className="p-1 rounded-md opacity-60 hover:opacity-100 transition-opacity"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context.toast;
};
