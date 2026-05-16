import React from "react";
import { random, useCurrentFrame, useVideoConfig } from "remotion";

interface LightOrbsProps {
  count?: number;
  seed?: string;
  hue?: string;
  maxRadius?: number;
}

export const LightOrbs: React.FC<LightOrbsProps> = ({
  count = 28,
  seed = "orb",
  hue = "rgba(196,132,252",
  maxRadius = 14,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        mixBlendMode: "screen",
      }}
    >
      {Array.from({ length: count }).map((_, i) => {
        const sx = random(`${seed}x${i}`);
        const sy = random(`${seed}y${i}`);
        const sd = random(`${seed}d${i}`);
        const sf = random(`${seed}f${i}`);
        const speed = 0.05 + sd * 0.18;
        const xJitter = Math.sin(t * (0.18 + sf * 0.3) + sx * 6) * 14;
        const yJitter = Math.cos(t * (0.22 + sd * 0.25) + sy * 5) * 18;
        const y = (1 - ((sy + t * speed) % 1)) * 100;
        const r = 3 + sf * maxRadius;
        const baseAlpha = 0.25 + sf * 0.55;
        const pulse = 0.7 + 0.3 * Math.sin(t * (1.2 + sd) + sx * 4);
        const alpha = baseAlpha * pulse;
        return (
          <span
            key={i}
            style={{
              position: "absolute",
              left: `${sx * 100}%`,
              top: `${y}%`,
              width: r,
              height: r,
              borderRadius: "50%",
              background: `${hue},${alpha})`,
              boxShadow: `0 0 ${r * 5}px ${hue},${alpha * 0.95}), 0 0 ${r * 12}px ${hue},${alpha * 0.4})`,
              transform: `translate(${xJitter}px, ${yJitter}px)`,
              filter: "blur(0.6px)",
            }}
          />
        );
      })}
    </div>
  );
};
