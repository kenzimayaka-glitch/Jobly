#!/bin/bash
set -euo pipefail
cd "$RUNNER_TEMP"
bt=$(find "$ANDROID_HOME/build-tools" -mindepth 1 -maxdepth 1 -type d | sort -V | tail -1)
platform=$(find "$ANDROID_HOME/platforms" -name android.jar | sort -V | tail -1)
"$bt/apksigner" verify --print-certs Jobly.apk > certificate
grep -q 'certificate SHA-256 digest: 0314e54e8688ea8739bad754ab26b9b10524177c623e166b57cedc1b27d19c9a' certificate
"$bt/aapt" dump badging Jobly.apk > info
grep -F "package: name='com.jobly.android' versionCode='12' versionName='0.1.11'" info
"$bt/aapt" dump xmltree Jobly.apk AndroidManifest.xml > tree
python3 - <<'PY'
import re
s=open('tree').read()
a=[part for part in re.split(r'\n\s+E: activity ',s)[1:] if 'JoblyDeskActivity' in part]
assert len(a)==1
value=re.search(r'windowSoftInputMode.*?(0x[0-9a-fA-F]+)\s*$',a[0],re.M)[1]
assert int(value,16)&0xf0==0x10
print('Verified launcher adjustResize')
PY
mkdir out
cat >AndroidManifest.xml <<'EOF'
<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="org.jobly.imeprobe">
 <uses-sdk android:minSdkVersion="26" android:targetSdkVersion="35"/>
 <queries><package android:name="com.jobly.android"/></queries>
 <application android:theme="@android:style/Theme.Material.Light.NoActionBar">
  <activity android:name=".Seed" android:exported="true"/>
 </application>
 <instrumentation android:name=".Probe" android:targetPackage="org.jobly.imeprobe"/>
</manifest>
EOF
javac --release 8 -cp "$platform" -d out "$GITHUB_WORKSPACE"/scripts/release/ime12/*.java
"$bt/d8" --min-api 26 --lib "$platform" --output . out/org/jobly/imeprobe/*.class
"$bt/aapt2" link -I "$platform" --manifest AndroidManifest.xml -o observer.apk
zip -q observer.apk classes.dex
keytool -genkeypair -keystore probe.p12 -alias probe -storepass ephemeral -keyalg RSA -validity 1 -dname CN=Probe
"$bt/apksigner" sign --ks probe.p12 --ks-pass pass:ephemeral observer.apk
sudo chmod 666 /dev/kvm
