import { Pin, X } from "lucide-react";
import { ClipThumb } from "@/components/atoms/ClipThumb";
import type { PinnedRef } from "@/stores/editor-store";

interface PinnedRefChipProps {
  pin: PinnedRef;
  onRemove?: () => void;
  mini?: boolean;
}

export function PinnedRefChip({ pin, onRemove, mini }: PinnedRefChipProps) {
  const thumbWidth = mini ? 24 : 32;
  const thumbHeight = mini ? 14 : 18;
  return (
    <div className="flex items-center gap-1.5 rounded-sm border border-accent bg-accent-soft p-1 text-[10.5px]">
      {pin.kind === "frame" ? (
        <div
          style={{ width: thumbWidth, height: thumbHeight, background: "#0a0a0c" }}
          className="flex shrink-0 items-center justify-center border border-hairline"
        >
          <Pin className="size-[9px] text-accent" />
        </div>
      ) : (
        <ClipThumb
          palette={pin.palette ?? 7}
          count={2}
          style={{ width: thumbWidth, height: thumbHeight, flexShrink: 0 }}
        />
      )}
      <div className="min-w-0 flex-1">
        <div
          className={
            mini
              ? "truncate text-[9.5px] font-medium text-fg-strong"
              : "truncate text-[10.5px] font-medium text-fg-strong"
          }
        >
          {pin.label}
        </div>
        <div className="font-mono text-[9px] text-accent">{pin.range}</div>
      </div>
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label="remove pinned reference"
          className="flex size-4 items-center justify-center rounded-sm text-fg-muted hover:bg-panel-3 hover:text-fg-default"
        >
          <X className="size-2.5" />
        </button>
      )}
    </div>
  );
}
