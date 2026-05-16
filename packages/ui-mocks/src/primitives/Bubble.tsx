import React from "react";
import { COLORS, TYPE } from "@frameos/brand";

interface BubbleProps {
  role: "user" | "assistant";
  body: string;
}

export const Bubble: React.FC<BubbleProps> = ({ role, body }) => {
  const isUser = role === "user";
  return (
    <div
      data-role={role}
      style={{
        padding: "12px 16px",
        borderRadius: 16,
        background: isUser ? COLORS.accent : "rgba(255,255,255,0.04)",
        border: isUser ? "none" : "1px solid rgba(255,255,255,0.08)",
        color: COLORS.fg,
        fontFamily: TYPE.display.family,
        fontSize: 18,
        lineHeight: 1.35,
        maxWidth: 380,
        marginLeft: isUser ? "auto" : 0,
      }}
    >
      {body}
    </div>
  );
};
