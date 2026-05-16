import React from "react";
import { COLORS, TYPE } from "@frameos/brand";

interface FrameOSPreviewProps {
  label?: string;
  background?: string;
  children?: React.ReactNode;
}

export const FrameOSPreview: React.FC<FrameOSPreviewProps> = ({
  label,
  background = "linear-gradient(135deg, #1a1a22, #0e0e14)",
  children,
}) => {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <div
        data-preview-frame
        style={{
          flex: 1,
          background,
          borderRadius: 12,
          border: "1px solid rgba(255,255,255,0.06)",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {children}
        {label && (
          <div
            style={{
              position: "absolute",
              bottom: 16,
              left: 16,
              padding: "6px 12px",
              borderRadius: 6,
              background: "rgba(0,0,0,0.6)",
              backdropFilter: "blur(8px)",
              color: COLORS.fg,
              fontFamily: TYPE.mono.family,
              fontSize: 13,
              letterSpacing: "0.04em",
            }}
          >
            {label}
          </div>
        )}
      </div>
    </div>
  );
};
