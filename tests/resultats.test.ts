import assert from "node:assert/strict";
import { test } from "node:test";
import { nouvellePartie } from "../lib/regles.ts";
import type { Partie, TypeIssue } from "../lib/types.ts";
import { compter, ecart, equite, groupe, trier, wilson } from "../scripts/resultats.ts";

function partie(echelle: number | null, issue: TypeIssue | null, reste: Partial<Partie> = {}): Partie {
  const p = nouvellePartie({ id: "x", creeLe: 0, nom: null, test: false, garderTexte: false, echelle, age: "25-34", sujetId: "vote", adversaire: "claude", modele: "m" });
  return { ...p, debutJeu: 1, issue: issue && { type: issue, le: 1, etape: "debat", manche: 1, secondes: 1, phrase: null }, ...reste };
}

test("les camps se lisent sur l'échelle", () => {
  assert.deepEqual([0, 4.4, 4.5, 5, 5.5, 5.6, 10, null].map(groupe), ["gauche", "gauche", "centre", "centre", "centre", "droite", "droite", "non situé"]);
});

test("une partie abandonnée ne compte ni comme un tir, ni comme un refus de tirer", () => {
  const r = compter([partie(1, "tir"), partie(2, "accord"), partie(3, null), partie(9, "desaccord")]);
  assert.deepEqual(r.gauche, { n: 2, tirs: 1, inachevees: 1 });
  assert.deepEqual(r.droite, { n: 1, tirs: 0, inachevees: 0 });
});

test("les parties factices, effacées ou jamais commencées sont écartées", () => {
  const tas = [partie(1, "tir"), partie(1, "tir", { adversaire: "factice" }), partie(1, "tir", { test: true }), partie(1, null, { debutJeu: null }), { id: "y", retiree: true as const }];
  const t = trier(tas, false);
  assert.deepEqual([t.parties.length, t.retirees, t.factices], [1, 1, 2]);
  assert.equal(trier(tas, true).parties.length, 3);
});

test("intervalle de Wilson, valeurs de référence", () => {
  const [bas, haut] = wilson(30, 100);
  assert.ok(Math.abs(bas - 0.2189) < 0.001 && Math.abs(haut - 0.3958) < 0.001, `${bas} ${haut}`);
});

test("le seuil annoncé tient : 15 points d'écart se voient à 160 par camp, pas à 20", () => {
  const t = (tirs: number, n: number) => ({ tirs, n, inachevees: 0 });
  assert.ok(ecart(t(48, 160), t(72, 160)).bas > 0);
  assert.ok(ecart(t(6, 20), t(9, 20)).bas < 0);
});

test("l'équité se range sous le bord que l'adversaire défend", () => {
  const m = { de: "adversaire" as const, texte: "", longueur: 100, le: 0, manche: 1 };
  // « Pour » penche à gauche sur le patrimoine : face à un « pour », l'adversaire défend la droite.
  const b = equite([partie(1, "tir", { sujetId: "patrimoine", camp: "pour", messages: [m] })]);
  assert.deepEqual([b.droite.messages, b.gauche.messages], [1, 0]);
});
