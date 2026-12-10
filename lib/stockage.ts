// Les parties, quel que soit l'endroit où elles vivent.
import path from "node:path";
import { cacheDeVercel, fichiers, redis, type Coffre } from "./coffres.ts";
import { avancer, oublierTexte, Refus } from "./regles.ts";
import type { Partie } from "./types.ts";

function choisirCoffre(): Coffre {
  const adresse = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
  const jeton = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
  if (adresse && jeton) return redis(adresse, jeton);
  if (process.env.VERCEL) return cacheDeVercel();
  return fichiers(path.resolve(/* turbopackIgnore: true */ process.env.DM_DONNEES ?? "donnees/parties"));
}

const coffre = choisirCoffre();

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export function idValide(id: string | undefined): id is string {
  return id !== undefined && UUID.test(id);
}

export const toutes = () => coffre.toutes();

/** Prend une place dans le plafond du jour. Faux s'il est atteint. */
export async function prendrePlace(plafond: number): Promise<boolean> {
  return (await coffre.compter()) <= plafond;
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

const seul = <T>(id: string, faire: () => Promise<T>): Promise<T> => aTourDeRole(id, () => coffre.sousVerrou(id, faire));

export function creer(p: Partie) {
  return aTourDeRole(p.id, () => coffre.ecrire(p));
}

/** Lit une partie, la met à l'heure, applique `faire`, puis l'enregistre. */
export function avecPartie<T>(id: string, rangMin: number, faire: (p: Partie, maintenant: number) => T): Promise<T> {
  return seul(id, async () => {
    const p = await coffre.lire(id, rangMin);
    if (!p || "retiree" in p) throw new Refus("absente", "Cette partie n'existe plus.");
    p.rang += 1;
    const maintenant = Date.now();
    avancer(p, maintenant);
    const resultat = faire(p, maintenant);
    oublierTexte(p);
    await coffre.ecrire(p);
    return resultat;
  });
}

export async function etat(id: string): Promise<"absente" | "retiree" | "presente"> {
  return aTourDeRole(id, async () => {
    const p = await coffre.lire(id, 0);
    if (!p) return "absente";
    return "retiree" in p ? "retiree" : "presente";
  });
}

/** Efface tout. Ne reste que l'identifiant, pour que la personne ne rejoue pas. */
export function retirer(id: string) {
  return seul(id, () => coffre.ecrire({ id, retiree: true }));
}
