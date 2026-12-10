import { NextResponse, type NextRequest } from "next/server";
import { ADVERSAIRE } from "../../../lib/adversaire/index.ts";
import { DUREE_DEBAT, nouvellePartie, Refus, TRANCHES } from "../../../lib/regles.ts";
import { PLUMAGES, type ClePlumage } from "../../../composants/dessin/plumages.ts";
import { enReponse, enTest, idDePartie, oublierId, ouvrirTest, poserId, vue } from "../../../lib/session.ts";
import { avecPartie, creer, etat, prendrePlace, retirer } from "../../../lib/stockage.ts";
import { tirerAuSort } from "../../../lib/sujets.ts";
import type { Reglages } from "../../../lib/types.ts";

const REGLAGES: Omit<Reglages, "rejouer"> = {
  contact: process.env.DM_CONTACT ?? null,
  fournisseur: ADVERSAIRE.nom === "claude" ? "Anthropic" : null,
  dureeDebat: DUREE_DEBAT,
};

const PLAFOND = Number(process.env.DM_PARTIES_MAX_JOUR ?? 40);

export async function GET(req: NextRequest) {
  const test = req.nextUrl.searchParams.has("test");
  if (test) await ouvrirTest();
  const id = await idDePartie();
  const ou = id ? await etat(id) : "absente";
  const partie = id && ou === "presente" ? await avecPartie(id, vue) : null;
  return NextResponse.json({ partie, retiree: ou === "retiree", reglages: { ...REGLAGES, rejouer: test || (await enTest()) } });
}

export async function POST(req: NextRequest) {
  try {
    const corps = await req.json();
    const deja = await idDePartie();
    const test = await enTest();
    if (deja && !test && (await etat(deja)) !== "absente") {
      throw new Refus("deja", "Tu as déjà joué. On ne joue qu'une fois.");
    }
    if (corps.accepte !== true) throw new Refus("saisie", "Il faut accepter de participer pour jouer.");
    if (!TRANCHES.includes(corps.age)) throw new Refus("saisie", "Choisis ta tranche d'âge.");
    const { echelle } = corps;
    if (echelle !== null && !(Number.isFinite(echelle) && echelle >= 0 && echelle <= 10)) {
      throw new Refus("saisie", "Fais glisser le curseur, ou dis que tu ne te poses pas.");
    }
    if (ADVERSAIRE.nom === "claude" && !(await prendrePlace(PLAFOND))) throw new Refus("complet", "Jacquot a assez débattu pour aujourd'hui. Reviens demain.");

    const p = nouvellePartie({
      id: crypto.randomUUID(),
      creeLe: Date.now(),
      nom: Object.hasOwn(PLUMAGES, corps.plumage) ? PLUMAGES[corps.plumage as ClePlumage].nom : null,
      test,
      garderTexte: corps.garderTexte === true,
      echelle: echelle === null ? null : Math.round(echelle * 10) / 10,
      age: corps.age,
      sujetId: tirerAuSort().id,
      adversaire: ADVERSAIRE.nom,
      modele: ADVERSAIRE.modele,
    });
    await creer(p);
    await poserId(p.id);
    return NextResponse.json({ partie: vue(p, Date.now()) });
  } catch (e) {
    return enReponse(e);
  }
}

/** Le participant efface ses réponses. */
export async function DELETE() {
  const id = await idDePartie();
  if (id && (await etat(id)) === "presente") await retirer(id);
  if (await enTest()) await oublierId();
  return NextResponse.json({ retiree: true });
}
