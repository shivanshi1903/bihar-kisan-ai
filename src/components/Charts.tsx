import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';

export const AnimatedCounter: React.FC<{
  value: number;
  suffix?: string;
  prefix?: string;
  decimals?: number;
}> = ({ value, suffix = '', prefix = '', decimals = 0 }) => {
  const [displayValue, setDisplayValue] = useState(value);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setDisplayValue(value);
      return;
    }

    let frame = 0;
    const totalFrames = 24;
    const startVal = displayValue;
    const delta = value - startVal;

    const timer = window.setInterval(() => {
      frame += 1;
      const progress = 1 - Math.pow(1 - frame / totalFrames, 3);
      setDisplayValue(startVal + delta * progress);
      if (frame >= totalFrames) {
        setDisplayValue(value);
        window.clearInterval(timer);
      }
    }, 18);

    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const formatted =
    decimals > 0
      ? displayValue.toLocaleString(undefined, {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals,
        })
      : Math.round(displayValue).toLocaleString();

  return (
    <span className="tabular-nums font-mono">
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
};

export interface BarChartDatum {
  label: string;
  value: number;
  secondaryText?: string;
  highlight?: boolean;
}

export const HorizontalBarChart: React.FC<{
  title: string;
  subtitle?: string;
  data: BarChartDatum[];
  unit: string;
  source: string;
  year: string;
  coverage: string;
  barColor?: string;
}> = ({
  title,
  subtitle,
  data,
  unit,
  source,
  year,
  coverage,
  barColor = '#278A4D',
}) => {
  const maxVal = Math.max(...data.map((d) => d.value), 1);

  return (
    <div className="bg-white border border-[#DFE6D5] rounded-xl p-6 flex flex-col justify-between">
      <div>
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1">
          <h3 className="text-base font-semibold text-[#1C3025]">{title}</h3>
          <span className="text-xs font-mono text-[#4B6354] tabular-nums">{unit}</span>
        </div>
        {subtitle && <p className="text-xs text-[#546B5C] mb-5">{subtitle}</p>}

        {data.length === 0 ? (
          <div className="py-10 text-center text-sm text-[#546B5C]">
            No records match the current filter selection.
          </div>
        ) : (
          <div className="space-y-3.5 mt-4">
            {data.map((item, idx) => {
              const pct = Math.max((item.value / maxVal) * 100, 2);
              return (
                <div key={item.label} className="group">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-medium text-[#1C3025] truncate pr-3">
                      {item.label}
                      {item.secondaryText && (
                        <span className="text-[#5C7464] font-normal ml-2">
                          · {item.secondaryText}
                        </span>
                      )}
                    </span>
                    <span className="font-mono tabular-nums font-semibold text-[#174D32] shrink-0">
                      {item.value.toLocaleString()}
                    </span>
                  </div>
                  <div className="h-2.5 w-full bg-[#EFF4E8] rounded-full overflow-hidden">
                    <motion.div
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: 0.45, delay: Math.min(idx * 0.04, 0.3) }}
                      style={{
                        width: `${pct}%`,
                        transformOrigin: 'left center',
                        backgroundColor: item.highlight ? '#E8AC23' : barColor,
                      }}
                      className="h-full rounded-full transition-opacity group-hover:opacity-85"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="mt-5 pt-3 border-t border-[#EBF0E4] text-[11px] text-[#5C7464] flex flex-wrap gap-x-2 gap-y-1">
        <span>Source: {source}</span>
        <span aria-hidden="true">·</span>
        <span>Year: {year}</span>
        <span aria-hidden="true">·</span>
        <span>Coverage: {coverage}</span>
      </div>
    </div>
  );
};

export interface TrendSeriesPoint {
  label: string;
  value: number;
  note?: string;
}

export const TrendLineChart: React.FC<{
  title: string;
  subtitle?: string;
  points: TrendSeriesPoint[];
  unit: string;
  source: string;
  year: string;
  coverage: string;
}> = ({ title, subtitle, points, unit, source, year, coverage }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const width = 560;
  const height = 210;
  const padX = 44;
  const padY = 26;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;

  const values = points.map((p) => p.value);
  const minVal = values.length ? Math.min(...values) * 0.9 : 0;
  const maxVal = values.length ? Math.max(...values) * 1.05 : 100;
  const span = Math.max(maxVal - minVal, 1);

  const coords = points.map((p, idx) => {
    const x =
      points.length <= 1 ? padX + plotW / 2 : padX + (idx / (points.length - 1)) * plotW;
    const y = padY + plotH - ((p.value - minVal) / span) * plotH;
    return { ...p, x, y };
  });

  const polylinePoints = coords.map((c) => `${c.x},${c.y}`).join(' ');
  const areaPoints =
    coords.length > 0
      ? `${coords[0].x},${padY + plotH} ${polylinePoints} ${coords[coords.length - 1].x},${
          padY + plotH
        }`
      : '';

  return (
    <div className="bg-white border border-[#DFE6D5] rounded-xl p-6 flex flex-col justify-between">
      <div>
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1">
          <h3 className="text-base font-semibold text-[#1C3025]">{title}</h3>
          <span className="text-xs font-mono text-[#4B6354] tabular-nums">{unit}</span>
        </div>
        {subtitle && <p className="text-xs text-[#546B5C] mb-4">{subtitle}</p>}

        {coords.length === 0 ? (
          <div className="py-12 text-center text-sm text-[#546B5C]">
            Insufficient time-series points for trend visualization.
          </div>
        ) : (
          <div className="relative">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="w-full h-auto overflow-visible"
              role="img"
              aria-label={title}
            >
              {[0, 0.5, 1].map((step) => {
                const yPos = padY + plotH * step;
                const val = Math.round(maxVal - span * step);
                return (
                  <g key={step}>
                    <line
                      x1={padX}
                      x2={width - padX}
                      y1={yPos}
                      y2={yPos}
                      stroke="#EBF0E4"
                      strokeWidth="1"
                    />
                    <text
                      x={padX - 8}
                      y={yPos + 4}
                      textAnchor="end"
                      className="fill-[#5C7464] text-[10px] font-mono"
                    >
                      {val.toLocaleString()}
                    </text>
                  </g>
                );
              })}

              {areaPoints && (
                <polygon points={areaPoints} fill="rgba(101, 184, 75, 0.14)" />
              )}

              {coords.length > 1 && (
                <motion.polyline
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 0.65 }}
                  fill="none"
                  stroke="#174D32"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={polylinePoints}
                />
              )}

              {coords.map((pt, idx) => (
                <g
                  key={pt.label}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className="cursor-pointer"
                >
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={hoveredIdx === idx ? 6 : 4.5}
                    fill={hoveredIdx === idx ? '#F5C542' : '#278A4D'}
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />
                  <text
                    x={pt.x}
                    y={height - 4}
                    textAnchor="middle"
                    className="fill-[#4B6354] text-[10px] font-mono"
                  >
                    {pt.label}
                  </text>
                </g>
              ))}
            </svg>

            {hoveredIdx !== null && coords[hoveredIdx] && (
              <div className="mt-2 px-3 py-1.5 bg-[#174D32] text-white rounded-lg text-xs flex items-center justify-between">
                <span>
                  {coords[hoveredIdx].label}
                  {coords[hoveredIdx].note ? ` · ${coords[hoveredIdx].note}` : ''}
                </span>
                <span className="font-mono tabular-nums font-semibold text-[#F5C542]">
                  {coords[hoveredIdx].value.toLocaleString()} {unit}
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="mt-4 pt-3 border-t border-[#EBF0E4] text-[11px] text-[#5C7464] flex flex-wrap gap-x-2 gap-y-1">
        <span>Source: {source}</span>
        <span aria-hidden="true">·</span>
        <span>Year: {year}</span>
        <span aria-hidden="true">·</span>
        <span>Coverage: {coverage}</span>
      </div>
    </div>
  );
};
