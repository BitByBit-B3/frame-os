export const MockProviders = () => {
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
      }}
    >
      <div
        style={{
          fontFamily: "var(--font-mono)",
          fontSize: 11,
          color: "rgba(245, 245, 247, 0.55)",
          letterSpacing: "0.28em",
          textTransform: "uppercase",
          marginBottom: 18,
        }}
      >
        Provider Switch
      </div>
      <svg viewBox="0 0 360 110" width="100%" height={110} style={{ display: "block" }}>
        <defs>
          <linearGradient id="cloudGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#c084fc" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.4" />
          </linearGradient>
          <linearGradient id="localGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#86868b" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#86868b" stopOpacity="0.4" />
          </linearGradient>
        </defs>
        {[20, 45, 70, 95].map((y) => (
          <line
            key={y}
            x1="0"
            y1={y}
            x2="360"
            y2={y}
            stroke="rgba(255, 255, 255, 0.04)"
            strokeWidth="1"
          />
        ))}
        <path
          d="M0 80 C40 60 80 30 120 28 S200 18 240 14 S300 10 360 6"
          fill="none"
          stroke="url(#cloudGrad)"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M0 90 C40 78 80 62 120 58 S200 42 240 36 S300 28 360 22"
          fill="none"
          stroke="url(#localGrad)"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeDasharray="4 2"
        />
      </svg>
      <div style={{ display: "flex", gap: 18, marginTop: 12 }}>
        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
          <div style={{ width: 16, height: 2, background: "#c084fc", borderRadius: 1 }} />
          <span
            style={{
              fontSize: 11,
              fontFamily: "var(--font-mono)",
              letterSpacing: "0.18em",
              textTransform: "uppercase",
              color: "rgba(245, 245, 247, 0.55)",
            }}
          >
            Gemini cloud
          </span>
        </div>
        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
          <div style={{ width: 16, height: 0, borderTop: "2px dashed #86868b" }} />
          <span
            style={{
              fontSize: 11,
              fontFamily: "var(--font-mono)",
              letterSpacing: "0.18em",
              textTransform: "uppercase",
              color: "rgba(245, 245, 247, 0.55)",
            }}
          >
            Ollama local
          </span>
        </div>
      </div>
    </div>
  );
};
