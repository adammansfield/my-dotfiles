#!/usr/bin/env bash
# Installs Bun in order to run install.ts.

set -euo pipefail

if command -v bun >/dev/null 2>&1; then
  echo "Bun is already installed: $(bun --version)"
  exit 0
fi

if ! command -v unzip >/dev/null 2>&1; then
  echo "https://bun.com/install requires unzip" >&2
  echo "sudo apt install unzip" >&2
  exit 1
fi

curl -fsSL https://bun.com/install | bash

if [ -x "$HOME/.bun/bin/bun" ]; then
  echo "Installed bun: $($HOME/.bun/bin/bun --version)"
  exit 0
elif command -v bun >/dev/null 2>&1; then
  echo "Installed bun: $(bun --version)"
  exit 0
fi

echo "WARNING: Bun installation indicated success, but bun was not found"
echo "HINT: Try opening a new terminal and running: bun --version"
exit 1
