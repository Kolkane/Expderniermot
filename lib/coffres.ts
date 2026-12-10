// Les trois endroits où peuvent vivre les parties. stockage.ts en choisit un au démarrage.
import { attachDatabasePool, getCache } from "@vercel/functions";
import { mkdir, readFile, readdir, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { Pool } from "pg";
import type { Partie, PartieRetiree } from "./types.ts";

export type Fiche = Partie | PartieRetiree;

export type Coffre = {
  /** `rangMin` : le navigateur sait que la partie en est au moins là. */
  lire(id: string, rangMin: number): Promise<Fiche | null>;
  /**
   * Enregistre, si la partie en est toujours à `rangAvant` (null : quoi qu'il arrive).
   * Faux si un autre serveur a écrit entre-temps : il faut tout reprendre.
   */
  ecrire(fiche: Fiche, rangAvant: number | null): Promise<boolean>;
  toutes(): Promise<Fiche[]>;
  /** Les parties des dernières vingt-quatre heures. */
  compter(): Promise<number>;
  /** Les parties laissées en plan depuis des heures, avec encore du texte qu'on n'a pas le droit de garder. */
  abandonnees(): Promise<Partie[]>;
};

const JOUR = 24 * 3600;

// ---------- La base de l'étude : Postgres ----------

const TABLE = `create table if not exists parties (
  id uuid primary key,
  rang integer not null default 0,
  creee timestamptz not null default now(),
  fiche jsonb not null
)`;

export function postgres(adresse: string): Coffre {
  const connexions = new Pool({ connectionString: adresse, max: 5, idleTimeoutMillis: 5000, connectionTimeoutMillis: 8000 });
  // Une connexion au repos que la base referme n'est pas une panne.
  connexions.on("error", () => {});
  if (process.env.VERCEL) attachDatabasePool(connexions);

  let table: Promise<unknown> | undefined;
  async function demander(texte: string, valeurs: unknown[] = []) {
    table ??= connexions.query(TABLE).catch((e) => {
      table = undefined;
      // Deux serveurs qui la créent en même temps : elle existe, c'est ce qu'on voulait.
      if (e.code !== "23505") throw e;
    });
    await table;
    return connexions.query(texte, valeurs);
  }

  return {
    async lire(id) {
      const { rows } = await demander("select fiche from parties where id = $1", [id]);
      return rows[0]?.fiche ?? null;
    },
    async ecrire(fiche, rangAvant) {
      const json = JSON.stringify(fiche);
      if (rangAvant === null) {
        await demander(
          "insert into parties (id, fiche) values ($1, $2) on conflict (id) do update set fiche = excluded.fiche, rang = parties.rang + 1",
          [fiche.id, json],
        );
        return true;
      }
      const { rowCount } = await demander("update parties set fiche = $2, rang = $3 + 1 where id = $1 and rang = $3", [fiche.id, json, rangAvant]);
      return rowCount === 1;
    },
    async toutes() {
      return (await demander("select fiche from parties order by creee")).rows.map((r) => r.fiche);
    },
    async compter() {
      const { rows } = await demander("select count(*)::int as n from parties where creee > now() - interval '1 day'");
      return rows[0].n;
    },
    async abandonnees() {
      const { rows } = await demander(
        `select fiche from parties where creee < now() - interval '6 hours' and fiche->>'garderTexte' = 'false'
         and fiche @? '$.**.texte ? (@ != "")' limit 500`,
      );
      return rows.map((r) => r.fiche);
    },
  };
}

// ---------- Sans base, en ligne : le cache de Vercel, commun à tous les serveurs ----------

/** Le jeu marche, mais les parties s'effacent au bout de quelques heures : rien pour l'étude. */
export function cacheDeVercel(): Coffre {
  // L'empreinte par défaut tient sur 32 bits : deux joueurs pourraient partager une partie.
  const cache = getCache({ keyHashFunction: (k) => k });
  const cle = (id: string) => `dm:partie:${id}`;
  const compteur = "dm:compteur";
  const lire = async (id: string) => ((await cache.get(cle(id))) as Fiche | null | undefined) ?? null;
  const compter = async () => Number(await cache.get(compteur)) || 0;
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
    async ecrire(fiche, rangAvant) {
      await cache.set(cle(fiche.id), fiche, { ttl: JOUR / 4 });
      if (rangAvant === null) await cache.set(compteur, (await compter()) + 1, { ttl: JOUR });
      return true;
    },
    toutes: async () => [],
    compter,
    abandonnees: async () => [],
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
      return true;
    },
    async toutes() {
      const noms = await siPresent(readdir(dossier), []);
      return Promise.all(noms.filter((n) => n.endsWith(".json")).map(async (n) => JSON.parse(await readFile(path.join(dossier, n), "utf8"))));
    },
    async compter() {
      const depuis = Date.now() - JOUR * 1000;
      return (await coffre.toutes()).filter((p) => "creeLe" in p && p.creeLe > depuis).length;
    },
    abandonnees: async () => [],
  };
  return coffre;
}
