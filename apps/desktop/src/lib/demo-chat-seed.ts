import { useEditorStore, type ChatMessage } from "@/stores/editor-store";
import type { ToolCallLog } from "@/lib/chat-tools";

export const SHOWCASE_PROJECT_ID = "2f353168-fd10-4d3b-b3c3-105ca90f1a83";

function uid(seed: string): string {
  return `seed-${seed}`;
}

function tool(
  seed: string,
  name: string,
  args: Record<string, unknown>,
  message: string,
  ok = true,
): ToolCallLog {
  return {
    id: uid(seed),
    name,
    arguments: args,
    ok,
    message,
  };
}

function buildShowcaseMessages(): ChatMessage[] {
  return [
    {
      id: uid("u1"),
      role: "user",
      text: "auto-edit a 60s viral hook from this clip",
    },
    {
      id: uid("a1"),
      role: "assistant",
      text: "scanning the upload for energy peaks and locking the best 60s window. timeline built: 60.0s, 3 tracks, 8 clips.",
      provider: "local",
      toolCalls: [
        tool(
          "t1",
          "find_viral_hook",
          { window_seconds: 60 },
          "selected window 12.4s -> 72.4s, score 0.86",
        ),
      ],
    },
    {
      id: uid("u2"),
      role: "user",
      text: "captions feel flat - swap them to viral style across the board",
    },
    {
      id: uid("a2"),
      role: "assistant",
      text: "swapped every caption to the viral preset. bigger weight, accent pops on the keyword.",
      provider: "local",
      toolCalls: [
        tool(
          "t2",
          "apply_caption_style_to_all",
          { style: "viral" },
          "updated 14 captions",
        ),
      ],
    },
    {
      id: uid("u3"),
      role: "user",
      text: "drop a marker called Intro at the playhead",
    },
    {
      id: uid("a3"),
      role: "assistant",
      text: "marker placed.",
      provider: "local",
      toolCalls: [
        tool(
          "t3",
          "add_marker_at_playhead",
          { name: "Intro" },
          "marker Intro at frame 0",
        ),
      ],
    },
    {
      id: uid("u4"),
      role: "user",
      text: "auto color grade c1 a touch warmer, lift the gamma",
    },
    {
      id: uid("a4"),
      role: "assistant",
      text: "warming up c1 - temp +0.20, gamma 1.08. should read sunnier without going orange.",
      provider: "local",
      toolCalls: [
        tool(
          "t4",
          "update_clip_color",
          { clip_id: "c1", patch: { temp: 0.2, gamma: 1.08 } },
          "color updated for c1",
        ),
      ],
    },
    {
      id: uid("u5"),
      role: "user",
      text: "trim c0 to 2-6s, then ripple delete c5",
    },
    {
      id: uid("a5"),
      role: "assistant",
      text: "trimmed and rippled. downstream clips slid in to close the gap.",
      provider: "local",
      toolCalls: [
        tool(
          "t5a",
          "trim_clip",
          { clip_id: "c0", in: 2, out: 6 },
          "trimmed c0 to 2.0s - 6.0s",
        ),
        tool(
          "t5b",
          "ripple_delete_clip",
          { clip_id: "c5" },
          "deleted c5, shifted 3 clips left by 4.2s",
        ),
      ],
    },
    {
      id: uid("u6"),
      role: "user",
      text: "apply a teal/orange lut to everything",
    },
    {
      id: uid("a6"),
      role: "assistant",
      text: "applied teal_orange across all clips. let me know if it's too punchy on the indoor shots.",
      provider: "local",
      toolCalls: [
        tool(
          "t6",
          "apply_lut_to_all_clips",
          { lut: "teal_orange" },
          "lut applied to 8 clips",
        ),
      ],
    },
    {
      id: uid("u7"),
      role: "user",
      text: "generate a punchy hook caption at the start",
    },
    {
      id: uid("a7"),
      role: "assistant",
      text: "added a caption at 0.0s: \"wait til you see what's next\".",
      provider: "local",
      toolCalls: [
        tool(
          "t7",
          "add_caption",
          {
            start: 0,
            end: 2.4,
            text: "wait til you see what's next",
            style: "viral",
          },
          "caption inserted",
        ),
      ],
    },
    {
      id: uid("u8"),
      role: "user",
      text: "looks great - export 1080p mp4",
    },
    {
      id: uid("a8"),
      role: "assistant",
      text: "queued the render. you'll see it in the export tray when it's done.",
      provider: "local",
      toolCalls: [
        tool(
          "t8",
          "start_export",
          { resolution: "1080p", format: "mp4" },
          "render job queued",
        ),
      ],
    },
  ];
}

export function seedShowcaseChatIfEmpty(projectId: string | null): void {
  if (!projectId) return;
  if (projectId !== SHOWCASE_PROJECT_ID) return;
  const store = useEditorStore.getState();
  const existing = store.chatMessagesByProject[projectId] ?? [];
  if (existing.length > 0) return;
  store.setChatMessages(projectId, buildShowcaseMessages());
}
