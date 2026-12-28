package org.jobly.imeprobe;

import android.app.*;
import android.os.*;
import android.graphics.*;
import android.view.*;
import android.view.accessibility.*;
import android.accessibilityservice.AccessibilityServiceInfo;
import java.util.*;

public class Probe extends Instrumentation {
    static final String PKG="com.jobly.android";
    UiAutomation ui;
    String where="begin";
    int completed=0, failures=0;
    public void onCreate(Bundle b){super.onCreate(b);start();}
    void note(String msg){
        Bundle b=new Bundle(); b.putString("probe",msg);sendStatus(0,b);
    }
    void require(boolean ok,String why){if(!ok)throw new AssertionError(why);}
    void sleep(long n){SystemClock.sleep(n);}
    Rect box(AccessibilityNodeInfo n){Rect r=new Rect();n.getBoundsInScreen(r);return r;}
    void walk(AccessibilityNodeInfo n,List<AccessibilityNodeInfo> nodes){
        if(n==null)return;
        nodes.add(n);
        for(int i=0;i<n.getChildCount();i++)walk(n.getChild(i),nodes);
    }
    List<AccessibilityNodeInfo> tree(){
        List<AccessibilityNodeInfo> nodes=new ArrayList<>();
        AccessibilityNodeInfo n=ui.getRootInActiveWindow();
        if(n!=null && PKG.contentEquals(String.valueOf(n.getPackageName())))walk(n,nodes);
        return nodes;
    }
    AccessibilityNodeInfo find(String label){
        for(AccessibilityNodeInfo n:tree()){
            String d=String.valueOf(n.getContentDescription()),v=String.valueOf(n.getText());
            if(label.equals(v.trim())||label.equals(d.trim())||(!n.isEditable()&&(v.contains(label)||d.contains(label)))||d.startsWith(label+",")||v.startsWith(label+",")
                ||("Change theme".equals(label) && (d.contains("Change theme")||d.contains("Changer de thème")||v.contains("Change theme")||v.contains("Changer de thème")))
                ||("Activate account".equals(label)&&"Activer un compte".equals(v))
                ||("Forgot password".equals(label)&&"Mot de passe oublié".equals(v)))return n;
        }
        return null;
    }
    AccessibilityNodeInfo locate(String label){
        for(int i=0;i<18;i++){
            AccessibilityNodeInfo target=find(label);
            if(target!=null && target.isVisibleToUser() && box(target).height()>24)return target;
            if(i==0 || i==6 || i==14){
                AccessibilityNodeInfo root=ui.getRootInActiveWindow();
                note(where+" root="+(root==null?"none":root.getPackageName())+" nodes="+tree().size()+" inputs="+editors().size());
            }
            if(i>1 && !label.equals("Change theme")){
                AccessibilityNodeInfo largest=null;
                for(AccessibilityNodeInfo n:tree())if(n.isScrollable() && !n.isEditable() && (largest==null || box(n).height()>box(largest).height()))largest=n;
                if(largest!=null)largest.performAction(AccessibilityNodeInfo.ACTION_SCROLL_FORWARD);
            }
            sleep(550);
        }
        throw new AssertionError("missing control "+label);
    }
    void tap(int x,int y){
        long now=SystemClock.uptimeMillis();
        for(int a:new int[]{MotionEvent.ACTION_DOWN,MotionEvent.ACTION_UP}){
            MotionEvent e=MotionEvent.obtain(now,SystemClock.uptimeMillis(),a,x,y,0);
            e.setSource(InputDevice.SOURCE_TOUCHSCREEN);
            require(ui.injectInputEvent(e,true),"touch injection");e.recycle();sleep(85);
        }
    }
    void click(String name){Rect r=box(locate(name));tap(r.centerX(),r.centerY());sleep(850);}
    void key(int code){
        try(java.io.InputStream in=new ParcelFileDescriptor.AutoCloseInputStream(ui.executeShellCommand("input keyevent "+code))){
            while(in.read()!=-1){}
        }catch(Exception e){throw new AssertionError("system key "+code);}
        sleep(850);
    }
    void ctrlPaste(){
        long t=SystemClock.uptimeMillis();
        for(int a:new int[]{KeyEvent.ACTION_DOWN,KeyEvent.ACTION_UP}){
            KeyEvent event=new KeyEvent(t,SystemClock.uptimeMillis(),a,KeyEvent.KEYCODE_V,0,KeyEvent.META_CTRL_ON|KeyEvent.META_CTRL_LEFT_ON,KeyCharacterMap.VIRTUAL_KEYBOARD,0,0,InputDevice.SOURCE_KEYBOARD);
            ui.injectInputEvent(event,true);
        }
        waitForText(3);
    }
    List<AccessibilityNodeInfo> editors(){
        List<AccessibilityNodeInfo> result=new ArrayList<>();
        for(AccessibilityNodeInfo n:tree())if(n.isEditable() && n.isVisibleToUser())result.add(n);
        result.sort((x,y)->Integer.compare(box(x).top,box(y).top));
        return result;
    }
    AccessibilityNodeInfo focused(){
        for(AccessibilityNodeInfo n:editors())if(n.refresh() && n.isFocused())return n;
        return null;
    }
    Rect ime(){
        for(AccessibilityWindowInfo w:ui.getWindows())if(w.getType()==AccessibilityWindowInfo.TYPE_INPUT_METHOD){
            Rect r=new Rect();w.getBoundsInScreen(r);
            if(r.height()>100 && r.width()>100)return r;
        }
        return null;
    }
    Rect keyboard(boolean expected){
        for(int i=0;i<35;i++){
            Rect r=ime();
            if((r!=null)==expected)return r;
            sleep(130);
        }
        throw new AssertionError(expected?"IME not visible":"IME still visible");
    }
    // FLAG_SECURE prevented visual inspection on both images. Only functional checks below.
    void waitForText(int count){
        for(int i=0;i<20;i++){
            AccessibilityNodeInfo n=focused();
            if(n!=null && length(n)>=count)return;
            sleep(100);
        }
    }
    int touched=0;
    void type(Rect k){
        Rect keys=new Rect(k);
        for(AccessibilityWindowInfo w:ui.getWindows())if(w.getType()==AccessibilityWindowInfo.TYPE_INPUT_METHOD){
            List<AccessibilityNodeInfo> nodes=new ArrayList<>();
            walk(w.getRoot(),nodes);
            int reports=0;
            for(AccessibilityNodeInfo n:nodes){
                String c=String.valueOf(n.getClassName());
                Rect b=box(n);
                if(c.endsWith("KeyboardView") && b.width()>k.width()/2 && b.height()>k.height()/3)keys=b;
                if(reports++<4 && completed==0)note("system IME class="+c+" bounds="+b);
            }
        }
        tap(keys.left+keys.width()*44/100,keys.top+keys.height()*43/100);
        waitForText(1);
        AccessibilityNodeInfo current=focused();
        if(current!=null && length(current)==1){touched++;note(where+" IME key accepted");return;}
        if(current!=null && length(current)==0){
            note(where+" no typing observed on first IME touch; checking physical key");
            key(KeyEvent.KEYCODE_6);
            waitForText(1);
        }
    }
    int length(AccessibilityNodeInfo field){return field.getText()==null?0:field.getText().length();}
    void field(int index,boolean secret){
        where=where.substring(0,where.lastIndexOf('/'))+"/"+index;
        List<AccessibilityNodeInfo> before=editors();
        require(before.size()==2,"expected two inputs, got "+before.size());
        Rect target=box(before.get(index));
        note(where+" before focus bounds="+target+" enabled="+before.get(index).isEnabled());
        tap(target.centerX(),target.centerY());
        sleep(350);
        note(where+" after tap focus="+(focused()!=null)+" ime="+(ime()!=null));
        keyboard(true);sleep(900);note(where+" IME active");
        AccessibilityNodeInfo f=focused();
        require(f!=null && f.isPassword()==secret,"input focus or masking");
        Rect k=keyboard(true), area=box(f);
        note(where+" field "+area.top+".."+area.bottom+" IME top "+k.top);
        require(area.bottom<=k.top+1 && area.height()>=target.height()-4,"input overlapped or clipped");
        // Touch an inner letter or number, never an action key.
        type(k);
        f=focused();
        require(f!=null && length(f)==1,"keyboard input length "+(f==null?-1:length(f)));
        keyboard(true);
        boolean pasted=f.performAction(AccessibilityNodeInfo.ACTION_PASTE);
        sleep(470);
        if(pasted)waitForText(3);
        note(where+" paste action "+pasted);
        if(focused()!=null && length(focused())==1){ctrlPaste();}
        if(focused()!=null && length(focused())==1){key(KeyEvent.KEYCODE_PASTE);waitForText(3);}
        f=focused();
        require(f!=null && length(f)==3,"paste status "+pasted+" length "+(f==null?-1:length(f)));
        String typed=String.valueOf(f.getText());
        if(!secret)require(typed.contains("27"),"incorrect paste");
        k=keyboard(true);
        require(box(f).bottom<=k.top+1,"overlap after paste");
        key(KeyEvent.KEYCODE_BACK);
        keyboard(false);sleep(650);
        List<AccessibilityNodeInfo> after=editors();
        require(after.size()==2,"first back left form, fields "+after.size());
        AccessibilityNodeInfo selected=after.get(index);
        require(selected.isPassword()==secret && length(selected)==3,"input lost on first back");
        if(!secret)require(typed.equals(String.valueOf(selected.getText())),"value changed on first back");
        note(where+" PASS input+paste, IME closed, field kept");
        completed++;
    }
    void markers(){
        int count=0;
        for(AccessibilityNodeInfo n:tree()){
            if(n.isEditable()||n.isPassword())continue;
            String label=(String.valueOf(n.getContentDescription())+" "+String.valueOf(n.getText())).trim();
            if(!label.matches(".*(mode|theme|langue|Langue|Google|Talent|Connexion|Recruteur|connecter|oublié|Code temporaire|Activer|compte|Mot de passe|Accessibilité|TalkBack|Continuer|candidat|mail|Adresse).*"))continue;
            if(label.length()>80||++count>18)continue;
            note("static "+label.replaceAll("[0-9]","#")+" visible="+n.isVisibleToUser()+" box="+box(n));
        }
    }
    boolean loginVisible(){
        return editors().size()==2 && find("Continuer avec Google")!=null && find("Mot de passe oublié ?")!=null;
    }
    void openActivation()throws Exception{
        try(java.io.InputStream in=new ParcelFileDescriptor.AutoCloseInputStream(ui.executeShellCommand(
            "am start -W -a android.intent.action.VIEW -d https://jobly-c0651.vercel.app/auth/activation -p com.jobly.android"))){
            while(in.read()!=-1){}
        }
        sleep(2300);
    }
    void checkEntry(){
        for(int i=0;i<25&&editors().size()!=2;i++)sleep(200);
        sleep(500);
        Rect k=ime();
        note(where+" at entry soft keyboard="+k+" focused="+(focused()!=null));
        if(k!=null){
            require(editors().size()==2,"expected entry fields before dismiss");
            key(KeyEvent.KEYCODE_BACK);
            keyboard(false);
            sleep(700);
            require(editors().size()==2,"first back left cold entry");
            note(where+" initial keyboard dismissed, form kept");
        }
    }
    void route(String theme,String name)throws Exception{
        where=theme+"/"+name+"/open";
        note(where);
        if(name.equals("activation"))openActivation();
        if(name.equals("recovery"))checkEntry();
        if(name.equals("recovery"))click("Mot de passe oublié ?");
        for(int i=0;i<35 && editors().size()!=2;i++)sleep(200);
        if(!name.equals("login"))require(!loginVisible(),"portal not displayed");
        if(name.equals("recovery"))require(find("Identifiant oublié")!=null,"recovery not ready");
        if(name.equals("activation"))require(find("Continuer")!=null || find("Code temporaire (6 chiffres)")!=null,"activation not ready");
        checkEntry();field(0,false);
        field(1,!name.equals("recovery"));
        key(KeyEvent.KEYCODE_BACK);
        keyboard(false);
        sleep(900);
        if(name.equals("login"))require(tree().isEmpty() && ui.getRootInActiveWindow()!=null,"normal system back expected");
        else {for(int i=0;i<25 && !loginVisible();i++)sleep(200);require(loginVisible(),"expected login after portal");}
        note(theme+"/"+name+" second back PASS");
    }
    void startLogin()throws Exception{
        try(java.io.InputStream in=new ParcelFileDescriptor.AutoCloseInputStream(ui.executeShellCommand(
            "am start -S -W -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -n com.jobly.android/.JoblyDeskActivity"))){
            while(in.read()!=-1){}
        }
        sleep(2600);
    }
    public void onStart(){
        Bundle out=new Bundle();
        try{
            ui=getUiAutomation();
            AccessibilityServiceInfo s=ui.getServiceInfo();
            s.flags|=AccessibilityServiceInfo.FLAG_RETRIEVE_INTERACTIVE_WINDOWS|AccessibilityServiceInfo.FLAG_INCLUDE_NOT_IMPORTANT_VIEWS;
            ui.setServiceInfo(s);
            sleep(700);
            where="touch/login/open";
            note("after instrumentation keyboard="+ime()+" focus="+(focused()!=null));
            setInTouchMode(true);
            sleep(800);
            for(int i=0;i<30&&!loginVisible();i++)sleep(200);
            sleep(900);
            note("after touch keyboard="+ime()+" focus="+(focused()!=null));
            require(loginVisible(),"login form after cold start absent");
            keyboard(false);
            for(String label:new String[]{"Activer le mode sombre","Langue","Accessibilité Android et TalkBack","Connexion","Talent","Recruteur","Mot de passe oublié ?","Se connecter","Continuer avec Google","Créer un compte"}){
                AccessibilityNodeInfo n=find(label);
                require(n!=null && n.isVisibleToUser() && box(n).height()>24 && box(n).top>=0 && box(n).bottom<=1920,"not initially visible "+label);
                note("visible without scrolling "+label+" "+box(n));
            }
            require(editors().size()==2,"two inputs");
            for(String theme:new String[]{"light","dark"}){
                where=theme+"/theme/open";note(where);
                if(theme.equals("dark"))startLogin();
                checkEntry();markers();
                if(theme.equals("light") && find("Activer le mode clair")!=null)click("Activer le mode clair");
                if(theme.equals("dark"))click("Activer le mode sombre");
                locate(theme.equals("dark")?"Activer le mode clair":"Activer le mode sombre");
                route(theme,"login");
                startLogin();
                route(theme,"activation");
                route(theme,"recovery");
            }
            require(completed==12 && failures==0 && touched==12,"matrix cases "+completed+" softKeys "+touched+" failures "+failures);
            note("IME functional "+completed+" softKeyTouches "+touched+" protected layers not sampled");
            out.putString("probe","PASS "+completed+" functional");
            finish(Activity.RESULT_OK,out);
        }catch(Throwable e){
            try{markers();}catch(Throwable ignore){} String problem=e instanceof AssertionError?e.getMessage():e.getClass().getSimpleName();
            out.putString("probe","STOP "+where+" "+problem+" line "+e.getStackTrace()[0].getLineNumber());
            finish(Activity.RESULT_CANCELED,out);
        }
    }
}
