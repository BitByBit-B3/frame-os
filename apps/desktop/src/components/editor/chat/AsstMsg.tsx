import { Sparkles, Undo2, Pin } from "lucide-react";
import type { PinnedRef } from "@/stores/editor-store";
import { PinnedRefChip } from "./PinnedRefChip";
import { ToolCard, type ToolCardData } from "./ToolCard";
import { GenCard, type GenCardData } from "./GenCard";
import { VariantGrid, type VariantItem } from "./VariantGrid";

export interface AsstMsgData {
  id: string;
  text: string;
  time?: string;
  streaming?: boolean;
  provider?: string;
  refs?: PinnedRef[];
  tools?: ToolCardData[];
  genCards?: GenCardData[];
  variants?: VariantItem[];
}

interface AsstMsgProps {
  msg: AsstMsgData;
  onRevert?: () => void;
  onPinMoment?: () => void;
  onCancelGen?: (id: string) => void;
  onPickVariant?: (id: string) => void;
}

export function AsstMsg({
  msg,
  onRevert,
  onPinMoment,
  onCancelGen,
  onPickVariant,
}: AsstMsgProps) {
  return (
    <div className="flex gap-2">
      <div className="flex size-[18px] shrink-0 items-center justify-center rounded-sm bg-accent-soft text-accent">
        <Sparkles className="size-2.5" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        {msg.refs && msg.refs.length > 0 && (
          <div className="flex flex-col gap-[3px]">
            {msg.refs.map((ref) => (
              <PinnedRefChip key={ref.id} pin={ref} mini />
            ))}
          </div>
        )}
        <div className="whitespace-pre-wrap text-[11.5px] leading-[1.45] text-fg-default">
          {msg.text}
          {msg.streaming && (
            <span
              aria-hidden
              className="ml-0.5 inline-block h-[11px] w-[5px] -translate-y-px bg-accent align-baseline"
              style={{ animation: "nle-blink 0.85s steps(1) infinite" }}
            />
          )}
        </div>
        {msg.tools?.map((tool) => <ToolCard key={tool.id} tool={tool} />)}
        {msg.genCards?.map((card) => (
          <GenCard
            key={card.id}
            card={card}
            onCancel={onCancelGen ? () => onCancelGen(card.id) : undefined}
          />
        ))}
        {msg.variants && msg.variants.length > 0 && (
          <VariantGrid variants={msg.variants} onPick={onPickVariant} />
        )}
        {!msg.streaming && (
          <div className="mt-px flex items-center gap-1.5">
            <button
              type="button"
              onClick={onRevert}
              className="inline-flex h-[18px] items-center gap-1 rounded-sm border border-hairline px-1.5 text-[10px] text-fg-muted hover:text-fg-default"
            >
              <Undo2 className="size-2.5" /> Revert
            </button>
            <button
              type="button"
              onClick={onPinMoment}
              className="inline-flex h-[18px] items-center gap-1 rounded-sm border border-hairline px-1.5 text-[10px] text-fg-muted hover:text-fg-default"
            >
              <Pin className="size-2.5" /> Pin moment
            </button>
            {msg.provider && (
              <span className="ml-1 text-[9px] text-fg-faint">via {msg.provider}</span>
            )}
            {msg.time && (
              <span className="ml-auto font-mono text-[9px] text-fg-faint">
                {msg.time}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
