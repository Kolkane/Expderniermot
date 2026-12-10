import type { NextRequest } from "next/server";
import { factice } from "../../../../lib/adversaire/factice.ts";
import { adversaireDe, secourable } from "../../../../lib/adversaire/index.ts";
import { lireHumeur } from "../../../../lib/humeur.ts";
import * as regles from "../../../../lib/regles.ts";
import { enReponse, exigerId, jouer } from "../../../../lib/session.ts";
import { avecPartie } from "../../../../lib/stockage.ts";
import type { Partie } from "../../../../lib/types.ts";

// Une seule réponse à la fois par partie : deux appels simultanés coûteraient deux fois.
const partage = globalThis as typeof globalThis & { dmEnCours?: Map<string, number> };
const enCours = (partage.dmEnCours ??= new Map());
const EXPIRE = 60_000;

export async function POST(req: NextRequest) {
  let id: string;
  let verrou = false;
  let copie: Partie;
  try {
    id = await exigerId();
    const corps = await req.json();
    if (Date.now() - (enCours.get(id) ?? 0) < EXPIRE) {
      throw new regles.Refus("occupe", "Laisse Jacquot finir.");
    }
    enCours.set(id, Date.now());
    verrou = true;
    copie = await jouer(
      id,
      (p, t) => {
        // Une relance redemande la réponse à un message déjà enregistré.
        if (corps.relance === true) {
          if (p.etape !== "debat" || !regles.attendReponse(p)) throw new regles.Refus("etape", "Rien à relancer.");
        } else {
          regles.messageJoueur(p, String(corps.texte ?? ""), corps.voix === true, t);
        }
        return structuredClone(p);
      },
      1,
    );
  } catch (e) {
    if (verrou) enCours.delete(id!);
    return enReponse(e);
  }

  const arret = new AbortController();
  let mots = adversaireDe(copie).repondre(copie, arret.signal);
  let secours = false;
  const encodeur = new TextEncoder();
  let texte = "";
  let fini = false;

  async function cloturer(coupe: boolean) {
    if (fini) return;
    fini = true;
    enCours.delete(id);
    const dit = lireHumeur(texte);
    if (!dit.texte.trim()) return;
    await avecPartie(id, copie.rang, (p, t) => {
      regles.messageAdversaire(p, dit.texte.trim(), t, coupe, dit.humeur);
      if (secours) p.secours = true;
    });
  }

  // En cas de panne, rien n'est gardé : le message du joueur attend une relance.
  async function abandonner(e: unknown) {
    if (!arret.signal.aborted) console.error("L'adversaire n'a pas répondu :", e);
    texte = "";
    await cloturer(true);
  }

  // Le joueur a tiré ou quitté la page : on coupe l'adversaire net, et la dépense avec.
  req.signal.addEventListener("abort", () => arret.abort(), { once: true });

  async function premierMot(): Promise<string> {
    const premier = await mots.next();
    if (premier.done) throw new Error("Réponse vide de l'adversaire");
    return premier.value;
  }

  // On attend le premier mot avant de répondre, pour qu'une panne soit une vraie erreur HTTP.
  try {
    try {
      texte = await premierMot();
    } catch (e) {
      if (arret.signal.aborted || !secourable(copie)) throw e;
      console.error("IA indisponible, Jacquot récite :", e);
      secours = true;
      mots = factice.repondre(copie, arret.signal);
      texte = await premierMot();
    }
  } catch (e) {
    await abandonner(e);
    return Response.json({ erreur: "Jacquot n'a pas répondu.", code: "adversaire" }, { status: 502 });
  }

  const flux = new ReadableStream<Uint8Array>({
    start(c) {
      c.enqueue(encodeur.encode(texte));
    },
    async pull(c) {
      try {
        const { done, value } = await mots.next();
        if (fini) return;
        if (done) {
          // L'arrêt peut finir le générateur en douceur : la phrase n'en est pas moins coupée.
          await cloturer(arret.signal.aborted);
          if (!arret.signal.aborted) c.close();
          return;
        }
        texte += value;
        c.enqueue(encodeur.encode(value));
      } catch (e) {
        if (fini) return;
        if (arret.signal.aborted) return cloturer(true);
        await abandonner(e);
        c.error(e);
      }
    },
    async cancel() {
      arret.abort();
      await cloturer(true);
    },
  });
  return new Response(flux, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
}
