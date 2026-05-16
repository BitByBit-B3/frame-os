import { Chip } from "@/components/atoms/Chip";

interface SuggestedChipsProps {
  onPick: (prompt: string) => void;
  prompts?: ReadonlyArray<string>;
}

const DEFAULT_PROMPTS: ReadonlyArray<string> = [
  "Tighten cuts",
  "Add music",
  "Re-style captions",
  "Make 3 variants",
];

export function SuggestedChips({
  onPick,
  prompts = DEFAULT_PROMPTS,
}: SuggestedChipsProps) {
  return (
    <div className="nle-scroll flex gap-1 overflow-x-auto pb-1.5">
      {prompts.map((prompt) => (
        <Chip key={prompt} onClick={() => onPick(prompt)}>
          {prompt}
        </Chip>
      ))}
    </div>
  );
}
