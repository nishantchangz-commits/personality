import React, { useMemo, useState } from 'react';
import { ArrowLeft, RotateCcw } from 'lucide-react';
import { CircleMode, FactorId, PersonCard } from '../types';
import { IDEAL_FACTORS, getAgeStageInfo, getAverageScore } from '../data/seedData';

interface NestedCircleStageProps {
  person: PersonCard;
  mode: CircleMode;
  selectedAge: number;
  selectedFactorId: FactorId;
  onSelectAge: (age: number) => void;
  onEnterPercentage: (age: number) => void;
  onBackToAge: () => void;
  onSelectFactor: (factorId: FactorId) => void;
  onChangeFactorValue: (factorId: FactorId, value: number) => void;
  onQuickUnban?: (personId: string) => void;
}

type RangePreset = { id: string; label: string; min: number; max: number };

const RANGE_PRESETS: RangePreset[] = [
  { id: 'all', label: 'All 100–1', min: 1, max: 100 },
  { id: '76-100', label: '100–76', min: 76, max: 100 },
  { id: '51-75', label: '75–51', min: 51, max: 75 },
  { id: '26-50', label: '50–26', min: 26, max: 50 },
  { id: '1-25', label: '25–1', min: 1, max: 25 },
];

const SVG_SIZE = 600;
const CENTER = SVG_SIZE / 2;
const OUTER_R = 252;
const INNER_R = 46;

function valueToRadius(value: number, minVal: number, maxVal: number): number {
  const span = Math.max(1, maxVal - minVal);
  const clamped = Math.max(minVal, Math.min(maxVal, value));
  return INNER_R + ((clamped - minVal) / span) * (OUTER_R - INNER_R);
}

function radiusToValue(r: number, minVal: number, maxVal: number): number {
  const normalized = (r - INNER_R) / (OUTER_R - INNER_R);
  const raw = minVal + normalized * (maxVal - minVal);
  return Math.max(minVal, Math.min(maxVal, Math.round(raw)));
}

export const NestedCircleStage: React.FC<NestedCircleStageProps> = ({
  person,
  mode,
  selectedAge,
  selectedFactorId,
  onSelectAge,
  onEnterPercentage,
  onBackToAge,
  onSelectFactor,
  onChangeFactorValue,
  onQuickUnban,
}) => {
  const [hoverVal, setHoverVal] = useState<number | null>(null);
  const [rangeId, setRangeId] = useState<string>('all');

  const activeRange = useMemo(
    () => RANGE_PRESETS.find((r) => r.id === rangeId) ?? RANGE_PRESETS[0],
    [rangeId]
  );

  const rings = useMemo(() => {
    const arr: number[] = [];
    // Ordered outer (max) to inner (min)
    for (let v = activeRange.max; v >= activeRange.min; v--) {
      arr.push(v);
    }
    return arr;
  }, [activeRange]);

  const activeFactor = useMemo(
    () => IDEAL_FACTORS.find((f) => f.id === selectedFactorId) ?? IDEAL_FACTORS[0],
    [selectedFactorId]
  );

  const avgScore = useMemo(() => getAverageScore(person.factors), [person.factors]);
  const displayAge = hoverVal !== null && mode === 'age' ? hoverVal : selectedAge;
  const ageInfo = useMemo(() => getAgeStageInfo(displayAge), [displayAge]);

  const factorVal = person.factors[activeFactor.id];
  const displayPct = hoverVal !== null && mode === 'percentage' ? hoverVal : factorVal;

  const isBanned = person.relationStatus === 'banned';

  const getValueFromPointer = (e: React.MouseEvent<SVGSVGElement>): number | null => {
    const rect = e.currentTarget.getBoundingClientRect();
    const scaleX = SVG_SIZE / rect.width;
    const scaleY = SVG_SIZE / rect.height;
    const x = (e.clientX - rect.left) * scaleX - CENTER;
    const y = (e.clientY - rect.top) * scaleY - CENTER;
    const dist = Math.hypot(x, y);
    if (dist < INNER_R - 8 || dist > OUTER_R + 12) return null;
    return radiusToValue(dist, activeRange.min, activeRange.max);
  };

  const handleSvgMove = (e: React.MouseEvent<SVGSVGElement>) => {
    setHoverVal(getValueFromPointer(e));
  };

  const handleSvgLeave = () => {
    setHoverVal(null);
  };

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const v = getValueFromPointer(e);
    if (v === null) return;
    if (mode === 'age') {
      onSelectAge(v);
      onEnterPercentage(v);
    } else {
      onChangeFactorValue(activeFactor.id, v);
    }
  };

  const ringStrokeColor = (v: number): string => {
    if (mode === 'age') {
      if (hoverVal === v) return '#0891b2';
      if (selectedAge === v) return isBanned ? '#f43f5e' : '#06b6d4';
      if (person.age === v) return '#10b981';
      if (v % 10 === 0 || v === 1) return '#cbd5e1';
      return '#eef2f6';
    }
    // Percentage mode
    if (hoverVal === v) return activeFactor.color;
    if (factorVal === v) return activeFactor.color;
    if (avgScore === v) return '#06b6d4';
    if (v % 10 === 0 || v === 1) return '#cbd5e1';
    return '#eef2f6';
  };

  const ringStrokeWidth = (v: number): number => {
    const zoomed = activeRange.max - activeRange.min < 40;
    if (mode === 'age') {
      if (selectedAge === v || hoverVal === v) return zoomed ? 3.2 : 2.6;
      if (person.age === v) return 2;
      if (v % 10 === 0 || v === 1) return 1.1;
      return zoomed ? 1.1 : 0.75;
    }
    if (factorVal === v || hoverVal === v) return zoomed ? 3.4 : 2.7;
    if (avgScore === v) return 1.8;
    if (v % 10 === 0 || v === 1) return 1.1;
    return zoomed ? 1.1 : 0.75;
  };

  const labelTicks = useMemo(() => {
    if (activeRange.max - activeRange.min <= 26) {
      const out: number[] = [];
      for (let v = activeRange.max; v >= activeRange.min; v--) {
        if (v % 2 === 0 || v === activeRange.min || v === activeRange.max) {
          out.push(v);
        }
      }
      return out;
    }
    return [100, 90, 80, 70, 60, 50, 40, 30, 20, 10, 1];
  }, [activeRange]);

  const activeModeColor = mode === 'age' ? (isBanned ? '#f43f5e' : '#06b6d4') : activeFactor.color;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left: Interactive 100-Ring Stage */}
      <div className="lg:col-span-7 flex flex-col items-center">
        {/* Layer switch & zoom bar */}
        <div className="w-full flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            {mode === 'percentage' ? (
              <button
                type="button"
                onClick={() => {
                  setRangeId('all');
                  onBackToAge();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-slate-700 hover:text-slate-900 border border-slate-200 rounded-lg hover:border-cyan-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                Age Circle (100–1)
              </button>
            ) : (
              <span className="text-sm font-medium text-slate-600">
                Layer 1 · Age rings <span className="font-mono text-slate-900 tabular-nums">100 → 1</span>
              </span>
            )}
          </div>

          <div
            className="flex items-center gap-1 p-1 bg-slate-50 border border-slate-200 rounded-lg"
            role="group"
            aria-label="Zoom ring range"
          >
            {RANGE_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => setRangeId(preset.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                  rangeId === preset.id
                    ? 'bg-white text-slate-900 border border-slate-200'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Pure white luminous concentric SVG canvas */}
        <div
          key={mode}
          className={`relative w-full max-w-[600px] aspect-square bg-white rounded-full animate-circle-enter flex items-center justify-center ${
            isBanned && mode === 'age' ? 'glow-coral' : 'glow-cyan'
          }`}
        >
          <svg
            viewBox={`0 0 ${SVG_SIZE} ${SVG_SIZE}`}
            className="w-full h-full cursor-crosshair select-none"
            onMouseMove={handleSvgMove}
            onMouseLeave={handleSvgLeave}
            onClick={handleSvgClick}
            role="img"
            aria-label={
              mode === 'age'
                ? `Nested circle of ages ${activeRange.max} outer to ${activeRange.min} inner`
                : `Nested percentage circle of ${activeRange.max}% outer to ${activeRange.min}% inner for India's top 8 ideal personality factors`
            }
          >
            {/* Outer subtle halo */}
            <circle
              cx={CENTER}
              cy={CENTER}
              r={OUTER_R + 10}
              fill="none"
              stroke={activeModeColor}
              strokeOpacity={0.14}
              strokeWidth={1}
            />

            {/* 100 concentric nested rings */}
            {rings.map((v) => {
              const r = valueToRadius(v, activeRange.min, activeRange.max);
              const isFocus =
                mode === 'age'
                  ? v === selectedAge || v === hoverVal
                  : v === factorVal || v === hoverVal;
              return (
                <circle
                  key={v}
                  cx={CENTER}
                  cy={CENTER}
                  r={r}
                  fill="none"
                  stroke={ringStrokeColor(v)}
                  strokeWidth={ringStrokeWidth(v)}
                  className={isFocus ? (isBanned && mode === 'age' ? 'ring-drop-coral' : 'ring-drop-cyan') : ''}
                />
              );
            })}

            {/* Percentage mode: 8 India ideal personality factor radial spokes & pins */}
            {mode === 'percentage' &&
              IDEAL_FACTORS.map((factor) => {
                const rad = (factor.angleDeg * Math.PI) / 180;
                const val = person.factors[factor.id];
                const isFactorActive = factor.id === activeFactor.id;
                const outerX = CENTER + Math.cos(rad) * (OUTER_R + 22);
                const outerY = CENTER + Math.sin(rad) * (OUTER_R + 22);
                const lineEndX = CENTER + Math.cos(rad) * OUTER_R;
                const lineEndY = CENTER + Math.sin(rad) * OUTER_R;
                const pinR = valueToRadius(val, activeRange.min, activeRange.max);
                const clampedShow = val >= activeRange.min && val <= activeRange.max;
                const pinX = CENTER + Math.cos(rad) * pinR;
                const pinY = CENTER + Math.sin(rad) * pinR;
                const textAnchor =
                  Math.cos(rad) > 0.25 ? 'start' : Math.cos(rad) < -0.25 ? 'end' : 'middle';
                const labelOffsetY = Math.sin(rad) > 0.6 ? 12 : Math.sin(rad) < -0.6 ? -6 : 4;

                return (
                  <g
                    key={factor.id}
                    className="cursor-pointer"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectFactor(factor.id);
                    }}
                  >
                    <line
                      x1={CENTER + Math.cos(rad) * INNER_R}
                      y1={CENTER + Math.sin(rad) * INNER_R}
                      x2={lineEndX}
                      y2={lineEndY}
                      stroke={isFactorActive ? factor.color : '#cbd5e1'}
                      strokeOpacity={isFactorActive ? 0.65 : 0.45}
                      strokeWidth={isFactorActive ? 1.5 : 0.8}
                      strokeDasharray={isFactorActive ? undefined : '2 4'}
                    />
                    {clampedShow && (
                      <circle
                        cx={pinX}
                        cy={pinY}
                        r={isFactorActive ? 7 : 5}
                        fill="#ffffff"
                        stroke={factor.color}
                        strokeWidth={isFactorActive ? 3 : 2}
                        className="ring-drop-cyan"
                      />
                    )}
                    <text
                      x={outerX}
                      y={outerY + labelOffsetY}
                      textAnchor={textAnchor}
                      fill={isFactorActive ? '#0f172a' : '#64748b'}
                      fontSize={isFactorActive ? '12' : '11'}
                      fontWeight={isFactorActive ? '600' : '500'}
                    >
                      {factor.name}
                    </text>
                  </g>
                );
              })}

            {/* Numeric axis ticks showing 100 outer -> 1 inner */}
            {labelTicks.map((tick) => {
              const r = valueToRadius(tick, activeRange.min, activeRange.max);
              const tx = CENTER;
              const ty = CENTER - r;
              const isSelectedTick =
                mode === 'age' ? tick === selectedAge : tick === factorVal;
              return (
                <text
                  key={tick}
                  x={tx + 4}
                  y={ty + 3}
                  textAnchor="start"
                  fill={isSelectedTick ? '#0f172a' : '#94a3b8'}
                  fontSize="9.5"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight={isSelectedTick ? '600' : '400'}
                  className="pointer-events-none"
                >
                  {mode === 'percentage' ? `${tick}%` : tick}
                </text>
              );
            })}

            {/* Inner white core (1 circle center) */}
            <circle
              cx={CENTER}
              cy={CENTER}
              r={INNER_R}
              fill="#ffffff"
              stroke={activeModeColor}
              strokeWidth={1.6}
              strokeOpacity={0.6}
            />
          </svg>

          {/* Center live readout */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="w-[100px] text-center px-1">
              {mode === 'age' ? (
                <>
                  <div className="font-mono text-2xl font-semibold text-slate-900 tabular-nums leading-none">
                    {displayAge}
                  </div>
                  <div className="text-[10px] font-medium text-slate-500 mt-1 leading-tight">
                    Age ring
                  </div>
                </>
              ) : (
                <>
                  <div
                    className="font-mono text-2xl font-semibold tabular-nums leading-none"
                    style={{ color: activeFactor.color }}
                  >
                    {displayPct}%
                  </div>
                  <div className="text-[10px] font-medium text-slate-600 mt-1 leading-tight">
                    {activeFactor.name}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Simple bottom hint line */}
        <p className="mt-4 text-xs text-slate-500 text-center">
          {mode === 'age'
            ? 'Click any age ring from 100 (outer) to 1 (inner) to open its percentage circle.'
            : `1% is the inner circle · 100% is the outer circle. Click any ring to set ${activeFactor.name}.`}
        </p>
      </div>

      {/* Right: Clean Control Deck */}
      <div className="lg:col-span-5 flex flex-col gap-6">
        {/* Selected person summary */}
        <div className="pb-5 border-b border-slate-200">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs text-slate-500">
                {person.city}, {person.state} · {person.online ? 'Online' : 'Offline'}
              </p>
              <h2 className="text-2xl font-semibold tracking-tight text-slate-900 mt-1">
                {person.name}
              </h2>
              <p className="text-sm text-slate-600 mt-1">{person.note}</p>
            </div>
            <div className="text-right shrink-0">
              <div
                className={`font-mono text-2xl font-semibold tabular-nums ${
                  isBanned ? 'text-rose-600' : 'text-cyan-600'
                }`}
              >
                {avgScore}%
              </div>
              <div className="text-xs text-slate-500">Start value</div>
            </div>
          </div>

          {isBanned && onQuickUnban && (
            <div className="mt-4 flex items-center justify-between gap-3 p-3 rounded-lg bg-rose-50 border border-rose-200">
              <span className="text-sm text-rose-700 font-medium">
                Banned on your circle
              </span>
              <button
                type="button"
                onClick={() => onQuickUnban(person.id)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Remove ban
              </button>
            </div>
          )}
        </div>

        {mode === 'age' ? (
          /* Layer 1 Controls: Age 100 -> 1 */
          <div className="flex flex-col gap-5">
            <div>
              <div className="flex items-baseline justify-between mb-2">
                <label htmlFor="age-slider" className="text-sm font-medium text-slate-900">
                  Selected age ring
                </label>
                <span className="font-mono text-lg font-semibold text-cyan-600 tabular-nums">
                  Age {selectedAge}
                </span>
              </div>
              <input
                id="age-slider"
                type="range"
                min={1}
                max={100}
                value={selectedAge}
                onChange={(e) => onSelectAge(Number(e.target.value))}
                className="w-full neon-range"
                style={{ '--thumb-color': '#06b6d4' } as React.CSSProperties}
              />
              <div className="flex justify-between text-[11px] font-mono text-slate-400 mt-1 tabular-nums">
                <span>1 inner</span>
                <span>50 mid</span>
                <span>100 outer</span>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-xs text-slate-500">Associated life stage</div>
              <div className="text-base font-semibold text-slate-900 mt-1">
                {ageInfo.stage} · {ageInfo.associate}
              </div>
              <p className="text-sm text-slate-600 mt-1 leading-relaxed">{ageInfo.note}</p>
            </div>

            <button
              type="button"
              onClick={() => onEnterPercentage(selectedAge)}
              className="w-full py-3 px-4 rounded-lg bg-slate-900 hover:bg-cyan-600 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Open Percentage Circle for Age {selectedAge}
            </button>

            {/* Quick legend */}
            <div className="pt-2 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-cyan-500" /> Selected age
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Current age ({person.age})
              </span>
            </div>
          </div>
        ) : (
          /* Layer 2 Controls: Top 8 Ideal Personality Factors in India */
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Top 8 Ideal Factors in India
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Age {selectedAge} · Slide or click a ring to adjust (1%–100%)
                </p>
              </div>
            </div>

            <div className="flex flex-col divide-y divide-slate-100">
              {IDEAL_FACTORS.map((factor) => {
                const value = person.factors[factor.id];
                const isSelected = factor.id === activeFactor.id;
                return (
                  <div
                    key={factor.id}
                    onClick={() => onSelectFactor(factor.id)}
                    className={`py-3 px-3 -mx-3 rounded-lg transition-colors cursor-pointer ${
                      isSelected ? 'bg-slate-50' : 'hover:bg-slate-50/70'
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-2 mb-1.5">
                      <div className="min-w-0">
                        <span className="text-sm font-semibold text-slate-900">
                          {factor.name}
                        </span>
                        <span className="text-xs text-slate-500 ml-2">
                          {factor.hindiRoot}
                        </span>
                      </div>
                      <span
                        className="font-mono text-sm font-semibold tabular-nums shrink-0"
                        style={{ color: factor.color }}
                      >
                        {value}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={100}
                      value={value}
                      aria-label={`${factor.name} percentage`}
                      onChange={(e) => {
                        onSelectFactor(factor.id);
                        onChangeFactorValue(factor.id, Number(e.target.value));
                      }}
                      className="w-full neon-range"
                      style={{ '--thumb-color': factor.color } as React.CSSProperties}
                    />
                    {isSelected && (
                      <p className="text-xs text-slate-500 mt-1.5">{factor.shortDesc}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
