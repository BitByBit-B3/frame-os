interface Spec {
  label: string;
  value: string;
}

const SPECS: Spec[] = [
  { label: "Format", value: "4K · 60fps" },
  { label: "Codec", value: "H.265" },
  { label: "Length", value: "0:58" },
];

export const MockExport = () => {
  return (
    <div
      style={{
        width: 220,
        background: "rgba(20, 20, 28, 0.92)",
        borderRadius: 28,
        border: "1px solid rgba(196, 132, 252, 0.18)",
        boxShadow: "0 40px 80px rgba(0, 0, 0, 0.7)",
        padding: 24,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 18,
      }}
    >
      <div
        style={{
          fontFamily: "var(--font-mono)",
          fontSize: 10,
          color: "rgba(245, 245, 247, 0.55)",
          letterSpacing: "0.28em",
          textTransform: "uppercase",
        }}
      >
        Export
      </div>
      <div
        style={{
          width: 80,
          height: 80,
          borderRadius: "50%",
          background: "conic-gradient(#c084fc 0deg 282deg, rgba(255,255,255,0.08) 282deg 360deg)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            width: 60,
            height: 60,
            borderRadius: "50%",
            background: "#0a0a10",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 18,
            fontWeight: 700,
            color: "#f5f5f7",
            letterSpacing: "-0.03em",
          }}
        >
          78%
        </div>
      </div>
      <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: 10 }}>
        {SPECS.map((s) => (
          <div
            key={s.label}
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              fontSize: 12,
              color: "rgba(245, 245, 247, 0.75)",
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
