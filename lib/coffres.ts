// Les trois endroits où peuvent vivre les parties. stockage.ts en choisit un au démarrage.
import { getCache } from "@vercel/functions";
import { mkdir, readFile, readdir, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Partie, PartieRetiree } from "./types.ts";

export type Fiche = Partie | PartieRetiree;

export type Coffre = {
  /** `rangMin` : le navigateur sait que la partie en est au moins là. */
  lire(id: string, rangMin: number): Promise<Fiche | null>;
  ecrire(fiche: Fiche): Promise<void>;
  toutes(): Promise<Fiche[]>;
  /** Compte une partie de plus aujourd'hui, et dit combien il y en a. */
  compter(): Promise<number>;
  /** Plusieurs serveurs peuvent servir le même joueur : un seul à la fois touche à sa partie. */
  sousVerrou<T>(id: string, faire: () => Promise<T>): Promise<T>;
};

const JOUR = 24 * 3600;
const cle = (id: string) => `dm:partie:${id}`;
const compteurDuJour = () => `dm:jour:${new Date().toISOString().slice(0, 10)}`;

// ---------- La base de l'étude : Redis, par l'interface web d'Upstash ----------

const RENDRE = "if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('del', KEYS[1]) end return 0";
const INDEX = "dm:parties";

export function redis(adresse: string, jeton: string): Coffre {
  async function commande<T>(...mots: (string | number)[]): Promise<T> {
    const r = await fetch(adresse, {
      method: "POST",
      headers: { Authorization: `Bearer ${jeton}` },
      body: JSON.stringify(mots),
      cache: "no-store",
    });
    const corps = (await r.json()) as { result: T; error?: string };
    if (!r.ok || corps.error) throw new Error(`Base de données : ${corps.error ?? r.status}`);
    return corps.result;
  }

  return {
    async lire(id) {
      const texte = await commande<string | null>("GET", cle(id));
      return texte === null ? null : JSON.parse(texte);
    },
    async ecrire(fiche) {
      await commande("SET", cle(fiche.id), JSON.stringify(fiche));
      await commande("SADD", INDEX, fiche.id);
    },
    async toutes() {
      const ids = await commande<string[]>("SMEMBERS", INDEX);
      const fiches: Fiche[] = [];
      for (let i = 0; i < ids.length; i += 100) {
        const lot = await commande<(string | null)[]>("MGET", ...ids.slice(i, i + 100).map(cle));
        for (const texte of lot) if (texte !== null) fiches.push(JSON.parse(texte));
      }
      return fiches;
    },
    async compter() {
      const rang = await commande<number>("INCR", compteurDuJour());
      if (rang === 1) await commande("EXPIRE", compteurDuJour(), 2 * JOUR);
      return rang;
    },
    async sousVerrou(id, faire) {
      const verrou = `dm:verrou:${id}`;
      const moi = crypto.randomUUID();
      for (let essai = 0; !(await commande("SET", verrou, moi, "NX", "PX", 5000)); essai++) {
        if (essai > 80) throw new Error("Base de données : partie verrouillée");
        await new Promise((fini) => setTimeout(fini, 100));
      }
      try {
        return await faire();
      } finally {
        await commande("EVAL", RENDRE, 1, verrou, moi);
      }
    },
  };
}

// ---------- Sans base, en ligne : le cache de Vercel, commun à tous les serveurs ----------

/** Le jeu marche, mais les parties s'effacent au bout de quelques heures : rien pour l'étude. */
export function cacheDeVercel(): Coffre {
  // L'empreinte par défaut tient sur 32 bits : deux joueurs pourraient partager une partie.
  const cache = getCache({ keyHashFunction: (k) => k });
  const lire = async (id: string) => ((await cache.get(cle(id))) as Fiche | null | undefined) ?? null;
  return {
    // Ce que les autres serveurs ont écrit arrive avec un peu de retard : on l'attend.
    async lire(id, rangMin) {
      let fiche = await lire(id);
      for (let essai = 0; essai < 12 && (!fiche || ("rang" in fiche && fiche.rang < rangMin)); essai++) {
        await new Promise((fini) => setTimeout(fini, 200));
        fiche = await lire(id);
      }
      return fiche;
    },
    ecrire: (fiche) => cache.set(cle(fiche.id), fiche, { ttl: JOUR / 4 }),
    toutes: async () => [],
    async compter() {
      const rang = (Number(await cache.get(compteurDuJour())) || 0) + 1;
      await cache.set(compteurDuJour(), rang, { ttl: 2 * JOUR });
      return rang;
    },
    sousVerrou: (_id, faire) => faire(),
  };
}

// ---------- Sur un poste : un fichier JSON par partie, hors git ----------

export function fichiers(dossier: string): Coffre {
  const chemin = (id: string) => path.join(dossier, `${id}.json`);

  /** Un fichier absent n'est pas une panne. */
  async function siPresent<T>(lecture: Promise<T>, sinon: T): Promise<T> {
    try {
      return await lecture;
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === "ENOENT") return sinon;
      throw e;
    }
  }

  const coffre: Coffre = {
    async lire(id) {
      const texte = await siPresent<string | null>(readFile(chemin(id), "utf8"), null);
      return texte === null ? null : JSON.parse(texte);
    },
    async ecrire(fiche) {
      await mkdir(dossier, { recursive: true });
      const provisoire = `${chemin(fiche.id)}.tmp`;
      await writeFile(provisoire, JSON.stringify(fiche, null, 1), "utf8");
      await rename(provisoire, chemin(fiche.id));
    },
    async toutes() {
      const noms = await siPresent(readdir(dossier), []);
      return Promise.all(noms.filter((n) => n.endsWith(".json")).map(async (n) => JSON.parse(await readFile(path.join(dossier, n), "utf8"))));
    },
    async compter() {
      const depuis = Date.now() - JOUR * 1000;
      return (await coffre.toutes()).filter((p) => "creeLe" in p && p.creeLe > depuis).length + 1;
    },
    sousVerrou: (_id, faire) => faire(),
  };
  return coffre;
}
