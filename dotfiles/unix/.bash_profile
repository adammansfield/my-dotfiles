if [[ "$(tput 2>&1)" == *"unknown terminal"* ]]; then
  echo "Terminal is unknown. Setting TERM=xterm-256color"
  export TERM=xterm-256color
fi

if [ -f "${HOME}/.bashrc" ] ; then
  source "${HOME}/.bashrc"
fi

if [ -d "${HOME}/bin" ] ; then
  PATH="${HOME}/bin:${PATH}"
fi

if [ -d "${HOME}/man" ]; then
  MANPATH="${HOME}/man:${MANPATH}"
fi

if [ -d "${HOME}/info" ]; then
  INFOPATH="${HOME}/info:${INFOPATH}"
fi

# bun
export BUN_INSTALL="$HOME/.bun"
export PATH="$BUN_INSTALL/bin:$PATH"

# Vite+ bin (https://viteplus.dev)
if [ -f "${HOME}/.vite-plus/env" ]; then
  source "${HOME}/.vite-plus/env"
fi
