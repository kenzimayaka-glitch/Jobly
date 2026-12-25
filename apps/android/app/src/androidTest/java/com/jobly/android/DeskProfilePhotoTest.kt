package com.jobly.android

import android.graphics.Bitmap
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test

private const val photoOwner="64658672-b52a-42df-92ca-e98fcefc61ca"
private const val photoObject="743a47b8-9831-4bf1-ad40-414dfa2199f6.jpg"
private val photoHost=if(BuildConfig.JOBLY_PRODUCTION_ORIGIN)"mpoyaegtwtmhookdzqdy.supabase.co" else "ofqqrryamslxoqkklraw.supabase.co"
private val signedPhoto="https://"+photoHost+"/storage/v1/object/sign/profile-photos-private/"+photoOwner+"/"+photoObject+"?token=fixture"
private fun photoResponse(link:String=signedPhoto,visibility:String="PRIVATE")=JSONObject().put("ok",true)
    .put("hasPhoto",true).put("legacy",false).put("visibility",visibility).put("url",link)

private fun croppedPhoto():ByteArray {
    val source=Bitmap.createBitmap(40,64,Bitmap.Config.ARGB_8888)
    return try{NativeProfilePhoto.jpeg(source,1f,.5f,.5f)}finally{source.recycle()}
}

private class PhotoFixture(val role:String="talent"):JoblyTransport{
    var reads=0
    var writes=0
    var hidden=0
    var downloads=0
    var response=photoResponse()
    var current=photoResponse()
    var afterUpload:()->Unit={}
    var posted:ByteArray?=null
    var offline=false
    override suspend fun request(path:String,method:String,body:JSONObject?,bearer:String):JSONObject{
        if(path=="/auth/username/login")return JSONObject().put("access_token","fixture")
        check(bearer=="fixture")
        return when("$method $path"){
            "GET /me"->JSONObject().put("user",JSONObject().put("role",role).put("authUserId",photoOwner))
            "GET /profile"->JSONObject().put("profile",JSONObject().put("headline","Design"))
            "GET /auth/profile-photo"->{
                reads++
                if(offline)throw JoblyFailure(503)
                current
            }
            "PATCH /auth/profile-photo"->{
                check(body!=null && body.length()==1 && body.getString("visibility")=="PRIVATE")
                hidden++
                current=photoResponse()
                current
            }
            else->error("Unexpected request")
        }
    }
    override suspend fun storePhoto(jpeg:ByteArray,bearer:String):JSONObject{
        check(bearer=="fixture" && NativeProfilePhoto.valid(jpeg))
        writes++
        posted=jpeg
        afterUpload()
        return response
    }
    override suspend fun loadPhoto(link:java.net.URI):Bitmap{
        check(link.toString()==signedPhoto)
        downloads++
        return Bitmap.createBitmap(40,40,Bitmap.Config.ARGB_8888)
    }
    suspend fun login()=JoblySession(this).apply{login("fixture","local")}
}

class DeskProfilePhotoTest{
    @Test fun onlyTheCroppedJpegIsIncluded(){
        val jpeg=croppedPhoto()
        val form=deskPhotoForm("fixture",jpeg)
        val header="--fixture\r\nContent-Disposition: form-data; name=\"photo\"; filename=\"profile.jpg\"\r\nContent-Type: image/jpeg\r\n\r\n"
        assertArrayEquals(header.toByteArray()+jpeg+"\r\n--fixture--\r\n".toByteArray(),form)
        assertTrue(runCatching{deskPhotoForm("fixture",byteArrayOf(-1,-40,-1,-39))}.isFailure)
    }
    @Test fun onlyTheCurrentOwnersPrivateBucketCanBeRead(){
        assertEquals(signedPhoto,deskPhotoLink(photoResponse(),photoOwner).toString())
        for(bad in listOf(signedPhoto.replace(photoOwner,"someone"),signedPhoto.replace(photoHost,"other.test"),
            signedPhoto.replace("https:","http:"),signedPhoto.replace("profile-photos-private","profile-photos"),
            signedPhoto.replace(photoObject,"..%2f"+photoObject),signedPhoto.replace("token=","extra="),
            signedPhoto+"#fragment",signedPhoto+"&other=y",signedPhoto.replace(photoHost,"user@"+photoHost))){
            assertTrue(runCatching{deskPhotoLink(photoResponse(bad),photoOwner)}.isFailure)
        }
        assertNull(deskPhotoLink(photoResponse().put("legacy",true),photoOwner))
    }
    @Test fun consentAndCurrentSessionAreRequired()=runBlocking{
        val api=PhotoFixture()
        val user=api.login()
        val ticket=user.photoTicket()
        val photo=croppedPhoto()
        assertTrue(runCatching{user.savePrivatePhoto(ticket,photo,false)}.isFailure)
        assertTrue(runCatching{user.savePrivatePhoto(ticket,byteArrayOf(),true)}.isFailure)
        user.close()
        user.login("fixture","local")
        assertTrue(runCatching{user.savePrivatePhoto(ticket,photo,true)}.isFailure)
        assertTrue(runCatching{PhotoFixture("recruiter").login().photoTicket()}.isFailure)
        assertEquals(0,api.writes)
    }
    @Test fun serverConfirmsTheSamePrivatePhotoBeforeSuccess()=runBlocking{
        val api=PhotoFixture()
        val user=api.login()
        val ticket=user.photoTicket()
        val jpeg=croppedPhoto()
        user.savePrivatePhoto(ticket,jpeg,true)
        assertEquals(1,api.writes)
        assertEquals(1,api.reads)
        assertTrue(api.posted!!.all{it==0.toByte()})
        assertTrue(NativeProfilePhoto.valid(jpeg))
        api.current=photoResponse(signedPhoto.replace(photoObject,"14efddd4-f089-49a3-9f9a-b9bcc97e10d9.jpg"))
        assertTrue(runCatching{user.savePrivatePhoto(ticket,jpeg,true)}.isFailure)
        api.current=photoResponse(visibility="PUBLIC")
        assertTrue(runCatching{user.savePrivatePhoto(ticket,jpeg,true)}.isFailure)
        api.current=photoResponse()
        for(bad in listOf(photoResponse(visibility="PUBLIC"),photoResponse().put("ok",false),
            photoResponse().put("hasPhoto",false),photoResponse(signedPhoto.replace(photoOwner,"other")))){
            api.response=bad
            assertTrue(runCatching{user.savePrivatePhoto(ticket,jpeg,true)}.isFailure)
        }
        assertEquals(3,api.reads)
    }
    @Test fun disconnectDuringUploadDoesNotConfirmOrReadOnAnotherAccount()=runBlocking{
        val api=PhotoFixture()
        val user=api.login()
        api.afterUpload={user.close()}
        assertTrue(runCatching{user.savePrivatePhoto(user.photoTicket(),croppedPhoto(),true)}.isFailure)
        assertEquals(1,api.writes)
        assertEquals(0,api.reads)
        assertTrue(api.posted!!.all{it==0.toByte()})
    }
    @Test fun readbackFailureNeverReplaysTheWrite()=runBlocking{
        val api=PhotoFixture()
        val user=api.login()
        api.offline=true
        assertTrue(runCatching{user.savePrivatePhoto(user.photoTicket(),croppedPhoto(),true)}.isFailure)
        api.offline=false
        val record=user.profilePhoto(user.photoTicket())
        assertFalse(record.published)
        assertNotNull(record.image)
        assertEquals(1,api.downloads)
        assertEquals(1,api.writes)
    }
}

class DeskProfilePhotoUiTest{
    @get:Rule val ui=createComposeRule()
    @Test fun professionalProfileOpensOnlyOnRequestAndCanRevokePublication(){
        val api=PhotoFixture()
        api.current=photoResponse(visibility="PUBLIC")
        val user=runBlocking{api.login()}
        ui.setContent{AlphaDesignTheme("light",motion=false){
            DeskContent(user,DeskLanguage(false),Desk.PROFILE,{},{})
        }}
        ui.waitUntil(10000){ui.onAllNodesWithTag("profile-photo").fetchSemanticsNodes().isNotEmpty()}
        ui.runOnIdle{assertEquals(0,api.reads)}
        ui.onNodeWithTag("profile-photo").performScrollTo().performClick()
        ui.onNodeWithText("Photo actuelle publique").performScrollTo().assertIsDisplayed()
        ui.onNodeWithText("Rendre ma photo privée").performScrollTo().performClick()
        ui.onNodeWithText("Photo enregistrée en privé.").performScrollTo().assertIsDisplayed()
        ui.onNodeWithText("Photo actuelle privée").assertExists()
        ui.runOnIdle{assertEquals(1,api.hidden);assertEquals(0,api.writes)}
    }
    @Test fun englishConsentRequiresASeparateTapAndResets(){
        var accepted=0
        ui.setContent{AlphaDesignTheme("dark",motion=false){
            androidx.compose.foundation.layout.Column{
                PrivatePhotoConsent(DeskLanguage(true),false){if(it)accepted++}
            }
        }}
        ui.onNodeWithTag("photo-save").assertIsNotEnabled()
        ui.onNodeWithTag("photo-consent").assertIsOff().performClick()
        ui.runOnIdle{assertEquals(0,accepted)}
        ui.onNodeWithText("Save privately").assertIsEnabled().performClick()
        ui.runOnIdle{assertEquals(1,accepted)}
        ui.onNodeWithTag("photo-save").assertIsNotEnabled()
    }
}
