import { ClipThumb } from "@/components/atoms/ClipThumb";

export interface VariantItem {
  id: string;
  palette: number;
  score: number;
  durationLabel: string;
}

interface VariantGridProps {
  variants: ReadonlyArray<VariantItem>;
  onPick?: (id: string) => void;
}

export function VariantGrid({ variants, onPick }: VariantGridProps) {
  return (
    <div className="mt-0.5 flex flex-col gap-1">
      <div className="text-[9px] font-semibold uppercase tracking-wider text-fg-subtle">
        Variants · pick one
      </div>
      <div className="grid grid-cols-3 gap-1">
        {variants.map((variant) => (
          <button
            key={variant.id}
            type="button"
            onClick={() => onPick?.(variant.id)}
            className="cursor-pointer border border-hairline bg-panel-2 p-[3px] text-left transition-colors hover:border-accent"
          >
            <ClipThumb
              palette={variant.palette}
              count={3}
              style={{ width: "100%", aspectRatio: "16/9" }}
            />
            <div className="mt-0.5 flex items-center gap-1">
              <span className="font-mono text-[9px] font-semibold text-success">
                {variant.score}
              </span>
              <span className="text-[9px] text-fg-faint">·</span>
              <span className="font-mono text-[9px] text-fg-muted">
                {variant.durationLabel}
              </span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
