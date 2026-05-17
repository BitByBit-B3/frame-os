import { useRef } from "react";
import { useSpotlight } from "@/hooks/use-scroll";

interface SpotlightCardProps {
  children: React.ReactNode;
  className?: string;
}

export const SpotlightCard = ({ children, className }: SpotlightCardProps) => {
  const ref = useRef<HTMLDivElement | null>(null);
  useSpotlight(ref);
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
};
