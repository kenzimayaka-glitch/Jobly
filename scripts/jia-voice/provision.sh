#!/usr/bin/env bash
# Compile on the target Linux runtime, not on an incompatible workstation.
# The operator installs the system eSpeak NG runtime, development headers
# and language data first. No root privileges, network or deployment here.
set -euo pipefail
if [[ $# != 1 || "$1" != /* ]]; then
  echo "Usage: bash scripts/jia-voice/provision.sh /absolute/path/to/jia-timed-voice" >&2
  exit 2
fi
dest="$1"
if [[ -e "$dest" && ! -f "$dest" ]] || [[ -L "$dest" ]]; then
  echo "Expected regular destination" >&2; exit 2
fi
root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../.." && pwd)"
dir="$(dirname -- "$dest")"
[[ -d "$dir" && -w "$dir" ]] || { echo "Destination directory not writable" >&2; exit 2; }
tmp="$(mktemp "$dir/.jia-voice.XXXXXXXX")"
work="$(mktemp -d)"
trap 'rm -f -- "$tmp"; rm -rf -- "$work"' EXIT
cc -std=c11 -O2 -Wall -Wextra -Werror "$root/scripts/jia-voice/synthesize.c" -lespeak-ng -o "$tmp"
chmod 0755 "$tmp"
# Reuse the production binary contract and actual six-language tests before
# the atomic installation. No sensitive text or persistent audio.
cd "$root"
JIA_TIMED_VOICE_BINARY="$tmp" node --experimental-strip-types --loader ./scripts/jia-voice/ts-loader.mjs --test scripts/jia-voice/runtime.test.mjs
mv -f -- "$tmp" "$dest"
printf 'JIA_TIMED_VOICE_BINARY=%s\n' "$dest"
