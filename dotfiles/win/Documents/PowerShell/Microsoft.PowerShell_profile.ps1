Function GitAdd { & git add $args }
Function GitBranch { & git branch $args }
Function GitCommit { & git commit $args }
Function GitCheckout { & git checkout $args }
Function GitDiff { & git diff $args }
Function GitDiffCached { & git diff --cached $args }
Function GitNoArguments { & git $args }
Function GitPull { & git pull $args }
Function GitPullRebase { & git pull --rebase $args }
Function GitLog { & git log --pretty="%Cred%h %Cblue%ad %Creset%s %Cgreen[%ae]" --graph --date=format:%Y%m%d $args }
Function GitMerge { & git merge $args }
Function GitPush { & git push $args }
Function GitStatus { & git status $args }

Set-Alias g GitNoArguments -Scope Private
Set-Alias ga GitAdd -Scope Private
Set-Alias gb GitBranch -Scope Private
Set-Alias gc GitCommit -Scope Private -Option AllScope -Force
Set-Alias gco GitCheckout -Scope Private
Set-Alias gd GitDiff -Scope Private
Set-Alias gdc GitDiffCached -Scope Private
Set-Alias gl GitPull -Option AllScope -Force
Set-Alias glr GitPullRebase -Scope Private
Set-Alias glog GitLog -Scope Private
Set-Alias gm GitMerge -Scope Private -Option AllScope -Force
Set-Alias gp GitPush -Scope Private -Option AllScope -Force
Set-Alias gs GitStatus -Scope Private

$privateProfile = Join-Path $PSScriptRoot "Microsoft.PowerShell_profile_private.ps1"
if (Test-Path $privateProfile) {
    . $privateProfile
}

# Importing posh-git and drawing its first prompt take 2 to 5 s, so it loads once the shell is idle at its first
# prompt, which is plain until posh-git redraws it. T3 Code terminals, which set T3CODE_PROJECT_ROOT as the
# private profile also checks, skip it: one of them runs each new worktree's setup script.
if (-not $env:T3CODE_PROJECT_ROOT) {
    $null = Register-EngineEvent -SourceIdentifier PowerShell.OnIdle -MaxTriggerCount 1 -Action {
        Import-Module posh-git -Global
        try {
            [Microsoft.PowerShell.PSConsoleReadLine]::InvokePrompt()
        }
        catch {
            # Not at an interactive prompt, so there is nothing to redraw.
        }
    }
}

# The Chocolatey profile only adds refreshenv and choco tab completion, and takes up to 1.5 s to import, so it
# loads the first time refreshenv runs.
function refreshenv {
    Import-Module "$env:ChocolateyInstall\helpers\chocolateyProfile.psm1"
    Update-SessionEnvironment
}
