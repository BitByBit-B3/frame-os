import React from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";

interface SubtleSpringProps {
  startFrame?: number;
  exitFrame?: number;
  fromScale?: number;
  toScale?: number;
  exitScale?: number;
  perspective?: number;
  rotateY?: number;
  rotateX?: number;
  style?: React.CSSProperties;
  children: React.ReactNode;
}

export const SubtleSpring: React.FC<SubtleSpringProps> = ({
  startFrame = 0,
  exitFrame,
  fromScale = 0.95,
  toScale = 1.0,
  exitScale = 0.95,
  perspective,
  rotateY = 0,
  rotateX = 0,
  style,
  children,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const local = Math.max(0, frame - startFrame);

  const enterSpr = spring({
    frame: local,
    fps,
    config: { damping: 18, stiffness: 130, mass: 0.6 },
  });

  let scale = fromScale + (toScale - fromScale) * enterSpr;
  let opacity = enterSpr;

  if (exitFrame !== undefined && frame >= exitFrame) {
    const exitLocal = frame - exitFrame;
    const exitSpr = spring({
      frame: exitLocal,
      fps,
      config: { damping: 18, stiffness: 130, mass: 0.6 },
    });
    scale = toScale + (exitScale - toScale) * exitSpr;
    opacity = 1 - exitSpr;
  }

  const transform = perspective
    ? `perspective(${perspective}px) rotateY(${rotateY * enterSpr}deg) rotateX(${rotateX * enterSpr}deg) scale(${scale})`
    : `scale(${scale})`;

  return (
    <div
      style={{
        opacity,
        transform,
        transformOrigin: "center center",
        willChange: "transform, opacity",
        ...style,
      }}
    >
      {children}
    </div>
  );
};
