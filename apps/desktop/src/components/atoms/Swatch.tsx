import { cn } from "@/lib/utils";

interface SwatchProps {
  color: string;
  active?: boolean;
  onClick?: () => void;
  size?: number;
  title?: string;
}

export function Swatch({ color, active, onClick, size = 20, title }: SwatchProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title ?? color}
      style={{
        width: size,
        height: size,
        background: color,
        boxShadow: active
          ? "0 0 0 1px var(--bg-canvas), 0 0 0 2.5px var(--fg-strong)"
          : "inset 0 0 0 1px rgba(0,0,0,0.3)",
      }}
      className={cn("rounded-sm transition-shadow", onClick && "cursor-pointer")}
    />
  );
}
