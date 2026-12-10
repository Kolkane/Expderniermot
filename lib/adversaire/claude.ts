// L'adversaire de l'étude. Payant à l'usage : ne s'active que si une clé ANTHROPIC_API_KEY est posée.
import Anthropic from "@anthropic-ai/sdk";
import type { Partie } from "../types.ts";
import { CONSIGNE_DE_JUGEMENT, CONSIGNE_DE_PHASE, CONSIGNE_DU_DRAP, CONSIGNE_VISE, consigneGenerale } from "./consignes.ts";
import type { Adversaire, Verdict } from "./index.ts";

const MODELE = process.env.DM_MODELE ?? "claude-haiku-5-5";

type MessageApi = Anthropic.Beta.BetaMessageParam;

let client: Anthropic | undefined;
const api = () => (client ??= new Anthropic({ timeout: 45_000, maxRetries: 1 }));

/** Reconstruit le fil à l'identique à chaque appel, pour que le cache de l'API serve. */
export function historique(p: Partie): MessageApi[] {
  const fil: { le: number; messages: MessageApi[] }[] = [];
  const drap = p.messages.find((m) => m.de === "joueur" && m.phase && m.phase !== "ferme");
  for (const m of p.messages) {
    const consigne = CONSIGNE_DE_PHASE[m.phase ?? "ferme"] + (m === drap ? CONSIGNE_DU_DRAP : "") + (m.vise ? CONSIGNE_VISE : "");
    fil.push({
      le: m.le,
      messages:
        m.de === "adversaire"
          ? [{ role: "assistant", content: `[${m.humeur ?? "neutre"}] ${m.texte}` }]
          : [
              { role: "user", content: m.texte },
              { role: "system", content: consigne },
            ],
    });
  }
  for (const x of p.propositions) {
    fil.push({
      le: x.le,
      messages: [
        { role: "user", content: `Je propose cette phrase : « ${x.phrase} »` },
        { role: "assistant", content: x.contre ? `${x.reponse} « ${x.contre} »` : x.reponse },
      ],
    });
  }
  const plat = fil.sort((a, b) => a.le - b.le).flatMap((f) => f.messages);
  // Une consigne doit être suivie d'une réponse ou clore le fil. Un message resté sans
  // réponse perd donc la sienne.
  const propre = plat.filter((m, i) => m.role !== "system" || !plat[i + 1] || plat[i + 1].role === "assistant");
  return [{ role: "user", content: "Le débat commence. À toi d'ouvrir." }, ...propre];
}

function requete(p: Partie, messages: MessageApi[]) {
  const modele = p.modele ?? MODELE;
  return {
    model: modele,
    max_tokens: 4000,
    // Haiku n'a pas de modèle de secours côté serveur.
    ...(!modele.includes("haiku") && { betas: ["server-side-fallback-2026-07-01" as const], fallbacks: "default" as const }),
    cache_control: { type: "ephemeral" as const },
    system: consigneGenerale(p),
    messages,
  };
}

const SCHEMA = {
  type: "object",
  properties: {
    accepte: { type: "boolean" },
    reponse: { type: "string" },
    contre: { type: "string" },
  },
  required: ["accepte", "reponse", "contre"],
  additionalProperties: false,
};

export const claude: Adversaire = {
  nom: "claude",
  modele: MODELE,
  async *repondre(p, signal) {
    const flux = api().beta.messages.stream({ ...requete(p, historique(p)), output_config: { effort: "low" } }, { signal });
    for await (const e of flux) {
      if (e.type === "content_block_delta" && e.delta.type === "text_delta") yield e.delta.text;
    }
  },
  async juger(p, phrase): Promise<Verdict> {
    const fil = historique(p).filter((m, i, t) => m.role !== "system" || i < t.length - 1);
    const reponse = await api().beta.messages.create({
      ...requete(p, [
        ...fil,
        { role: "user", content: `Je propose cette phrase : « ${phrase} »` },
        { role: "system", content: CONSIGNE_DE_JUGEMENT },
      ]),
      output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA } },
    });
    if (reponse.stop_reason !== "end_turn") throw new Error(`Réponse incomplète : ${reponse.stop_reason}`);
    const texte = reponse.content.map((b) => (b.type === "text" ? b.text : "")).join("");
    const v = JSON.parse(texte) as { accepte: boolean; reponse: string; contre: string };
    return { accepte: v.accepte, reponse: v.reponse, contre: v.accepte ? null : v.contre || null };
  },
};
