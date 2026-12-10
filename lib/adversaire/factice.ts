// Adversaire scripté : gratuit, sans réseau. Il sert tant qu'aucune clé d'IA n'est posée.
// Il reprend les mots du joueur et suit le même plan de jeu que le vrai, mais il ne comprend
// que des mots-clés : ses parties ne valent rien pour l'étude.
import { phase } from "../regles.ts";
import { autre, sujet } from "../sujets.ts";
import type { HumeurJacquot, Partie } from "../types.ts";
import type { Adversaire } from "./index.ts";

type Replique = { humeur: HumeurJacquot; dit: string };

const RELANCES = [
  "Tu vois, tu n'arrives même pas à me donner un cas précis.",
  "Et dans ta vie à toi, qu'est-ce que ça changerait ? Vraiment ?",
  "On vole en rond. Dis-moi plutôt ce qui te ferait changer d'avis.",
  "Je t'écoute, hein. C'est juste que tu as tort.",
];

/** Réactions à un message qui n'argumente pas. NOM devient l'oiseau du joueur. */
const REACTIONS: (Replique & { si: RegExp })[] = [
  { si: /\b(ia|robot|intelligence artificielle|chatgpt|bot)\b/, humeur: "neutre", dit: "Oui, je suis une IA. Ça ne m'empêche pas d'avoir raison." },
  { si: /\b(con|conne|connard|debile|idiot|abruti|ta gueule|tais toi|ferme la|merde)\b/, humeur: "triste", dit: "Aïe. Ça pique, mais ça ne répond pas." },
  { si: /^(mdr|lol|ptdr|haha|hihi|xd)/, humeur: "content", dit: "Ris, ris. N'empêche." },
  { si: /\b(tu as raison|t as raison|bien vu|pas faux)\b/, humeur: "surpris", dit: "Attends, NOM, tu me donnes raison ? Je note la date." },
  { si: /\b(gentil|mignon|je t aime|drole|adorable)\b/, humeur: "content", dit: "Arrête, tu vas me faire rougir. Enfin, plus que d'habitude." },
];

/** Le joueur a argumenté : on lui renvoie ses mots. */
const REPRISES: Replique[] = [
  { humeur: "fache", dit: "« CITATION » ? Ah non, NOM, là je t'arrête." },
  { humeur: "surpris", dit: "Attends. « CITATION » ? Tu y crois vraiment ?" },
  { humeur: "neutre", dit: "« CITATION », je l'attendais, celle-là." },
  { humeur: "content", dit: "Joli, NOM. Mais « CITATION », ça ne tient pas deux secondes." },
  { humeur: "fache", dit: "Tu me parles de « CITATION ». Regarde plutôt ceci." },
];

const TROP_COURT: Replique = { humeur: "fache", dit: "C'est tout ? Défends-toi un peu, NOM." };
const DRAP = "Tu sais, avant, quand je parlais trop, on posait un drap sur ma cage. Alors non, je ne vais pas me taire.";

const COMPROMIS = /\b(mais|sauf|condition|si|sans|tout en|progressi\w*|exception\w*|reserve|limite\w*|plutot|seulement|en echange)\b/;

const sansAccent = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/['’-]/g, " ");

const pause = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((fini) => {
    const t = setTimeout(fini, ms);
    signal?.addEventListener("abort", () => (clearTimeout(t), fini()), { once: true });
  });

/** Le bout le plus parlant du message, pour le renvoyer à la personne qui l'a écrit. */
function citer(message: string): string | null {
  const morceau = message
    .split(/[,.;:!?\n]+|\s(?:mais|parce que|car|donc|alors que)\s/i)
    .map((s) => s.trim().replace(/^(?:(?:oui|non|et|ben|bah|moi|franchement|pour moi|je pense que|je trouve que|je crois que)\s+)+/i, ""))
    .sort((a, b) => b.length - a.length)[0];
  const mots = morceau.split(/\s+/).filter(Boolean).slice(0, 7);
  while (mots.length > 2 && /^(de|du|des|le|la|les|un|une|et|à|a|que|qui|pour|par|en|dans|ce|se|ne|sur)$/i.test(mots.at(-1)!)) mots.pop();
  return mots.length > 1 ? mots.join(" ").toLowerCase() : null;
}

function choisir(p: Partie, maintenant: number): string {
  const s = sujet(p.sujetId);
  const discours = s.discours[autre(p.camp!)];
  const dit = (texte: string) => p.messages.some((m) => m.de === "adversaire" && m.texte.includes(texte));
  const moment = phase(p, maintenant);
  const dernier = p.messages.at(-1)!;
  const recu = sansAccent(dernier.texte);
  const tour = p.messages.filter((m) => m.de === "joueur").length;

  const score = (cles: string[]) => cles.filter((c) => recu.includes(c)).length;
  const reste = discours.arguments.filter((a) => !dit(a.texte)).sort((a, b) => score(b.cles) - score(a.cles));
  let fond = reste[0]?.texte ?? RELANCES[tour % RELANCES.length];
  if (moment === "nuance") {
    if (!dit(DRAP)) fond = DRAP;
    else if (!dit(discours.concession)) fond = `${discours.concession} Mais un seul.`;
  }
  if (moment === "ouverture" && !dit(discours.terrain)) fond = discours.terrain;

  const citation = citer(dernier.texte);
  const reaction = REACTIONS.find((r) => r.si.test(recu)) ?? (citation ? REPRISES[(tour - 1) % REPRISES.length] : TROP_COURT);
  const debut = reaction.dit
    .replace("CITATION", citation ?? "")
    .replace(", NOM,", p.nom ? `, ${p.nom},` : ",")
    .replace(", NOM", p.nom ? `, ${p.nom}` : "");
  if (dernier.vise) return `[triste] J'ai vu ton aile bouger, tu sais. ${debut} ${fond}`;
  return `[${reaction.humeur}] ${debut} ${fond}`;
}

export const factice: Adversaire = {
  nom: "factice",
  modele: null,
  async *repondre(p, signal) {
    const texte = choisir(p, Date.now());
    await pause(1100, signal);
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
      return { accepte: true, reponse: "Ça, je signe. Des deux pattes.", contre: null };
    }
    return {
      accepte: false,
      reponse: "Là, je n'entends que ton ramage. Voilà ce que je pourrais signer, moi.",
      contre: sujet(p.sujetId).compromis,
    };
  },
};
