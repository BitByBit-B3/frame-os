import { useRef, type ReactNode } from "react";
import { useHScroll, useSpotlight } from "@/hooks/use-scroll";
import { MockTimeline } from "@/components/visuals/MockTimeline";
import { MockCrew } from "@/components/visuals/MockCrew";
import { MockPrompt } from "@/components/visuals/MockPrompt";
import { MockExport } from "@/components/visuals/MockExport";
import { MockProviders } from "@/components/visuals/MockProviders";
import { MockMachine } from "@/components/visuals/MockMachine";

interface CrewCard {
  eyebrow: string;
  title: string;
  sub: string;
  visual: ReactNode;
  background: string;
}

const CARDS: CrewCard[] = [
  {
    eyebrow: "Planner",
    title: "Picks the\nshots.",
    sub: "Reads every clip, picks the keepers, orders the scene before a single cut happens.",
    visual: <MockTimeline />,
    background: "linear-gradient(145deg, #1a1422 0%, #0d0a14 100%)",
  },
  {
    eyebrow: "Editor",
    title: "Cuts. Paces.\nGrades.",
    sub: "Trims to length, drops the bad takes, color-grades to a vibe. No mouse-jockey required.",
    visual: <MockCrew />,
    background: "linear-gradient(145deg, #161122 0%, #0a0814 100%)",
  },
  {
    eyebrow: "Captioner",
    title: "Word-perfect\nsubs.",
    sub: "Frame-accurate timing, reads-the-room punctuation, burned in at export.",
    visual: <MockPrompt />,
    background: "linear-gradient(145deg, #1a1422 0%, #100a18 100%)",
  },
  {
    eyebrow: "Crew Mode",
    title: "Three agents,\none timeline.",
    sub: "Each role runs in parallel. Planner queues, editor cuts, captioner burns. Done before you scroll.",
    visual: <MockExport />,
    background: "linear-gradient(145deg, #1c1626 0%, #110a18 100%)",
  },
  {
    eyebrow: "Providers",
    title: "Gemini or\nOllama.",
    sub: "One toggle in the desktop app. Same chat. Same timeline. Different room.",
    visual: <MockProviders />,
    background: "linear-gradient(145deg, #181020 0%, #0a0612 100%)",
  },
  {
    eyebrow: "Your Machine",
    title: "Local-first.\nAir-gapped.",
    sub: "Run the whole crew on your laptop. Your weights, your footage, zero round-trips.",
    visual: <MockMachine />,
    background: "linear-gradient(145deg, #1a1024 0%, #0a0612 100%)",
  },
];

export const HorizontalScroll = () => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const spotlightContainerRef = useRef<HTMLDivElement>(null);
  useHScroll(wrapRef);
  useSpotlight(spotlightContainerRef);

  return (
    <div ref={wrapRef} className="hscroll-wrap">
      <div className="hscroll-sticky">
        <div ref={spotlightContainerRef} style={{ width: "100%" }}>
          <div className="hscroll-track">
            {CARDS.map((card) => (
              <div
                key={card.eyebrow}
                className="hscroll-card spotlight-card"
                style={{ background: card.background }}
              >
                <div>
                  <div
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: 11,
                      fontWeight: 600,
                      color: "rgba(245, 245, 247, 0.55)",
                      letterSpacing: "0.28em",
                      textTransform: "uppercase",
                      marginBottom: 16,
                    }}
                  >
                    {card.eyebrow}
                  </div>
                  <h3
                    style={{
                      fontFamily: "var(--font-display)",
                      fontSize: "clamp(28px, 3vw, 44px)",
                      fontWeight: 700,
                      color: "#fff",
                      margin: "0 0 14px",
                      whiteSpace: "pre-line",
                      lineHeight: 1.08,
                      letterSpacing: "-0.035em",
                    }}
                  >
                    {card.title}
                  </h3>
                  <p
                    style={{
                      fontSize: 16,
                      color: "rgba(245, 245, 247, 0.7)",
                      lineHeight: 1.6,
                      maxWidth: "44ch",
                      letterSpacing: "-0.012em",
                      margin: 0,
                    }}
                  >
                    {card.sub}
                  </p>
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "flex-end",
                    paddingTop: 24,
                  }}
                >
                  {card.visual}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
