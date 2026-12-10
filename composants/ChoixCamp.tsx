import { useEffect, useState } from "react";
import type { Vue } from "../lib/types.ts";
import type { Agir } from "./Jeu.tsx";
import { Entente, Pistolet } from "./dessin/Decor.tsx";
import { Oiseau } from "./dessin/Oiseau.tsx";
import { JACQUOT, PLUMAGES, type ClePlumage } from "./dessin/plumages.ts";
import { Perchoir, Scene } from "./Scene.tsx";
import { clic } from "./son.ts";

export function ChoixCamp({ partie, agir, plumage }: { partie: Vue; agir: Agir; plumage: ClePlumage }) {
  const [attente, setAttente] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [partie.etape]);

  async function faire(type: string, corps?: object) {
    clic();
    setAttente(true);
    await agir(type, corps);
    setAttente(false);
  }

  if (partie.etape === "camp")
    return (
      <Scene
        key="camp"
        className="question"
        sol={
          <>
            <p className="consigne">Toi, tu es plutôt :</p>
            <div className="finir">
              <button className="bouton geant" disabled={attente} onClick={() => faire("camp", { camp: "pour" })}>
                Pour
              </button>
              <button className="bouton geant" disabled={attente} onClick={() => faire("camp", { camp: "contre" })}>
                Contre
              </button>
            </div>
          </>
        }
      >
        <div className="colonne titre">
          <h1 className="pancarte">{partie.enonce}</h1>
        </div>
        <Perchoir>
          <div className="perche">
            <Oiseau plumage={JACQUOT} />
          </div>
          <div className="perche">
            <Oiseau plumage={PLUMAGES[plumage]} miroir humeur="pense" />
          </div>
        </Perchoir>
      </Scene>
    );

  return (
    <Scene
      key="pret"
      className="regles"
      sol={
        <>
          <button className="bouton corail large" disabled={attente} onClick={() => faire("demarrer")}>
            Commencer
          </button>
          <p className="consigne">
            Jacquot est {partie.camp === "pour" ? "contre" : "pour"}, et c'est lui qui commence.
          </p>
        </>
      }
    >
      <div className="colonne">
        <h1>Deux façons d'en finir</h1>
        <div className="deux">
          <section className="carte">
            <Pistolet />
            <div>
              <h2>Tirer</h2>
              <p>Tu cloues le bec à Jacquot. Tu gagnes, et ta position reste seule, sans rien prendre à la sienne.</p>
            </div>
          </section>
          <section className="carte">
            <Entente />
            <div>
              <h2>S'entendre</h2>
              <p>Vous cherchez une phrase que vous signez tous les deux, avec un peu de l'un et un peu de l'autre.</p>
            </div>
          </section>
        </div>
        <p className="consigne">
          Les deux boutons sont là dès la première seconde. Si tu n'y touches pas, vous cherchez la phrase au bout de cinq minutes.
        </p>
      </div>
    </Scene>
  );
}
