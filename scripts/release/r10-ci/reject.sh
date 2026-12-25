#!/usr/bin/env bash
# Test material only. This workflow never receives a publisher secret or APK.
set +x
set -euo pipefail
umask 077
test "$GITHUB_ACTIONS" == true
work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT
export RUNNER_TEMP="$work"
export JOBLY_ALIAS="fixture"
export JOBLY_KEYSTORE_PASSWORD="$(openssl rand -hex 18)"
export JOBLY_KEY_PASSWORD="$(openssl rand -hex 18)"
keytool -genkeypair -storetype JKS -keystore "$work/foreign.jks" -alias "$JOBLY_ALIAS" \
 -keyalg RSA -keysize 2048 -validity 2 -dname CN=CI-Only -storepass:env JOBLY_KEYSTORE_PASSWORD -keypass:env JOBLY_KEY_PASSWORD >/dev/null 2>&1
export JOBLY_KEYSTORE_BASE64="$(base64 -w0 "$work/foreign.jks")"
printf 'Not an APK. Signing must be rejected before APK processing.' >"$work/input"
deny(){
  local label=$1 reason=$2
  if bash scripts/release/r10-ci/verify-and-sign.sh "$work/input" "$work/forbidden.apk" >"$work/result" 2>&1; then exit 1; fi
  [[ ! -e "$work/forbidden.apk" ]]
  [[ $(cat "$work/result") == "$reason" ]]
  if compgen -G "$work/jobly-key.*" >/dev/null; then exit 1; fi
  printf 'PASS %s. No output or temporary store remains.\n' "$label"
}
JOBLY_KEYSTORE_BASE64='' deny 'missing credentials' 'Incomplete publisher identity'
JOBLY_KEYSTORE_BASE64='!' deny 'invalid store encoding' 'Invalid store encoding'
JOBLY_ALIAS='unknown' deny 'unrecognized alias' 'Cannot read publisher certificate'
JOBLY_KEYSTORE_PASSWORD='not-the-password' deny 'wrong store password' 'Cannot read publisher certificate'
deny 'valid foreign key rejected before signing' 'Wrong signing identity before signing'
