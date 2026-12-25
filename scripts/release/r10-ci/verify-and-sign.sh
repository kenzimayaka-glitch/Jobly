#!/usr/bin/env bash
# Protected signing step only. No build, upload, secret persistence or certificate rotation.
set +x
set -euo pipefail
umask 077
[[ $# == 2 && -f "$1" && ! -e "$2" && ! -L "$2" ]] || exit 2
[[ "$GITHUB_ACTIONS" == true && "$GITHUB_REPOSITORY" == kenzimayaka-glitch/Jobly &&
   "$GITHUB_REF_NAME" == qa/jobly-commercial-20261225 && "$RUNNER_ENVIRONMENT" == github-hosted ]] || exit 2
die() { echo "$1" >&2; exit 6; }
[[ -n "$JOBLY_KEYSTORE_BASE64" && -n "$JOBLY_ALIAS" && -n "$JOBLY_KEYSTORE_PASSWORD" && -n "$JOBLY_KEY_PASSWORD" ]] || die 'Incomplete publisher identity'
[[ "$JOBLY_ALIAS" != -* && "$JOBLY_ALIAS" != *$'\n'* && "$JOBLY_ALIAS" != *$'\r'* ]] || die 'Invalid alias'
for value in "$JOBLY_KEYSTORE_PASSWORD" "$JOBLY_KEY_PASSWORD"; do
  [[ "$value" != *$'\r'* && "$value" != *$'\n'* ]] || die 'Unsupported password format'
done
unset value
# No arbitrary path to a signing tool. Only installed Android SDK build-tools.
export ANDROID_BUILD_TOOLS
ANDROID_BUILD_TOOLS=$(find "$ANDROID_HOME/build-tools" -mindepth 1 -maxdepth 1 -type d | sort -V | tail -1)
test -x "$ANDROID_BUILD_TOOLS/apksigner"
tmp=$(mktemp -d "$RUNNER_TEMP/jobly-key.XXXXXXXX")
trap 'rm -rf -- "$tmp"' EXIT
export JOBLY_KEYSTORE="$tmp/issuer.jks"
printf '%s' "$JOBLY_KEYSTORE_BASE64" | base64 --decode >"$JOBLY_KEYSTORE" 2>/dev/null || die 'Invalid store encoding'
unset JOBLY_KEYSTORE_BASE64
storepass=$JOBLY_KEYSTORE_PASSWORD
keypass=$JOBLY_KEY_PASSWORD
unset JOBLY_KEY_PASSWORD
keytool -exportcert -keystore "$JOBLY_KEYSTORE" -storepass:env JOBLY_KEYSTORE_PASSWORD -alias "$JOBLY_ALIAS" \
  -file "$tmp/issuer.der" > /dev/null 2>&1 || die 'Cannot read publisher certificate'
unset JOBLY_KEYSTORE_PASSWORD
digest=$(sha256sum "$tmp/issuer.der" | cut -d ' ' -f1)
pin=$(jq -er '[.[] | select((.relation | index("delegate_permission/common.handle_all_urls")) and .target.namespace=="android_app" and .target.package_name=="com.jobly.android") | .target.sha256_cert_fingerprints[]] | if length==1 then .[0]|ascii_downcase|gsub(":";"") else error("Unexpected issuer set") end' public/.well-known/assetlinks.json)
[[ "$pin" == 718d7af334ea5989be999afbd40f9e354059d83b823171a29c213d058e721197 && "$digest" == "$pin" ]] || die 'Wrong signing identity before signing'
export JOBLY_CERT_SHA256="$pin"
# Keep the existing checks on the approved input, version, manifest, launcher, alignment
# and output certificate. No password in process arguments, logs or the workspace.
if ! printf '%s\n%s\n' "$storepass" "$keypass" | bash scripts/release/sign-jobly.sh "$1" "$2" > /dev/null 2>&1; then
  die 'Publisher signing or APK verification failed'
fi
unset storepass keypass
sha256sum "$2"
