/* Standalone eSpeak NG helper. Input stdin UTF-8, fixed language argv;
 * stdout PCM WAV, stderr timed phonemes (never original text).
 * Deployment must provide the eSpeak library and voice data; see license.
 */
#include <espeak-ng/speak_lib.h>
#include <stdio.h>
#include <stdint.h>
#include <string.h>
#include <stdlib.h>
#define MAX_SAMPLES 1440000
static int16_t pcm[MAX_SAMPLES];
static size_t count;
static int overflow;
static int callback(short *wav,int n,espeak_EVENT *e){
 if(wav&&n>0){
  if((size_t)n>MAX_SAMPLES-count){overflow=1;return 1;}
  for(int i=0;i<n;i++)pcm[count++]=(int16_t)wav[i];
 }
 if(e)for(;e->type!=espeakEVENT_LIST_TERMINATED;e++){
  if(e->type!=espeakEVENT_PHONEME)continue;
  char p[9]={0};memcpy(p,e->id.string,8);
  if(strchr(p,'\n')||strchr(p,'\r')||strchr(p,'\t'))continue;
  fprintf(stderr,"P\t%d\t%s\n",e->audio_position,p);
 }
 return 0;
}
static void u16(uint16_t x){fputc(x&255,stdout);fputc(x>>8,stdout);}
static void u32(uint32_t x){u16(x&65535);u16(x>>16);}
int main(int argc,char **argv){
 if(argc!=2||(strcmp(argv[1],"fr")&&strcmp(argv[1],"en")))return 2;
 char text[2049]={0};size_t len=fread(text,1,sizeof(text),stdin);
 if(!len||len>=sizeof(text)||memchr(text,0,len)||ferror(stdin))return 3;
 text[len]=0;
 int rate=espeak_Initialize(AUDIO_OUTPUT_SYNCHRONOUS,0,NULL,espeakINITIALIZE_PHONEME_EVENTS|espeakINITIALIZE_DONT_EXIT);
 if(rate<=0||rate>48000)return 4;
 espeak_SetSynthCallback(callback);
 /* Stable female variants in the two languages; no automatic male fallback. */
 const int fr=!strcmp(argv[1],"fr");
 const char *voice=fr?"fr+f3":"en-us+f3";
 const char *profile=fr?"jia-fr-female-v1":"jia-en-female-v1";
 if(espeak_SetVoiceByName(voice)!=EE_OK)return 5;
 if(espeak_SetParameter(espeakRATE,155,0)!=EE_OK||espeak_SetParameter(espeakPITCH,53,0)!=EE_OK||espeak_SetParameter(espeakRANGE,55,0)!=EE_OK)return 9;
 fprintf(stderr,"V\t%s\n",profile);
 if(espeak_Synth(text,len+1,0,POS_CHARACTER,0,espeakCHARS_UTF8,NULL,NULL)!=EE_OK)return 6;
 if(espeak_Synchronize()!=EE_OK||overflow||!count||count>(size_t)rate*30)return 7;
 fwrite("RIFF",1,4,stdout);u32(36+(uint32_t)count*2);fwrite("WAVEfmt ",1,8,stdout);u32(16);u16(1);u16(1);u32(rate);u32(rate*2);u16(2);u16(16);fwrite("data",1,4,stdout);u32((uint32_t)count*2);
 for(size_t i=0;i<count;i++)u16((uint16_t)pcm[i]);
 espeak_Terminate();
 return ferror(stdout)?8:0;
}
