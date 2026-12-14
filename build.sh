#!/usr/bin/env bash
# Git Bash wrapper for build.ps1.
#   ./build.sh            build and sign build/TvHome.wgt
#   ./build.sh -Deploy    ...then install and launch it on the TV
exec powershell.exe -NoProfile -ExecutionPolicy Bypass -File "$(dirname "$0")/build.ps1" "$@"
