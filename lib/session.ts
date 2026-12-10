import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { Refus, versVue } from "./regles.ts";
import { idValide } from "./stockage.ts";
import { sujet } from "./sujets.ts";
import type { Partie, Vue } from "./types.ts";

const COOKIE = "dm_partie";
const COOKIE_TEST = "dm_test";

/**
 * Dans l'étude, on ne joue qu'une fois. Sauf en mode test, qu'on ouvre en ajoutant ?test à
 * l'adresse : on rejoue à volonté, et ces parties ne comptent pas dans les résultats.
 */
export async function enTest(): Promise<boolean> {
  return process.env.NODE_ENV !== "production" || process.env.DM_REJOUER === "1" || (await cookies()).has(COOKIE_TEST);
}

export async function ouvrirTest() {
  (await cookies()).set(COOKIE_TEST, "1", { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365 });
}

export async function idDePartie(): Promise<string | null> {
  const id = (await cookies()).get(COOKIE)?.value;
  return idValide(id) ? id : null;
}

export async function exigerId(): Promise<string> {
  const id = await idDePartie();
  if (!id) throw new Refus("absente", "Cette partie n'existe plus.");
  return id;
}

export async function poserId(id: string) {
  (await cookies()).set(COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && process.env.DM_REJOUER !== "1",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
}

export async function oublierId() {
  (await cookies()).delete(COOKIE);
}

export function vue(p: Partie, maintenant: number): Vue {
  return versVue(p, sujet(p.sujetId).enonce, maintenant);
}

/** Traduit une règle enfreinte en réponse lisible ; laisse remonter le reste. */
export function enReponse(e: unknown) {
  if (e instanceof Refus) return NextResponse.json({ erreur: e.message, code: e.code }, { status: 409 });
  if (e instanceof SyntaxError) return NextResponse.json({ erreur: "Requête illisible.", code: "saisie" }, { status: 400 });
  throw e;
}
