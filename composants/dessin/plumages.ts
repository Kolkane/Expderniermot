import type { Nom } from "../../lib/types.ts";
import type { Humeur, Plumage } from "./Oiseau.tsx";

/** L'adversaire : toujours le même pour tout le monde. */
export const JACQUOT: Plumage = {
  corps: "#ef4f3c",
  ventre: "#ffb33e",
  aile: "#2f9fd0",
  queue: ["#2f9fd0", "#3fae6a", "#ffb33e"],
  bec: "#f7e6c4",
  pattes: "#5a5f66",
  huppe: "toupet",
  couleurHuppe: "#ef4f3c",
  formeBec: "crochu",
  accessoires: ["visage", "noeud"],
};

/** Les six plumages au choix du joueur. Purement décoratif. */
export const PLUMAGES = {
  zazou: { bulle: "#ffe59a", nom: "Zazou", corps: "#ffd24a", ventre: "#fff1bd", aile: "#f79a2e", queue: ["#f79a2e", "#ffd24a", "#e9772b"], bec: "#f4623a", huppe: "iroquois", couleurHuppe: "#e9772b", formeBec: "court" },
  bleuette: { bulle: "#d3ecfb", nom: "Bleuette", corps: "#4aa8dc", ventre: "#fdf3d6", aile: "#2b7fb8", queue: ["#2b7fb8", "#4aa8dc", "#20303f"], bec: "#ffb33e", huppe: "calotte", couleurHuppe: "#2b6ca3", formeBec: "court" },
  framboise: { bulle: "#ffd6df", nom: "Framboise", corps: "#f78fa7", ventre: "#ffd6dc", aile: "#e2607f", queue: ["#e2607f", "#f78fa7", "#c9466a"], bec: "#ffc83d", huppe: "boucle", couleurHuppe: "#c9466a", formeBec: "court" },
  basilic: { bulle: "#d8f2c8", nom: "Basilic", corps: "#58b378", ventre: "#d8efc0", aile: "#2f8657", queue: ["#2f8657", "#58b378", "#ffc83d"], bec: "#f79a2e", huppe: "toupet", couleurHuppe: "#2f8657", formeBec: "court" },
  reglisse: { bulle: "#e4e8ec", nom: "Réglisse", corps: "#3c4a5a", ventre: "#f4ecdc", aile: "#20303f", queue: ["#20303f", "#3c4a5a", "#55677a"], bec: "#ffb33e", huppe: "aigrette", couleurHuppe: "#20303f", formeBec: "court" },
  noisette: { bulle: "#f8e0b8", nom: "Noisette", corps: "#b9794a", ventre: "#f6dcae", aile: "#8a5230", queue: ["#8a5230", "#b9794a", "#6d3f26"], bec: "#ffc83d", huppe: "chauve", formeBec: "court" },
} satisfies Record<string, Plumage & { nom: string; bulle: string }>;

export type ClePlumage = keyof typeof PLUMAGES;

export type Portrait = {
  nom: string;
  article: "un" | "une";
  texte: string;
  fond: string;
  humeur: Humeur;
  plumage: Plumage;
};

/** Les neuf oiseaux qu'on peut devenir. */
export const PORTRAITS: Record<Nom, Portrait> = {
  aigle: {
    nom: "Aigle",
    article: "un",
    texte: "Pas un mot, juste un bouchon. Jacquot cherche encore ce qu'il a bien pu dire.",
    fond: "#ffc83d",
    humeur: "fache",
    plumage: { corps: "#6d4a32", tete: "#fff6e3", ventre: "#8a6142", aile: "#4e3322", queue: ["#fff6e3", "#4e3322", "#6d4a32"], bec: "#ffb33e", huppe: "chauve", formeBec: "aigle" },
  },
  faucon: {
    nom: "Faucon",
    article: "un",
    texte: "La discussion, c'est bien. Gagner en moins d'une minute, c'est plus court.",
    fond: "#f79a5a",
    humeur: "fache",
    plumage: { corps: "#5f7f96", ventre: "#f4ecdc", aile: "#44617a", queue: ["#44617a", "#5f7f96", "#f4ecdc"], bec: "#ffc83d", huppe: "chauve", formeBec: "aigle", accessoires: ["lunettes"] },
  },
  pivert: {
    nom: "Pivert",
    article: "un",
    texte: "Tu as tapé, tapé, tapé sur le même tronc. À la fin, c'est le tronc qui a lâché.",
    fond: "#ffd95e",
    humeur: "neutre",
    plumage: { corps: "#4f9a5b", ventre: "#d8efc0", aile: "#2f6f45", queue: ["#2f6f45", "#4f9a5b", "#20303f"], bec: "#5a5f66", huppe: "iroquois", couleurHuppe: "#ef4f3c", formeBec: "long" },
  },
  coucou: {
    nom: "Coucou",
    article: "un",
    texte: "Vous faisiez votre nid à deux. Tu as attendu qu'il soit presque fini pour jeter l'autre dehors.",
    fond: "#f9a3b4",
    humeur: "content",
    plumage: { corps: "#8a9bb0", ventre: "#f4ecdc", aile: "#66788f", queue: ["#66788f", "#8a9bb0", "#f4ecdc"], bec: "#ffb33e", huppe: "toupet", couleurHuppe: "#66788f", formeBec: "court", accessoires: ["nid"] },
  },
  colombe: {
    nom: "Colombe",
    article: "une",
    texte: "Une phrase, deux signatures, pas une plume perdue. L'ONU cherche à te joindre.",
    fond: "#5fb8e6",
    humeur: "content",
    plumage: { corps: "#ffffff", ventre: "#fff6e3", aile: "#dfe9ef", queue: ["#dfe9ef", "#ffffff", "#dfe9ef"], bec: "#ffb33e", huppe: "chauve", formeBec: "court", accessoires: ["rameau"] },
  },
  rougegorge: {
    nom: "Rouge-gorge",
    article: "un",
    texte: "Le doigt sur la détente, et puis non. Jacquot a eu très peur, mais il ne t'en veut pas.",
    fond: "#8fd3a4",
    humeur: "neutre",
    plumage: { corps: "#9a6b4a", ventre: "#f4ecdc", aile: "#7a4f33", queue: ["#7a4f33", "#9a6b4a", "#5f3d27"], bec: "#ffc83d", huppe: "chauve", formeBec: "court", accessoires: ["plastron", "coeur"] },
  },
  perroquet: {
    nom: "Perroquet",
    article: "un",
    texte: "Tu as signé la phrase de Jacquot, mot pour mot. Il paraît que ça déteint.",
    fond: "#ff9d80",
    humeur: "parle",
    plumage: { corps: "#58b378", ventre: "#ffd24a", aile: "#2f9fd0", queue: ["#2f9fd0", "#ffd24a", "#ef4f3c"], bec: "#f7e6c4", pattes: "#5a5f66", huppe: "toupet", couleurHuppe: "#ffd24a", formeBec: "crochu", accessoires: ["visage"] },
  },
  pigeon: {
    nom: "Pigeon voyageur",
    article: "un",
    texte: "Deux manches, des détours, du vent de face. Mais le message est arrivé.",
    fond: "#ffb86b",
    humeur: "neutre",
    plumage: { corps: "#a9b4c2", tete: "#7f8fa3", ventre: "#dfe5ea", aile: "#7f8fa3", queue: ["#55677a", "#7f8fa3", "#a9b4c2"], bec: "#f7e6c4", pattes: "#f4623a", huppe: "chauve", formeBec: "court", accessoires: ["lettre"] },
  },
  coq: {
    nom: "Coq",
    article: "un",
    texte: "Personne n'a tiré, personne n'a cédé. Chacun est resté sur ses ergots, et plutôt fier.",
    fond: "#8fdbf5",
    humeur: "fache",
    plumage: { corps: "#fff6e3", ventre: "#ffe0a8", aile: "#e0792b", queue: ["#2f8657", "#2b6ca3", "#20303f"], bec: "#ffb33e", huppe: "crete", couleurHuppe: "#ef4f3c", formeBec: "court", accessoires: ["barbillon"] },
  },
};

export const NOMS = Object.keys(PORTRAITS) as Nom[];

/** « un pivert », « une colombe » : pour le glisser dans une phrase. */
export const unOiseau = (nom: Nom) => `${PORTRAITS[nom].article} ${PORTRAITS[nom].nom.toLowerCase()}`;
