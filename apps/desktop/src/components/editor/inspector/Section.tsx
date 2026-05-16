import { useState, type ReactNode } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";

interface SectionProps {
  title: string;
  defaultOpen?: boolean;
  children: ReactNode;
}

export function Section({ title, defaultOpen = true, children }: SectionProps) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="mt-1">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="mt-1 flex w-full cursor-pointer items-center gap-1 border-t border-hairline py-1 text-[9.5px] font-semibold uppercase tracking-[0.08em] text-fg-subtle"
      >
        {open ? (
          <ChevronDown className="size-2.5" />
        ) : (
          <ChevronRight className="size-2.5" />
        )}
        {title}
      </button>
      {open && <div>{children}</div>}
    </div>
  );
}
