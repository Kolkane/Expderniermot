import { NextResponse, type NextRequest } from "next/server";
import { factice } from "../../../../lib/adversaire/factice.ts";
import { adversaireDe, secourable } from "../../../../lib/adversaire/index.ts";
import * as regles from "../../../../lib/regles.ts";
import { enReponse, exigerId, jouer, vue } from "../../../../lib/session.ts";
import { autre, REPRISE, sujet } from "../../../../lib/sujets.ts";
import type { Partie } from "../../../../lib/types.ts";

const ACTIONS: Record<string, (p: Partie, corps: Record<string, unknown>, maintenant: number) => void> = {
  camp: (p, c) => regles.choisirCamp(p, c.camp as "pour" | "contre"),
  demarrer: (p, _c, t) => regles.demarrer(p, `On ne va pas être d'accord, ${p.nom ?? "toi et moi"}. ${sujet(p.sujetId).discours[autre(p.camp!)].ouverture}`, t),
  amorce: (p, c, t) => regles.amorcer(p, c.duree as number, t),
  tirer: (p, _c, t) => regles.tirer(p, t),
  accord: (p, _c, t) => regles.chercherAccord(p, t),
  revenir: (p, _c, t) => regles.revenir(p, t),
  signer: (p, _c, t) => regles.signer(p, t),
  renoncer: (p) => regles.renoncer(p),
  reprendre: (p, _c, t) => regles.reprendre(p, REPRISE, t),
  arreter: (p, _c, t) => regles.arreter(p, t),
};

export async function POST(req: NextRequest) {
  try {
    const id = await exigerId();
    const corps = await req.json();

    if (corps.type === "proposer") {
      const [copie, phrase] = await jouer(id, (p) => {
        const propre = regles.verifierPhrase(p, String(corps.phrase ?? ""));
        return [structuredClone(p), propre] as const;
      });
      let secours = false;
      const verdict = await adversaireDe(copie)
        .juger(copie, phrase)
        .catch((e) => {
          if (!secourable(copie)) throw e;
          console.error("IA indisponible, Jacquot juge au script :", e);
          secours = true;
          return factice.juger(copie, phrase);
        });
      const partie = await jouer(id, (p, t) => {
        regles.noterProposition(p, { phrase, ...verdict }, t);
        if (secours) p.secours = true;
        return vue(p, t);
      });
      return NextResponse.json({ partie });
    }

    const action = Object.hasOwn(ACTIONS, corps.type) ? ACTIONS[corps.type] : null;
    if (!action) throw new regles.Refus("saisie", "Action inconnue.");
    const partie = await jouer(id, (p, t) => {
      action(p, corps, t);
      return vue(p, t);
    });
    return NextResponse.json({ partie });
  } catch (e) {
    return enReponse(e);
  }
}
