import React from "react";
import { random, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS } from "@frameos/brand";

interface ParticlesProps {
  count?: number;
  seed?: string;
  color?: string;
}

export const Particles: React.FC<ParticlesProps> = ({
  count = 60,
  seed = "p",
  color = COLORS.accent,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      {Array.from({ length: count }).map((_, i) => {
        const sx = random(`${seed}x${i}`);
        const sy = random(`${seed}y${i}`);
        const sd = random(`${seed}d${i}`);
        const sf = random(`${seed}f${i}`);
        const speed = 0.3 + sd * 1.2;
        const size = 1 + sf * 2.5;
        const cycle = fps * (8 + sd * 6);
        const y = ((sy + (frame / cycle) * speed) % 1) * 100;
        const opacity = 0.2 + sf * 0.6;
        return (
          <span
            key={i}
            style={{
              position: "absolute",
              left: `${sx * 100}%`,
              bottom: `${y}%`,
              width: size,
              height: size,
              borderRadius: "50%",
              background: color,
              boxShadow: `0 0 ${size * 4}px ${color}`,
              opacity,
            }}
          />
        );
      })}
    </div>
  );
};
