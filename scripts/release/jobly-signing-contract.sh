#!/usr/bin/env bash
# Synthetic manifest only. The runner receives no production keystore, passwords or APK.
set -euo pipefail
[[ "${GITHUB_ACTIONS:-}" == true ]]
umask 077
work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT
bin=$(find "$ANDROID_HOME/build-tools" -mindepth 1 -maxdepth 1 -type d | sort -V | tail -1)
export ANDROID_BUILD_TOOLS="$bin"
export JOBLY_KEYSTORE="$work/does-not-exist" JOBLY_ALIAS=none JOBLY_VERSION_CODE=1
pin=$(jq -er '[.[] | select((.relation | index("delegate_permission/common.handle_all_urls")) and .target.namespace=="android_app" and .target.package_name=="com.jobly.android") | .target.sha256_cert_fingerprints[]] | if length==1 then .[0]|ascii_downcase|gsub(":";"") else error("Unexpected issuer set") end' public/.well-known/assetlinks.json)
[[ "$pin" =~ ^[0-9a-f]{64}$ ]]
export JOBLY_CERT_SHA256="$pin"
cat > "$work/AndroidManifest.xml" <<'END'
<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="com.jobly.android" android:versionCode="1" android:versionName="0.1.0">
  <uses-sdk android:minSdkVersion="26" android:targetSdkVersion="35" />
  <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
  <application android:hasCode="false" android:label="Fixture">
    <activity android:name="com.jobly.android.JoblyDeskActivity" android:exported="true">
      <intent-filter><action android:name="android.intent.action.MAIN"/><category android:name="android.intent.category.LAUNCHER"/></intent-filter>
      <intent-filter><action android:name="android.intent.action.VIEW"/><data android:scheme="https" android:host="jobly-c0651.vercel.app"/></intent-filter>
    </activity>
    <service android:name="com.jobly.android.JoblyMessagingService" android:exported="false"/>
  </application>
</manifest>
END
"$bin/aapt2" link -I "$ANDROID_HOME/platforms/android-35/android.jar" --manifest "$work/AndroidManifest.xml" -o "$work/raw.apk"
"$bin/zipalign" -P 16 4 "$work/raw.apk" "$work/input.apk"
sha=$(sha256sum "$work/input.apk" | cut -d ' ' -f1)
export JOBLY_APPROVED_APK_SHA256="$sha"
deny() {
  local label=$1 message=$2
  shift 2
  if env "$@" bash scripts/release/sign-jobly.sh "$work/input.apk" "$work/signed.apk" </dev/null > "$work/log" 2>&1; then exit 1; fi
  [[ ! -e "$work/signed.apk" ]]
  if [[ -n "$message" ]]; then grep -Fq "$message" "$work/log" || { head -10 "$work/log"; exit 1; }; fi
  echo "PASS - $label"
}
other=$(printf '%064d' 0)
deny 'unregistered certificate' 'Certificate is not the Jobly publisher identity' JOBLY_CERT_SHA256="$other"
deny 'wrong digest' 'APK digest mismatch' JOBLY_APPROVED_APK_SHA256="$other"
deny 'different version' '' JOBLY_VERSION_CODE=2
deny 'missing signing material' 'Publisher keystore unavailable'
echo 'No Jobly production key was provided. These negative tests are not a release signature.'

# Test the diagnostic format of the installed SDK on an unrelated, disposable certificate.
keytool -genkeypair -alias fixture -keyalg RSA -keysize 2048 -validity 2 -dname CN=Fixture -keystore "$work/fixture.p12" -storepass disposable
"$bin/apksigner" sign --ks "$work/fixture.p12" --ks-pass pass:disposable --out "$work/qa.apk" "$work/input.apk"
"$bin/apksigner" verify --verbose --print-certs "$work/qa.apk" >"$work/cert"
expected=$(keytool -exportcert -keystore "$work/fixture.p12" -alias fixture -storepass disposable | sha256sum | cut -d ' ' -f1)
actual=$(sed -nE 's/^.*[Cc]ertificate SHA-256 digest:[[:space:]]*([[:xdigit:]]{64})[[:space:]]*$/\1/p' "$work/cert" | tr 'A-F' 'a-f' | sort -u)
if [[ "$actual" != "$expected" || "$actual" == "$pin" ]]; then
  grep -i 'SHA-256 digest:' "$work/cert" || :
  exit 1
fi
echo "PASS - current toolchain reads a single disposable signer, different from the publisher"
