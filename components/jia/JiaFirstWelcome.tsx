"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, BriefcaseBusiness, FileText, Compass, UsersRound, ShieldCheck } from "lucide-react";
import type { CoreLanguage } from "@/lib/i18n/africaLanguages";
import { CANVAS, layoutFor, type LayerName } from "../JIA/rigLayout";
import { OUTFIT_HAS_LIMBS, OUTFIT_HAS_SCARF, useOutfit } from "@/lib/jia/outfit";
import { JIA_FIRST_WELCOME } from "@/lib/jia/first-welcome";

const icons = [BriefcaseBusiness, FileText, Compass, UsersRound] as const;

/** Reuses the official character's existing image layers, without the predictive
 * widget, gesture loop, clip preload, speech engine or personal-data requests. */
function OfficialPortrait() {
  const outfit = useOutfit();
  const layout = layoutFor(outfit);
  const layers: LayerName[] = [
    "torso", ...(OUTFIT_HAS_SCARF[outfit] ? ["scarf" as const] : []),
    ...(OUTFIT_HAS_LIMBS[outfit] ? ["arm_L", "hand_L", "arm_R", "hand_R"] as const : []),
    "head", "hair", "glasses", "eyebrows", "eye_L", "eye_R", "mouth"
  ];
  return <div aria-hidden="true" className="relative mx-auto w-full max-w-[290px] select-none pointer-events-none" style={{aspectRatio: CANVAS.width + "/" + CANVAS.height}}>
    {layers.map(name => {
      const layer = layout[name];
      return <img key={name} src={layer.file} alt="" decoding="async" draggable={false} className="absolute object-contain"
        style={{left: layer.left+"%", top: layer.top+"%", width: layer.width+"%", height: layer.height+"%"}} />;
    })}
  </div>;
}

export default function JiaFirstWelcome({language, onContinue, onBack}: {language: CoreLanguage; onContinue: () => void; onBack: () => void}) {
  const copy = JIA_FIRST_WELCOME[language] ?? JIA_FIRST_WELCOME.fr;
  const reduce = useReducedMotion();
  // One short entrance, no automatic navigation and no waiting for an animation.
  const entrance = (delay = 0) => ({
    initial: reduce ? false as const : {opacity: 0, y: 10},
    animate: {opacity: 1, y: 0},
    transition: {duration: reduce ? 0 : .34, delay: reduce ? 0 : delay, ease: "easeOut" as const}
  });
  return (
    <section lang={language} dir={language === "ar" ? "rtl" : "ltr"} aria-labelledby="jia-first-title"
      className="fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-[#081B33] text-white">
      <div className="relative mx-auto flex min-h-[100dvh] w-full max-w-6xl flex-col px-5 pb-[max(16px,env(safe-area-inset-bottom))] pt-[max(12px,env(safe-area-inset-top))] sm:px-8">
        <header className="relative flex flex-wrap items-center justify-between gap-2">
          <Image src="/jobly-logo-official-transparent.png" alt="JOBLY" width={400} height={120} className="h-auto w-28 sm:w-36"/>
          <button type="button" onClick={onBack} className="min-h-12 rounded-full px-4 text-sm text-white underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFD600]">{copy.back}</button>
        </header>
        <div className="my-auto grid w-full items-center gap-4 py-4 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] md:gap-10 md:py-8">
          <motion.div {...entrance()} className="relative isolate mx-auto w-full max-w-[330px] overflow-hidden rounded-[28px] border border-white/15 bg-[#173B70] px-6 pt-3">
            <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_50%_40%,#2466a5_0%,#173B70_48%,#081B33_100%)]"/>
            <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#EAF2FF]"><span aria-hidden="true" className="h-2 w-2 rounded-full bg-[#00C2FF]"/>J’IA</div>
            <OfficialPortrait/>
          </motion.div>
          <div className="min-w-0">
            <motion.div {...entrance(.04)}>
              <p className="text-xs font-bold uppercase tracking-[.16em] text-[#00C2FF]">{copy.kicker}</p>
              <h1 id="jia-first-title" className="mt-2 text-[clamp(1.7rem,4vw,3.15rem)] font-extrabold leading-tight tracking-tight">{copy.title}</h1>
              <p className="mt-3 text-base leading-relaxed text-[#EAF2FF]">{copy.subtitle}</p>
            </motion.div>
            <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {copy.features.map(([title,description],i) => {
                const Icon = icons[i];
                return <motion.div key={i} {...entrance(.08+i*.04)} className="flex min-w-0 items-start gap-3 rounded-2xl border border-white/15 bg-white/[.07] p-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#EAF2FF] text-[#081B33]"><Icon size={20} aria-hidden="true"/></span>
                  <div className="min-w-0"><h2 className="font-bold text-white">{title}</h2><p className="mt-1 text-sm leading-relaxed text-[#EAF2FF]">{description}</p></div>
                </motion.div>;
              })}
            </div>
            <p className="mt-4 flex items-start gap-2 text-sm leading-relaxed text-[#EAF2FF]"><ShieldCheck size={20} aria-hidden="true" className="shrink-0 text-[#FFD600]"/>{copy.control}</p>
          </div>
        </div>
        <footer className="sticky bottom-0 z-10 -mx-5 bg-[#081B33] px-5 pb-[max(8px,env(safe-area-inset-bottom))] pt-2 sm:-mx-8 sm:px-8">
          <button type="button" onClick={onContinue} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#FFD600] px-4 py-3 text-center font-extrabold text-[#111827] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">{copy.continue}<ArrowRight aria-hidden="true" size={19} className={language === "ar" ? "rotate-180" : ""}/></button>
          <p className="mt-2 text-center text-xs text-[#EAF2FF]">© {new Date().getFullYear()} NAXA</p>
        </footer>
      </div>
    </section>
  );
}
