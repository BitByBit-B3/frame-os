import { useRef } from "react";
import { useMagnetic } from "@/hooks/use-scroll";
import { cn } from "@/lib/cn";

interface MagneticButtonProps {
  href: string;
  children: React.ReactNode;
  variant?: "primary" | "secondary" | "dark" | "ghost-dark";
  size?: "sm" | "md" | "lg";
  strength?: number;
  external?: boolean;
}

export const MagneticButton = ({
  href,
  children,
  variant = "primary",
  size = "md",
  strength = 0.25,
  external,
}: MagneticButtonProps) => {
  const ref = useRef<HTMLAnchorElement | null>(null);
  useMagnetic(ref, strength);
  return (
    <a
      ref={ref}
      href={href}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      className={cn(
        "btn",
        variant === "primary" && "btn-primary",
        variant === "secondary" && "btn-secondary",
        variant === "dark" && "btn-dark",
        variant === "ghost-dark" && "btn-ghost-dark",
        size === "sm" && "btn-sm",
        size === "lg" && "btn-lg",
      )}
    >
      {children}
    </a>
  );
};
