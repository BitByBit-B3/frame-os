import React from "react";
import { COLORS } from "@frameos/brand";

interface FrameOSShellProps {
  left: React.ReactNode;
  preview: React.ReactNode;
  timeline: React.ReactNode;
}

export const FrameOSShell: React.FC<FrameOSShellProps> = ({
  left,
  preview,
  timeline,
}) => {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "grid",
        gridTemplateColumns: "460px 1fr",
        gridTemplateRows: "1fr 140px",
        background: COLORS.bg,
        color: COLORS.fg,
      }}
    >
      <div style={{ gridRow: "1 / 3", gridColumn: 1 }}>{left}</div>
      <div style={{ gridRow: 1, gridColumn: 2, padding: 24 }}>{preview}</div>
      <div style={{ gridRow: 2, gridColumn: 2 }}>{timeline}</div>
    </div>
  );
};
