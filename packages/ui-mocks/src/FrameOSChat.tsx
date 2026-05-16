import React from "react";
import { COLORS, TYPE } from "@frameos/brand";
import { Bubble } from "./primitives";
import type { Message } from "./types";

interface FrameOSChatProps {
  messages: Message[];
}

export const FrameOSChat: React.FC<FrameOSChatProps> = ({ messages }) => {
  return (
    <div
      style={{
        width: 460,
        height: "100%",
        background: "rgba(12,12,16,0.85)",
        borderRight: "1px solid rgba(255,255,255,0.06)",
        backdropFilter: "blur(20px)",
        display: "flex",
        flexDirection: "column",
        padding: 20,
        gap: 12,
        fontFamily: TYPE.display.family,
        color: COLORS.fg,
      }}
    >
      <div
        style={{
          fontSize: 14,
          fontWeight: TYPE.display.weights.medium,
          color: COLORS.muted,
          letterSpacing: "0.04em",
          textTransform: "uppercase",
          marginBottom: 8,
        }}
      >
        FrameOS
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 10,
          flex: 1,
        }}
      >
        {messages.map((m) => (
          <Bubble key={m.id} role={m.role} body={m.body} />
        ))}
      </div>
    </div>
  );
};
