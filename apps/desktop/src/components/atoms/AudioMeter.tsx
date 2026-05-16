interface AudioMeterProps {
  height?: number | string;
  width?: number;
  level?: number;
  peak?: number;
  vertical?: boolean;
}

const SEGMENT_COUNT = 22;

export function AudioMeter({
  height = 80,
  width = 6,
  level = 0.6,
  peak = 0.78,
  vertical = true,
}: AudioMeterProps) {
  return (
    <div
      style={{
        width: vertical ? width : "100%",
        height: vertical ? height : 6,
      }}
      className="flex border border-hairline bg-[#0a0a0c] p-px"
      data-direction={vertical ? "column-reverse" : "row"}
    >
      <div
        className="flex w-full flex-1 gap-px"
        style={{ flexDirection: vertical ? "column-reverse" : "row" }}
      >
        {Array.from({ length: SEGMENT_COUNT }).map((_, index) => {
          const t = index / (SEGMENT_COUNT - 1);
          const on = t < level;
          const isPeak = Math.abs(t - peak) < 1 / SEGMENT_COUNT;
          const color =
            t > 0.85
              ? "var(--meter-red)"
              : t > 0.7
                ? "var(--meter-yellow)"
                : "var(--meter-green)";
          return (
            <div
              key={index}
              style={{
                flex: 1,
                background: on || isPeak ? color : "rgba(255,255,255,0.04)",
                opacity: on ? 0.95 : isPeak ? 0.7 : 1,
              }}
            />
          );
        })}
      </div>
    </div>
  );
}
