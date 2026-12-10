# my-dotfiles

My personal dotfiles for Linux, Windows, and WSL.

## Bootstrap

```bash
./install-bun.sh
bun run install
```

```pwsh
./Install-Bun.ps1
bun run install
```

## Commands

- Install dotfiles with symlinks: `bun run install`
- Preview install changes: `bun run dry-run`
- List current symlinks: `bun run list`

## Layout

- Windows installs `dotfiles/common/` and `dotfiles/win/` into `%UserProfile%`
- Linux installs `dotfiles/common/`, `dotfiles/unix/`, and `dotfiles/linux/` into `~`
- WSL uses the Linux mappings and also installs `dotfiles/wsl/` into `/etc`

Windows PowerShell dotfiles live in `dotfiles/win/Documents/PowerShell/`.
