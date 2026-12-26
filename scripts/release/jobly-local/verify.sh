#!/usr/bin/env bash
set -euo pipefail
umask 077
[[ "$GITHUB_REPOSITORY" == kenzimayaka-glitch/Jobly && "$RUNNER_ENVIRONMENT" == github-hosted ]]
src="$PWD/scripts/release/jobly-local"
pin=$(jq -er '.[0].target.sha256_cert_fingerprints[0]|ascii_downcase|gsub(":";"")' public/.well-known/assetlinks.json)
grep -Fq "CERT_SHA256 = \"$pin\"" "$src/JoblySign.java"
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
mkdir -p "$RUNNER_TEMP/jobly-lib"
cd "$RUNNER_TEMP/jobly-lib"
url='https://dl.google.com/dl/android/maven2/com/android/tools/build/apksig/8.13.2/apksig-8.13.2'
for ext in pom jar; do
  curl --proto '=https' --retry 3 -fsSL "$url.$ext" -o "apksig.$ext"
done
echo 'c070ed1394629d74641aa0906f60b2ffa1ee77e6366a1f93437f59717b1aeb89  apksig.jar' | sha256sum -c -
grep -qi Apache apksig.pom
cp /usr/share/common-licenses/Apache-2.0 LICENSE-apksig.txt
sha256sum apksig.jar apksig.pom LICENSE-apksig.txt | tee SHA256SUMS
cp apksig.jar "$tmp/"
cd "$tmp"
bt=$(find "$ANDROID_HOME/build-tools" -mindepth 1 -maxdepth 1 -type d | sort -V | tail -1)
platform=$(find "$ANDROID_HOME/platforms" -name android.jar | sort -V | tail -1)
cat > AndroidManifest.xml <<'XML'
<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="test.offline.qualification" android:versionCode="1">
 <uses-sdk android:minSdkVersion="24" android:targetSdkVersion="35"/>
 <application android:hasCode="false"/>
</manifest>
XML
"$bt/aapt2" link -I "$platform" --manifest AndroidManifest.xml -o Jobly-unsigned.apk
digest=$(sha256sum Jobly-unsigned.apk | cut -d ' ' -f1)
export LOCALAPPDATA="$tmp/fake"
store="$LOCALAPPDATA/NAXA/Signatures/Jobly/JOBLY-RELEASE.jks"
mkdir -p "$(dirname "$store")"
keytool -genkeypair -storetype JKS -keystore "$store" -alias jobly-release -keyalg RSA -keysize 2048 -validity 2 -dname CN=TemporaryTest -storepass fixture -keypass fixture
testpin=$(keytool -exportcert -alias jobly-release -keystore "$store" -storepass fixture | sha256sum | cut -d ' ' -f1)
[[ "$pin" != "$testpin" ]]
sed "s/__CANDIDATE_DIGEST__/$digest/" "$src/JoblySign.java" > JoblySign.java
run_signer() {
  javac --release 17 -cp apksig.jar JoblySign.java
  # Java's console enables hidden input on demand. Do not send the
  # disposable password until the prompt is actually visible.
  timeout 30s python3 - <<'PY'
import errno, os, pty, sys
pid, fd = pty.fork()
if pid == 0:
    os.execlp('java','java','-cp','.:apksig.jar','JoblySign')
prompt = b'Mot de passe du magasin Jobly'
data = b''
sent = False
selected = False
while True:
    try:
        chunk = os.read(fd, 2048)
    except OSError as e:
        if e.errno != errno.EIO: raise
        break
    if not chunk: break
    data += chunk
    if not selected and b'Numero de la copie Jobly' in data:
        os.write(fd, b'1\n')
        selected = True
    if not sent and prompt in data:
        os.write(fd, b'fixture\n')
        sent = True
print(data.decode('utf-8','replace'))
sys.exit(os.waitstatus_to_exitcode(os.waitpid(pid,0)[1]))
PY
}
out=Jobly-0.1.4-5-signe.apk
if run_signer > reject.log; then exit 1; fi
grep -F 'certificat officiel Jobly incorrect' reject.log
test ! -e "$out"
# The next file and test key exist only inside this disposable fixture.
sed -i "s/$pin/$testpin/" JoblySign.java
run_signer
"$bt/apksigner" verify --verbose --print-certs "$out" | tee result.txt
grep -Fq "$testpin" result.txt
hash=$(sha256sum "$out")
if run_signer > exists.log; then exit 1; fi
grep -F 'Aucun remplacement' exists.log
[[ "$hash" == "$(sha256sum "$out")" ]]
mv "$out" verified-fixture.apk
mv "$store" "$(dirname "$store")/Jobly-backup.jks"
run_signer > backup.log
grep -Fq 'Numero de la copie Jobly' backup.log
"$bt/apksigner" verify --verbose --print-certs "$out" | grep -F "$testpin"
mv "$out" verified-backup.apk
printf 'changed' >> Jobly-unsigned.apk
if run_signer > digest.log; then exit 1; fi
grep -F 'Empreinte de la version incorrecte' digest.log
test ! -e "$out"
echo 'PASS 5/5. Synthetic signing only, no publisher identity.'
