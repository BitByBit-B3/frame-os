import type { PinnedRef } from "@/stores/editor-store";
import { PinnedRefChip } from "./PinnedRefChip";

export interface UserMsgData {
  id: string;
  text: string;
  refs?: PinnedRef[];
}

interface UserMsgProps {
  msg: UserMsgData;
}

export function UserMsg({ msg }: UserMsgProps) {
  return (
    <div className="flex flex-col items-end gap-1">
      {msg.refs && msg.refs.length > 0 && (
        <div className="flex w-full max-w-[85%] flex-col gap-[3px]">
          {msg.refs.map((ref) => (
            <PinnedRefChip key={ref.id} pin={ref} mini />
          ))}
        </div>
      )}
      <div className="max-w-[85%] rounded-sm border border-hairline bg-panel-2 px-2.5 py-1.5 text-[11.5px] leading-snug">
        {msg.text}
      </div>
    </div>
  );
}
