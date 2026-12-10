#!/usr/bin/env bun

import type { Stats } from "node:fs";

const fs: typeof import("node:fs/promises") = require("node:fs/promises");
const os: typeof import("node:os") = require("node:os");
const path: typeof import("node:path") = require("node:path");

const { detectRuntimePlatform, getLinkSpecs, repoRoot } =
  require("./scripts/dotfile-manifest.ts") as {
    detectRuntimePlatform: () => RuntimePlatform;
    getLinkSpecs: (runtimePlatform: RuntimePlatform) => Promise<LinkSpec[]>;
    repoRoot: string;
  };
const { lstatOrNull } = require("./scripts/setup-common.ts") as {
  lstatOrNull: (targetPath: string) => Promise<Stats | null>;
};

type LinkSpec = {
  destinationPath: string;
  expectedTargetPath: string;
  mode?: number;
};

type RuntimePlatform = "linux" | "windows" | "wsl";

type LinkStatus = {
  destinationPath: string;
  expectedTargetPath: string;
  installed: boolean;
  detail?: string;
};

function printUsage(): void {
  console.log("Usage: list.ts");
}

function normalizeWindowsPath(targetPath: string): string {
  let normalized = targetPath
    .replace(/\//g, "\\")
    .replace(/[\\/]+$/, "")
    .toLowerCase();

  if (normalized.startsWith("\\\\?\\unc\\")) {
    normalized = `\\\\${normalized.slice("\\\\?\\unc\\".length)}`;
  } else if (normalized.startsWith("\\\\?\\")) {
    normalized = normalized.slice("\\\\?\\".length);
  }

  if (normalized.startsWith("\\\\wsl.localhost\\")) {
    normalized = `\\\\wsl$\\${normalized.slice("\\\\wsl.localhost\\".length)}`;
  }

  return normalized;
}

function normalizeTargetPath(
  destinationPath: string,
  targetPath: string,
  runtimePlatform: RuntimePlatform,
): string {
  if (runtimePlatform === "windows") {
    return normalizeWindowsPath(targetPath);
  }

  return path.normalize(
    path.resolve(path.dirname(destinationPath), targetPath),
  );
}

function formatPath(targetPath: string): string {
  const homeDirectory = os.homedir();
  const normalizedPath = targetPath.split(path.sep).join("/");
  const normalizedHomeDirectory = homeDirectory.split(path.sep).join("/");
  const normalizedRepoRoot = repoRoot.split(path.sep).join("/");

  if (normalizedPath === normalizedHomeDirectory) {
    return "~";
  }

  if (normalizedPath.startsWith(`${normalizedHomeDirectory}/`)) {
    return `~${normalizedPath.slice(normalizedHomeDirectory.length)}`;
  }

  if (normalizedPath === normalizedRepoRoot) {
    return ".";
  }

  if (normalizedPath.startsWith(`${normalizedRepoRoot}/`)) {
    return path.relative(repoRoot, targetPath).split(path.sep).join("/");
  }

  return normalizedPath;
}

function formatResolvedTarget(
  destinationPath: string,
  targetPath: string,
  runtimePlatform: RuntimePlatform,
): string {
  return formatPath(
    normalizeTargetPath(destinationPath, targetPath, runtimePlatform),
  );
}

function describeConflict(stats: Stats): string {
  if (stats.isDirectory()) {
    return "conflict: directory";
  }

  if (stats.isFile()) {
    return "conflict: file";
  }

  return "conflict: existing path";
}

async function realpathOrNull(targetPath: string): Promise<string | null> {
  try {
    return await fs.realpath(targetPath);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return null;
    }

    throw error;
  }
}

// A link can reach the repo through a junction or another symlink, such as
// C:\my-dotfiles or /mnt/c/my-dotfiles, so it also counts as installed when it
// resolves to the same file as the expected target.
async function resolvesToSameFile(
  destinationPath: string,
  expectedTargetPath: string,
): Promise<boolean> {
  const actualRealPath = await realpathOrNull(destinationPath);
  return (
    actualRealPath !== null &&
    actualRealPath === (await realpathOrNull(expectedTargetPath))
  );
}

async function getLinkStatus(
  linkSpec: LinkSpec,
  runtimePlatform: RuntimePlatform,
): Promise<LinkStatus> {
  const existingDestination = await lstatOrNull(linkSpec.destinationPath);

  if (!existingDestination) {
    return {
      destinationPath: linkSpec.destinationPath,
      expectedTargetPath: linkSpec.expectedTargetPath,
      installed: false,
      detail: "missing",
    };
  }

  if (!existingDestination.isSymbolicLink()) {
    return {
      destinationPath: linkSpec.destinationPath,
      expectedTargetPath: linkSpec.expectedTargetPath,
      installed: false,
      detail: describeConflict(existingDestination),
    };
  }

  const actualTargetPath = await fs.readlink(linkSpec.destinationPath);
  const normalizedActualTarget = normalizeTargetPath(
    linkSpec.destinationPath,
    actualTargetPath,
    runtimePlatform,
  );
  const normalizedExpectedTarget = normalizeTargetPath(
    linkSpec.destinationPath,
    linkSpec.expectedTargetPath,
    runtimePlatform,
  );

  if (
    normalizedActualTarget === normalizedExpectedTarget ||
    (await resolvesToSameFile(
      linkSpec.destinationPath,
      linkSpec.expectedTargetPath,
    ))
  ) {
    return {
      destinationPath: linkSpec.destinationPath,
      expectedTargetPath: linkSpec.expectedTargetPath,
      installed: true,
    };
  }

  return {
    destinationPath: linkSpec.destinationPath,
    expectedTargetPath: linkSpec.expectedTargetPath,
    installed: false,
    detail: `wrong target: ${formatResolvedTarget(linkSpec.destinationPath, actualTargetPath, runtimePlatform)}`,
  };
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const help = args.includes("--help") || args.includes("-h");
  const invalidArgs = args.filter((arg) => !["--help", "-h"].includes(arg));

  if (help) {
    printUsage();
    return;
  }

  if (invalidArgs.length > 0) {
    throw new Error(`Unknown argument: ${invalidArgs[0]}`);
  }

  const runtimePlatform = detectRuntimePlatform();
  const linkSpecs = await getLinkSpecs(runtimePlatform);
  const statuses = await Promise.all(
    linkSpecs.map((linkSpec) => getLinkStatus(linkSpec, runtimePlatform)),
  );
  statuses.sort((left, right) =>
    left.destinationPath.localeCompare(right.destinationPath),
  );
  const installedCount = statuses.filter((status) => status.installed).length;
  const statusWidth = "not installed".length;
  const platformLabel =
    runtimePlatform === "wsl" ? "wsl (linux)" : runtimePlatform;

  console.log(`Platform: ${platformLabel}`);

  for (const status of statuses) {
    const label = status.installed ? "installed" : "not installed";
    const detail = status.detail ? ` (${status.detail})` : "";
    console.log(
      `${label.padEnd(statusWidth)} ${formatPath(status.destinationPath)} -> ${formatPath(status.expectedTargetPath)}${detail}`,
    );
  }

  console.log(`${installedCount}/${statuses.length} installed`);
}

main().catch((error) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(message);
  process.exitCode = 1;
});
