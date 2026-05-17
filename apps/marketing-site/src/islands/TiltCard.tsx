import { useRef } from "react";
import { useTilt } from "@/hooks/use-scroll";
import { cn } from "@/lib/cn";

interface TiltCardProps {
  children: React.ReactNode;
  className?: string;
  max?: number;
}

export const TiltCard = ({ children, className, max = 8 }: TiltCardProps) => {
  const ref = useRef<HTMLDivElement | null>(null);
  useTilt(ref, max);
  return (
    <div ref={ref} className={className}>
      <div data-tilt className={cn("tile spotlight-card")}>
        {children}
      </div>
    </div>
  );
};
