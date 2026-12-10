// Stockage local : un fichier JSON par partie dans donnees/parties/ (hors git).
// Suffit pour développer et pour tester à plusieurs sur un serveur. Sur Vercel, ce n'est
// qu'un aperçu : pour l'étude, remplacer lire, ecrire et toutes par une base.
import { mkdir, readFile, readdir, rename, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { avancer, oublierTexte, Refus } from "./regles.ts";
import type { Partie, PartieRetiree } from "./types.ts";

/** Sur Vercel, il n'y a pas de disque : les parties vivent en mémoire provisoire et se perdent. */
export const APERCU = Boolean(process.env.VERCEL);

const DOSSIER = APERCU
  ? path.join(tmpdir(), "dernier-mot")
  : path.resolve(/* turbopackIgnore: true */ process.env.DM_DONNEES ?? "donnees/parties");
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export function idValide(id: string | undefined): id is string {
  return id !== undefined && UUID.test(id);
}

const chemin = (id: string) => path.join(DOSSIER, `${id}.json`);

async function lire(id: string): Promise<Partie | PartieRetiree | null> {
  try {
    return JSON.parse(await readFile(chemin(id), "utf8"));
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw e;
  }
}

async function ecrire(p: Partie | PartieRetiree) {
  await mkdir(DOSSIER, { recursive: true });
  const provisoire = `${chemin(p.id)}.tmp`;
  await writeFile(provisoire, JSON.stringify(p, null, 1), "utf8");
  await rename(provisoire, chemin(p.id));
}

export async function toutes(): Promise<(Partie | PartieRetiree)[]> {
  let noms: string[];
  try {
    noms = await readdir(DOSSIER);
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw e;
  }
  return Promise.all(
    noms.filter((n) => n.endsWith(".json")).map(async (n) => JSON.parse(await readFile(path.join(DOSSIER, n), "utf8"))),
  );
}

// Une seule écriture à la fois par partie. Sur globalThis, car Next peut charger ce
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
  return aTourDeRole(p.id, () => ecrire(p));
}

/** Lit une partie, la met à l'heure, applique `faire`, puis l'enregistre. */
export function avecPartie<T>(id: string, faire: (p: Partie, maintenant: number) => T): Promise<T> {
  return aTourDeRole(id, async () => {
    const p = await lire(id);
    if (!p || "retiree" in p) throw new Refus("absente", "Cette partie n'existe plus.");
    const maintenant = Date.now();
    avancer(p, maintenant);
    const resultat = faire(p, maintenant);
    oublierTexte(p);
    await ecrire(p);
    return resultat;
  });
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
  return aTourDeRole(id, () => ecrire({ id, retiree: true }));
}
