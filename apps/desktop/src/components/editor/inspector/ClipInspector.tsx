import { useEffect, useState } from "react";
import { Scissors, Diff, Trash2, Plus, Pin } from "lucide-react";
import type { Clip, TransitionKind } from "@/types/timeline";
import { useEditorStore } from "@/stores/editor-store";
import { ClipThumb } from "@/components/atoms/ClipThumb";
import { Switch } from "@/components/atoms/Switch";
import { Section } from "./Section";
import { SliderRow } from "./SliderRow";
import { ClipAITools } from "./ClipAITools";
import { fmtTC, fmtTime } from "@/lib/time";

const TRANSITION_OPTIONS: ReadonlyArray<{ value: TransitionKind; label: string }> = [
  { value: "cut", label: "Cut" },
  { value: "dissolve", label: "Dissolve" },
  { value: "dip-to-black", label: "Dip to black" },
  { value: "push", label: "Push" },
  { value: "wipe", label: "Wipe" },
];

interface ClipInspectorProps {
  clip: Clip;
}

interface RowProps {
  label: string;
  children: React.ReactNode;
}

function Row({ label, children }: RowProps) {
  return (
    <div className="flex items-center justify-between gap-3 py-1 text-[11px]">
      <span className="text-fg-muted">{label}</span>
      <div className="flex min-w-0 justify-end">{children}</div>
    </div>
  );
}

interface TransformState {
  x: number;
  y: number;
  scale: number;
  rotation: number;
  opacity: number;
  rate: number;
  volume: number;
}

function transformStateForClip(clip: Clip): TransformState {
  const scale = Math.round((clip.transform.zoom ?? 1) * 100);
  return {
    x: 0,
    y: 0,
    scale,
    rotation: 0,
    opacity: 100,
    rate: 100,
    volume: 100,
  };
}

export function ClipInspector({ clip }: ClipInspectorProps) {
  const deleteClip = useEditorStore((s) => s.deleteClip);
  const splitClipAtPlayhead = useEditorStore((s) => s.splitClipAtPlayhead);
  const rippleDeleteClip = useEditorStore((s) => s.rippleDeleteClip);
  const updateClipTransform = useEditorStore((s) => s.updateClipTransform);
  const updateClipProperties = useEditorStore((s) => s.updateClipProperties);
  const setClipTransition = useEditorStore((s) => s.setClipTransition);
  const pinRef = useEditorStore((s) => s.pinRef);

  const clipVolumePct = Math.round((clip.volume ?? 1) * 100);
  const clipOpacityPct = Math.round((clip.opacity ?? 1) * 100);
  const clipSpeedPct = Math.round((clip.speed ?? 1) * 100);

  const transitionIn = clip.transition_in ?? "cut";
  const transitionOut = clip.transition_out ?? "cut";
  const [vals, setVals] = useState<TransformState>(() => transformStateForClip(clip));
  const [reverse, setReverse] = useState(false);
  const [maintainPitch, setMaintainPitch] = useState(true);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    setVals(transformStateForClip(clip));
  }, [clip.id, clip.transform.zoom]);

  const set = <K extends keyof TransformState>(key: K, v: number) => {
    setVals((prev) => ({ ...prev, [key]: v }));
    if (key === "scale") {
      updateClipTransform(clip.id, { zoom: v / 100 });
    }
  };

  const duration = Math.max(0, clip.out - clip.in);
  const paletteIndex = Math.abs(clip.id.charCodeAt(0) ?? 0) % 12;
  const clipLabel = clip.source.split("/").pop() ?? clip.source ?? clip.id;

  function handlePinToChat() {
    pinRef({
      id: crypto.randomUUID(),
      kind: "clip",
      label: clipLabel,
      range: `${fmtTC(clip.start)} -> ${fmtTC(clip.start + duration)}`,
      palette: paletteIndex,
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <div>
        <div className="text-[12px] font-semibold tracking-tight">{clipLabel}</div>
        <div className="mt-px font-mono text-[9.5px] text-fg-muted">
          {fmtTC(clip.start)} -&gt; {fmtTC(clip.start + duration)} . {fmtTime(duration)}
        </div>
      </div>

      <div className="relative">
        <ClipThumb
          palette={paletteIndex}
          count={4}
          style={{ width: "100%", aspectRatio: "16/9" }}
        />
        <div className="absolute inset-y-0 left-[15%] w-0.5 bg-accent" />
        <div className="absolute inset-y-0 right-[20%] w-0.5 bg-accent" />
        <button
          type="button"
          onClick={handlePinToChat}
          className="absolute bottom-1 right-1 flex cursor-pointer items-center gap-1 rounded-sm bg-black/70 px-2 py-[3px] text-[9.5px] text-white transition-colors hover:bg-accent"
        >
          <Pin className="size-2.5" />
          Pin to chat
        </button>
      </div>

      <div className="flex gap-[3px]">
        <button
          type="button"
          onClick={() => splitClipAtPlayhead(clip.id)}
          title="Split at playhead"
          className="flex h-[18px] flex-1 items-center justify-center gap-1 rounded-sm bg-panel-2 px-[5px] text-[10px] text-fg-default hover:bg-panel-3 hover:text-fg-strong"
        >
          <Scissors className="size-2.5" />
          Split
        </button>
        <button
          type="button"
          onClick={() => rippleDeleteClip(clip.id)}
          title="Ripple delete (shifts later clips left)"
          className="flex h-[18px] flex-1 items-center justify-center gap-1 rounded-sm bg-panel-2 px-[5px] text-[10px] text-fg-default hover:bg-panel-3 hover:text-fg-strong"
        >
          <Diff className="size-2.5" />
          Ripple
        </button>
        <button
          type="button"
          onClick={() => deleteClip(clip.id)}
          className="flex h-[18px] flex-1 items-center justify-center gap-1 rounded-sm bg-danger px-[5px] text-[10px] text-white hover:bg-danger/90"
        >
          <Trash2 className="size-2.5" />
          Delete
        </button>
      </div>

      <ClipAITools />

      <Section title="Transform">
        <SliderRow
          label="Position X"
          value={vals.x}
          onChange={(v) => set("x", v)}
          min={-500}
          max={500}
          unit="px"
        />
        <SliderRow
          label="Position Y"
          value={vals.y}
          onChange={(v) => set("y", v)}
          min={-500}
          max={500}
          unit="px"
        />
        <SliderRow
          label="Scale"
          value={vals.scale}
          onChange={(v) => set("scale", v)}
          max={400}
          unit="%"
        />
        <SliderRow
          label="Rotation"
          value={vals.rotation}
          onChange={(v) => set("rotation", v)}
          min={-180}
          max={180}
          unit="deg"
          bipolar
        />
        <SliderRow
          label="Opacity"
          value={vals.opacity}
          onChange={(v) => set("opacity", v)}
          unit="%"
        />
        <Row label="Anchor">
          <span className="font-mono text-[10.5px]">960 . 540</span>
        </Row>
      </Section>

      <Section title="Properties">
        <SliderRow
          label="Volume"
          value={clipVolumePct}
          onChange={(v) =>
            updateClipProperties(clip.id, { volume: Math.max(0, Math.min(1, v / 100)) })
          }
          min={0}
          max={100}
          unit="%"
        />
        <SliderRow
          label="Opacity"
          value={clipOpacityPct}
          onChange={(v) =>
            updateClipProperties(clip.id, { opacity: Math.max(0, Math.min(1, v / 100)) })
          }
          min={0}
          max={100}
          unit="%"
        />
        <SliderRow
          label="Speed"
          value={clipSpeedPct}
          onChange={(v) =>
            updateClipProperties(clip.id, { speed: Math.max(0.25, Math.min(4, v / 100)) })
          }
          min={25}
          max={400}
          unit="%"
        />
      </Section>

      <Section title="Trim">
        <Row label="In">
          <span className="font-mono text-[10.5px]">{fmtTC(clip.in)}</span>
        </Row>
        <Row label="Out">
          <span className="font-mono text-[10.5px]">{fmtTC(clip.out)}</span>
        </Row>
        <Row label="Length">
          <span className="font-mono text-[10.5px]">{fmtTime(duration)}</span>
        </Row>
      </Section>

      <Section title="Transitions">
        <Row label="In edge">
          <select
            aria-label="Transition in"
            value={transitionIn}
            onChange={(e) =>
              setClipTransition(clip.id, "in", e.target.value as TransitionKind)
            }
            className="h-[18px] cursor-pointer rounded-sm bg-panel-2 px-1 font-mono text-[10px] text-fg-default hover:bg-panel-3"
          >
            {TRANSITION_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </Row>
        <Row label="Out edge">
          <select
            aria-label="Transition out"
            value={transitionOut}
            onChange={(e) =>
              setClipTransition(clip.id, "out", e.target.value as TransitionKind)
            }
            className="h-[18px] cursor-pointer rounded-sm bg-panel-2 px-1 font-mono text-[10px] text-fg-default hover:bg-panel-3"
          >
            {TRANSITION_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </Row>
      </Section>

      <Section title="Speed" defaultOpen={false}>
        <SliderRow
          label="Rate"
          value={vals.rate}
          onChange={(v) => set("rate", v)}
          min={25}
          max={400}
          unit="%"
        />
        <Row label="Reverse">
          <Switch on={reverse} size="sm" onChange={setReverse} />
        </Row>
        <Row label="Maintain pitch">
          <Switch on={maintainPitch} size="sm" onChange={setMaintainPitch} />
        </Row>
      </Section>

      <Section title="Audio" defaultOpen={false}>
        <SliderRow
          label="Volume"
          value={vals.volume}
          onChange={(v) => set("volume", v)}
          max={200}
          unit="%"
        />
        <Row label="Mute">
          <Switch
            on={muted}
            size="sm"
            onChange={(next) => {
              setMuted(next);
              updateClipProperties(clip.id, { volume: next ? 0 : 1 });
            }}
          />
        </Row>
        <button
          type="button"
          onClick={() => {
            updateClipProperties(clip.id, { volume: 0 });
            setMuted(true);
          }}
          className="mt-1 inline-flex h-[18px] items-center rounded-sm px-[5px] text-left text-[10px] text-fg-muted hover:bg-panel-2 hover:text-fg-default"
        >
          Detach audio
        </button>
      </Section>

      <Section title="Effects" defaultOpen={false}>
        <div className="py-1 text-[10.5px] text-fg-muted">
          Lumetri Color . Crop
        </div>
        <button
          type="button"
          onClick={() =>
            window.dispatchEvent(
              new CustomEvent("frameos:open-effects", { detail: { clipId: clip.id } }),
            )
          }
          className="mt-1 flex h-[18px] w-full items-center justify-center gap-1 rounded-sm bg-panel-2 px-[5px] text-[10px] text-fg-default hover:bg-panel-3 hover:text-fg-strong"
        >
          <Plus className="size-2.5" />
          Add effect
        </button>
      </Section>
    </div>
  );
}
