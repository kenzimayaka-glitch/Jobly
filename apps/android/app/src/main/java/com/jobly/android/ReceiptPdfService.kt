package com.jobly.android

import android.app.Service
import android.content.*
import android.graphics.*
import android.graphics.pdf.PdfRenderer
import android.os.*
import kotlinx.coroutines.*
import java.io.*
import kotlin.math.roundToInt

internal data class ReceiptPage(val bitmap:Bitmap,val pages:Int)

// Never send the signed URL, session or file path to the isolated renderer.
class ReceiptPdfService:Service() {
    private val thread=HandlerThread("receipt-render")
    private lateinit var channel:Messenger
    override fun onCreate(){
        super.onCreate()
        thread.start()
        channel=Messenger(Handler(thread.looper){msg->
            @Suppress("DEPRECATION")
            val input=msg.data.getParcelable<ParcelFileDescriptor>("in")
            @Suppress("DEPRECATION")
            val output=msg.data.getParcelable<ParcelFileDescriptor>("out")
            try{
                requireNotNull(input)
                requireNotNull(output)
                DataOutputStream(ParcelFileDescriptor.AutoCloseOutputStream(output)).use{out->
                    PdfRenderer(input).use{pdf->
                        require(pdf.pageCount in 1..100 && msg.arg1 in 0 until pdf.pageCount)
                        pdf.openPage(msg.arg1).use{page->
                            require(page.width>0 && page.height>0)
                            val scale=1800f/maxOf(page.width,page.height)
                            val image=Bitmap.createBitmap((page.width*scale).roundToInt().coerceAtLeast(1),
                                (page.height*scale).roundToInt().coerceAtLeast(1),Bitmap.Config.ARGB_8888)
                            try{
                                image.eraseColor(Color.WHITE)
                                page.render(image,null,null,PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY)
                                out.writeInt(pdf.pageCount)
                                check(image.compress(Bitmap.CompressFormat.PNG,100,out))
                            }finally{image.recycle()}
                        }
                    }
                }
            }catch(_:Exception){ /* closing the pipe signals failure */ }
            finally{input?.close();output?.close()}
            true
        })
    }
    override fun onBind(intent:Intent)=channel.binder
    override fun onDestroy(){thread.quitSafely();super.onDestroy()}
}

internal suspend fun renderReceipt(context:Context,bytes:ByteArray,index:Int):ReceiptPage=withContext(Dispatchers.IO){
    require(bytes.size in 6..10*1024*1024 && bytes.copyOfRange(0,5).contentEquals("%PDF-".toByteArray()))
    val app=context.applicationContext
    val ready=CompletableDeferred<IBinder>()
    val connection=object:ServiceConnection{
        override fun onServiceConnected(name:ComponentName,binder:IBinder){ready.complete(binder)}
        override fun onServiceDisconnected(name:ComponentName){ready.completeExceptionally(IOException())}
    }
    check(app.bindService(Intent(app,ReceiptPdfService::class.java),connection,Context.BIND_AUTO_CREATE))
    try{
        val binder=withTimeout(12000){ready.await()}
        val part=File.createTempFile("receipt-",null,app.cacheDir)
        try{
            // Unlink before writing so a killed process cannot leave a readable receipt behind.
            FileOutputStream(part).use{dest->
                ParcelFileDescriptor.open(part,ParcelFileDescriptor.MODE_READ_ONLY).use{source->
                    check(part.delete())
                    dest.write(bytes)
                    dest.flush()
                    val pipe=ParcelFileDescriptor.createPipe()
                    pipe[0].use{reader->
                        pipe[1].use{writer->
                            val msg=Message.obtain().apply{
                                arg1=index
                                data=Bundle().apply{putParcelable("in",source);putParcelable("out",writer)}
                            }
                            Messenger(binder).send(msg)
                        }
                        val poll=android.system.StructPollfd().apply{
                            fd=reader.fileDescriptor
                            events=android.system.OsConstants.POLLIN.toShort()
                        }
                        check(android.system.Os.poll(arrayOf(poll),15000)>0)
                        DataInputStream(ParcelFileDescriptor.AutoCloseInputStream(reader)).use{stream->
                            val count=stream.readInt()
                            require(count in 1..100 && index in 0 until count)
                            ReceiptPage(requireNotNull(BitmapFactory.decodeStream(stream)),count)
                        }
                    }
                }
            }
        }finally{part.delete()}
    }finally{app.unbindService(connection)}
}
