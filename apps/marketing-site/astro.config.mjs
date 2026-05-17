import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import tailwind from "@astrojs/tailwind";

export default defineConfig({
  output: "static",
  integrations: [react(), tailwind({ applyBaseStyles: false })],
  site: "https://frameos.app",
  vite: {
    resolve: {
      alias: {
        "@": "/src",
      },
    },
    ssr: {
      noExternal: ["@frameos/brand", "@frameos/ui-mocks"],
    },
  },
});
