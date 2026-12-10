import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { Refus, versVue } from "./regles.ts";
import { APERCU, idValide } from "./stockage.ts";
import { sujet } from "./sujets.ts";
import type { Partie, Vue } from "./types.ts";

const COOKIE = "dm_partie";

/** Rejouer n'est permis qu'en développement et en aperçu : dans l'étude, on ne joue qu'une fois. */
export const REJOUER = process.env.NODE_ENV !== "production" || process.env.DM_REJOUER === "1" || APERCU;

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
