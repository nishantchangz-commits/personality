import React from 'react';
import { ShieldOff, Ban } from 'lucide-react';
import { RelationStatus } from '../types';

interface PersonalityRingBadgeProps {
  score: number;
  size?: number;
  status?: RelationStatus;
  onQuickUnban?: () => void;
  onClick?: () => void;
  label?: string;
}

/**
 * Compact nested starting-percentage circle (100 outer -> 1 inner echo).
 * When a user is banned, a quick "Remove ban" trigger sits directly on the circle.
 */
export const PersonalityRingBadge: React.FC<PersonalityRingBadgeProps> = ({
  score,
  size = 116,
  status = 'connected',
  onQuickUnban,
  onClick,
  label,
}) => {
  const clamped = Math.max(1, Math.min(100, Math.round(score)));
  const center = size / 2;
  const maxR = size / 2 - 8;
  const minR = 14;
  const ringCount = 10; // Clean visual echo representing 100 -> 1 steps

  const strokeColor =
    status === 'banned'
      ? '#f43f5e'
      : status === 'blocked'
        ? '#94a3b8'
        : '#06b6d4';

  const glowClass =
    status === 'banned'
      ? 'ring-drop-coral'
      : status === 'blocked'
        ? ''
        : 'ring-drop-cyan';

  const activeRadius = minR + ((clamped - 1) / 99) * (maxR - minR);
  const circumference = 2 * Math.PI * maxR;
  const dashOffset = circumference * (1 - clamped / 100);

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0 select-none"
      style={{ width: size, height: size }}
    >
      <button
        type="button"
        onClick={status === 'banned' && onQuickUnban ? onQuickUnban : onClick}
        title={
          status === 'banned'
            ? 'Click to quickly remove ban'
            : label || `Open circle (${clamped}%)`
        }
        className={`relative rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 transition-transform duration-150 hover:scale-[1.03] active:scale-[0.98] cursor-pointer ${glowClass}`}
        style={{ width: size, height: size }}
      >
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          aria-hidden="true"
          className="block"
        >
          {/* Nested subtle rings representing 100 outer -> 1 inner */}
          {Array.from({ length: ringCount }, (_, i) => {
            const pct = (i + 1) * 10;
            const r = minR + ((pct - 1) / 99) * (maxR - minR);
            const isHighlighted = pct <= clamped;
            return (
              <circle
                key={pct}
                cx={center}
                cy={center}
                r={r}
                fill="none"
                stroke={
                  status === 'banned'
                    ? isHighlighted
                      ? 'rgba(244, 63, 94, 0.25)'
                      : '#f1f5f9'
                    : status === 'blocked'
                      ? '#e2e8f0'
                      : isHighlighted
                        ? 'rgba(6, 182, 212, 0.2)'
                        : '#f1f5f9'
                }
                strokeWidth={pct === 100 ? 1.2 : 0.8}
              />
            );
          })}

          {/* Exact percentage inner ring indicator */}
          <circle
            cx={center}
            cy={center}
            r={activeRadius}
            fill="none"
            stroke={strokeColor}
            strokeWidth={2}
            strokeOpacity={0.85}
          />

          {/* Outer luminous arc */}
          <circle
            cx={center}
            cy={center}
            r={maxR}
            fill="none"
            stroke={strokeColor}
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            transform={`rotate(-90 ${center} ${center})`}
          />

          {/* Pure white center core */}
          <circle cx={center} cy={center} r={minR + 14} fill="#ffffff" />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center px-2 text-center pointer-events-none">
          {status === 'banned' ? (
            <>
              <Ban className="w-4 h-4 text-rose-500 mb-0.5" />
              <span className="font-mono text-sm font-semibold text-rose-600 tabular-nums leading-none">
                {clamped}%
              </span>
              <span className="text-[10px] font-semibold text-rose-600 mt-1 leading-tight whitespace-nowrap">
                Remove ban
              </span>
            </>
          ) : status === 'blocked' ? (
            <>
              <ShieldOff className="w-4 h-4 text-slate-400 mb-0.5" />
              <span className="font-mono text-sm font-semibold text-slate-600 tabular-nums leading-none">
                {clamped}%
              </span>
              <span className="text-[10px] font-medium text-slate-500 mt-1 leading-tight">
                Blocked
              </span>
            </>
          ) : (
            <>
              <span className="font-mono text-lg font-semibold text-slate-900 tabular-nums leading-none">
                {clamped}%
              </span>
              <span className="text-[10px] font-medium text-cyan-700 mt-1 leading-tight">
                Open circle
              </span>
            </>
          )}
        </div>
      </button>
    </div>
  );
};
