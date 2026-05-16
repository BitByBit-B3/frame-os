import { cn } from "@/lib/utils";

interface SwitchProps {
  on: boolean;
  onChange?: (next: boolean) => void;
  size?: "sm" | "md";
  disabled?: boolean;
  label?: string;
}

export function Switch({ on, onChange, size = "md", disabled, label }: SwitchProps) {
  const width = size === "sm" ? 24 : 28;
  const height = size === "sm" ? 14 : 16;
  const dotSize = height - 6;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      onClick={() => !disabled && onChange?.(!on)}
      style={{ width, height }}
      className={cn(
        "relative rounded-full border border-hairline p-[2px] transition-colors",
        on ? "bg-accent" : "bg-panel-3",
        disabled && "cursor-not-allowed opacity-50",
      )}
    >
      <div
        style={{
          width: dotSize,
          height: dotSize,
          transform: `translateX(${on ? width - height : 0}px)`,
        }}
        className="rounded-full bg-white transition-transform duration-150 ease-out"
      />
    </button>
  );
}
