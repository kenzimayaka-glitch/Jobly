package com.jobly.android

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp

// Not a data class: never render a secret in a generated toString().
internal class NativeSignupIdentityInput(val identifier:String,val password:String,val confirmation:String,val privacyAccepted:Boolean)
internal object NativeSignupIdentityContract {
    fun valid(input:NativeSignupIdentityInput):Boolean =
        NativeActivationContract.canonical(input.identifier) != null &&
            Character.codePointCount(input.password,0,input.password.length) in 8..64 &&
            input.password.toByteArray(Charsets.UTF_8).size <= 72 &&
            input.password.any { !it.isWhitespace() } &&
            input.password == input.confirmation && input.privacyAccepted
}
@Composable internal fun NativeSignupIdentityContent(nonce:String,suggestion:String,busy:Boolean,error:String,
    onSubmit:(NativeSignupIdentityInput)->Unit,onWeb:()->Unit) {
    var identifier by remember(nonce) { mutableStateOf(suggestion) }
    var edited by remember(nonce) { mutableStateOf(false) }
    var password by remember(nonce) { mutableStateOf("") }
    var confirmation by remember(nonce) { mutableStateOf("") }
    var consent by remember(nonce) { mutableStateOf(false) }
    LaunchedEffect(suggestion) { if(!edited && suggestion.isNotBlank()) identifier=suggestion }
    val input=NativeSignupIdentityInput(identifier,password,confirmation,consent)
    Text("Créez votre accès JOBLY",style=MaterialTheme.typography.headlineSmall)
    Text("Votre adresse e-mail a été vérifiée. Choisissez vos accès.")
    OutlinedTextField(identifier.removePrefix("JB-"),{identifier="JB-"+it.filterNot { ch->ch.isWhitespace() }.take(37);edited=true},
        Modifier.fillMaxWidth(),enabled=!busy,singleLine=true,label={Text("Identifiant")},prefix={Text("JB-")},placeholder={Text("NOM")})
    OutlinedTextField(password,{password=it.take(128)},Modifier.fillMaxWidth(),enabled=!busy,singleLine=true,
        label={Text("Mot de passe")},keyboardOptions=KeyboardOptions(keyboardType=KeyboardType.Password),visualTransformation=PasswordVisualTransformation())
    OutlinedTextField(confirmation,{confirmation=it.take(128)},Modifier.fillMaxWidth(),enabled=!busy,singleLine=true,
        label={Text("Confirmer le mot de passe")},keyboardOptions=KeyboardOptions(keyboardType=KeyboardType.Password),visualTransformation=PasswordVisualTransformation())
    Text("8 caractères minimum. Aucun type de caractère imposé.",style=MaterialTheme.typography.bodySmall)
    Row(Modifier.fillMaxWidth(),verticalAlignment=androidx.compose.ui.Alignment.CenterVertically) {
        Checkbox(consent,{consent=it},enabled=!busy)
        Text("J’accepte les conditions d’utilisation et la politique de confidentialité.")
    }
    if(error.isNotBlank())Text(error,Modifier.semantics { liveRegion=LiveRegionMode.Polite },color=MaterialTheme.colorScheme.error)
    Button(onClick={onSubmit(input)},enabled=!busy&&NativeSignupIdentityContract.valid(input),modifier=Modifier.fillMaxWidth().heightIn(min=48.dp)) {
        Text(if(busy)"Création en cours…" else "Créer mon compte")
    }
    Text("Vous pouvez ajouter une photo maintenant via les autres options, ou plus tard dans votre profil.",style=MaterialTheme.typography.bodySmall)
    TextButton(onClick=onWeb,enabled=!busy,modifier=Modifier.heightIn(min=48.dp)) { Text("Autres options et photo de profil") }
}
