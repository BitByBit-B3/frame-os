import React from "react";
import { interpolate, useCurrentFrame, Easing } from "remotion";

interface CursorPoint {
  frame: number;
  x: number;
  y: number;
}

interface MouseCursorProps {
  path: CursorPoint[];
  visible?: boolean;
}

export const MouseCursor: React.FC<MouseCursorProps> = ({
  path,
  visible = true,
}) => {
  const frame = useCurrentFrame();
  if (!visible || path.length === 0) return null;

  let segIdx = 0;
  for (let i = 0; i < path.length - 1; i++) {
    if (frame >= path[i]!.frame && frame < path[i + 1]!.frame) {
      segIdx = i;
      break;
    }
    if (frame >= path[path.length - 1]!.frame) {
      segIdx = path.length - 2;
    }
  }
  const a = path[segIdx]!;
  const b = path[segIdx + 1] ?? a;
  const t = interpolate(frame, [a.frame, b.frame], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });
  const x = a.x + (b.x - a.x) * t;
  const y = a.y + (b.y - a.y) * t;

  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 24 24"
      style={{
        position: "absolute",
        left: `${x}%`,
        top: `${y}%`,
        transform: "translate(-4px, -2px)",
        filter: "drop-shadow(0 4px 10px rgba(0,0,0,0.6))",
        pointerEvents: "none",
        zIndex: 30,
      }}
    >
      <path
        d="M5 2 L5 18 L9 14 L11.5 20 L14 19 L11.5 13 L17 13 Z"
        fill="white"
        stroke="black"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
};
