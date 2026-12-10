import type { Partie } from "../types.ts";
import { claude } from "./claude.ts";
import { factice } from "./factice.ts";

export type Verdict = { accepte: boolean; reponse: string; contre: string | null };

export type Adversaire = {
  nom: Partie["adversaire"];
  modele: string | null;
  /** Répond au dernier message du joueur, morceau par morceau. */
  repondre(p: Partie, signal: AbortSignal): AsyncGenerator<string, void>;
  /** Dit si l'adversaire signe la phrase proposée, et sinon laquelle il signerait. */
  juger(p: Partie, phrase: string): Promise<Verdict>;
};

/** La vraie IA dès qu'une clé est posée. Sans clé, ou avec DM_ADVERSAIRE=factice, le script gratuit. */
export const ADVERSAIRE: Adversaire = process.env.ANTHROPIC_API_KEY && process.env.DM_ADVERSAIRE !== "factice" ? claude : factice;

/**
 * Crédit épuisé, panne : le script prend la suite pour que le jeu ne s'arrête pas, et la partie
 * ne comptera pas dans l'étude. Sauf en mode test, où l'on veut voir la panne.
 */
export const secourable = (p: Partie): boolean => p.adversaire === "claude" && !p.test;

/** Une partie garde son adversaire jusqu'au bout, même si le réglage change entre-temps. */
export function adversaireDe(p: Partie): Adversaire {
  return p.adversaire === "claude" ? claude : factice;
}
