import type { Stats } from "node:fs";

const fs: typeof import("node:fs/promises") = require("node:fs/promises");
const path: typeof import("node:path") = require("node:path");
const readlinePromises: typeof import("node:readline/promises") = require("node:readline/promises");

type RuntimePlatform = "linux" | "windows" | "wsl";

type LinkSpec = {
  destinationPath: string;
  expectedTargetPath: string;
};

async function pathExists(targetPath: string): Promise<boolean> {
  try {
    await fs.lstat(targetPath);
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return false;
    }

    throw error;
  }
}

async function lstatOrNull(targetPath: string): Promise<Stats | null> {
  try {
    return await fs.lstat(targetPath);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return null;
    }

    throw error;
  }
}

async function confirmReplacement(targetPath: string): Promise<boolean> {
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    console.warn(
      `Skipping ${targetPath}: existing file requires confirmation in an interactive shell.`,
    );
    return false;
  }

  const rl = readlinePromises.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  try {
    const answer = await rl.question(`replace ${targetPath}? [y/N] `);
    return /^(y|yes)$/i.test(answer.trim());
  } finally {
    rl.close();
  }
}

async function ensureParentDirectories(
  linkSpecs: LinkSpec[],
  dryRun: boolean,
): Promise<void> {
  const directories = Array.from(
    new Set(
      linkSpecs.map((linkSpec) => path.dirname(linkSpec.destinationPath)),
    ),
  );
  directories.sort((left, right) => left.localeCompare(right));

  for (const directory of directories) {
    if (dryRun) {
      console.log(`Would ensure directory ${directory}`);
      continue;
    }

    await fs.mkdir(directory, { recursive: true });
  }
}

function getPermissionErrorMessage(
  runtimePlatform: RuntimePlatform,
  destinationPath: string,
): string | null {
  if (runtimePlatform === "windows") {
    return "Creating symbolic links on Windows requires Administrator privileges or Developer Mode.";
  }

  if (runtimePlatform === "wsl" && destinationPath.startsWith("/etc/")) {
    return `Linking ${destinationPath} requires elevated privileges to write under /etc.`;
  }

  return null;
}

async function ensureLink(
  linkSpec: LinkSpec,
  dryRun: boolean,
  runtimePlatform: RuntimePlatform,
): Promise<void> {
  const sourcePath = linkSpec.expectedTargetPath;
  const destinationPath = linkSpec.destinationPath;

  if (!(await pathExists(sourcePath))) {
    throw new Error(`Missing source file: ${sourcePath}`);
  }

  const existingDestination = await lstatOrNull(destinationPath);

  if (existingDestination?.isSymbolicLink()) {
    if (dryRun) {
      console.log(`Would replace symbolic link ${destinationPath}`);
    } else {
      await fs.rm(destinationPath, { force: true });
    }
  } else if (existingDestination?.isDirectory()) {
    console.warn(
      `Skipping ${destinationPath}: existing directory is not a symbolic link.`,
    );
    return;
  } else if (existingDestination) {
    const shouldReplace = dryRun
      ? true
      : await confirmReplacement(destinationPath);

    if (!shouldReplace) {
      console.log(`Skipped ${destinationPath}`);
      return;
    }

    if (dryRun) {
      console.log(`Would replace existing file ${destinationPath}`);
    } else {
      await fs.rm(destinationPath, { force: true });
    }
  }

  if (dryRun) {
    console.log(`Would link ${destinationPath} -> ${sourcePath}`);
    return;
  }

  try {
    await fs.symlink(sourcePath, destinationPath);
    console.log(`Linked ${destinationPath} -> ${sourcePath}`);
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;

    if (code === "EACCES" || code === "EPERM") {
      const message = getPermissionErrorMessage(
        runtimePlatform,
        destinationPath,
      );

      if (message) {
        throw new Error(message);
      }
    }

    throw error;
  }
}

async function installLinkSpecs(
  linkSpecs: LinkSpec[],
  dryRun: boolean,
  runtimePlatform: RuntimePlatform,
): Promise<void> {
  await ensureParentDirectories(linkSpecs, dryRun);

  for (const linkSpec of linkSpecs) {
    await ensureLink(linkSpec, dryRun, runtimePlatform);
  }
}

module.exports = {
  confirmReplacement,
  installLinkSpecs,
  lstatOrNull,
  pathExists,
};
