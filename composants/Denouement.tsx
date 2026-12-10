import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Bilan, TypeIssue } from "../lib/types.ts";
import { BouchonVolant, Envol, Impact, Pistolet } from "./dessin/Decor.tsx";
import { Oiseau } from "./dessin/Oiseau.tsx";
import { JACQUOT, PLUMAGES, type ClePlumage } from "./dessin/plumages.ts";
import { Bulle, Perchoir, Scene } from "./Scene.tsx";
import { clic, fanfare, poc } from "./son.ts";

/** Temps de vol du bouchon, en millisecondes. Le même que dans la feuille de style. */
const VOL = 260;

const TITRES: Record<TypeIssue, string> = {
  tir: "Tu as le dernier mot.",
  accord: "Vous avez signé tous les deux.",
  desaccord: "Chacun sa branche.",
};

const ROUGES = [JACQUOT.corps, JACQUOT.ventre, JACQUOT.aile];

/** Plus la phrase est courte, plus elle s'affiche en grand. */
function taille(texte: string): number {
  if (texte.length < 40) return 1;
  if (texte.length < 100) return 0.85;
  return texte.length < 220 ? 0.62 : 0.5;
}

type Props = { type: TypeIssue; coupe: string; bilan: Bilan | null; plumage: ClePlumage; continuer: () => void };

/** Le dénouement, montré une fois. Tir et accord sont aussi spectaculaires l'un que l'autre. */
export function Denouement({ type, coupe, bilan, plumage, continuer }: Props) {
  const suite = useRef<HTMLButtonElement>(null);
  const [touche, setTouche] = useState(type !== "tir");
  const tir = type === "tir";
  const fache = type === "desaccord";
  const mot = tir ? bilan?.dernierMot : bilan?.phrase;
  const pret = Boolean(bilan);

  useEffect(() => {
    if (type === "accord") fanfare();
    if (type !== "tir") return;
    const t = setTimeout(() => {
      poc();
      setTouche(true);
    }, VOL);
    return () => clearTimeout(t);
  }, [type]);

  useEffect(() => suite.current?.focus({ preventScroll: true }), [pret]);

  const plumes = PLUMAGES[plumage];

  return (
    <Scene
      className={`denouement ${type}`}
      sol={
        <button
          ref={suite}
          className="bouton corail large"
          disabled={!pret}
          onClick={() => {
            clic();
            continuer();
          }}
        >
          Quel oiseau je suis ?
        </button>
      }
    >
      {pret && touche && (
        <div className="colonne tableau">
          <h1>{TITRES[type]}</h1>
          {tir && mot && (
            <div className="bulle joueur mot" style={{ "--taille": taille(mot) } as CSSProperties}>
              {mot}
            </div>
          )}
          {tir && !mot && <p className="sous">Sans en avoir dit un seul.</p>}
          {type === "accord" && mot && (
            <p className="banderole" style={{ "--taille": taille(mot) } as CSSProperties}>
              <span>{mot}</span>
            </p>
          )}
          {fache && <p className="sous">Pas de tir, pas de phrase. Le débat reste en l'air.</p>}
        </div>
      )}

      <Perchoir>
        <div className={`perche jacquot ${tir && touche ? "touche" : ""}`}>
          {tir && touche && (
            <Bulle de="adversaire" className="mmmf">
              {coupe && <span>{coupe.trim().split(/\s+/).slice(-9).join(" ")}… </span>}
              Mmmmf !
            </Bulle>
          )}
          <Oiseau plumage={JACQUOT} miroir={fache} humeur={tir ? (touche ? "bouche" : "surpris") : fache ? "fache" : "content"} />
          {tir && touche && (
            <>
              <Envol couleurs={ROUGES} />
              <Impact mot="POC !" />
            </>
          )}
        </div>
        {tir && !touche && <BouchonVolant className="bouchon-vole" />}
        {type === "accord" && <Envol couleurs={[...ROUGES, plumes.corps, plumes.aile, "#f78fa7"]} quantite={30} />}
        <div className="perche">
          <Oiseau plumage={plumes} miroir={!fache} humeur={fache || (tir && !touche) ? "fache" : "content"} />
          {tir && <Pistolet vide className="degaine" />}
        </div>
      </Perchoir>
    </Scene>
  );
}
