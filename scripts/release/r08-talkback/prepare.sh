#!/usr/bin/env bash
# The observer exists only in this runner's debug source set. Never package it in a release.
set -euo pipefail
f=scripts/release/r08-talkback
debug=apps/android/app/src/debug
for source in TalkBackSurface.kt SpeechProbe.java; do
  install -D "$f/$source" "$debug/java/com/jobly/android/$source"
done
install -D "$f/probe.xml" "$debug/res/xml/jobly_probe.xml"
python3 - "$debug/AndroidManifest.xml" <<'PY'
import sys
from pathlib import Path
p=Path(sys.argv[1])
manifest=p.read_text()
assert manifest.count('</application>')==1
p.write_text(manifest.replace('</application>', '''
  <activity android:name=".TalkBackSurface" android:exported="true" />
  <service android:name=".SpeechProbe" android:exported="true" android:process=":speechprobe">
    <intent-filter>
      <action android:name="android.intent.action.TTS_SERVICE"/>
      <category android:name="android.intent.category.DEFAULT"/>
    </intent-filter>
    <meta-data android:name="android.speech.tts" android:resource="@xml/jobly_probe"/>
  </service>
</application>
<queries><package android:name="com.android.talkback"/></queries>
'''))
PY
gradle -p apps/android --no-daemon --max-workers=2 :app:assembleDebug -PjoblyBaseUrl=https://jobly.test
