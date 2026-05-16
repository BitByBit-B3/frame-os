import { type CSSProperties } from "react";
import { clipPaletteAt } from "@/lib/palette";

interface ClipThumbProps {
  palette?: number;
  label?: string;
  count?: number;
  dim?: boolean;
  showFrames?: boolean;
  className?: string;
  style?: CSSProperties;
}

export function ClipThumb({
  palette = 0,
  label = "",
  count = 1,
  dim,
  showFrames,
  className,
  style,
}: ClipThumbProps) {
  const [shadow, mid, hi, accent] = clipPaletteAt(palette);
  return (
    <div
      className={className}
      style={{
        position: "relative",
        background: `linear-gradient(155deg, ${shadow} 0%, ${mid} 45%, ${hi} 100%)`,
        overflow: "hidden",
        filter: dim ? "brightness(0.5) saturate(0.6)" : undefined,
        ...style,
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse at 50% 50%, transparent 30%, rgba(0,0,0,0.5) 100%)",
          pointerEvents: "none",
        }}
      />
      <div
        style={{
          position: "absolute",
          bottom: "20%",
          left: "50%",
          width: "40%",
          aspectRatio: "1",
          background: `radial-gradient(ellipse at 50% 30%, ${accent}40 0%, transparent 60%)`,
          transform: "translateX(-50%)",
          pointerEvents: "none",
        }}
      />
      {count > 1 && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "grid",
            gridTemplateColumns: `repeat(${count}, 1fr)`,
            pointerEvents: "none",
          }}
        >
          {Array.from({ length: count - 1 }).map((_, index) => (
            <div
              key={index}
              style={{
                borderRight: "1px solid rgba(0,0,0,0.35)",
                boxShadow: "inset -1px 0 0 rgba(255,255,255,0.05)",
              }}
            />
          ))}
        </div>
      )}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 2,
          background: "rgba(0,0,0,0.4)",
          pointerEvents: "none",
        }}
      />
      {showFrames && label && (
        <div
          style={{
            position: "absolute",
            bottom: 2,
            right: 4,
            fontFamily: "var(--font-mono)",
            fontSize: 8,
            color: "rgba(255,255,255,0.4)",
            letterSpacing: "0.02em",
          }}
        >
          {label}
        </div>
      )}
    </div>
  );
}
