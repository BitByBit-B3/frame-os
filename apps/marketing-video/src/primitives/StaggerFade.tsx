import React from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";

interface StaggerFadeProps {
  startFrame?: number;
  staggerFrames?: number;
  fromY?: number;
  fromScale?: number;
  children: React.ReactNode[];
  style?: React.CSSProperties;
  childStyle?: React.CSSProperties;
}

export const StaggerFade: React.FC<StaggerFadeProps> = ({
  startFrame = 0,
  staggerFrames = 4,
  fromY = 14,
  fromScale = 0.96,
  children,
  style,
  childStyle,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <div style={style}>
      {React.Children.toArray(children).map((child, i) => {
        const local = Math.max(0, frame - startFrame - i * staggerFrames);
        const spr = spring({
          frame: local,
          fps,
          config: { damping: 18, stiffness: 130, mass: 0.6 },
        });
        return (
          <div
            key={i}
            style={{
              opacity: spr,
              transform: `translateY(${(1 - spr) * fromY}px) scale(${fromScale + (1 - fromScale) * spr})`,
              willChange: "transform, opacity",
              ...childStyle,
            }}
          >
            {child}
          </div>
        );
      })}
    </div>
  );
};
