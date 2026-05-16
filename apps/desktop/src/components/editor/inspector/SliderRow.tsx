import { Slider } from "@/components/atoms/Slider";

interface SliderRowProps {
  label: string;
  value: number;
  onChange: (next: number) => void;
  min?: number;
  max?: number;
  unit?: string;
  bipolar?: boolean;
}

export function SliderRow({
  label,
  value,
  onChange,
  min = 0,
  max = 100,
  unit = "",
  bipolar,
}: SliderRowProps) {
  return (
    <div className="py-1">
      <div className="flex justify-between text-[10.5px]">
        <span className="text-fg-muted">{label}</span>
        <span className="font-mono text-[10px] text-fg-strong">
          {value}
          {unit}
        </span>
      </div>
      <div className="mt-0.5">
        <Slider
          value={value}
          min={min}
          max={max}
          onChange={onChange}
          bipolar={bipolar}
          showVal={false}
        />
      </div>
    </div>
  );
}
