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

/** Une partie garde son adversaire jusqu'au bout, même si le réglage change entre-temps. */
export function adversaireDe(p: Partie): Adversaire {
  return p.adversaire === "claude" ? claude : factice;
}
