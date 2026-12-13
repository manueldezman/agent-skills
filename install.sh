#!/usr/bin/env bash
# Link every skill in this repository into a skills directory.
# Usage: ./install.sh [target]   (default target is ~/.agents/skills)
set -euo pipefail

target="${1:-$HOME/.agents/skills}"
root="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/skills"

mkdir -p "$target"
for dir in "$root"/*/; do
  dir="${dir%/}"
  name="$(basename "$dir")"
  ln -sfn "$dir" "$target/$name"
  echo "linked $name"
done
