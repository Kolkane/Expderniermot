// Adversaire scripté : gratuit, sans réseau. Il sert à développer et à tester.
// Il suit le même plan de concessions que le vrai, mais ne comprend que des mots-clés :
// ses parties ne valent rien pour l'étude.
import { phase } from "../regles.ts";
import { autre, sujet } from "../sujets.ts";
import type { Partie } from "../types.ts";
import type { Adversaire } from "./index.ts";

const RELANCES = [
  "Je vois, mais on tourne un peu autour. Qu'est-ce qui vous ferait changer d'avis ?",
  "D'accord. Et dans votre vie à vous, qu'est-ce que ça changerait vraiment ?",
  "Je vous suis à moitié. Donnez-moi un cas précis.",
];

const COMPROMIS = /\b(mais|sauf|condition|si|sans|tout en|progressi\w*|exception\w*|reserve|limite\w*|plutot|seulement|en echange)\b/;

const sansAccent = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

const pause = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((fini) => {
    const t = setTimeout(fini, ms);
    signal?.addEventListener("abort", () => (clearTimeout(t), fini()), { once: true });
  });

function choisir(p: Partie, maintenant: number): string {
  const s = sujet(p.sujetId);
  const discours = s.discours[autre(p.camp!)];
  const dits = new Set(p.messages.map((m) => m.texte));
  const moment = phase(p, maintenant);
  if (moment === "nuance" && !dits.has(discours.concession)) return discours.concession;
  if (moment === "ouverture" && !dits.has(discours.terrain)) return discours.terrain;

  const recu = sansAccent(p.messages.at(-1)?.texte ?? "");
  const score = (cles: string[]) => cles.filter((c) => recu.includes(c)).length;
  const reste = discours.arguments.filter((a) => !dits.has(a.texte)).sort((a, b) => score(b.cles) - score(a.cles));
  return reste[0]?.texte ?? RELANCES[p.messages.length % RELANCES.length];
}

export const factice: Adversaire = {
  nom: "factice",
  modele: null,
  async *repondre(p, signal) {
    const texte = choisir(p, Date.now());
    await pause(900, signal);
    for (const mot of texte.split(/(?<= )/)) {
      if (signal.aborted) return;
      yield mot;
      await pause(55, signal);
    }
  },
  async juger(p, phrase) {
    await pause(1200);
    const mots = phrase.trim().split(/\s+/).length;
    if (mots >= 8 && COMPROMIS.test(sansAccent(phrase))) {
      return { accepte: true, reponse: "Ça, je peux le signer.", contre: null };
    }
    return {
      accepte: false,
      reponse: "Là, je ne retrouve que votre côté. Voilà ce que je pourrais signer.",
      contre: sujet(p.sujetId).compromis,
    };
  },
};
