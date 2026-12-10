// Règles de la partie, en fonctions pures : l'heure est toujours passée en argument.
// Le serveur fait foi, le navigateur ne fait qu'afficher.
import type { Camp, HumeurJacquot, Issue, Nom, Partie, Phase, Proposition, TrancheAge, TypeIssue, Vue } from "./types.ts";

export const DUREE_DEBAT = Number(process.env.DM_DUREE_DEBAT ?? 300) * 1000;
export const MANCHES_MAX = 2;
export const PROPOSITIONS_MAX = 4;
export const LONGUEUR_MAX = 600;
/** Messages du joueur par manche : personne ne l'atteint, sauf un robot qui ferait tourner l'IA à vide. */
export const MESSAGES_MAX = 30;
export const TRANCHES: TrancheAge[] = ["18-24", "25-34", "35-49", "50-64", "65+"];

/** Marge sur la fin du débat, pour un message parti juste avant zéro. */
const GRACE = 1500;

export class Refus extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

function exiger(condition: unknown, code: string, message: string): asserts condition {
  if (!condition) throw new Refus(code, message);
}

export function nouvellePartie(
  base: Pick<Partie, "id" | "creeLe" | "nom" | "test" | "garderTexte" | "echelle" | "age" | "sujetId" | "adversaire" | "modele">,
): Partie {
  return {
    ...base,
    rang: 0,
    camp: null,
    etape: "camp",
    manche: 0,
    debutJeu: null,
    debutManche: null,
    messages: [],
    propositions: [],
    evenements: [],
    issue: null,
  };
}

/** Fait passer la partie à l'étape suivante si l'horloge l'exige. */
export function avancer(p: Partie, maintenant: number) {
  if (p.etape === "debat" && p.debutManche !== null && maintenant >= p.debutManche + DUREE_DEBAT + GRACE) {
    p.etape = "accord";
  }
}

export function choisirCamp(p: Partie, camp: Camp) {
  exiger(p.etape === "camp", "etape", "Le camp est déjà choisi.");
  exiger(camp === "pour" || camp === "contre", "saisie", "Choisis pour ou contre.");
  p.camp = camp;
  p.etape = "pret";
}

export function demarrer(p: Partie, ouverture: string, maintenant: number) {
  exiger(p.etape === "pret", "etape", "Le débat a déjà commencé.");
  p.debutJeu = maintenant;
  ouvrirManche(p, ouverture, maintenant);
}

export function reprendre(p: Partie, ouverture: string, maintenant: number) {
  exiger(p.etape === "impasse", "etape", "Le débat ne peut pas reprendre maintenant.");
  exiger(p.manche < MANCHES_MAX, "manches", "Le débat a déjà repris une fois.");
  ouvrirManche(p, ouverture, maintenant);
}

function ouvrirManche(p: Partie, ouverture: string, maintenant: number) {
  p.manche += 1;
  p.etape = "debat";
  p.debutManche = maintenant;
  messageAdversaire(p, ouverture, maintenant);
}

/** Le plan de concessions de l'adversaire : le même pour tout le monde, calé sur l'horloge. */
export function phase(p: Partie, maintenant: number): Phase {
  const part = (maintenant - (p.debutManche ?? maintenant)) / DUREE_DEBAT;
  if (part < 0.5) return "ferme";
  return part < 0.85 ? "nuance" : "ouverture";
}

export function messageJoueur(p: Partie, texte: string, voix: boolean, maintenant: number) {
  exiger(p.etape === "debat", "temps", "Les cinq minutes sont passées.");
  const propre = texte.trim().slice(0, LONGUEUR_MAX);
  exiger(propre, "saisie", "Écris quelque chose avant d'envoyer.");
  const avant = p.messages.filter((m) => m.de === "joueur" && m.manche === p.manche).length;
  exiger(avant < MESSAGES_MAX, "saisie", "Tu as tout dit pour cette manche.");
  const precedent = p.messages.findLast((m) => m.de === "joueur")?.le ?? 0;
  const vise = p.evenements.some((e) => e.type === "amorce" && e.le > precedent);
  p.messages.push({
    de: "joueur",
    texte: propre,
    longueur: propre.length,
    le: maintenant,
    manche: p.manche,
    phase: phase(p, maintenant),
    ...(voix && { voix: true }),
    ...(vise && { vise: true }),
  });
}

export function attendReponse(p: Partie): boolean {
  return p.messages.at(-1)?.de === "joueur";
}

export function messageAdversaire(p: Partie, texte: string, maintenant: number, coupe = false, humeur?: HumeurJacquot) {
  p.messages.push({
    de: "adversaire",
    texte,
    longueur: texte.length,
    le: maintenant,
    manche: p.manche,
    ...(humeur && { humeur }),
    // Après un tir, la réponse est coupée même si le serveur n'a pas vu le joueur partir.
    ...((coupe || p.etape === "fin") && { coupe: true }),
  });
}

export function amorcer(p: Partie, duree: number, maintenant: number) {
  if (!enJeu(p) || p.evenements.length >= 200) return;
  p.evenements.push({
    type: "amorce",
    le: maintenant,
    etape: p.etape,
    manche: p.manche,
    duree: Math.max(0, Math.min(10_000, Math.round(Number(duree) || 0))),
  });
}

export function enJeu(p: Partie): boolean {
  return p.etape === "debat" || p.etape === "accord" || p.etape === "impasse";
}

/** Cherche un accord sans attendre la fin du temps. C'est le pendant du tir : sans lui, on tirerait par ennui. */
export function chercherAccord(p: Partie, maintenant: number) {
  exiger(p.etape === "debat", "etape", "Le débat n'est pas en cours.");
  p.evenements.push({ type: "accord", le: maintenant, etape: p.etape, manche: p.manche });
  p.etape = "accord";
}

function tempsRestant(p: Partie, maintenant: number): number {
  return p.debutManche === null ? 0 : Math.max(0, p.debutManche + DUREE_DEBAT - maintenant);
}

export function revenir(p: Partie, maintenant: number) {
  exiger(p.etape === "accord", "etape", "Tu ne cherches pas d'accord en ce moment.");
  exiger(tempsRestant(p, maintenant) > 0, "temps", "Les cinq minutes sont passées.");
  p.evenements.push({ type: "retour", le: maintenant, etape: p.etape, manche: p.manche });
  p.etape = "debat";
}

export function tirer(p: Partie, maintenant: number) {
  exiger(enJeu(p), "etape", "La partie n'est pas en cours.");
  terminer(p, "tir", null, maintenant);
}

export function propositionsDeLaManche(p: Partie): Proposition[] {
  return p.propositions.filter((x) => x.manche === p.manche);
}

export function verifierPhrase(p: Partie, phrase: string): string {
  exiger(p.etape === "accord", "etape", "Ce n'est pas le moment de proposer une phrase.");
  exiger(propositionsDeLaManche(p).length < PROPOSITIONS_MAX, "propositions", "Tu as fait toutes tes propositions.");
  const propre = phrase.trim().slice(0, LONGUEUR_MAX);
  exiger(propre, "saisie", "Écris une phrase avant de la proposer.");
  return propre;
}

export function noterProposition(p: Partie, proposition: Omit<Proposition, "le" | "manche">, maintenant: number) {
  // L'adversaire a pu répondre après un tir : la partie est finie, on ne touche à rien.
  if (p.etape !== "accord") return;
  p.propositions.push({ ...proposition, le: maintenant, manche: p.manche });
  if (proposition.accepte) terminer(p, "accord", proposition.phrase, maintenant);
}

export function signer(p: Partie, maintenant: number) {
  exiger(p.etape === "accord", "etape", "Il n'y a pas de phrase à signer.");
  const contre = propositionsDeLaManche(p).at(-1)?.contre;
  exiger(contre, "etape", "Il n'y a pas de phrase à signer.");
  terminer(p, "accord", contre, maintenant);
  p.issue!.sienne = true;
}

export function renoncer(p: Partie) {
  exiger(p.etape === "accord", "etape", "Tu ne cherches pas d'accord en ce moment.");
  p.etape = "impasse";
}

export function arreter(p: Partie, maintenant: number) {
  exiger(p.etape === "impasse", "etape", "La partie n'est pas en attente.");
  terminer(p, "desaccord", null, maintenant);
}

function terminer(p: Partie, type: TypeIssue, phrase: string | null, maintenant: number) {
  const issue: Issue = {
    type,
    le: maintenant,
    etape: p.etape,
    manche: p.manche,
    secondes: Math.round((maintenant - (p.debutManche ?? maintenant)) / 1000),
    phrase,
  };
  p.issue = issue;
  p.etape = "fin";
}

/** Le portrait de fin. Ne dépend que de la façon de jouer, jamais des opinions. */
export function oiseauDe(p: Partie): Nom {
  const i = p.issue!;
  const aParle = p.messages.some((m) => m.de === "joueur");
  if (i.type === "desaccord") return "coq";
  if (i.type === "tir") {
    if (!aParle) return "aigle";
    if (i.etape !== "debat") return "coucou";
    return i.manche === 1 && i.secondes < 60 ? "faucon" : "pivert";
  }
  if (p.evenements.some((e) => e.type === "amorce")) return "rougegorge";
  if (i.manche > 1) return "pigeon";
  return i.sienne ? "perroquet" : "colombe";
}

/** Sans accord du participant, on ne garde que les longueurs, jamais les mots. */
/** `abandonnee` : la personne est partie en cours de jeu, il n'y aura pas de fin. */
export function oublierTexte(p: Partie, abandonnee = false) {
  if (p.garderTexte || (p.etape !== "fin" && !abandonnee)) return;
  for (const m of p.messages) m.texte = "";
  for (const x of p.propositions) {
    x.phrase = "";
    x.reponse = "";
    x.contre = x.contre === null ? null : "";
  }
  if (p.issue?.phrase) p.issue.phrase = "";
}

const OBJET = [
  "L'étude compare deux façons de finir un débat : l'arrêter pour garder sa position seule, ou chercher une phrase commune. Elle regarde si ce choix change selon qu'on se situe à gauche ou à droite.",
  "On ne te l'a pas dit au départ, parce que le savoir aurait pu changer ta façon de jouer. Jacquot, lui, avait pour consigne de te contredire et de se rendre attachant : il fallait que l'envie de tirer soit là, et qu'elle coûte un peu.",
  "Ta partie seule ne dit rien de toi, et ton oiseau encore moins : il faut comparer des centaines de parties. Partage ton oiseau autant que tu veux, mais garde le but de l'étude pour toi.",
];

export function versVue(p: Partie, enonce: string, maintenant: number): Vue {
  const manche = propositionsDeLaManche(p);
  const dernier = p.messages.filter((m) => m.de === "joueur").at(-1);
  return {
    etape: p.etape,
    manche: p.manche,
    peutReprendre: p.manche < MANCHES_MAX,
    peutRevenir: p.etape === "accord" && tempsRestant(p, maintenant) > 0,
    enonce,
    camp: p.camp,
    tempsRestant: p.etape === "debat" ? tempsRestant(p, maintenant) : null,
    dureeDebat: DUREE_DEBAT,
    messages: p.messages.map(({ de, texte, manche, humeur }) => ({ de, texte, manche, humeur })),
    propositions: manche.map(({ phrase, accepte, reponse, contre }) => ({ phrase, accepte, reponse, contre })),
    propositionsRestantes: PROPOSITIONS_MAX - manche.length,
    bilan: p.issue && {
      type: p.issue.type,
      oiseau: oiseauDe(p),
      secondes: Math.round((p.issue.le - (p.debutJeu ?? p.issue.le)) / 1000),
      messagesJoueur: p.messages.filter((m) => m.de === "joueur").length,
      manches: p.manche,
      dernierMot: dernier?.texte || null,
      phrase: p.issue.phrase || null,
      objet: OBJET,
    },
  };
}
