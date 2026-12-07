import { cn } from "@/ui/cn";

/** Decorative trend line; the numbers beside it carry the information. */
export function Sparkline({
  points,
  tone,
  width = 96,
  height = 28,
  className,
}: {
  points: number[];
  tone: "up" | "down" | "flat";
  width?: number;
  height?: number;
  className?: string;
}) {
  if (points.length < 2) return <svg aria-hidden width={width} height={height} className={className} />;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const pad = 2;
  const coords = points.map((p, i) => {
    const x = (i / (points.length - 1)) * (width - pad * 2) + pad;
    const y = height - pad - ((p - min) / span) * (height - pad * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const line = `M${coords.join(" L")}`;
  const area = `${line} L${width - pad},${height} L${pad},${height} Z`;
  const color = tone === "up" ? "var(--up)" : tone === "down" ? "var(--down)" : "var(--muted)";
  return (
    <svg
      aria-hidden
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={cn("shrink-0 overflow-visible", className)}
      // The time axis always runs left to right, in Arabic too.
      style={{ direction: "ltr" }}
    >
      <path d={area} fill={color} opacity={0.1} />
      <path d={line} fill="none" stroke={color} strokeWidth={1.5} strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}
