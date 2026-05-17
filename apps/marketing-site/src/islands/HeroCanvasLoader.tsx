import { useEffect, useState } from "react";
import { detectCapability, probeWebGL, type Capability } from "@/lib/capability";
import { HeroCanvas } from "./HeroCanvas";

interface HeroCanvasLoaderProps {
  mp4Src: string;
}

export const HeroCanvasLoader = ({ mp4Src }: HeroCanvasLoaderProps) => {
  const [capability, setCapability] = useState<Capability | null>(null);
  useEffect(() => {
    setCapability(detectCapability({ hasWebGL: probeWebGL() }));
  }, []);

  if (capability === null) return null;
  if (capability === "canvas") return <HeroCanvas />;
  if (capability === "mp4") {
    return (
      <video
        src={mp4Src}
        autoPlay
        loop
        muted
        playsInline
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          objectFit: "cover",
          opacity: 0.7,
        }}
      />
    );
  }
  return null;
};
