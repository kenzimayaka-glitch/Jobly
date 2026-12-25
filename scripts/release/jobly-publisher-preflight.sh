#!/usr/bin/env bash
# Run only after the Firebase nativeRc emulator checks on the same GitHub runner.
# The real signer must stop at the missing-keystore guard. No publisher credentials are read.
set -euo pipefail
[[ "${GITHUB_ACTIONS:-}" == true && "$GITHUB_REPOSITORY" == kenzimayaka-glitch/Jobly ]]
umask 077
tmp=${RUNNER_TEMP:?}
apk="$tmp/Jobly-unsigned.apk"
smoke="$tmp/smoke.apk"
work=$(mktemp -d "$tmp/jobly-preflight.XXXXXXXX")
trap 'rm -rf -- "$work"' EXIT
bt=$(find "$ANDROID_HOME/build-tools" -mindepth 1 -maxdepth 1 -type d | sort -V | tail -1)
for tool in aapt apksigner zipalign; do test -x "$bt/$tool"; done
(cd "$tmp" && sha256sum -c SHA256SUMS)
sha=$(sha256sum "$apk" | cut -d ' ' -f1)
pin=$(jq -er '[.[] | select((.relation | index("delegate_permission/common.handle_all_urls")) and .target.namespace=="android_app" and .target.package_name=="com.jobly.android") | .target.sha256_cert_fingerprints[]] | if length==1 then .[0]|ascii_downcase|gsub(":";"") else error("Unexpected issuer set") end' public/.well-known/assetlinks.json)
[[ "$pin" =~ ^[0-9a-f]{64}$ ]]
"$bt/aapt" dump badging "$apk" > "$work/badging"
cmp "$tmp/badging" "$work/badging"
code=$(sed -nE "s/^package: name='com[.]jobly[.]android' versionCode='([1-9][0-9]*)'.*/\\1/p" "$work/badging")
version=$(sed -nE "s/^package: .* versionName='([^']+)'.*/\\1/p" "$work/badging")
[[ "$code" =~ ^[1-9][0-9]*$ && -n "$version" ]]
status=0
ANDROID_BUILD_TOOLS="$bt" JOBLY_KEYSTORE="$work/missing" JOBLY_ALIAS=none \
  JOBLY_CERT_SHA256="$pin" JOBLY_APPROVED_APK_SHA256="$sha" JOBLY_VERSION_CODE="$code" \
  bash scripts/release/sign-jobly.sh "$apk" "$work/forbidden.apk" > "$work/preflight" 2>&1 || status=$?
if [[ "$status" != 6 || -e "$work/forbidden.apk" ]] || ! grep -Fxq 'Publisher keystore unavailable' "$work/preflight"; then
  echo "::error::Candidate failed the signing preflight check (exit $status, expected 6)."
  exit 1
fi
"$bt/apksigner" verify --print-certs "$smoke" > "$work/smoke-cert"
qa=$(sed -nE 's/^Signer #[0-9]+ certificate SHA-256 digest: ([0-9A-Fa-f]+)$/\1/p' "$work/smoke-cert")
[[ "$qa" =~ ^[[:xdigit:]]{64}$ && "${qa,,}" != "$pin" ]]
# The only allowed content changes are JAR signatures added by apksigner.
python3 - "$apk" "$smoke" <<'PY'
import hashlib, re, sys, zipfile

def contents(path):
    result = {}
    with zipfile.ZipFile(path) as z:
        for item in z.infolist():
            name = item.filename
            if re.fullmatch(r"META-INF/(?:MANIFEST[.]MF|[^/]+[.](?:RSA|DSA|EC|SF))", name, re.I):
                continue
            if name in result:
                raise SystemExit("Duplicate APK entry")
            with z.open(item) as data:
                result[name] = hashlib.file_digest(data, "sha256").digest()
    return result

original = contents(sys.argv[1])
if not {"AndroidManifest.xml", "classes.dex", "resources.arsc"} <= original.keys() or original != contents(sys.argv[2]):
    raise SystemExit("Emulator APK contents do not match the unsigned candidate")
print(f"Verified {len(original)} APK entries across unsigned and emulator builds")
PY
jq -n --arg commit "$GITHUB_SHA" --arg run "$GITHUB_RUN_ID" --arg attempt "$GITHUB_RUN_ATTEMPT" \
  --arg code "$code" --arg version "$version" --arg cert "$pin" --arg digest "$sha" \
  --arg smoke "$(sha256sum "$smoke" | cut -d ' ' -f1)" --argjson bytes "$(stat -c %s "$apk")" \
  '{commit:$commit,runId:$run,runAttempt:$attempt,package:"com.jobly.android",
    versionName:$version,versionCode:($code|tonumber),unsignedApkSha256:$digest,bytes:$bytes,
    emulatorApkSha256:$smoke,matchingApplicationContents:true,expectedPublisherSha256:$cert,
    preflight:"passed",publisherSigned:false,distributionApproved:false}' \
  > "$tmp/publisher-preflight.json"
echo 'Unsigned candidate matched the emulator payload. Publisher signature is still pending.'
