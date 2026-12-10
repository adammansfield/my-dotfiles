# TODO

- [ ] Decide whether to replace the existing `/etc/wsl.conf` with a symlink to `dotfiles/wsl/wsl.conf`
- [ ] If needed, run the install flow with elevated privileges so `/etc/wsl.conf` can be managed
- [ ] Consider adding a `--system` flag so `/etc` writes only happen when explicitly requested
- [ ] Clean up Bun bootstrap output/messages in `install-bun.sh` and `Install-Bun.ps1` for consistent wording
- [ ] Run `bun run install` on Windows; so far only `bun run dry-run` and `bun run list` have been checked there
- [ ] lazygit on Windows reads `%LocalAppData%\lazygit\config.yml`, not `~/.config/lazygit/config.yml`, so the shared config does not apply there yet
- [ ] Guard `brew shellenv` in `.bashrc` for Linux machines without Homebrew
