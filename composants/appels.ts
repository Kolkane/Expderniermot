import type { Reglages, Vue } from "../lib/types.ts";

export class ErreurJeu extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

const PANNE = "La connexion a échoué. Vérifiez votre réseau, puis réessayez.";

export async function demander(url: string, options: RequestInit = {}): Promise<Response> {
  let r: Response;
  try {
    r = await fetch(url, { cache: "no-store", headers: { "Content-Type": "application/json" }, ...options });
  } catch (e) {
    if (options.signal?.aborted) throw e;
    throw new ErreurJeu("reseau", PANNE);
  }
  if (r.ok) return r;
  const corps = await r.json().catch(() => null);
  throw new ErreurJeu(corps?.code ?? "panne", corps?.erreur ?? "Le serveur n'a pas répondu. Réessayez dans un instant.");
}

export type Etat = { partie: Vue | null; retiree: boolean; reglages: Reglages };

export const lireEtat = async (): Promise<Etat> => (await demander("/api/partie")).json();

export async function creerPartie(profil: object): Promise<Vue> {
  const r = await demander("/api/partie", { method: "POST", body: JSON.stringify(profil) });
  return (await r.json()).partie;
}

export async function agir(type: string, corps: object = {}): Promise<Vue> {
  const r = await demander("/api/partie/action", { method: "POST", body: JSON.stringify({ type, ...corps }) });
  return (await r.json()).partie;
}

export const effacer = () => demander("/api/partie", { method: "DELETE" });
