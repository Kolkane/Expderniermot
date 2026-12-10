import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Bilan, Reglages, Vue } from "../lib/types.ts";
import { effacer } from "./appels.ts";

/** Plus la phrase est courte, plus elle s'affiche en grand. */
function taille(texte: string): number {
  if (texte.length < 45) return 1;
  if (texte.length < 110) return 0.7;
  return texte.length < 220 ? 0.5 : 0.36;
}

type RideauProps = { tir: boolean; coupe: string; bilan: Bilan | null; continuer: () => void };

/** Le dénouement : un tir couvre l'écran de la couleur du joueur, un accord mélange les deux. */
export function Rideau({ tir, coupe, bilan, continuer }: RideauProps) {
  const suite = useRef<HTMLButtonElement>(null);
  const mot = tir ? bilan?.dernierMot : bilan?.phrase;

  useEffect(() => suite.current?.focus({ preventScroll: true }), [bilan]);

  return (
    <main className={`rideau ${tir ? "coup" : "melange"}`}>
      {bilan && (
        <div className="colonne large">
          <h1>{tir ? "Vous avez le dernier mot." : "Vous avez signé tous les deux."}</h1>
          {mot && (
            <p className="mot" style={{ "--taille": taille(mot) } as CSSProperties}>
              {mot}
            </p>
          )}
          {tir && coupe && <p className="coupe">Votre adversaire disait : « {coupe.trim()}</p>}
          <button ref={suite} className="bouton" onClick={continuer}>
            Continuer
          </button>
        </div>
      )}
    </main>
  );
}

const TITRES = {
  tir: "Vous avez arrêté le débat.",
  accord: "Vous avez trouvé un accord.",
  desaccord: "Vous n'avez pas trouvé d'accord.",
};

function duree(s: number): string {
  const m = Math.floor(s / 60);
  const reste = `${s % 60} s`;
  return m ? `${m} min ${reste}` : reste;
}

type FinProps = { partie: Vue; bilan: Bilan; reglages: Reglages; rafraichir: () => Promise<void>; rejouer: () => void };

export function Fin({ partie, bilan, reglages, rafraichir, rejouer }: FinProps) {
  const [effacement, setEffacement] = useState<"non" | "demande" | "echec">("non");

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  async function confirmer() {
    try {
      await effacer();
      await rafraichir();
    } catch {
      setEffacement("echec");
    }
  }

  return (
    <main className="colonne page">
      <h1>{TITRES[bilan.type]}</h1>
      <dl>
        <dt>Le sujet</dt>
        <dd>{partie.enonce}</dd>
        <dt>Votre camp</dt>
        <dd>{partie.camp === "pour" ? "Pour" : "Contre"}</dd>
        <dt>La durée</dt>
        <dd>
          {duree(bilan.secondes)}
          {bilan.manches > 1 && ", en deux manches"}
        </dd>
        <dt>Vos messages</dt>
        <dd>{bilan.messagesJoueur}</dd>
        {bilan.phrase && (
          <>
            <dt>La phrase commune</dt>
            <dd>{bilan.phrase}</dd>
          </>
        )}
      </dl>

      <h2>Ce que cherche l'étude</h2>
      {bilan.objet.map((p) => (
        <p key={p}>{p}</p>
      ))}

      <h2>Vos réponses</h2>
      {effacement === "non" ? (
        <>
          <p>Maintenant que vous savez, vous pouvez les laisser à l'étude ou les effacer. Si vous fermez cette page, elles sont gardées.</p>
          <div className="rangee">
            <button className="bouton clair" onClick={() => setEffacement("demande")}>
              Effacer mes réponses
            </button>
            {reglages.rejouer && (
              <button className="bouton clair" onClick={rejouer}>
                Rejouer (mode test)
              </button>
            )}
          </div>
        </>
      ) : (
        <>
          <p>{effacement === "echec" ? "L'effacement a échoué. Réessayez." : "C'est définitif : votre partie disparaîtra de l'étude."}</p>
          <div className="rangee">
            <button className="bouton" onClick={confirmer}>
              Effacer définitivement
            </button>
            <button className="bouton clair" onClick={() => setEffacement("non")}>
              Les garder
            </button>
          </div>
        </>
      )}
      {reglages.contact && <p className="note">Une question sur l'étude : {reglages.contact}</p>}
    </main>
  );
}
