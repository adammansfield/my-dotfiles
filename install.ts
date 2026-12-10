#!/usr/bin/env bun

import type {} from "node:fs";

type SetupRunner = (options: { dryRun: boolean }) => Promise<void>;

const { runSetup } = require("./scripts/setup.ts") as { runSetup: SetupRunner };

function printUsage(): void {
  console.log("Usage: install.ts [--dry-run]");
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const help = args.includes("--help") || args.includes("-h");
  const invalidArgs = args.filter(
    (arg) => !["--dry-run", "--help", "-h"].includes(arg),
  );

  if (help) {
    printUsage();
    return;
  }

  if (invalidArgs.length > 0) {
    throw new Error(`Unknown argument: ${invalidArgs[0]}`);
  }

  if (process.platform === "win32" || process.platform === "linux") {
    await runSetup({ dryRun });
    return;
  }

  throw new Error(`Unsupported platform: ${process.platform}`);
}

main().catch((error) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(message);
  process.exitCode = 1;
});
