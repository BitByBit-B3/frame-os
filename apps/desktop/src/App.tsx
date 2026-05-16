import { useEffect } from "react";
import { Editor } from "@/components/editor/Editor";
import { Splash } from "@/views/Splash";
import { Wizard } from "@/views/Wizard";
import { ThumbnailStudio } from "@/views/ThumbnailStudio";
import { BrollStudio } from "@/views/BrollStudio";
import { CommandPalette } from "@/components/CommandPalette";
import { useEditorStore } from "@/stores/editor-store";

export function App() {
  const view = useEditorStore((s) => s.currentView);
  const toggleCommandPalette = useEditorStore((s) => s.toggleCommandPalette);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      const isMac = navigator.platform.toLowerCase().includes("mac");
      const cmd = isMac ? event.metaKey : event.ctrlKey;
      if (cmd && event.key.toLowerCase() === "k") {
        event.preventDefault();
        toggleCommandPalette();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [toggleCommandPalette]);

  const body =
    view === "splash" ? (
      <Splash />
    ) : view === "wizard" ? (
      <Wizard />
    ) : view === "thumbnail-studio" ? (
      <ThumbnailStudio />
    ) : view === "broll-studio" ? (
      <BrollStudio />
    ) : (
      <Editor />
    );

  return (
    <>
      {body}
      <CommandPalette />
    </>
  );
}
