"use client";

import { useEffect, useState } from "react";
import {legacyAppearanceAt,msToNextAppearance} from "./appearance-rotation";

/**
 * Rotation pseudo-aléatoire commune Web/Android toutes les 5 heures,
 * sans répétition immédiate. Les trois ensembles historiques ne sont pas
 * le catalogue Ultra complet. L'ancien helper horaire reste pour compatibilité.
 *
 * Chaque tenue est un jeu de calques autonome dans public/jia/outfits/<outfit>/, recalé sur
 * le même canevas partagé (1408×1472) pour que rig et clips restent à la bonne échelle.
 */
export type Outfit = "blue" | "white" | "yellow";

export const OUTFIT_LABEL: Record<Outfit, string> = {
  blue: "Veste bleue",
  white: "Veste blanche",
  yellow: "Débardeur jaune",
};

/** Seule la veste bleue porte le foulard doré. */
export const OUTFIT_HAS_SCARF: Record<Outfit, boolean> = {
  blue: true,
  white: false,
  yellow: false,
};

/**
 * Bras/mains animables séparément. Le débardeur jaune n'a, pour l'instant, aucune prise
 * montrant les deux bras dégagés du buste (voir public/jia/outfits/yellow/README.md) :
 * le rig anime donc seulement tête + buste pour cette tenue, en attendant ces assets.
 */
export const OUTFIT_HAS_LIMBS: Record<Outfit, boolean> = {
  blue: true,
  white: true,
  yellow: false,
};

/** Les 3 tenues ont désormais leurs calques ; ajuster ici si une tenue future n'est pas prête. */
export const OUTFIT_ASSETS_READY: Record<Outfit, boolean> = {
  blue: true,
  white: true,
  yellow: true,
};

/** Les 3 tenues ont désormais des clips vidéo de gestes réels (voir public/jia/outfits/<outfit>/clips/). */
export const OUTFIT_HAS_CLIPS: Record<Outfit, boolean> = {
  blue: true,
  white: true,
  yellow: true,
};

/** Calcule la tenue attendue pour une heure locale donnée (0–23), selon les créneaux ci-dessus. */
export function outfitForHour(hour: number): Outfit {
  if (hour >= 6 && hour < 16) return "blue";
  if (hour >= 16 && hour < 17) return "yellow";
  if (hour >= 17 && hour < 22) return "white";
  return "yellow"; // 22h–6h
}

/** @deprecated outfitForHour is a historical schedule, not the runtime policy. */
export function useOutfit(): Outfit {
  const [outfit, setOutfit] = useState<Outfit>("blue");
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      clearTimeout(timer);
      const now=Date.now();
      const wanted=legacyAppearanceAt(now);
      setOutfit(OUTFIT_ASSETS_READY[wanted] ? wanted : "blue");
      timer=setTimeout(tick,Math.min(60_000,msToNextAppearance(now)));
    };
    tick();
    window.addEventListener("focus",tick);
    document.addEventListener("visibilitychange",tick);
    return () => { clearTimeout(timer);window.removeEventListener("focus",tick);document.removeEventListener("visibilitychange",tick); };
  }, []);
  return outfit;
}
