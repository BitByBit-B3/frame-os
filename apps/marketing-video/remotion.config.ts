import { Config } from "@remotion/cli/config";

Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
Config.setConcurrency(1);

// Use local Chrome if present — sidesteps Remotion's Chrome-headless-shell
// download (which can be unreliable in restricted networks). Falls through
// to the auto-download flow when the env var is absent.
const localChrome = process.env.REMOTION_CHROME_PATH;
if (localChrome) {
  Config.setBrowserExecutable(localChrome);
}
