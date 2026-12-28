package com.jobly.android;

import android.media.AudioFormat;
import android.speech.tts.SynthesisCallback;
import android.speech.tts.SynthesisRequest;
import android.speech.tts.TextToSpeech;
import android.speech.tts.TextToSpeechService;
import android.util.Log;
import java.util.Locale;
import java.util.regex.Pattern;

// A silent TTS sink, never an accessibility service. Only Google's TalkBack UID
// can produce evidence. Neither free-form requests nor device logs are exported.
public final class SpeechProbe extends TextToSpeechService {
    @Override public void onCreate(){
        super.onCreate();
        Log.i("JoblyTB","ENGINE_STARTED");
    }
    @Override protected String[] onGetLanguage(){ return new String[]{"eng","USA",""}; }
    @Override protected int onIsLanguageAvailable(String language,String country,String variant){
        if(variant!=null && !variant.isEmpty())return TextToSpeech.LANG_COUNTRY_VAR_AVAILABLE;
        if(country!=null && !country.isEmpty())return TextToSpeech.LANG_COUNTRY_AVAILABLE;
        return TextToSpeech.LANG_AVAILABLE;
    }
    @Override protected int onLoadLanguage(String language,String country,String variant){
        return onIsLanguageAvailable(language,country,variant);
    }
    @Override protected void onStop(){}
    @Override protected void onSynthesizeText(SynthesisRequest request,SynthesisCallback callback){
        try {
            int reader=getPackageManager().getApplicationInfo("com.android.talkback",0).uid;
            if(reader==request.getCallerUid()){
                String phrase=request.getCharSequenceText().toString().toLowerCase(Locale.ROOT);
                Log.i("JoblyTB","CALLER_VALID");
                for(String label:new String[]{"google","adresse","mail","connecté","talent","recruteur","email","password","recruiter","emplois","carrière","candidatures","jobs","career","applications",
                        "comptable","accountant","envoyée","submitted","justificatif","voucher"}){
                    String pattern="(?<![\\p{L}\\p{N}])"+label+"(?![\\p{L}\\p{N}])";
                    if(Pattern.compile(pattern).matcher(phrase).find())Log.i("JoblyTB","REQUEST "+label);
                }
            } else Log.i("JoblyTB","OTHER_CALLER");
        } catch(android.content.pm.PackageManager.NameNotFoundException ignored){
            Log.i("JoblyTB","READER_PACKAGE_MISSING");
        }
        if(callback.start(16000,AudioFormat.ENCODING_PCM_16BIT,1)==TextToSpeech.SUCCESS){
            byte[] silence=new byte[Math.min(callback.getMaxBufferSize(),1600)];
            callback.audioAvailable(silence,0,silence.length);
        }
        callback.done();
    }
}
