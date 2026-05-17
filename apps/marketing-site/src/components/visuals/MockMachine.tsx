interface Spec {
  label: string;
  value: string;
}

const SPECS: Spec[] = [
  { label: "GPU", value: "M3 Max · 40-core" },
  { label: "Model", value: "Llama 3.2 · 11B" },
  { label: "Latency", value: "0.4s/clip" },
];

export const MockMachine = () => {
  return (
    <div
      style={{
        width: "100%",
        maxWidth: 420,
        background: "rgba(20, 20, 28, 0.92)",
        borderRadius: 16,
        border: "1px solid rgba(196, 132, 252, 0.16)",
        padding: "22px",
        boxShadow: "0 40px 80px rgba(0, 0, 0, 0.6)",
        display: "flex",
        flexDirection: "column",
        gap: 16,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          fontFamily: "var(--font-mono)",
          fontSize: 11,
          color: "rgba(245, 245, 247, 0.55)",
          letterSpacing: "0.28em",
          textTransform: "uppercase",
        }}
      >
        <span>Your Machine</span>
        <span style={{ color: "#c084fc" }}>offline · ok</span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
        {[44, 72, 30, 88, 54, 66].map((v, i) => (
          <div
            key={i}
            style={{
              height: 56,
              borderRadius: 10,
              background: "rgba(255, 255, 255, 0.04)",
              border: "1px solid rgba(196, 132, 252, 0.12)",
              position: "relative",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                position: "absolute",
                inset: 0,
                top: `${100 - v}%`,
                background: "linear-gradient(180deg, rgba(196, 132, 252, 0.45), rgba(139, 92, 246, 0.18))",
              }}
            />
          </div>
        ))}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {SPECS.map((s) => (
          <div
            key={s.label}
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontSize: 12,
              color: "rgba(245, 245, 247, 0.78)",
            }}
          >
            <span
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: 10,
                letterSpacing: "0.22em",
                textTransform: "uppercase",
                color: "rgba(245, 245, 247, 0.45)",
              }}
            >
              {s.label}
            </span>
            <span style={{ fontWeight: 600 }}>{s.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
};
