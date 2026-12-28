package org.jobly.imeprobe;
import android.app.Activity;
import android.content.*;
import android.os.Bundle;
public class Seed extends Activity {
    protected void onCreate(Bundle b){
        super.onCreate(b);
        getWindow().getDecorView().postDelayed(()->{
            getSystemService(ClipboardManager.class).setPrimaryClip(ClipData.newPlainText("test","27"));
            finish();
        },400);
    }
}
