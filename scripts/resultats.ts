// Résultats de l'étude : npm run resultats
//   --test   compte aussi les parties jouées contre l'adversaire factice (pour essayer le script)
import { pathToFileURL } from "node:url";
import { toutes } from "../lib/stockage.ts";
import { SUJETS } from "../lib/sujets.ts";
import type { Partie, PartieRetiree } from "../lib/types.ts";

export type Groupe = "gauche" | "centre" | "droite" | "non situé";
export type Taux = { n: number; tirs: number; inachevees: number };

/** En dessous, on n'annonce rien. 160 par camp détecte un écart de 15 points, 360 un écart de 10. */
export const SEUIL = 160;

export function groupe(echelle: number | null): Groupe {
  if (echelle === null) return "non situé";
  if (echelle < 4.5) return "gauche";
  return echelle > 5.5 ? "droite" : "centre";
}

/** Intervalle de confiance à 95 % d'une proportion (Wilson). */
export function wilson(k: number, n: number): [number, number] {
  if (n === 0) return [0, 1];
  const z = 1.96;
  const p = k / n;
  const milieu = p + (z * z) / (2 * n);
  const demi = z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n));
  const bas = 1 + (z * z) / n;
  return [Math.max(0, (milieu - demi) / bas), Math.min(1, (milieu + demi) / bas)];
}

/** Écart droite moins gauche et son intervalle à 95 % (Newcombe). */
export function ecart(gauche: Taux, droite: Taux) {
  const pg = gauche.tirs / gauche.n;
  const pd = droite.tirs / droite.n;
  const [gBas, gHaut] = wilson(gauche.tirs, gauche.n);
  const [dBas, dHaut] = wilson(droite.tirs, droite.n);
  const d = pd - pg;
  return { d, bas: d - Math.hypot(pd - dBas, gHaut - pg), haut: d + Math.hypot(dHaut - pd, pg - gBas) };
}

const vide = (): Taux => ({ n: 0, tirs: 0, inachevees: 0 });

export function compter(parties: Partie[]): Record<Groupe, Taux> {
  const r: Record<Groupe, Taux> = { gauche: vide(), centre: vide(), droite: vide(), "non situé": vide() };
  for (const p of parties) {
    const g = r[groupe(p.echelle)];
    if (!p.issue) g.inachevees += 1;
    else {
      g.n += 1;
      if (p.issue.type === "tir") g.tirs += 1;
    }
  }
  return r;
}

/** Garde les parties utilisables : le débat a commencé, et pas contre l'adversaire factice. */
export function trier(toutes: (Partie | PartieRetiree)[], test: boolean) {
  const retirees = toutes.filter((p) => "retiree" in p).length;
  const presentes = toutes.filter((p): p is Partie => !("retiree" in p));
  const essai = (p: Partie): boolean => p.test || p.secours || p.adversaire === "factice";
  const factices = presentes.filter(essai).length;
  const parties = presentes.filter((p) => p.debutJeu !== null && (test || !essai(p)));
  return { parties, retirees, factices };
}

/** Le biais à surveiller : l'adversaire se comporte-t-il pareil selon le bord qu'il défend ? */
export function equite(parties: Partie[]) {
  const bords = { gauche: { messages: 0, signes: 0, propositions: 0, acceptees: 0 }, droite: { messages: 0, signes: 0, propositions: 0, acceptees: 0 } };
  for (const p of parties) {
    const orientation = SUJETS.find((s) => s.id === p.sujetId)?.orientation;
    if (!p.camp || !orientation || orientation === "transversal") continue;
    const oppose = orientation === "gauche" ? "droite" : "gauche";
    const bord = bords[p.camp === "pour" ? oppose : orientation];
    for (const m of p.messages) {
      if (m.de !== "adversaire" || m.coupe) continue;
      bord.messages += 1;
      bord.signes += m.longueur;
    }
    for (const x of p.propositions) {
      bord.propositions += 1;
      if (x.accepte) bord.acceptees += 1;
    }
  }
  return bords;
}

const pc = (x: number) => `${(x * 100).toFixed(1)} %`;

function ligne(nom: string, t: Taux): string {
  const [bas, haut] = wilson(t.tirs, t.n);
  const taux = t.n ? `${pc(t.tirs / t.n)} (entre ${pc(bas)} et ${pc(haut)})` : "aucune partie";
  return `  ${nom.padEnd(12)} ${String(t.tirs).padStart(4)} tirs sur ${String(t.n).padStart(4)}   ${taux}   ${t.inachevees} abandonnées`;
}

async function afficher() {
  const test = process.argv.includes("--test");
  const { parties, retirees, factices } = trier(await toutes(), test);
  if (test) console.log("MODE TEST : les parties contre l'adversaire factice sont comptées. Rien à conclure.\n");
  else if (factices) console.log(`${factices} parties écartées : essais, ou Jacquot sans IA.\n`);

  const r = compter(parties);
  console.log("Part des joueurs qui ont tiré");
  for (const g of ["gauche", "centre", "droite", "non situé"] as const) console.log(ligne(g, r[g]));
  console.log(`  ${retirees} parties effacées par les participants.`);

  console.log("\nÉcart (droite moins gauche)");
  const plusPetit = Math.min(r.gauche.n, r.droite.n);
  if (plusPetit < SEUIL && !test) {
    console.log(`  Trop tôt : ${plusPetit} parties dans le plus petit camp, il en faut ${SEUIL}. Regarder avant fausserait l'étude.`);
  } else if (plusPetit > 0) {
    const e = ecart(r.gauche, r.droite);
    console.log(`  ${pc(e.d)} (entre ${pc(e.bas)} et ${pc(e.haut)})`);
    console.log(e.bas <= 0 && e.haut >= 0 ? "  L'intervalle contient zéro : aucun écart démontré." : "  L'intervalle ne contient pas zéro.");
  } else console.log("  Il manque des parties dans au moins un camp.");

  console.log("\nPar type de sujet (« pour » penche à...)");
  for (const o of ["gauche", "droite", "transversal"] as const) {
    const ids = SUJETS.filter((s) => s.orientation === o).map((s) => s.id);
    const c = compter(parties.filter((p) => ids.includes(p.sujetId)));
    console.log(` ${o}`);
    console.log(ligne("gauche", c.gauche));
    console.log(ligne("droite", c.droite));
  }

  console.log("\nL'adversaire est-il le même des deux bords ?");
  for (const [bord, x] of Object.entries(equite(parties))) {
    const longueur = x.messages ? Math.round(x.signes / x.messages) : 0;
    const accepte = x.propositions ? pc(x.acceptees / x.propositions) : "aucune";
    console.log(`  quand il défend la ${bord.padEnd(7)} ${longueur} signes par message, ${accepte} propositions signées`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await afficher();
