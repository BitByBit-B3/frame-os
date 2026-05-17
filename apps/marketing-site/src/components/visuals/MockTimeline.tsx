interface Metric {
  label: string;
  value: string;
  delta: string;
}

const METRICS: Metric[] = [
  { label: "Clips", value: "47", delta: "-39" },
  { label: "Cuts", value: "182", delta: "+12" },
  { label: "Renders", value: "08", delta: "+3" },
];

export const MockTimeline = () => {
  return (
    <div
      style={{
        width: "100%",
        maxWidth: 460,
        background: "rgba(20, 20, 28, 0.92)",
        backdropFilter: "blur(20px)",
        borderRadius: 16,
        border: "1px solid rgba(196, 132, 252, 0.16)",
        overflow: "hidden",
        boxShadow: "0 40px 80px rgba(0, 0, 0, 0.6)",
      }}
    >
      <div
        style={{
          display: "flex",
          gap: 6,
          padding: "12px 16px",
          borderBottom: "1px solid rgba(255, 255, 255, 0.06)",
        }}
      >
        <div style={{ width: 12, height: 12, borderRadius: "50%", background: "#ff5f57" }} />
        <div style={{ width: 12, height: 12, borderRadius: "50%", background: "#febc2e" }} />
        <div style={{ width: 12, height: 12, borderRadius: "50%", background: "#28c840" }} />
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr 1fr",
          gap: 8,
          padding: "16px 16px 12px",
        }}
      >
        {METRICS.map((m) => (
          <div
            key={m.label}
            style={{
              background: "rgba(255, 255, 255, 0.04)",
              borderRadius: 10,
              padding: "10px 12px",
              border: "1px solid rgba(255, 255, 255, 0.06)",
            }}
          >
            <div
              style={{
                fontSize: 10,
                color: "rgba(245, 245, 247, 0.55)",
                marginBottom: 4,
                letterSpacing: "0.18em",
                textTransform: "uppercase",
              }}
            >
              {m.label}
            </div>
            <div style={{ fontSize: 22, fontWeight: 700, color: "#f5f5f7", letterSpacing: "-0.03em" }}>
              {m.value}
            </div>
            <div style={{ fontSize: 11, color: "#c084fc", marginTop: 2 }}>{m.delta}</div>
          </div>
        ))}
      </div>
      <div style={{ padding: "0 16px 18px" }}>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 3, height: 64 }}>
          {Array.from({ length: 46 }).map((_, i) => {
            const h = 18 + ((i * 13) % 46);
            const accent = i % 6 === 0;
            return (
              <div
                key={i}
                style={{
                  flex: 1,
                  height: `${h}px`,
                  borderRadius: 2,
                  background: accent
                    ? "linear-gradient(180deg, #c084fc, #8b5cf6)"
                    : "linear-gradient(180deg, rgba(255,255,255,0.22), rgba(255,255,255,0.06))",
                }}
              />
            );
          })}
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginTop: 10,
            fontFamily: "var(--font-mono)",
            fontSize: 10,
            letterSpacing: "0.22em",
            color: "rgba(255,255,255,0.4)",
            textTransform: "uppercase",
          }}
        >
          <span>00:00</span>
          <span>auto-edit</span>
          <span>01:24</span>
        </div>
      </div>
    </div>
  );
};
