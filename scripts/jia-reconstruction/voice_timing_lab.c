/* Independent eSpeak NG lab: actual audio and phoneme events from the same synthesis.
 * No product voice replacement, no external API, no user text or audio archived.
 */
#include <espeak-ng/speak_lib.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
static long samples,nonzero;
static FILE *track;
static int events,last_ms,max_ms,closed,rounded,open_vowels,invalid;
static int callback(short *wav,int n,espeak_EVENT *e){
    if(wav && n>0){samples+=n;for(int i=0;i<n;i++)if(wav[i])nonzero++;}
    if(e)for(;e->type!=espeakEVENT_LIST_TERMINATED;e++){
        if(e->type!=espeakEVENT_PHONEME)continue;
        int t=e->audio_position;
        if(t<0||t<last_ms)invalid=1;
        last_ms=t;if(t>max_ms)max_ms=t;events++;
        char p[9]={0};memcpy(p,e->id.string,8);
        if(track)fprintf(track,"P\t%d\t%s\n",t,p);
        /* Coarse authored mapping, not phonetic fidelity or finished lip sync. */
        if(!strcmp(p,"p")||!strcmp(p,"b")||!strcmp(p,"m"))closed++;
        if(!strcmp(p,"u")||!strcmp(p,"o")||!strcmp(p,"w"))rounded++;
        if(!strcmp(p,"a")||!strcmp(p,"A")||!strcmp(p,"E"))open_vowels++;
    }
    return 0;
}
int main(int argc,char **argv){
    if(argc==2){track=fopen(argv[1],"w");if(!track)return 6;}else if(argc!=1)return 6;
    int rate=espeak_Initialize(AUDIO_OUTPUT_SYNCHRONOUS,0,NULL,espeakINITIALIZE_PHONEME_EVENTS|espeakINITIALIZE_DONT_EXIT);
    if(rate<=0)return 1;
    espeak_SetSynthCallback(callback);
    const char *langs[]={"fr","en"};
    const char *phrases[]={"Papa, maman, bonjour. Je vous accompagne.","Bob, mum, welcome. How are you?"};
    for(int i=0;i<2;i++){
        samples=nonzero=0;events=last_ms=max_ms=closed=rounded=open_vowels=invalid=0;
        if(espeak_SetVoiceByName(langs[i])!=EE_OK)return 2;
        if(espeak_Synth(phrases[i],strlen(phrases[i])+1,0,POS_CHARACTER,0,espeakCHARS_UTF8,NULL,NULL)!=EE_OK)return 3;
        if(espeak_Synchronize()!=EE_OK)return 4;
        long duration=samples*1000/rate;
        if(!samples||!nonzero||events<3||invalid||max_ms>duration+20||!closed)return 5;
        printf("JIA_VOICE_TIMING {\"language\":\"%s\",\"durationMs\":%ld,\"phonemeEvents\":%d,\"lastEventMs\":%d,\"bilabialEvents\":%d,\"roundedEvents\":%d,\"openVowelEvents\":%d,\"sameSynthesisClock\":true,\"runtimeConnected\":false,\"visualSyncQualified\":false}\n",langs[i],duration,events,max_ms,closed,rounded,open_vowels);
        if(track)fprintf(track,"D\t%s\t%ld\n",langs[i],duration);
    }
    if(track&&fclose(track)!=0)return 7;
    espeak_Terminate();return 0;
}
