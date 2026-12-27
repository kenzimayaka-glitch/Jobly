from pathlib import Path
f=Path('scripts/release/r08-talkback')
k=Path('apps/android/app/src/main/java/com/jobly/android')
def sub(path,old,new):
    s=path.read_text()
    assert s.count(old)==1,old
    path.write_text(s.replace(old,new))
p=f/'TalkBackSurface.kt'
p.write_text(p.read_text().split('            val files=remember')[0]+'''            AlphaDesignTheme(if(lang=="en")"dark" else "light",motion=false){
                JoblyDesk(session=remember{JoblySession(ApplicationsFixture(lang))}){}
            }
        }
    }
}
internal fun Modifier.positionTB(id:String)=onGloballyPositioned{ l ->
    val s=l.positionOnScreen()
    Log.i("JoblyTB",id+" "+(s.x+l.size.width/2f).roundToInt()+" "+(s.y+l.size.height/2f).roundToInt())
}
''')
sub(p,'        val journey=intent.getBooleanExtra("journey",false)','        java.util.Locale.setDefault(java.util.Locale.forLanguageTag(lang))')
sub(k/'JoblyTerms.kt','.testTag("terms-document")','.testTag("terms-document").positionTB(if(receipt==null)"CLEAR" else "ACCEPTED")')
sub(k/'NativePublicPages.kt','Text(section.heading, Modifier.semantics','Text(section.heading, Modifier.positionTB("PART"+index).semantics')
sub(k/'JoblyDeskActivity.kt','secret="";legal="/legal/terms"','secret="";legal="/legal/terms";android.util.Log.i("JoblyTB",if(en)"OPENED en" else "OPENED fr")')
sub(f/'SpeechProbe.java','"justificatif","voucher"','"justificatif","voucher","continuant","continuing","objet","purpose"')
p=f/'verify.sh'
s=p.read_text().split('for lang in fr en; do')[0].replace('justificatif|voucher','justificatif|voucher|continuant|continuing|objet|purpose')
p.write_text(s+'''point(){
  local a
  for a in {1..30}; do
    if read -r x y < <(markers | awk -v tag="$1" '$1==tag {print $2,$3}' | tail -1); then
      [[ "$x" =~ ^[0-9]+$ && "$y" =~ ^[0-9]+$ ]] && return 0
    fi
    sleep .3
  done
  return 1
}
for lang in fr en; do
  show_fixture
  point CLEAR
  if [[ $lang == fr ]]; then link=continuant; heading=objet; else link=continuing; heading=purpose; fi
  focus_tab "$x" "$link"
  for tap in 1 2 3; do
    gesture double "$x"
    for check in {1..14}; do
      if markers | grep -Fx "OPENED $lang" >/dev/null; then break 2; fi
      sleep .3
    done
    if markers | grep -E '^(DIRECT_TOUCH|PART0 |OPENED )' >/dev/null; then diagnose; exit 1; fi
    echo "Awaiting activation on trial $tap"
    gesture explore "$x"
    sleep 1
  done
  await_line "OPENED $lang" 4
  [[ $(markers | grep -Fxc "OPENED $lang") == 1 ]]
  report "Double tap J-084 to J-076 $lang"
  point PART0
  sleep 1
  if markers | grep -Fx "REQUEST $heading" >/dev/null; then
    markers | grep -Fx CALLER_VALID >/dev/null
    report "TalkBack → TTS | $lang | $heading on entry"
  else
    focus_tab "$x" "$heading"
  fi
  adb logcat -b main -c
  adb shell input keyevent KEYCODE_BACK
  point CLEAR
  if markers | grep '^ACCEPTED ' >/dev/null; then exit 1; fi
  report "System Back without consent $lang"
done
[[ $(grep -c '^TalkBack → TTS' "$proof") == 4 ]]
[[ $(grep -c '^Double tap' "$proof") == 2 ]]
[[ $(grep -c '^System Back' "$proof") == 2 ]]
''')
