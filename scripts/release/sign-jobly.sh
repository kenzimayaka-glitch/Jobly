#!/usr/bin/env bash
# Run on the publisher's protected signing machine after functional and release approval.
# Inputs are file paths and public metadata. apksigner prompts privately for credentials.
set -euo pipefail
umask 077
: "${ANDROID_BUILD_TOOLS:?Select an installed Android build-tools directory}"
: "${JOBLY_KEYSTORE:?Path to the existing publisher keystore}"
: "${JOBLY_ALIAS:?Publisher alias}"
: "${JOBLY_CERT_SHA256:?Pinned publisher certificate digest}"
: "${JOBLY_APPROVED_APK_SHA256:?Approved unsigned APK digest}"
: "${JOBLY_VERSION_CODE:?Approved version code}"
[[ $# == 2 && -f "$1" && ! -e "$2" && ! -L "$2" ]] || { echo 'Expected unsigned APK and a new output path.' >&2; exit 2; }
[[ "$JOBLY_APPROVED_APK_SHA256" =~ ^[[:xdigit:]]{64}$ && "$JOBLY_CERT_SHA256" =~ ^[[:xdigit:]]{64}$ ]]
# The public digest is also registered for the Jobly Android app in Firebase and Digital Asset Links.
publisher_sha256=718d7af334ea5989be999afbd40f9e354059d83b823171a29c213d058e721197
[[ "${JOBLY_CERT_SHA256,,}" == "$publisher_sha256" ]] || { echo 'Certificate is not the Jobly publisher identity' >&2; exit 5; }
[[ "$JOBLY_VERSION_CODE" =~ ^[1-9][0-9]*$ ]]
work=$(mktemp -d "$(dirname "$2")/.jobly-release.XXXXXXXX")
trap 'rm -rf -- "$work"' EXIT
cp -- "$1" "$work/input.apk"
cdigest=$(sha256sum "$work/input.apk" | cut -d ' ' -f1)
[[ "$cdigest" == "${JOBLY_APPROVED_APK_SHA256,,}" ]] || { echo 'APK digest mismatch' >&2; exit 3; }
bt=$ANDROID_BUILD_TOOLS
"$bt/aapt" dump badging "$work/input.apk" > "$work/info"
grep -Fq "package: name='com.jobly.android' versionCode='$JOBLY_VERSION_CODE'" "$work/info"
grep -Fq "launchable-activity: name='com.jobly.android.JoblyDeskActivity'" "$work/info"
if grep -q 'application-debuggable' "$work/info"; then exit 4; fi
"$bt/aapt" dump xmltree "$work/input.apk" AndroidManifest.xml > "$work/manifest"
grep -Fq 'jobly-c0651.vercel.app' "$work/manifest"
grep -Fq 'JoblyMessagingService' "$work/manifest"
grep -Fq 'android.permission.POST_NOTIFICATIONS' "$work/manifest"
if grep -Eq 'jobly[.]test|NativeQaEntryActivity|ExperiencePreviewActivity|android[.]MainActivity' "$work/manifest"; then exit 4; fi
if "$bt/apksigner" verify "$work/input.apk" >/dev/null 2>&1; then echo 'Already signed' >&2; exit 4; fi
"$bt/zipalign" -c -P 16 4 "$work/input.apk"
[[ -s "$JOBLY_KEYSTORE" && -r "$JOBLY_KEYSTORE" ]] || { echo 'Publisher keystore unavailable' >&2; exit 6; }
"$bt/apksigner" sign --ks "$JOBLY_KEYSTORE" --ks-key-alias "$JOBLY_ALIAS" --out "$work/output.apk" "$work/input.apk"
"$bt/apksigner" verify --verbose --print-certs "$work/output.apk" > "$work/cert"
# Build-tools can report the same signer for different Android API ranges.
# Only one distinct signing certificate is permitted, including on older SDKs.
actual=$(sed -nE 's/^.*[Cc]ertificate SHA-256 digest:[[:space:]]*([[:xdigit:]]{64})[[:space:]]*$/\1/p' "$work/cert" | tr 'A-F' 'a-f' | sort -u)
[[ "${actual,,}" == "${JOBLY_CERT_SHA256,,}" ]] || { echo 'Publisher certificate mismatch' >&2; exit 5; }
ln -- "$work/output.apk" "$2"
sha256sum "$2"
