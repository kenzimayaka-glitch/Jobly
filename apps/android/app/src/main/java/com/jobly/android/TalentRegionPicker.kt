package com.jobly.android

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.selection.toggleable
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.dp
import java.text.Collator
import java.util.Locale

internal data class TalentRegion(val scope:String="local",val countries:List<String> = emptyList())
internal val LocalTalentRegion=staticCompositionLocalOf<MutableState<TalentRegion>?>{null}

@OptIn(ExperimentalLayoutApi::class)
@Composable internal fun TalentRegionPicker(t:DeskLanguage,market:TalentRegion,select:(TalentRegion)->Unit){
    var choosing by remember{mutableStateOf(false)}
    val multi=t.talentText("Pays ciblés","Countries","بلدان محددة")
    FlowRow(Modifier.fillMaxWidth(),horizontalArrangement=Arrangement.spacedBy(8.dp)){
        FilterChip(selected=market.scope=="local",onClick={select(TalentRegion())},modifier=Modifier.testTag("market-local"),
            label={Text(t.talentText("Mon pays","My country","بلدي"))})
        FilterChip(selected=market.scope=="africa",onClick={select(TalentRegion("africa"))},modifier=Modifier.testTag("market-africa"),
            label={Text(t.talentText("Afrique","Africa","أفريقيا"))})
        FilterChip(selected=market.scope=="countries",onClick={choosing=true},modifier=Modifier.testTag("market-countries"),label={Text(multi)})
    }
    if(market.scope!="local")Text(if(market.scope=="africa")t.talentText("Hors de votre pays","Outside your country","خارج بلدك")
        else market.countries.joinToString(" · "),style=MaterialTheme.typography.bodyMedium,modifier=Modifier.padding(bottom=8.dp))
    if(!choosing)return
    var pending by remember(market){mutableStateOf(market.countries.toSet())}
    var filter by remember{mutableStateOf("")}
    val language=when{t.arabic->"ar";t.english->"en";else->"fr"}
    val regions=remember(language){
        val locale=Locale(language)
        val collator=Collator.getInstance(locale)
        Locale.getISOCountries().map{code->code to Locale("",code).getDisplayCountry(locale)}
            .sortedWith{a,b->collator.compare(a.second,b.second)}
    }
    val matches=remember(filter,regions){
        val query=searchKey(filter)
        regions.filter{(code,name)->query.isBlank() || searchKey(name).contains(query) || searchKey(code)==query}
    }
    AlertDialog(onDismissRequest={choosing=false},
        title={Text(multi)},
        text={
            LazyColumn(Modifier.fillMaxWidth().heightIn(max=380.dp)){
                item{
                    Text(t.talentText("À partir de START. Choisissez au moins deux pays.","START or higher. Choose at least two countries.","من خطة START. اختر بلدين على الأقل."))
                    OutlinedTextField(value=filter,onValueChange={filter=it.take(100)},singleLine=true,
                        modifier=Modifier.fillMaxWidth().testTag("market-search"),
                        label={Text(t.talentText("Nom ou code pays","Country or code","اسم البلد أو الرمز"))})
                }
                if(matches.isEmpty())item{Text(t.talentText("Aucun résultat.","No results.","لا نتائج."))}
                items(matches,key={it.first}){(code,name)->
                    val selected=code in pending
                    Row(Modifier.fillMaxWidth().heightIn(min=48.dp).testTag("market-country-"+code)
                        .toggleable(value=selected,role=Role.Checkbox,onValueChange={checked->
                            pending=if(checked)pending+code else pending-code
                        }),verticalAlignment=Alignment.CenterVertically,horizontalArrangement=Arrangement.spacedBy(12.dp)){
                        Checkbox(checked=selected,onCheckedChange=null)
                        Text(name+" · "+code,Modifier.weight(1f))
                    }
                }
            }
        },
        confirmButton={Button(onClick={choosing=false;select(TalentRegion("countries",pending.sorted()))},
            enabled=pending.size>=2,modifier=Modifier.testTag("market-apply")){
            Text(t.talentText("Appliquer","Apply","تطبيق")+" ("+pending.size+")")
        }},
        dismissButton={TextButton(onClick={choosing=false}){Text(t.talentText("Annuler","Cancel","إلغاء"))}}
    )
}
