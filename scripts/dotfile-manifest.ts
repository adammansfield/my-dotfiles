import type {} from "node:fs";

const childProcess: typeof import("node:child_process") = require("node:child_process");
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

// Lists only the files git tracks, so untracked and ignored files under
// dotfiles/ are never linked over the files in the home directory.
function listTrackedFiles(sourceRoot: string): string[] {
  const pathspec = path
    .relative(repoRoot, sourceRoot)
    .split(path.sep)
    .join("/");
  let output: string;

  try {
    output = childProcess.execFileSync(
      "git",
      ["ls-files", "-z", "--", pathspec],
      { cwd: repoRoot, encoding: "utf8" },
    );
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      throw new Error("git is required to list the tracked dotfiles.");
    }

    throw error;
  }

  return output
    .split("\0")
    .filter((relativePath) => relativePath.length > 0)
    .map((relativePath) => path.join(repoRoot, relativePath));
}

async function getLinkSpecs(
  runtimePlatform: RuntimePlatform,
): Promise<LinkSpec[]> {
  const linkSpecs: LinkSpec[] = [];

  for (const mapping of getSourceMappings(runtimePlatform)) {
    const sourcePaths = listTrackedFiles(mapping.sourceRoot);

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
