from pathlib import Path
f=Path('scripts/release/r08-talkback')
k=Path('apps/android/app/src/main/java/com/jobly/android')
def sub(path,old,new):
    s=path.read_text()
    assert s.count(old)==1,old
    path.write_text(s.replace(old,new))
p=f/'TalkBackSurface.kt'
p.write_text(p.read_text().split('            val files=remember')[0]+'''            AlphaDesignTheme(if(lang=="en")"dark" else "light",motion=false){
                CompositionLocalProvider(LocalAppearance provides remember{IdentityAppearance(this)}){
                    JoblyDesk(session=remember{JoblySession(ApplicationsFixture(lang))}){}
                }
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
sub(k/'IdentityControls.kt','.testTag("identity-theme")','.testTag("identity-theme").positionTB("THEME")')
sub(k/'IdentityControls.kt','.testTag(tag+"-visibility")','.testTag(tag+"-visibility").positionTB("REVEAL")')
sub(f/'SpeechProbe.java','"justificatif","voucher"','"justificatif","voucher","thème","theme","afficher","show"')
p=f/'verify.sh'
s=p.read_text().split('for lang in fr en; do')[0].replace('justificatif|voucher','justificatif|voucher|thème|theme|afficher|show')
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
  point THEME
  tx=$x
  ty=$y
  point REVEAL
  if [[ $lang == fr ]]; then eye=afficher; theme=thème; else eye=show; theme=theme; fi
  focus_tab "$x" "$eye"
  y=$ty
  focus_tab "$tx" "$theme"
done
[[ $(grep -c '^TalkBack → TTS' "$proof") == 4 ]]
''')
