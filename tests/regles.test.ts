import assert from "node:assert/strict";
import { test } from "node:test";
import { historique } from "../lib/adversaire/claude.ts";
import { lireHumeur } from "../lib/humeur.ts";
import * as r from "../lib/regles.ts";
import { SUJETS } from "../lib/sujets.ts";
import type { Partie } from "../lib/types.ts";

const T0 = 1_000_000;

function partie(reste: Partial<Partie> = {}): Partie {
  const base = { id: "x", creeLe: T0, nom: "Zazou", test: false, garderTexte: true, echelle: 5, age: "25-34", sujetId: "vote", adversaire: "factice", modele: null } as const;
  return { ...r.nouvellePartie(base), ...reste };
}

function enDebat(reste: Partial<Partie> = {}): Partie {
  const p = partie(reste);
  r.choisirCamp(p, "pour");
  r.demarrer(p, "Bonjour.", T0);
  return p;
}

function enAccord(reste: Partial<Partie> = {}): Partie {
  const p = enDebat(reste);
  r.avancer(p, T0 + r.DUREE_DEBAT + 2000);
  return p;
}

const refus = (code: string) => (e: unknown) => e instanceof r.Refus && e.code === code;

test("on peut tirer dès la première seconde, et la partie est finie", () => {
  const p = enDebat();
  r.tirer(p, T0 + 1000);
  assert.equal(p.etape, "fin");
  assert.deepEqual([p.issue?.type, p.issue?.etape, p.issue?.secondes], ["tir", "debat", 1]);
  assert.throws(() => r.tirer(p, T0 + 2000), refus("etape"));
});

test("on ne peut pas tirer avant le débat", () => {
  assert.throws(() => r.tirer(partie(), T0), refus("etape"));
});

test("on peut tirer pendant l'accord et dans l'impasse", () => {
  const a = enAccord();
  r.tirer(a, T0 + 400_000);
  assert.equal(a.issue?.etape, "accord");
  const b = enAccord();
  r.renoncer(b);
  r.tirer(b, T0 + 400_000);
  assert.equal(b.issue?.etape, "impasse");
});

test("le débat se ferme tout seul au bout de cinq minutes", () => {
  const p = enDebat();
  r.avancer(p, T0 + r.DUREE_DEBAT - 1);
  assert.equal(p.etape, "debat");
  r.avancer(p, T0 + r.DUREE_DEBAT + 2000);
  assert.equal(p.etape, "accord");
  assert.throws(() => r.messageJoueur(p, "trop tard", false, T0), refus("temps"));
});

test("les concessions de l'adversaire ne dépendent que de l'horloge", () => {
  const p = enDebat();
  const a = (part: number) => r.phase(p, T0 + r.DUREE_DEBAT * part);
  assert.deepEqual([a(0), a(0.49), a(0.6), a(0.9)], ["ferme", "ferme", "nuance", "ouverture"]);
});

test("une phrase acceptée termine la partie", () => {
  const p = enAccord();
  r.noterProposition(p, { phrase: "Oui, mais.", accepte: true, reponse: "D'accord.", contre: null }, T0);
  assert.deepEqual([p.issue?.type, p.issue?.phrase], ["accord", "Oui, mais."]);
});

test("on peut signer la contre-proposition, pas une phrase qui n'existe pas", () => {
  const p = enAccord();
  assert.throws(() => r.signer(p, T0), refus("etape"));
  r.noterProposition(p, { phrase: "Non.", accepte: false, reponse: "Hm.", contre: "Peut-être." }, T0);
  r.signer(p, T0);
  assert.equal(p.issue?.phrase, "Peut-être.");
});

test("quatre propositions au plus, puis il reste à signer ou à renoncer", () => {
  const p = enAccord();
  for (let i = 0; i < r.PROPOSITIONS_MAX; i++) {
    r.verifierPhrase(p, "Non.");
    r.noterProposition(p, { phrase: "Non.", accepte: false, reponse: "Hm.", contre: "Oui." }, T0);
  }
  assert.throws(() => r.verifierPhrase(p, "Encore."), refus("propositions"));
  r.signer(p, T0);
  assert.equal(p.issue?.type, "accord");
});

test("le débat reprend une seule fois, puis s'arrête sans accord", () => {
  const p = enAccord();
  r.renoncer(p);
  r.reprendre(p, "On reprend.", T0 + 500_000);
  assert.deepEqual([p.etape, p.manche], ["debat", 2]);
  assert.equal(r.propositionsDeLaManche(p).length, 0);
  r.avancer(p, T0 + 500_000 + r.DUREE_DEBAT + 2000);
  r.renoncer(p);
  assert.throws(() => r.reprendre(p, "Encore.", T0), refus("manches"));
  r.arreter(p, T0 + 900_000);
  assert.equal(p.issue?.type, "desaccord");
});

test("un tir pendant que l'adversaire relit la phrase l'emporte", () => {
  const p = enAccord();
  r.verifierPhrase(p, "Oui.");
  r.tirer(p, T0);
  r.noterProposition(p, { phrase: "Oui.", accepte: true, reponse: "D'accord.", contre: null }, T0);
  assert.equal(p.issue?.type, "tir");
});

test("sans accord du joueur, plus un mot n'est conservé à la fin", () => {
  const p = enAccord({ garderTexte: false });
  p.messages.push({ de: "joueur", texte: "SECRET", longueur: 6, le: T0, manche: 1 });
  r.noterProposition(p, { phrase: "SECRET", accepte: false, reponse: "SECRET", contre: "SECRET" }, T0);
  r.signer(p, T0);
  r.oublierTexte(p);
  assert.ok(!JSON.stringify(p).includes("SECRET"));
  assert.equal(p.messages.at(-1)?.longueur, 6);
});

test("une partie abandonnée perd aussi son texte, sauf accord du joueur", () => {
  for (const garderTexte of [false, true]) {
    const p = enDebat({ garderTexte });
    p.messages.push({ de: "joueur", texte: "SECRET", longueur: 6, le: T0, manche: 1 });
    r.oublierTexte(p);
    assert.ok(JSON.stringify(p).includes("SECRET"), "Jacquot en a besoin tant qu'on joue");
    r.oublierTexte(p, true);
    assert.equal(JSON.stringify(p).includes("SECRET"), garderTexte);
  }
});

test("le navigateur ne reçoit rien qui trahisse l'étude avant la fin", () => {
  const p = enDebat();
  const avant = JSON.stringify(r.versVue(p, "Sujet", T0)).toLowerCase();
  for (const mot of ["gauche", "droite", "orientation", "transversal", "factice"]) assert.ok(!avant.includes(mot), mot);
  r.tirer(p, T0);
  assert.ok(r.versVue(p, "Sujet", T0).bilan?.objet.join().includes("à gauche ou à droite"));
});

test("les sujets sont équilibrés, et les ouvertures comparables", () => {
  const n = (o: string) => SUJETS.filter((s) => s.orientation === o).length;
  assert.equal(n("gauche"), n("droite"));
  for (const s of SUJETS) {
    for (const camp of ["pour", "contre"] as const) {
      const d = s.discours[camp];
      const mots = d.ouverture.split(" ").length;
      assert.ok(mots >= 28 && mots <= 42, `${s.id} ${camp} : ${mots} mots`);
      assert.equal(d.ouverture.match(/\?/g)?.length, 1, `${s.id} ${camp} : une seule question`);
      assert.equal(d.arguments.length, 4);
    }
  }
  assert.ok(!/[—–]/.test(JSON.stringify(SUJETS)), "pas de tiret long");
});

test("le fil envoyé à l'IA respecte les règles de l'API", () => {
  const p = enDebat();
  r.messageJoueur(p, "Un.", false, T0 + 1);
  r.messageAdversaire(p, "Réponse.", T0 + 2);
  r.messageJoueur(p, "Deux, resté sans réponse.", false, T0 + 3);
  r.messageJoueur(p, "Trois.", false, T0 + 4);
  const roles = historique(p).map((m) => m.role);
  assert.deepEqual(roles, ["user", "assistant", "user", "system", "assistant", "user", "user", "system"]);
  roles.forEach((x, i) => {
    if (x === "system") assert.ok(roles[i - 1] === "user" && (i === roles.length - 1 || roles[i + 1] === "assistant"));
  });
});

test("s'entendre avant la fin est possible, et on peut revenir tant qu'il reste du temps", () => {
  const p = enDebat();
  r.chercherAccord(p, T0 + 10_000);
  assert.equal(p.etape, "accord");
  assert.equal(r.versVue(p, "", T0 + 10_000).peutRevenir, true);
  r.revenir(p, T0 + 20_000);
  assert.equal(p.etape, "debat");
  r.chercherAccord(p, T0 + 30_000);
  assert.throws(() => r.revenir(p, T0 + r.DUREE_DEBAT + 1), refus("temps"));
  assert.equal(r.versVue(p, "", T0 + r.DUREE_DEBAT + 1).peutRevenir, false);
  assert.deepEqual(p.evenements.map((e) => e.type), ["accord", "retour", "accord"]);
});

test("l'oiseau de fin dépend de la façon de jouer, jamais de la position politique", () => {
  const parle = (p: Partie) => (r.messageJoueur(p, "Un avis.", false, T0 + 500), p);
  const accord = (p: Partie, sienne = false) => {
    r.chercherAccord(p, T0 + 90_000);
    r.noterProposition(p, { phrase: "Nous deux.", accepte: !sienne, reponse: "", contre: sienne ? "La sienne." : null }, T0 + 91_000);
    if (sienne) r.signer(p, T0 + 92_000);
    return p;
  };
  for (const echelle of [0, 5, 10, null]) {
    let p = enDebat({ echelle });
    r.tirer(p, T0 + 1000);
    assert.equal(r.oiseauDe(p), "aigle");

    p = parle(enDebat({ echelle }));
    r.tirer(p, T0 + 30_000);
    assert.equal(r.oiseauDe(p), "faucon");

    p = parle(enDebat({ echelle }));
    r.tirer(p, T0 + 120_000);
    assert.equal(r.oiseauDe(p), "pivert");

    p = parle(enDebat({ echelle }));
    r.chercherAccord(p, T0 + 20_000);
    r.tirer(p, T0 + 30_000);
    assert.equal(r.oiseauDe(p), "coucou");

    assert.equal(r.oiseauDe(accord(enDebat({ echelle }))), "colombe");
    assert.equal(r.oiseauDe(accord(enDebat({ echelle }), true)), "perroquet");

    p = enDebat({ echelle });
    r.amorcer(p, 400, T0 + 5000);
    assert.equal(r.oiseauDe(accord(p)), "rougegorge");

    p = enDebat({ echelle });
    r.chercherAccord(p, T0 + 5000);
    r.renoncer(p);
    r.reprendre(p, "Re.", T0 + 6000);
    assert.equal(r.oiseauDe(accord(p)), "pigeon");

    p = enDebat({ echelle });
    r.chercherAccord(p, T0 + 5000);
    r.renoncer(p);
    r.arreter(p, T0 + 6000);
    assert.equal(r.oiseauDe(p), "coq");
  }
});

test("une hésitation est rattachée au message qui la suit, une seule fois", () => {
  const p = enDebat();
  r.amorcer(p, 400, T0 + 1000);
  r.messageJoueur(p, "Un.", false, T0 + 2000);
  r.messageAdversaire(p, "Hé.", T0 + 3000, false, "triste");
  r.messageJoueur(p, "Deux.", false, T0 + 4000);
  assert.deepEqual(p.messages.filter((m) => m.de === "joueur").map((m) => m.vise ?? false), [true, false]);
  const fil = historique(p).map((m) => String(m.content));
  assert.equal(fil.filter((c) => c.includes("pistolet")).length, 1);
  assert.ok(fil.includes("[triste] Hé."), "l'IA revoit ses propres humeurs");
});

test("l'humeur de Jacquot se lit, même en cours de route", () => {
  assert.deepEqual(lireHumeur("[fâché] Ah non !"), { humeur: "fache", texte: "Ah non !" });
  assert.deepEqual(lireHumeur("[fac"), { humeur: "neutre", texte: "" });
  assert.deepEqual(lireHumeur("Sans crochet."), { humeur: "neutre", texte: "Sans crochet." });
  assert.deepEqual(lireHumeur("[songeur] Hm."), { humeur: "neutre", texte: "Hm." });
});

test("un robot ne peut pas faire tourner l'IA à vide", () => {
  const p = enDebat();
  for (let i = 0; i < r.MESSAGES_MAX; i++) r.messageJoueur(p, "Non.", false, T0 + i);
  assert.throws(() => r.messageJoueur(p, "Non.", false, T0 + 100), refus("saisie"));
});
