import React from 'react';
import { X, Trash2, CheckCheck } from 'lucide-react';
import { NotificationItem } from '../types';

interface NotificationDrawerProps {
  open: boolean;
  notifications: NotificationItem[];
  onClose: () => void;
  onMarkAllRead: () => void;
  onClearAll: () => void;
}

const TONE_CLASSES: Record<NotificationItem['tone'], string> = {
  emerald: 'text-emerald-700 border-emerald-200 bg-emerald-50/40',
  cyan: 'text-cyan-700 border-cyan-200 bg-cyan-50/40',
  amber: 'text-amber-700 border-amber-200 bg-amber-50/40',
  coral: 'text-rose-700 border-rose-200 bg-rose-50/40',
};

export const NotificationDrawer: React.FC<NotificationDrawerProps> = ({
  open,
  notifications,
  onClose,
  onMarkAllRead,
  onClearAll,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Alerts">
      <button
        type="button"
        aria-label="Close alerts"
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/20 backdrop-blur-[1px] cursor-pointer"
      />
      <aside className="relative z-10 w-full max-w-sm bg-white border-l border-slate-200 h-full flex flex-col">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Alerts</h2>
            <p className="text-xs text-slate-500">
              Updates when bans are added, removed, or access changes.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-50 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-2.5 border-b border-slate-100 flex items-center justify-between text-xs">
          <button
            type="button"
            onClick={onMarkAllRead}
            className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <CheckCheck className="w-3.5 h-3.5" /> Mark all read
          </button>
          <button
            type="button"
            onClick={onClearAll}
            className="inline-flex items-center gap-1 text-slate-500 hover:text-rose-600 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" /> Clear
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-3">
          {notifications.length === 0 ? (
            <div className="py-16 text-center text-sm text-slate-400">
              No alerts yet.
            </div>
          ) : (
            notifications.map((item) => (
              <div
                key={item.id}
                className={`p-3.5 rounded-xl border ${TONE_CLASSES[item.tone]}`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold">{item.title}</span>
                  <span className="text-[11px] font-mono text-slate-500 shrink-0 tabular-nums">
                    {item.timestamp}
                  </span>
                </div>
                <p className="text-xs text-slate-700 mt-1 leading-relaxed">
                  {item.message}
                </p>
              </div>
            ))
          )}
        </div>
      </aside>
    </div>
  );
};
