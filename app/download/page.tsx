"use client";

import "./install.css";
import { useEffect, useState } from "react";
import { ArrowDownToLine, Globe } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { pendingInstall, setPendingInstall } from "../../src/pwa";

const installCopy = {
  fr:["Installer Jobly","Télécharger pour Android","Édition Public signée","Installer l’application Web","Dans le menu du navigateur, choisissez « Installer l’application » ou « Ajouter à l’écran d’accueil ». Sur iPhone, ouvrez Partager puis « Sur l’écran d’accueil ».","Jobly est installé.","Ouvrir Jobly","Voir la version sur GitHub"],
  en:["Install Jobly","Download for Android","Signed Public edition","Install the web app","In the browser menu, choose Install app or Add to Home Screen. On iPhone, tap Share, then Add to Home Screen.","Jobly is installed.","Open Jobly","View release on GitHub"],
  ar:["تثبيت Jobly","تنزيل لأندرويد","النسخة العامة الموقّعة","تثبيت تطبيق الويب","اختر تثبيت التطبيق أو الإضافة إلى الشاشة الرئيسية من قائمة المتصفح. على iPhone اضغط على مشاركة ثم إضافة إلى الشاشة الرئيسية.","تم تثبيت Jobly.","فتح Jobly","عرض الإصدار على GitHub"],
  es:["Instalar Jobly","Descargar para Android","Edición pública firmada","Instalar la aplicación web","Elige Instalar aplicación o Añadir a la pantalla de inicio en el menú del navegador. En iPhone, pulsa Compartir y Añadir a la pantalla de inicio.","Jobly está instalado.","Abrir Jobly","Ver versión en GitHub"],
  pt:["Instalar Jobly","Transferir para Android","Edição pública assinada","Instalar a aplicação Web","No menu do navegador, escolhe Instalar aplicação ou Adicionar ao ecrã principal. No iPhone, toca em Partilhar e em Adicionar ao ecrã principal.","Jobly está instalado.","Abrir Jobly","Ver versão no GitHub"],
  sw:["Sakinisha Jobly","Pakua kwa Android","Toleo la umma lililotiwa saini","Sakinisha programu ya wavuti","Chagua Sakinisha programu au Ongeza kwenye skrini ya kwanza kwenye menyu ya kivinjari. Kwenye iPhone, gusa Shiriki kisha Ongeza kwenye skrini ya kwanza.","Jobly imesakinishwa.","Fungua Jobly","Angalia toleo kwenye GitHub"]
} as const;

export default function DownloadPage() {
  const { displayLanguage: lang }=useI18n();
  const c=installCopy[lang];
  const [canInstall,setCanInstall]=useState(false);
  const [installed,setInstalled]=useState(false);
  useEffect(()=>{
    const refresh=()=>setCanInstall(Boolean(pendingInstall()));
    const done=()=>setInstalled(true);
    if (matchMedia("(display-mode: standalone)").matches ||
        (navigator as Navigator & {standalone?:boolean}).standalone) done();
    refresh();
    window.addEventListener("jobly:install-change",refresh);
    window.addEventListener("appinstalled",done);
    return ()=>{
      window.removeEventListener("jobly:install-change",refresh);
      window.removeEventListener("appinstalled",done);
    };
  },[]);
  async function install(){
    const event=pendingInstall();
    if (!event) return;
    setPendingInstall(null);
    try { await event.prompt(); await event.userChoice; }
    catch { setCanInstall(false); }
  }
  return <main lang={lang} dir={lang==="ar"?"rtl":"ltr"} className="jobly-install">
    <div className="jobly-install-photo" aria-hidden="true" />
    <section>
      <a href="/"><img src="/jobly-logo-official-transparent.png" alt="Jobly" width="164" height="54"/></a>
      <h1>{c[0]}</h1>
      <a className="jobly-apk" href="https://github.com/kenzimayaka-glitch/Jobly/releases/download/jobly-android-v0.1.8-9/Jobly-0.1.8-9-Public.apk"><ArrowDownToLine aria-hidden size={22}/>{c[1]}</a>
      <p>{c[2]} · 0.1.8 (9) · ≈ 19 Mo</p>
      <a href="https://github.com/kenzimayaka-glitch/Jobly/releases/tag/jobly-android-v0.1.8-9">{c[7]}</a>
      <hr/>
      <h2><Globe aria-hidden size={22}/>{c[3]}</h2>
      <div role="status">{installed ? c[5] : canInstall ? <button type="button" onClick={install}>{c[3]}</button> : c[4]}</div>
      <a href="/">{c[6]}</a>
    </section>
  </main>;
}
