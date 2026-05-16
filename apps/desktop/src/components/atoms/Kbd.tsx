import type { ReactNode } from "react";

interface KbdProps {
  children: ReactNode;
}

export function Kbd({ children }: KbdProps) {
  return (
    <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-sm border border-hairline bg-panel-3 px-1 font-mono text-[9.5px] font-medium text-fg-muted">
      {children}
    </span>
  );
}
