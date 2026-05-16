import { Editor } from "@/components/editor/Editor";
import { Splash } from "@/views/Splash";
import { Wizard } from "@/views/Wizard";
import { useEditorStore } from "@/stores/editor-store";

export function App() {
  const view = useEditorStore((s) => s.currentView);
  if (view === "splash") return <Splash />;
  if (view === "wizard") return <Wizard />;
  return <Editor />;
}
