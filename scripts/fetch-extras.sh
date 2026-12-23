#!/usr/bin/env bash
# Downloads libraries that are free to use but not to redistribute, straight from their authors.
# Versions are pinned to commits that were looked through before this skill was published.
set -euo pipefail
here="$(cd "$(dirname "$0")/.." && pwd)"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

grab() { # repo, commit, folder, paths...
  local repo=$1 sha=$2 dir="$tmp/$3"; shift 3
  git init -q "$dir"
  git -C "$dir" remote add origin "https://github.com/$repo"
  git -C "$dir" sparse-checkout set --no-cone "$@"
  git -C "$dir" fetch -q --depth 1 --filter=blob:none origin "$sha"
  git -C "$dir" checkout -q FETCH_HEAD
}

ms=plugins/motionsites-web-builder/skills/motionsites-web-builder
grab Motionsites-AI/claude-skill a57e6d245ec4982fd804db5ac38711569bdfd094 ms "/$ms/examples" "/$ms/media" &
a=$!
grab Jakubantalik/transitions.dev b5a62e101c4dab56a63be5fd7839378131ebbeb7 tr /skills/transitions-dev /skills/transitions-polish &
b=$!
wait $a; wait $b

mkdir -p "$here/extras"
cp -R "$tmp/ms/$ms/examples" "$tmp/ms/$ms/media" "$here/crew/motionsites/"
cp -R "$tmp/tr/skills/transitions-dev" "$tmp/tr/skills/transitions-polish" "$here/extras/"
echo "Installed: $(ls "$here/crew/motionsites/examples" | wc -l | tr -d ' ') MotionSites examples, $(ls "$here/extras/transitions-dev" | grep -c '^[0-9]') transitions."
