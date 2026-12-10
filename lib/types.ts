export type Camp = "pour" | "contre";
export type Etape = "camp" | "pret" | "debat" | "accord" | "impasse" | "fin";
export type Phase = "ferme" | "nuance" | "ouverture";
export type TrancheAge = "18-24" | "25-34" | "35-49" | "50-64" | "65+";
export type TypeIssue = "tir" | "accord" | "desaccord";

/** L'oiseau que le joueur découvre à la fin, d'après sa façon de jouer. */
export type Nom = "aigle" | "faucon" | "pivert" | "coucou" | "colombe" | "rougegorge" | "perroquet" | "pigeon" | "coq";

/** La tête que fait Jacquot. */
export type HumeurJacquot = "neutre" | "content" | "fache" | "surpris" | "triste";

export type Message = {
  de: "joueur" | "adversaire";
  texte: string;
  longueur: number;
  le: number;
  manche: number;
  /** Consigne de jeu donnée à l'adversaire au moment du message du joueur. */
  phase?: Phase;
  voix?: boolean;
  /** Le joueur a visé Jacquot, puis s'est ravisé, juste avant d'écrire. */
  vise?: boolean;
  humeur?: HumeurJacquot;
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
  /** amorce : TIRER relâché trop tôt. accord : S'ENTENDRE avant la fin du temps. retour : retour au débat. */
  type: "amorce" | "accord" | "retour";
  le: number;
  etape: Etape;
  manche: number;
  /** Durée d'appui sur TIRER avant relâchement, en millisecondes (amorce seulement). */
  duree?: number;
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
  /** Accord signé sur la phrase de l'adversaire. */
  sienne?: boolean;
};

export type Partie = {
  id: string;
  /** Monte d'un cran à chaque enregistrement. */
  rang: number;
  creeLe: number;
  garderTexte: boolean;
  /** Nom de l'oiseau du joueur : Jacquot l'appelle comme ça. */
  nom: string | null;
  /** Partie d'essai, à écarter de l'étude. */
  test: boolean;
  /** Place du curseur : 0 = gauche, 10 = droite, au dixième près. null = ne se situe pas. */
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
  /** L'IA est tombée en cours de route et le script a pris la suite : partie à écarter de l'étude. */
  secours?: boolean;
  modele: string | null;
};

/** Ce qui reste d'une partie quand le participant efface ses réponses. */
export type PartieRetiree = { id: string; retiree: true };

/** Ce que le navigateur reçoit. Rien ici ne doit trahir l'objet de l'étude avant la fin. */
export type Vue = {
  etape: Etape;
  manche: number;
  peutReprendre: boolean;
  /** Le joueur cherche un accord en avance : il peut encore revenir au débat. */
  peutRevenir: boolean;
  enonce: string;
  camp: Camp | null;
  tempsRestant: number | null;
  dureeDebat: number;
  messages: Pick<Message, "de" | "texte" | "manche" | "humeur">[];
  propositions: Pick<Proposition, "phrase" | "accepte" | "reponse" | "contre">[];
  propositionsRestantes: number;
  bilan: Bilan | null;
};

export type Bilan = {
  type: TypeIssue;
  oiseau: Nom;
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
  dureeDebat: number;
};
