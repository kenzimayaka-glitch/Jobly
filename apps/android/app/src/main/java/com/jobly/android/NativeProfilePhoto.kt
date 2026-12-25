package com.jobly.android

import android.content.ContentResolver
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.ImageDecoder
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.Rect
import android.media.ExifInterface
import android.net.Uri
import android.os.Build
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.io.ByteArrayOutputStream
import kotlin.math.roundToInt

// Bounded, memory-only image pipeline. No broad storage permission, URI persistence,
// file output, EXIF/GPS transfer or network access in this component.
internal object NativeProfilePhoto {
    const val MAX_BYTES=512*1024
    private const val MAX_EDGE=1536
    fun valid(bytes:ByteArray?):Boolean=bytes==null || (bytes.size in 4..MAX_BYTES &&
        bytes[0]==0xff.toByte() && bytes[1]==0xd8.toByte() && bytes[bytes.size-2]==0xff.toByte() && bytes.last()==0xd9.toByte())
    fun cropRect(width:Int,height:Int,zoom:Float,x:Float,y:Float):Rect{
        require(width>0&&height>0)
        val side=(minOf(width,height)/zoom.coerceIn(1f,2.2f)).roundToInt().coerceAtLeast(1)
        val left=((width-side)*x.coerceIn(0f,1f)).roundToInt()
        val top=((height-side)*y.coerceIn(0f,1f)).roundToInt()
        return Rect(left,top,left+side,top+side)
    }
    fun decode(resolver:ContentResolver,uri:Uri):Bitmap{
        require(uri.scheme=="content")
        if(Build.VERSION.SDK_INT>=28){
            return ImageDecoder.decodeBitmap(ImageDecoder.createSource(resolver,uri)){decoder,info,_->
                val w=info.size.width;val h=info.size.height
                require(w>0&&h>0&&w.toLong()*h<=48_000_000L)
                val scale=minOf(1f,MAX_EDGE.toFloat()/maxOf(w,h))
                decoder.setTargetSize((w*scale).roundToInt().coerceAtLeast(1),(h*scale).roundToInt().coerceAtLeast(1))
                decoder.allocator=ImageDecoder.ALLOCATOR_SOFTWARE
            }
        }
        val bounds=BitmapFactory.Options().apply{inJustDecodeBounds=true}
        resolver.openInputStream(uri)?.use{BitmapFactory.decodeStream(it,null,bounds)}
        require(bounds.outWidth>0&&bounds.outHeight>0&&bounds.outWidth.toLong()*bounds.outHeight<=48_000_000L)
        var sample=1
        while(maxOf(bounds.outWidth,bounds.outHeight)/sample>MAX_EDGE)sample*=2
        val bitmap=resolver.openInputStream(uri)?.use{BitmapFactory.decodeStream(it,null,BitmapFactory.Options().apply{inSampleSize=sample;inPreferredConfig=Bitmap.Config.ARGB_8888})}?:error("Photo indisponible")
        val orientation=runCatching{resolver.openInputStream(uri)?.use{ExifInterface(it).getAttributeInt(ExifInterface.TAG_ORIENTATION,ExifInterface.ORIENTATION_NORMAL)}}.getOrNull()?:ExifInterface.ORIENTATION_NORMAL
        val matrix=Matrix()
        when(orientation){
            ExifInterface.ORIENTATION_FLIP_HORIZONTAL->matrix.setScale(-1f,1f)
            ExifInterface.ORIENTATION_ROTATE_180->matrix.setRotate(180f)
            ExifInterface.ORIENTATION_FLIP_VERTICAL->matrix.setScale(1f,-1f)
            ExifInterface.ORIENTATION_TRANSPOSE->{matrix.setRotate(90f);matrix.postScale(-1f,1f)}
            ExifInterface.ORIENTATION_ROTATE_90->matrix.setRotate(90f)
            ExifInterface.ORIENTATION_TRANSVERSE->{matrix.setRotate(-90f);matrix.postScale(-1f,1f)}
            ExifInterface.ORIENTATION_ROTATE_270->matrix.setRotate(-90f)
        }
        if(matrix.isIdentity)return bitmap
        return Bitmap.createBitmap(bitmap,0,0,bitmap.width,bitmap.height,matrix,true).also{if(it!==bitmap)bitmap.recycle()}
    }
    fun square(source:Bitmap,zoom:Float,x:Float,y:Float,edge:Int=512):Bitmap{
        val rect=cropRect(source.width,source.height,zoom,x,y)
        val size=minOf(edge,rect.width()).coerceAtLeast(1)
        val out=Bitmap.createBitmap(size,size,Bitmap.Config.ARGB_8888)
        Canvas(out).apply{drawColor(android.graphics.Color.WHITE);drawBitmap(source,rect,Rect(0,0,size,size),Paint(Paint.FILTER_BITMAP_FLAG))}
        return out
    }
    fun jpeg(source:Bitmap,zoom:Float,x:Float,y:Float):ByteArray{
        val cropped=square(source,zoom,x,y)
        try{
            for(quality in listOf(90,80,70,60)){
                val bytes=ByteArrayOutputStream().use{out->check(cropped.compress(Bitmap.CompressFormat.JPEG,quality,out));out.toByteArray()}
                if(valid(bytes))return bytes
            }
            error("Photo trop volumineuse")
        }finally{cropped.recycle()}
    }
}
@Composable internal fun NativeProfilePhotoPicker(nonce:String,photo:ByteArray?,busy:Boolean,onPhoto:(ByteArray?)->Unit,onWorking:(Boolean)->Unit,t:DeskLanguage=DeskLanguage(false)){
    val resolver=LocalContext.current.contentResolver
    val scope=rememberCoroutineScope()
    var source by remember(nonce){mutableStateOf<Bitmap?>(null)}
    var loading by remember(nonce){mutableStateOf(false)}
    var error by remember(nonce){mutableStateOf("")}
    var zoom by remember(nonce){mutableFloatStateOf(1f)}
    var x by remember(nonce){mutableFloatStateOf(.5f)}
    var y by remember(nonce){mutableFloatStateOf(.5f)}
    val picker=rememberLauncherForActivityResult(ActivityResultContracts.GetContent()){uri->
        if(uri!=null&&!loading&&!busy){
            loading=true;onWorking(true);error=""
            scope.launch{
                try{source=withContext(Dispatchers.IO){NativeProfilePhoto.decode(resolver,uri)};zoom=1f;x=.5f;y=.5f}
                catch(e:CancellationException){throw e}
                catch(_:Exception){error=t("Cette photo ne peut pas être ouverte. Choisissez une autre image.","Unable to open this photo. Choose another image.")}
                finally{loading=false;onWorking(false)}
            }
        }
    }
    val thumbnail=remember(photo){photo?.let{BitmapFactory.decodeByteArray(it,0,it.size)?.asImageBitmap()}}
    thumbnail?.let{Image(it,t("Aperçu de la photo de profil","Profile photo preview"),Modifier.size(88.dp).clip(RoundedCornerShape(18.dp)),contentScale=ContentScale.Crop)}
    Row(horizontalArrangement=Arrangement.spacedBy(8.dp)){
        OutlinedButton(onClick={
            try{picker.launch("image/*")}
            catch(_:android.content.ActivityNotFoundException){error=t("Sélecteur de photos indisponible.","Photo picker unavailable.")}
            catch(_:SecurityException){error=t("Accès à la photo refusé.","Photo access denied.")}
        },enabled=!busy&&!loading,modifier=Modifier.heightIn(min=48.dp)){
            Text(if(photo==null)t("Choisir une photo","Choose a photo") else t("Changer la photo","Change photo"))
        }
        if(photo!=null)TextButton(onClick={onPhoto(null)},enabled=!busy&&!loading,modifier=Modifier.heightIn(min=48.dp)){Text(t("Retirer","Remove"))}
    }
    if(error.isNotEmpty())Text(error,color=MaterialTheme.colorScheme.error)
    val current=source
    if(current!=null){
        AlertDialog(onDismissRequest={if(!loading)source=null},title={Text(t("Recadrer la photo","Crop photo"))},text={
            Column(Modifier.heightIn(max=400.dp).verticalScroll(rememberScrollState())){
                val preview by produceState<Bitmap?>(null,current,zoom,x,y){
                    value=withContext(Dispatchers.Default){NativeProfilePhoto.square(current,zoom,x,y,256)}
                }
                preview?.let{Image(it.asImageBitmap(),t("Aperçu du recadrage","Crop preview"),Modifier.fillMaxWidth().aspectRatio(1f).clip(RoundedCornerShape(16.dp)),contentScale=ContentScale.Fit)}
                Text("Zoom");Slider(zoom,{zoom=it},valueRange=1f..2.2f,enabled=!loading)
                Text(t("Position horizontale","Horizontal position"));Slider(x,{x=it},enabled=!loading)
                Text(t("Position verticale","Vertical position"));Slider(y,{y=it},enabled=!loading)
            }
        },confirmButton={TextButton(onClick={
            loading=true;onWorking(true)
            scope.launch{
                try{val bytes=withContext(Dispatchers.Default){NativeProfilePhoto.jpeg(current,zoom,x,y)};onPhoto(bytes);source=null}
                catch(e:CancellationException){throw e}
                catch(_:Exception){error=t("Le recadrage a échoué. Réessayez.","Cropping failed. Try again.");source=null}
                finally{loading=false;onWorking(false)}
            }
        },enabled=!loading){Text(t("Confirmer","Confirm"))}},dismissButton={TextButton(onClick={source=null},enabled=!loading){Text(t("Annuler","Cancel"))}})
    }
}
