"use client";

import { useId } from "react";
import { faNum } from "@/lib/utils";

export interface Point {
  day: string;
  value: number;
}

function niceMax(values: number[]): number {
  const max = Math.max(1, ...values);
  const magnitude = 10 ** Math.floor(Math.log10(max));
  return Math.ceil(max / magnitude) * magnitude;
}

export function AreaChart({
  data,
  color = "rgb(var(--brand))",
  height = 180,
  label,
}: {
  data: Point[];
  color?: string;
  height?: number;
  label?: string;
}) {
  const gradientId = useId().replace(/[:]/g, "");
  const width = 720;
  const padding = { top: 14, right: 12, bottom: 24, left: 34 };
  const innerWidth = width - padding.left - padding.right;
  const innerHeight = height - padding.top - padding.bottom;
  const max = niceMax(data.map((point) => point.value));
  const stepX = data.length > 1 ? innerWidth / (data.length - 1) : innerWidth;

  const points = data.map((point, index) => {
    const x = padding.left + index * stepX;
    const y = padding.top + innerHeight - (point.value / max) * innerHeight;
    return { x, y, ...point };
  });

  const line = points.map((point, index) => `${index === 0 ? "M" : "L"}${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(" ");
  const area = `${line} L${padding.left + innerWidth},${padding.top + innerHeight} L${padding.left},${padding.top + innerHeight} Z`;
  const labelEvery = Math.max(1, Math.ceil(data.length / 6));

  return (
    <div>
      {label ? <p className="mb-1 text-[10px] font-medium text-muted">{label}</p> : null}
      <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full" role="img" aria-label={label}>
        <defs>
          <linearGradient id={`area-${gradientId}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.25" />
            <stop offset="100%" stopColor={color} stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
          const y = padding.top + innerHeight * ratio;
          return (
            <g key={ratio}>
              <line x1={padding.left} x2={width - padding.right} y1={y} y2={y} stroke="rgb(var(--line))" strokeWidth="0.7" strokeDasharray="3 4" />
              <text x={padding.left - 6} y={y + 3} textAnchor="end" fontSize="8" fill="rgb(var(--muted))">
                {faNum(Math.round(max * (1 - ratio)))}
              </text>
            </g>
          );
        })}

        <path d={area} fill={`url(#area-${gradientId})`} />
        <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />

        {points.map((point, index) => (
          <g key={point.day}>
            <circle cx={point.x} cy={point.y} r="2.2" fill="rgb(var(--surface))" stroke={color} strokeWidth="1.6">
              <title>{`${point.day}: ${point.value}`}</title>
            </circle>
            {index % labelEvery === 0 || index === points.length - 1 ? (
              <text x={point.x} y={height - 6} textAnchor="middle" fontSize="8" fill="rgb(var(--muted))">
                {point.day.slice(5)}
              </text>
            ) : null}
          </g>
        ))}
      </svg>
    </div>
  );
}

export function BarList({ data, color = "rgb(var(--brand))" }: { data: { label: string; value: number }[]; color?: string }) {
  const max = Math.max(1, ...data.map((item) => item.value));

  return (
    <div className="space-y-2.5">
      {data.length === 0 ? <p className="text-[10px] text-muted">داده‌ای نیست.</p> : null}
      {data.map((item) => (
        <div key={item.label}>
          <div className="flex items-center justify-between text-[10px]">
            <span className="font-medium">{item.label}</span>
            <span className="text-muted">{faNum(item.value)}</span>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-2">
            <div className="h-full rounded-full" style={{ width: `${(item.value / max) * 100}%`, backgroundColor: color }} />
          </div>
        </div>
      ))}
    </div>
  );
}
