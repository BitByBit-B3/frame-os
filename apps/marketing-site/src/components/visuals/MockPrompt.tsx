export const MockPrompt = () => {
  return (
    <div
      style={{
        width: "100%",
        maxWidth: 420,
        background: "rgba(20, 20, 28, 0.92)",
        borderRadius: 16,
        border: "1px solid rgba(196, 132, 252, 0.16)",
        boxShadow: "0 40px 80px rgba(0, 0, 0, 0.6)",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          padding: "14px 18px",
          borderBottom: "1px solid rgba(255, 255, 255, 0.06)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <span
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: 11,
            color: "rgba(245, 245, 247, 0.55)",
            letterSpacing: "0.28em",
            textTransform: "uppercase",
          }}
        >
          Chat → Cut
        </span>
        <span style={{ fontSize: 10, color: "#c084fc", letterSpacing: "0.18em", textTransform: "uppercase" }}>
          live
        </span>
      </div>
      <div style={{ padding: "18px 20px", display: "flex", flexDirection: "column", gap: 12 }}>
        <div
          style={{
            alignSelf: "flex-end",
            background: "linear-gradient(135deg, #c084fc, #8b5cf6)",
            color: "#fff",
            padding: "10px 14px",
            borderRadius: 14,
            fontSize: 13,
            lineHeight: 1.45,
            maxWidth: "84%",
            boxShadow: "0 8px 24px -8px rgba(139, 92, 246, 0.5)",
          }}
        >
          cut this to 60 seconds and burn captions
        </div>
        <div
          style={{
            alignSelf: "flex-start",
            background: "rgba(255, 255, 255, 0.06)",
            color: "rgba(245, 245, 247, 0.92)",
            padding: "10px 14px",
            borderRadius: 14,
            fontSize: 13,
            lineHeight: 1.45,
            maxWidth: "84%",
          }}
        >
          trimmed to 58s, removed 4 takes, captions burned
        </div>
      </div>
    </div>
  );
};
