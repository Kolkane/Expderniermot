// Les parties, quel que soit l'endroit où elles vivent.
import path from "node:path";
import { cacheDeVercel, fichiers, postgres, type Coffre } from "./coffres.ts";
import { avancer, oublierTexte, Refus } from "./regles.ts";
import type { Partie } from "./types.ts";

function choisirCoffre(): Coffre {
  // Sur un poste, on ne prend jamais une DATABASE_URL qui traîne : elle serait celle d'un autre projet.
  const adresse = process.env.DM_BASE ?? (process.env.VERCEL ? (process.env.DATABASE_URL ?? process.env.POSTGRES_URL) : undefined);
  if (adresse) return postgres(adresse);
  if (process.env.VERCEL) return cacheDeVercel();
  return fichiers(path.resolve(/* turbopackIgnore: true */ process.env.DM_DONNEES ?? "donnees/parties"));
}

const coffre = choisirCoffre();

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export function idValide(id: string | undefined): id is string {
  return id !== undefined && UUID.test(id);
}

export const toutes = () => coffre.toutes();

/** Combien de parties depuis vingt-quatre heures. */
export const compter = () => coffre.compter();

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
  return aTourDeRole(p.id, () => coffre.ecrire(p, null));
}

/**
 * Lit une partie, la met à l'heure, applique `faire`, puis l'enregistre. Si un autre serveur
 * a écrit entre-temps, recommence : `faire` peut donc être appelé plusieurs fois.
 */
export function avecPartie<T>(id: string, rangMin: number, faire: (p: Partie, maintenant: number) => T): Promise<T> {
  return aTourDeRole(id, async () => {
    for (let essai = 0; essai < 10; essai++) {
      const p = await coffre.lire(id, rangMin);
      if (!p || "retiree" in p) throw new Refus("absente", "Cette partie n'existe plus.");
      const avant = p.rang;
      p.rang += 1;
      const maintenant = Date.now();
      avancer(p, maintenant);
      const resultat = faire(p, maintenant);
      oublierTexte(p);
      if (await coffre.ecrire(p, avant)) return resultat;
    }
    throw new Error(`Partie ${id} : trop de serveurs y écrivent à la fois`);
  });
}

export async function etat(id: string): Promise<"absente" | "retiree" | "presente"> {
  return aTourDeRole(id, async () => {
    const p = await coffre.lire(id, 0);
    if (!p) return "absente";
    return "retiree" in p ? "retiree" : "presente";
  });
}

/** Efface le texte des parties laissées en plan par quelqu'un qui n'a pas voulu qu'on le garde. */
export async function menage(): Promise<number> {
  const parties = await coffre.abandonnees();
  for (const p of parties) {
    const avant = p.rang;
    p.rang += 1;
    oublierTexte(p, true);
    await coffre.ecrire(p, avant);
  }
  return parties.length;
}

/** Efface tout. Ne reste que l'identifiant, pour que la personne ne rejoue pas. */
export function retirer(id: string) {
  return aTourDeRole(id, () => coffre.ecrire({ id, retiree: true }, null));
}
