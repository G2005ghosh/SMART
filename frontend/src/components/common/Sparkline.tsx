import { useId } from "react";

/**
 * Lightweight inline SVG sparkline rendered from real numeric series values.
 */
export function Sparkline({ data, color = "#3b82f6", height = 28, className = "", showEndDot = true }) {
  const gradId = useId();
  if (!Array.isArray(data)) return null;

  const values = data.filter((v) => typeof v === "number" && Number.isFinite(v));
  if (values.length < 2) return null;

  const width = 100;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pad = 2.5;

  const points = values.map((v, i) => {
    const x = (i / (values.length - 1)) * width;
    const y = pad + ((max - v) / span) * (height - pad * 2);
    return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
  });

  const polylinePoints = points.map((p) => `${p.x},${p.y}`).join(" ");
  const areaPoints = `0,${height} ${polylinePoints} ${width},${height}`;
  const last = points[points.length - 1];

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      className={`w-full overflow-visible ${className}`}
      style={{ height }}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={0.28} />
          <stop offset="100%" stopColor={color} stopOpacity={0.0} />
        </linearGradient>
      </defs>
      <polygon points={areaPoints} fill={`url(#${gradId})`} />
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={polylinePoints}
      />
      {showEndDot && last && <circle cx={last.x} cy={last.y} r="2" fill={color} />}
    </svg>
  );
}
