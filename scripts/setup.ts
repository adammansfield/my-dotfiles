import type {} from "node:fs";

const { detectRuntimePlatform, getLinkSpecs } =
  require("./dotfile-manifest.ts") as {
    detectRuntimePlatform: () => RuntimePlatform;
    getLinkSpecs: (runtimePlatform: RuntimePlatform) => Promise<LinkSpec[]>;
  };
const { installLinkSpecs } = require("./setup-common.ts") as {
  installLinkSpecs: (
    linkSpecs: LinkSpec[],
    dryRun: boolean,
    runtimePlatform: RuntimePlatform,
  ) => Promise<void>;
};

type RuntimePlatform = "linux" | "windows" | "wsl";

type LinkSpec = {
  destinationPath: string;
  expectedTargetPath: string;
};

async function runSetup({ dryRun }: { dryRun: boolean }): Promise<void> {
  const runtimePlatform = detectRuntimePlatform();
  const linkSpecs = await getLinkSpecs(runtimePlatform);
  await installLinkSpecs(linkSpecs, dryRun, runtimePlatform);
}

module.exports = {
  runSetup,
};
