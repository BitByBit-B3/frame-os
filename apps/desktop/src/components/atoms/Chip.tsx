import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface ChipProps {
  children: ReactNode;
  onClick?: () => void;
  active?: boolean;
  className?: string;
  type?: "button" | "submit";
  title?: string;
}

export function Chip({ children, onClick, active, className, type = "button", title }: ChipProps) {
  return (
    <button
      type={type}
      title={title}
      onClick={onClick}
      className={cn(
        "inline-flex h-[22px] items-center whitespace-nowrap rounded-sm border border-hairline px-[9px] text-[10.5px] font-medium transition-colors",
        active
          ? "bg-accent-soft text-accent"
          : "bg-panel-2 text-fg-muted hover:text-fg-default",
        className,
      )}
    >
      {children}
    </button>
  );
}
