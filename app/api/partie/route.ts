import { NextResponse, type NextRequest } from "next/server";
import { ADVERSAIRE } from "../../../lib/adversaire/index.ts";
import { DUREE_DEBAT, nouvellePartie, Refus, TRANCHES } from "../../../lib/regles.ts";
import { enReponse, idDePartie, oublierId, poserId, REJOUER, vue } from "../../../lib/session.ts";
import { APERCU, avecPartie, creer, etat, retirer, toutes } from "../../../lib/stockage.ts";
import { tirerAuSort } from "../../../lib/sujets.ts";
import type { Reglages } from "../../../lib/types.ts";

const REGLAGES: Reglages = {
  contact: process.env.DM_CONTACT ?? null,
  fournisseur: ADVERSAIRE.nom === "claude" ? "Anthropic" : null,
  rejouer: REJOUER,
  apercu: APERCU,
  dureeDebat: DUREE_DEBAT,
};

const PLAFOND = Number(process.env.DM_PARTIES_MAX_JOUR ?? 40);

async function plafondAtteint(): Promise<boolean> {
  if (ADVERSAIRE.nom !== "claude") return false;
  const depuis = Date.now() - 24 * 3600 * 1000;
  return (await toutes()).filter((p) => "creeLe" in p && p.creeLe > depuis).length >= PLAFOND;
}

export async function GET() {
  const id = await idDePartie();
  const ou = id ? await etat(id) : "absente";
  const partie = id && ou === "presente" ? await avecPartie(id, vue) : null;
  return NextResponse.json({ partie, retiree: ou === "retiree", reglages: REGLAGES });
}

export async function POST(req: NextRequest) {
  try {
    const corps = await req.json();
    const deja = await idDePartie();
    if (deja && !REJOUER && (await etat(deja)) !== "absente") {
      throw new Refus("deja", "Vous avez déjà joué. On ne joue qu'une fois.");
    }
    if (corps.accepte !== true) throw new Refus("saisie", "Il faut accepter de participer pour jouer.");
    if (!TRANCHES.includes(corps.age)) throw new Refus("saisie", "Choisissez votre tranche d'âge.");
    const { echelle } = corps;
    if (echelle !== null && !(Number.isInteger(echelle) && echelle >= 0 && echelle <= 10)) {
      throw new Refus("saisie", "Placez-vous sur l'échelle, ou dites que vous ne vous situez pas.");
    }
    if (await plafondAtteint()) throw new Refus("complet", "L'étude est complète pour aujourd'hui. Revenez demain.");

    const p = nouvellePartie({
      id: crypto.randomUUID(),
      creeLe: Date.now(),
      garderTexte: corps.garderTexte === true,
      echelle,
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
  if (REJOUER) await oublierId();
  return NextResponse.json({ retiree: true });
}
