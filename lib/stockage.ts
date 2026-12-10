// Où vivent les parties :
//   - dans une base Redis (Upstash, posée par Vercel) si ses deux variables existent : c'est le mode de l'étude ;
//   - sinon, en local, un fichier JSON par partie dans donnees/parties/ (hors git) ;
//   - sinon, sur Vercel, un dossier provisoire : le jeu marche, mais rien n'est gardé.
import { mkdir, readFile, readdir, rename, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { avancer, oublierTexte, Refus } from "./regles.ts";
import type { Partie, PartieRetiree } from "./types.ts";

type Fiche = Partie | PartieRetiree;

const ADRESSE = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
const JETON = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
const BASE = Boolean(ADRESSE && JETON);

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export function idValide(id: string | undefined): id is string {
  return id !== undefined && UUID.test(id);
}

// ---------- La base ----------

const INDEX = "dm:parties";
const cle = (id: string) => `dm:partie:${id}`;

async function commande<T>(...mots: (string | number)[]): Promise<T> {
  const r = await fetch(ADRESSE!, {
    method: "POST",
    headers: { Authorization: `Bearer ${JETON}` },
    body: JSON.stringify(mots),
    cache: "no-store",
  });
  const corps = (await r.json()) as { result: T; error?: string };
  if (!r.ok || corps.error) throw new Error(`Base de données : ${corps.error ?? r.status}`);
  return corps.result;
}

const RENDRE = "if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('del', KEYS[1]) end return 0";

/** Deux serveurs peuvent servir le même joueur : un seul à la fois touche à sa partie. */
async function sousVerrou<T>(id: string, faire: () => Promise<T>): Promise<T> {
  if (!BASE) return faire();
  const verrou = `dm:verrou:${id}`;
  const jeton = crypto.randomUUID();
  for (let essai = 0; !(await commande("SET", verrou, jeton, "NX", "PX", 5000)); essai++) {
    if (essai > 80) throw new Error("Base de données : partie verrouillée");
    await new Promise((fini) => setTimeout(fini, 100));
  }
  try {
    return await faire();
  } finally {
    await commande("EVAL", RENDRE, 1, verrou, jeton);
  }
}

// ---------- Les fichiers ----------

const DOSSIER = process.env.VERCEL
  ? path.join(tmpdir(), "dernier-mot")
  : path.resolve(/* turbopackIgnore: true */ process.env.DM_DONNEES ?? "donnees/parties");

const chemin = (id: string) => path.join(DOSSIER, `${id}.json`);

/** Un fichier absent n'est pas une panne. */
async function siPresent<T>(lecture: Promise<T>, sinon: T): Promise<T> {
  try {
    return await lecture;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return sinon;
    throw e;
  }
}

// ---------- Lire et écrire ----------

async function lire(id: string): Promise<Fiche | null> {
  const texte = BASE ? await commande<string | null>("GET", cle(id)) : await siPresent<string | null>(readFile(chemin(id), "utf8"), null);
  return texte === null ? null : JSON.parse(texte);
}

async function ecrire(p: Fiche) {
  if (BASE) {
    await commande("SET", cle(p.id), JSON.stringify(p));
    return;
  }
  await mkdir(DOSSIER, { recursive: true });
  const provisoire = `${chemin(p.id)}.tmp`;
  await writeFile(provisoire, JSON.stringify(p, null, 1), "utf8");
  await rename(provisoire, chemin(p.id));
}

export async function toutes(): Promise<Fiche[]> {
  if (!BASE) {
    const noms = await siPresent(readdir(DOSSIER), []);
    return Promise.all(noms.filter((n) => n.endsWith(".json")).map(async (n) => JSON.parse(await readFile(path.join(DOSSIER, n), "utf8"))));
  }
  const ids = await commande<string[]>("SMEMBERS", INDEX);
  const fiches: Fiche[] = [];
  for (let i = 0; i < ids.length; i += 100) {
    const lot = await commande<(string | null)[]>("MGET", ...ids.slice(i, i + 100).map(cle));
    for (const texte of lot) if (texte !== null) fiches.push(JSON.parse(texte));
  }
  return fiches;
}

/** Prend une place dans le plafond du jour. Faux s'il est atteint. */
export async function prendrePlace(plafond: number): Promise<boolean> {
  if (!BASE) {
    const depuis = Date.now() - 24 * 3600 * 1000;
    return (await toutes()).filter((p) => "creeLe" in p && p.creeLe > depuis).length < plafond;
  }
  const compteur = `dm:jour:${new Date().toISOString().slice(0, 10)}`;
  const rang = await commande<number>("INCR", compteur);
  if (rang === 1) await commande("EXPIRE", compteur, 2 * 24 * 3600);
  return rang <= plafond;
}

// Une seule opération à la fois par partie. Sur globalThis, car Next peut charger ce
// module une fois par route.
const partage = globalThis as typeof globalThis & { dmFiles?: Map<string, Promise<unknown>> };
const files = (partage.dmFiles ??= new Map());

function aTourDeRole<T>(id: string, faire: () => Promise<T>): Promise<T> {
  const suite = (files.get(id) ?? Promise.resolve()).then(faire, faire);
  const fin = suite.catch(() => {});
  files.set(id, fin);
  fin.then(() => files.get(id) === fin && files.delete(id));
  return suite;
}

export function creer(p: Partie) {
  return aTourDeRole(p.id, async () => {
    await ecrire(p);
    if (BASE) await commande("SADD", INDEX, p.id);
  });
}

/** Lit une partie, la met à l'heure, applique `faire`, puis l'enregistre. */
export function avecPartie<T>(id: string, faire: (p: Partie, maintenant: number) => T): Promise<T> {
  return aTourDeRole(id, () =>
    sousVerrou(id, async () => {
      const p = await lire(id);
      if (!p || "retiree" in p) throw new Refus("absente", "Cette partie n'existe plus.");
      const maintenant = Date.now();
      avancer(p, maintenant);
      const resultat = faire(p, maintenant);
      oublierTexte(p);
      await ecrire(p);
      return resultat;
    }),
  );
}

export async function etat(id: string): Promise<"absente" | "retiree" | "presente"> {
  return aTourDeRole(id, async () => {
    const p = await lire(id);
    if (!p) return "absente";
    return "retiree" in p ? "retiree" : "presente";
  });
}

/** Efface tout. Ne reste que l'identifiant, pour que la personne ne rejoue pas. */
export function retirer(id: string) {
  return aTourDeRole(id, () => sousVerrou(id, () => ecrire({ id, retiree: true })));
}
