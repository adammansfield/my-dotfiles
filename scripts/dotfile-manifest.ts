import type { Dirent } from "node:fs";

const fs: typeof import("node:fs/promises") = require("node:fs/promises");
const fsSync: typeof import("node:fs") = require("node:fs");
const os: typeof import("node:os") = require("node:os");
const path: typeof import("node:path") = require("node:path");

type RuntimePlatform = "linux" | "windows" | "wsl";

type LinkSpec = {
  destinationPath: string;
  expectedTargetPath: string;
};

type SourceMapping = {
  sourceRoot: string;
  destinationRoot: string;
};

const repoRoot = fsSync.realpathSync.native(path.resolve(__dirname, ".."));
const dotfilesRoot = path.join(repoRoot, "dotfiles");
const homeDirectory = os.homedir();

function detectRuntimePlatform(): RuntimePlatform {
  if (process.platform === "win32") {
    return "windows";
  }

  if (process.platform === "linux") {
    const release = os.release().toLowerCase();
    return release.includes("microsoft") || Boolean(process.env.WSL_DISTRO_NAME)
      ? "wsl"
      : "linux";
  }

  throw new Error(`Unsupported platform: ${process.platform}`);
}

function getSourceMappings(runtimePlatform: RuntimePlatform): SourceMapping[] {
  if (runtimePlatform === "windows") {
    return [
      {
        sourceRoot: path.join(dotfilesRoot, "common"),
        destinationRoot: homeDirectory,
      },
      {
        sourceRoot: path.join(dotfilesRoot, "win"),
        destinationRoot: homeDirectory,
      },
    ];
  }

  const mappings: SourceMapping[] = [
    {
      sourceRoot: path.join(dotfilesRoot, "common"),
      destinationRoot: homeDirectory,
    },
    {
      sourceRoot: path.join(dotfilesRoot, "unix"),
      destinationRoot: homeDirectory,
    },
    {
      sourceRoot: path.join(dotfilesRoot, "linux"),
      destinationRoot: homeDirectory,
    },
  ];

  if (runtimePlatform === "wsl") {
    mappings.push({
      sourceRoot: path.join(dotfilesRoot, "wsl"),
      destinationRoot: "/etc",
    });
  }

  return mappings;
}

async function listFiles(sourceRoot: string): Promise<string[]> {
  let entries: Dirent[];

  try {
    entries = await fs.readdir(sourceRoot, { withFileTypes: true });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return [];
    }

    throw error;
  }

  entries.sort((left, right) => left.name.localeCompare(right.name));

  const files: string[] = [];

  for (const entry of entries) {
    const entryPath = path.join(sourceRoot, entry.name);

    if (entry.isDirectory()) {
      files.push(...(await listFiles(entryPath)));
      continue;
    }

    if (entry.isFile()) {
      files.push(entryPath);
    }
  }

  return files;
}

async function getLinkSpecs(
  runtimePlatform: RuntimePlatform,
): Promise<LinkSpec[]> {
  const linkSpecs: LinkSpec[] = [];

  for (const mapping of getSourceMappings(runtimePlatform)) {
    const sourcePaths = await listFiles(mapping.sourceRoot);

    for (const sourcePath of sourcePaths) {
      const relativePath = path.relative(mapping.sourceRoot, sourcePath);
      linkSpecs.push({
        destinationPath: path.join(mapping.destinationRoot, relativePath),
        expectedTargetPath: sourcePath,
      });
    }
  }

  return linkSpecs;
}

module.exports = {
  detectRuntimePlatform,
  getLinkSpecs,
  repoRoot,
};
