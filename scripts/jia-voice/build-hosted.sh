#!/usr/bin/env bash
# Build on the target Linux image. No runtime downloads, no user text, no external TTS.
set -euo pipefail
root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
dest="$root/runtime/jia-voice"
revision=4870adfa25b1a32b4361592f1be8a40337c58d6c
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
test "$(uname -s)" = Linux
if ! command -v cmake >/dev/null; then
  if command -v dnf >/dev/null; then dnf install -y cmake; else echo "CMake required" >&2; exit 1; fi
fi
git init -q "$work/src"
git -C "$work/src" fetch --depth=1 https://github.com/espeak-ng/espeak-ng.git "$revision"
git -C "$work/src" checkout --detach -q FETCH_HEAD
test "$(git -C "$work/src" rev-parse HEAD)" = "$revision"
# Disable unneeded audio devices, mbrola and optional sonic download; native PCM only.
# Upstream deps.cmake fetches sonic even when USE_LIBSONIC=OFF. Remove only that
# optional dependency branch in the temporary checkout, not the speech engine.
python3 - "$work/src/cmake/deps.cmake" <<'PY'
import pathlib,sys
p=pathlib.Path(sys.argv[1])
s=p.read_text()
a=s.index("else()\n  FetchContent_Declare(sonic-git")
b=s.index("endif()",a)
p.write_text(s[:a]+s[b:])
PY
printf '\n' >> "$work/src/CMakeLists.txt"
cat >> "$work/src/CMakeLists.txt" <<'CMAKE'
add_executable(jobly-timed-voice "${JOBLY_HELPER_SOURCE}")
target_link_libraries(jobly-timed-voice PRIVATE espeak-ng espeak-ng-config)
CMAKE
cmake -S "$work/src" -B "$work/build" -DCMAKE_BUILD_TYPE=Release -DBUILD_SHARED_LIBS=OFF -DBUILD_TESTING=OFF -DUSE_MBROLA=OFF -DUSE_LIBSONIC=OFF -DUSE_LIBPCAUDIO=OFF -DUSE_ASYNC=ON -DJOBLY_HELPER_SOURCE="$root/scripts/jia-voice/synthesize.c"
cmake --build "$work/build" --target jobly-timed-voice data --parallel 2
mkdir -p "$work/bundle"
install -m 0755 "$work/build/jobly-timed-voice" "$work/bundle/jia-timed-voice"
cp -a "$work/build/espeak-ng-data" "$work/bundle/"
# Keep upstream source reference and license with the distribution.
cp "$work/src/COPYING" "$work/bundle/COPYING.espeak-ng"
printf '%s\n' "https://github.com/espeak-ng/espeak-ng/tree/$revision" > "$work/bundle/SOURCE.txt"
# Check linked runtime dependencies and all six actual audio profiles.
ldd "$work/bundle/jia-timed-voice" > "$work/ldd"
cat "$work/ldd"
! grep -q 'not found' "$work/ldd"
if [ "${GITHUB_ACTIONS:-}" = true ]; then
  JIA_TIMED_VOICE_BINARY="$work/bundle/jia-timed-voice" JOBLY_ESPEAK_DATA_PARENT="$work/bundle" node --experimental-strip-types --loader "$root/scripts/jia-voice/ts-loader.mjs" --test "$root/scripts/jia-voice/runtime.test.mjs"
fi
mkdir -p "$dest"
cp -a "$work/bundle/." "$dest/"
printf 'HOSTED_VOICE_BUNDLE_OK revision=%s bytes=%s\n' "$revision" "$(du -sb "$dest" | cut -f1)"
