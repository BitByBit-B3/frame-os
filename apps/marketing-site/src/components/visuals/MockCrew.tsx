interface CrewTask {
  label: string;
  status: string;
  color: string;
}

const TASKS: CrewTask[] = [
  { label: "Planner picked 12 takes", status: "done", color: "#34c759" },
  { label: "Editor cutting to 60s", status: "running", color: "#c084fc" },
  { label: "Captioner burning subs", status: "queued", color: "#86868b" },
];

export const MockCrew = () => {
  return (
    <div
      style={{
        width: "100%",
        maxWidth: 420,
        background: "rgba(20, 20, 28, 0.92)",
        borderRadius: 16,
        border: "1px solid rgba(196, 132, 252, 0.16)",
        padding: "20px 22px",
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
          marginBottom: 16,
        }}
      >
        Crew Tasks
      </div>
      {TASKS.map((t) => (
        <div
          key={t.label}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            padding: "12px 0",
            borderBottom: "1px solid rgba(255, 255, 255, 0.05)",
          }}
        >
          <div
            style={{
              width: 8,
              height: 8,
              borderRadius: "50%",
              background: t.color,
              flexShrink: 0,
              boxShadow: t.status === "running" ? `0 0 12px ${t.color}` : "none",
            }}
          />
          <div style={{ flex: 1, fontSize: 14, color: "#f5f5f7", letterSpacing: "-0.01em" }}>
            {t.label}
          </div>
          <div
            style={{
              fontSize: 10,
              color: t.color,
              textTransform: "uppercase",
              letterSpacing: "0.22em",
              fontFamily: "var(--font-mono)",
            }}
          >
            {t.status}
          </div>
        </div>
      ))}
    </div>
  );
};
