import { useEffect, useRef, useState } from "react";

interface FlowMessage {
  role: "user" | "assistant";
  body: string;
}

const MESSAGES: FlowMessage[] = [
  { role: "user", body: "Cut this to 60 seconds." },
  { role: "assistant", body: "Trimmed to 58s. Removed 4 redundant takes." },
  { role: "user", body: "Add b-roll on the mountain part." },
  { role: "assistant", body: "Generated 3 drone shots. Inserted at 0:24." },
  { role: "user", body: "Make it cinematic." },
  { role: "assistant", body: "Applied luma curve + warm grade. Done." },
];

export const PinnedChatFlow = () => {
  const sectionRef = useRef<HTMLDivElement | null>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const onScroll = () => {
      const rect = el.getBoundingClientRect();
      const total = el.offsetHeight - window.innerHeight;
      if (total <= 0) {
        setProgress(0);
        return;
      }
      const scrolled = Math.min(Math.max(-rect.top, 0), total);
      setProgress(scrolled / total);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const visibleCount = Math.min(
    MESSAGES.length,
    Math.floor(progress * MESSAGES.length * 1.05),
  );
  const clipCount = Math.max(8, Math.round(47 - progress * 39));

  return (
    <div
      ref={sectionRef}
      style={{ position: "relative", minHeight: "240vh", width: "100%" }}
    >
      <div
        style={{
          position: "sticky",
          top: "10vh",
          height: "80vh",
          display: "grid",
          gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1.2fr)",
          gap: 24,
          alignItems: "stretch",
        }}
      >
        <div
          style={{
            background: "rgba(20, 20, 28, 0.78)",
            border: "1px solid rgba(255, 255, 255, 0.08)",
            borderRadius: 18,
            padding: 24,
            display: "flex",
            flexDirection: "column",
            gap: 10,
            overflow: "hidden",
            backdropFilter: "blur(20px)",
          }}
        >
          <div
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: 11,
              letterSpacing: "0.28em",
              textTransform: "uppercase",
              color: "rgba(255, 255, 255, 0.4)",
              marginBottom: 8,
            }}
          >
            Conversation
          </div>
          {MESSAGES.slice(0, visibleCount).map((m, i) => (
            <div
              key={i}
              style={{
                alignSelf: m.role === "user" ? "flex-end" : "flex-start",
                background:
                  m.role === "user"
                    ? "linear-gradient(135deg, rgba(167, 139, 250, 0.95), rgba(139, 92, 246, 0.95))"
                    : "rgba(255, 255, 255, 0.06)",
                color: m.role === "user" ? "#fff" : "rgba(245, 245, 247, 0.92)",
                padding: "12px 16px",
                borderRadius: 14,
                fontSize: 15,
                lineHeight: 1.42,
                maxWidth: "82%",
                boxShadow:
                  m.role === "user"
                    ? "0 8px 24px -8px rgba(139, 92, 246, 0.5)"
                    : "none",
              }}
            >
              {m.body}
            </div>
          ))}
        </div>

        <div
          style={{
            background: "rgba(12, 12, 20, 0.78)",
            border: "1px solid rgba(255, 255, 255, 0.08)",
            borderRadius: 18,
            padding: 24,
            display: "flex",
            flexDirection: "column",
            gap: 16,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "baseline",
            }}
          >
            <span
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: 11,
                letterSpacing: "0.28em",
                textTransform: "uppercase",
                color: "rgba(255, 255, 255, 0.4)",
              }}
            >
              Timeline
            </span>
            <span
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: 13,
                color: "rgba(255, 255, 255, 0.7)",
              }}
            >
              {clipCount} clips
            </span>
          </div>
          <div
            style={{
              flex: 1,
              display: "flex",
              alignItems: "flex-end",
              gap: 4,
              padding: "20px 0",
            }}
          >
            {Array.from({ length: clipCount }).map((_, i) => {
              const hue = (i * 37 + 260) % 360;
              const height = 60 + ((i * 17) % 80);
              return (
                <div
                  key={i}
                  style={{
                    flex: 1,
                    minWidth: 4,
                    height: `${height}px`,
                    borderRadius: 3,
                    background: `linear-gradient(135deg, hsl(${hue} 50% 32%), hsl(${(hue + 40) % 360} 50% 20%))`,
                    border: "1px solid rgba(255, 255, 255, 0.06)",
                  }}
                />
              );
            })}
          </div>
          <div
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: 11,
              letterSpacing: "0.2em",
              color: "rgba(255, 255, 255, 0.35)",
              textTransform: "uppercase",
            }}
          >
            Auto-edit · scroll-driven
          </div>
        </div>
      </div>
    </div>
  );
};
