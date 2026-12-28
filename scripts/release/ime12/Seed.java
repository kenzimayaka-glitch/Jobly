package org.jobly.imeprobe;
import android.app.Activity;
import android.content.*;
import android.os.Bundle;
import android.widget.Button;
public class Seed extends Activity {
  protected void onCreate(Bundle b){
    super.onCreate(b);
    Button open=new Button(this);
    open.setText("Jobly");
    open.setOnClickListener(v->{
        getSystemService(ClipboardManager.class).setPrimaryClip(ClipData.newPlainText("test","27"));
        Intent i=Intent.makeMainActivity(new ComponentName("com.jobly.android","com.jobly.android.JoblyDeskActivity"));
        startActivity(i);
        finish();
    });
    setContentView(open);
  }
}
