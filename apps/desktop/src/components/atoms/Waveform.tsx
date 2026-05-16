import { useEffect, useMemo, useRef, useState } from "react";

type WaveformKind = "speech" | "music" | "sfx" | "noise";

interface WaveformProps {
  kind?: WaveformKind;
  width?: number;
  height?: number;
  color?: string;
  ducked?: boolean;
  dim?: boolean;
  stretch?: boolean;
}

export function Waveform({
  kind = "speech",
  width = 200,
  height = 40,
  color,
  ducked,
  dim,
  stretch,
}: WaveformProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [renderWidth, setRenderWidth] = useState<number>(width);
  const [shouldStretch, setShouldStretch] = useState<boolean>(stretch ?? false);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) {
      setRenderWidth(width);
      return;
    }
    const update = () => {
      const parent = el.parentElement;
      if (!parent) {
        setRenderWidth(width);
        return;
      }
      const onlyChild = parent.children.length === 1;
      const parentWidth = parent.clientWidth;
      const shouldFill = stretch === true || (onlyChild && parentWidth > width + 8);
      if (shouldFill && parentWidth > 0) {
        setShouldStretch(true);
        setRenderWidth(parentWidth);
      } else {
        setShouldStretch(false);
        setRenderWidth(width);
      }
    };
    update();
    const ro = new ResizeObserver(update);
    if (el.parentElement) ro.observe(el.parentElement);
    return () => ro.disconnect();
  }, [stretch, width]);

  const effectiveWidth = Math.max(8, renderWidth);

  const bars = useMemo(() => {
    const count = Math.max(8, Math.floor(effectiveWidth / 2));
    const out: number[] = [];
    let seed = 1;
    for (let i = 0; i < count; i++) {
      seed = (seed * 9301 + 49297) % 233280;
      const r = seed / 233280;
      let v: number;
      if (kind === "speech") {
        v = 0.15 + r * 0.6 + 0.18 * Math.sin(i / 6) + 0.1 * Math.sin(i / 2.3);
      } else if (kind === "music") {
        v = 0.35 + 0.4 * Math.abs(Math.sin(i / 8)) + r * 0.18 + 0.1 * Math.sin(i / 2);
      } else if (kind === "sfx") {
        v = i < 4 ? 0.92 : 0.05 + r * 0.12;
      } else {
        v = r;
      }
      out.push(Math.min(1, Math.max(0.04, v)));
    }
    return out;
  }, [kind, effectiveWidth]);

  const stroke =
    color ?? (kind === "music" ? "rgba(74, 158, 255, 0.55)" : "rgba(78, 192, 122, 0.6)");

  return (
    <div
      ref={wrapRef}
      style={{
        width: shouldStretch ? "100%" : effectiveWidth,
        height,
        display: "block",
        minWidth: 0,
      }}
    >
      <svg
        width={shouldStretch ? "100%" : effectiveWidth}
        height={height}
        viewBox={`0 0 ${effectiveWidth} ${height}`}
        preserveAspectRatio="none"
        style={{ display: "block", opacity: dim ? 0.4 : 1 }}
      >
        {bars.map((value, index) => {
          const h = value * height * 0.86;
          const ducking =
            ducked && index > bars.length * 0.15 && index < bars.length * 0.65;
          return (
            <rect
              key={index}
              x={index * 2}
              y={(height - h) / 2}
              width={1.3}
              height={h}
              fill={ducking ? "rgba(255,255,255,0.28)" : stroke}
            />
          );
        })}
        <line
          x1={0}
          y1={height / 2}
          x2={effectiveWidth}
          y2={height / 2}
          stroke="rgba(255,255,255,0.05)"
          strokeWidth="0.5"
        />
      </svg>
    </div>
  );
}
