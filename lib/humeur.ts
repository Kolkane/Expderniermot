// Jacquot commence chaque réponse par son humeur entre crochets : « [fache] Ah non ! ».
// L'écran en fait une tête, et n'affiche que la suite.
import type { HumeurJacquot } from "./types.ts";

export const HUMEURS: HumeurJacquot[] = ["neutre", "content", "fache", "surpris", "triste"];

export function lireHumeur(brut: string): { humeur: HumeurJacquot; texte: string } {
  const debut = brut.trimStart();
  const marque = /^\[([^\]]{1,20})\]\s*/.exec(debut);
  if (marque) {
    const nom = marque[1].toLowerCase().normalize("NFD").replace(/[^a-z]/g, "") as HumeurJacquot;
    return { humeur: HUMEURS.includes(nom) ? nom : "neutre", texte: debut.slice(marque[0].length) };
  }
  // Le crochet n'est pas encore refermé : on attend la suite.
  if (debut.startsWith("[") && debut.length < 22) return { humeur: "neutre", texte: "" };
  return { humeur: "neutre", texte: debut };
}
