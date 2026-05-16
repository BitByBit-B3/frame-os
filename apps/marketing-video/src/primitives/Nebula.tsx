import React from "react";

interface NebulaProps {
  variant?: "magic" | "trigger" | "outro" | "pain";
}

export const Nebula: React.FC<NebulaProps> = ({ variant = "magic" }) => {
  const palette = {
    magic: {
      a: "#1a0b3a",
      b: "#3a0b5e",
      c: "#0a0a18",
      glowA: "rgba(139,92,246,0.32)",
      glowB: "rgba(56,189,248,0.18)",
    },
    trigger: {
      a: "#16092e",
      b: "#0a0a18",
      c: "#040408",
      glowA: "rgba(139,92,246,0.4)",
      glowB: "rgba(99,102,241,0.18)",
    },
    outro: {
      a: "#1f0a3a",
      b: "#3e0e6e",
      c: "#06030c",
      glowA: "rgba(139,92,246,0.45)",
      glowB: "rgba(244,114,182,0.22)",
    },
    pain: {
      a: "#10070d",
      b: "#1a0a18",
      c: "#06040a",
      glowA: "rgba(248,113,113,0.18)",
      glowB: "rgba(168,85,247,0.12)",
    },
  }[variant];

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: `
          radial-gradient(ellipse at 50% 100%, ${palette.a} 0%, transparent 70%),
          radial-gradient(ellipse at 80% 20%, ${palette.glowA} 0%, transparent 55%),
          radial-gradient(ellipse at 20% 30%, ${palette.glowB} 0%, transparent 60%),
          linear-gradient(180deg, ${palette.c} 0%, ${palette.b} 60%, ${palette.a} 100%)
        `,
      }}
    />
  );
};
