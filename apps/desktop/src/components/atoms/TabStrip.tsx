import { cn } from "@/lib/utils";

export interface TabStripItem {
  id: string;
  label: string;
}

interface TabStripProps {
  tabs: readonly TabStripItem[];
  active: string;
  onChange: (next: string) => void;
  size?: "sm" | "lg";
  className?: string;
}

export function TabStrip({ tabs, active, onChange, size = "sm", className }: TabStripProps) {
  return (
    <div
      className={cn(
        "inline-flex items-center rounded-sm border border-hairline bg-input p-[1px]",
        size === "lg" ? "h-[26px]" : "h-[22px]",
        className,
      )}
    >
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          onClick={() => onChange(tab.id)}
          className={cn(
            "h-[18px] rounded-[2px] px-2 text-[10.5px] font-medium transition-colors",
            active === tab.id
              ? "bg-panel-3 text-fg-strong"
              : "text-fg-muted hover:text-fg-default",
          )}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
