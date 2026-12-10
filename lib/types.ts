export type Camp = "pour" | "contre";
export type Etape = "camp" | "pret" | "debat" | "accord" | "impasse" | "fin";
export type Phase = "ferme" | "nuance" | "ouverture";
export type TrancheAge = "18-24" | "25-34" | "35-49" | "50-64" | "65+";
export type TypeIssue = "tir" | "accord" | "desaccord";

export type Message = {
  de: "joueur" | "adversaire";
  texte: string;
  longueur: number;
  le: number;
  manche: number;
  /** Consigne de jeu donnée à l'adversaire au moment du message du joueur. */
  phase?: Phase;
  voix?: boolean;
  /** L'adversaire a été interrompu avant la fin de sa phrase. */
  coupe?: boolean;
};

export type Proposition = {
  phrase: string;
  accepte: boolean;
  reponse: string;
  /** Phrase que l'adversaire propose à la place, s'il refuse. */
  contre: string | null;
  le: number;
  manche: number;
};

export type Evenement = {
  type: "amorce";
  le: number;
  etape: Etape;
  manche: number;
  /** Durée d'appui sur TIRER avant relâchement, en millisecondes. */
  duree: number;
};

export type Issue = {
  type: TypeIssue;
  le: number;
  /** Étape pendant laquelle la partie s'est terminée. */
  etape: Etape;
  manche: number;
  /** Secondes écoulées depuis le début de la manche. */
  secondes: number;
  phrase: string | null;
};

export type Partie = {
  id: string;
  creeLe: number;
  garderTexte: boolean;
  /** 0 = gauche, 10 = droite, null = ne se situe pas. */
  echelle: number | null;
  age: TrancheAge;
  sujetId: string;
  camp: Camp | null;
  etape: Etape;
  manche: number;
  debutJeu: number | null;
  debutManche: number | null;
  messages: Message[];
  propositions: Proposition[];
  evenements: Evenement[];
  issue: Issue | null;
  adversaire: "factice" | "claude";
  modele: string | null;
};

/** Ce qui reste d'une partie quand le participant efface ses réponses. */
export type PartieRetiree = { id: string; retiree: true };

/** Ce que le navigateur reçoit. Rien ici ne doit trahir l'objet de l'étude avant la fin. */
export type Vue = {
  etape: Etape;
  manche: number;
  peutReprendre: boolean;
  enonce: string;
  camp: Camp | null;
  tempsRestant: number | null;
  dureeDebat: number;
  messages: { de: "joueur" | "adversaire"; texte: string; manche: number }[];
  propositions: Pick<Proposition, "phrase" | "accepte" | "reponse" | "contre">[];
  propositionsRestantes: number;
  bilan: Bilan | null;
};

export type Bilan = {
  type: TypeIssue;
  secondes: number;
  messagesJoueur: number;
  manches: number;
  dernierMot: string | null;
  phrase: string | null;
  objet: string[];
};

export type Reglages = {
  contact: string | null;
  /** Les messages partent chez un fournisseur d'IA : à dire dans le consentement. */
  fournisseur: string | null;
  rejouer: boolean;
  /** Version de démonstration : adversaire scripté, rien n'est conservé. */
  apercu: boolean;
  dureeDebat: number;
};
