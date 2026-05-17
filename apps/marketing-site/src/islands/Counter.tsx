import { useEffect, useRef, useState } from "react";
import { counterTick } from "@/hooks/use-scroll";

interface CounterProps {
  to: number;
  suffix?: string;
  durationMs?: number;
}

export const Counter = ({ to, suffix = "", durationMs = 1800 }: CounterProps) => {
  const ref = useRef<HTMLSpanElement | null>(null);
  const [value, setValue] = useState(0);
  const fired = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setValue(to);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting || fired.current) continue;
          fired.current = true;
          io.unobserve(e.target);
          const start = performance.now();
          const tick = (now: number) => {
            const v = counterTick({ now, start, durationMs, to });
            setValue(v);
            if (v < to) requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        }
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [to, durationMs]);

  return (
    <span ref={ref}>
      <span data-counter-value>{`${value.toLocaleString()}${suffix}`}</span>
    </span>
  );
};
