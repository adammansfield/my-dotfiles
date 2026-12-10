#!/usr/bin/env bash

function link()
{
  source_directory=$1
  destination_directory=$2
  filename=$3
  permissions=$4

  destination_file=$destination_directory/$filename
  if [ -L $destination_file ]; then
    ln_options=-fs
  else
    ln_options=-is
  fi
  ln $ln_options $source_directory/$filename $destination_file
  chmod $permissions $destination_file
}

script_path="$(cd "$(dirname "$0")" ; pwd -P )"

mkdir $HOME/.ssh/ &>/dev/null
mkdir -p $HOME/.terminfo/r &>/dev/null

link $script_path/dotfiles/common/.ssh $HOME/.ssh config 600
link $script_path/dotfiles/linux/.terminfo/r $HOME/.terminfo/r rxvt-unicode-256color 600
link $script_path/dotfiles/linux $HOME .bash_aliases 755
link $script_path/dotfiles/linux $HOME .bash_functions 755
link $script_path/dotfiles/unix $HOME .bash_profile 755
link $script_path/dotfiles/linux $HOME .bash_sshagent 755
link $script_path/dotfiles/linux $HOME .bashrc 755
link $script_path/dotfiles/common $HOME .gitconfig 755
link $script_path/dotfiles/common $HOME .gitglobalignore 755
link $script_path/dotfiles/unix $HOME .inputrc 755
link $script_path/dotfiles/unix $HOME .profile 755
link $script_path/dotfiles/unix $HOME .tmux.conf 755
link $script_path/dotfiles/common $HOME .vimrc 755
link $script_path/dotfiles/linux $HOME .Xdefaults 755
link $script_path/dotfiles/linux $HOME .xmodmap 755
