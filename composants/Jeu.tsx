"use client";

import { useCallback, useEffect, useState, type CSSProperties, type ReactNode } from "react";
import type { TypeIssue, Vue } from "../lib/types.ts";
import { Accueil, Age, Consentement, Echelle, Plumes } from "./Entree.tsx";
import { agir, creerPartie, ErreurJeu, lireEtat, type Etat } from "./appels.ts";
import { ChoixCamp } from "./ChoixCamp.tsx";
import { Debat } from "./Debat.tsx";
import { Denouement } from "./Denouement.tsx";
import { PLUMAGES, type ClePlumage } from "./dessin/plumages.ts";
import { Resultat } from "./Resultat.tsx";
import { Scene } from "./Scene.tsx";

export type Agir = (type: string, corps?: object) => Promise<boolean>;

type Pas = "accueil" | "consentement" | "plumes" | "echelle" | "age";

const CLE_PLUMAGE = "dm_plumage";

export function Jeu() {
  const [etat, setEtat] = useState<Etat | null>(null);
  const [partie, setPartie] = useState<Vue | null>(null);
  const [pas, setPas] = useState<Pas>("accueil");
  const [garderTexte, setGarderTexte] = useState(false);
  const [echelle, setEchelle] = useState<number | null>(null);
  const [plumage, setPlumage] = useState<ClePlumage>("zazou");
  const [erreur, setErreur] = useState<string | null>(null);
  /** Le dénouement, montré une fois. `coupe` : ce que Jacquot était en train de dire. */
  const [denouement, setDenouement] = useState<{ type: TypeIssue; coupe: string } | null>(null);

  const rafraichir = useCallback(async () => {
    try {
      const e = await lireEtat();
      setEtat(e);
      setPartie(e.partie);
      setErreur(null);
    } catch (e) {
      setErreur((e as Error).message);
    }
  }, []);

  useEffect(() => {
    void rafraichir();
    try {
      const garde = localStorage.getItem(CLE_PLUMAGE);
      if (garde && garde in PLUMAGES) setPlumage(garde as ClePlumage);
    } catch {}
  }, [rafraichir]);

  useRegard();

  function choisirPlumage(cle: ClePlumage) {
    setPlumage(cle);
    try {
      localStorage.setItem(CLE_PLUMAGE, cle);
    } catch {}
  }

  const lancer = useCallback<Agir>(
    async (type, corps) => {
      setErreur(null);
      try {
        const suite = await agir(type, corps);
        if (suite.bilan && type !== "tirer") setDenouement({ type: suite.bilan.type, coupe: "" });
        setPartie(suite);
        return true;
      } catch (e) {
        // Le serveur fait foi : s'il refuse, c'est que l'écran est en retard.
        if (e instanceof ErreurJeu && e.code === "etape") await rafraichir();
        setErreur((e as Error).message);
        return false;
      }
    },
    [rafraichir],
  );

  async function tirer(coupe: string) {
    setDenouement({ type: "tir", coupe });
    if (!(await lancer("tirer"))) setDenouement(null);
  }

  async function participer(age: string) {
    setErreur(null);
    try {
      setPartie(await creerPartie({ echelle, age, garderTexte, accepte: true }));
    } catch (e) {
      setErreur((e as Error).message);
    }
  }

  function rejouer() {
    setPas("accueil");
    setPartie(null);
  }

  const entree = {
    accueil: () => <Accueil apercu={etat!.reglages.apercu} jouer={() => setPas("consentement")} />,
    consentement: () => (
      <Consentement
        reglages={etat!.reglages}
        accepter={(garder) => {
          setGarderTexte(garder);
          setPas("plumes");
        }}
      />
    ),
    plumes: () => <Plumes plumage={plumage} choisir={choisirPlumage} suite={() => setPas("echelle")} />,
    echelle: () => (
      <Echelle
        plumage={plumage}
        suite={(n) => {
          setEchelle(n);
          setPas("age");
        }}
      />
    ),
    age: () => <Age plumage={plumage} suite={participer} />,
  };

  let ecran: ReactNode = <Scene className="vide">{null}</Scene>;
  if (!etat) {
    if (erreur) {
      ecran = (
        <Scene className="vide">
          <button className="bouton corail" onClick={rafraichir}>
            Réessayer
          </button>
        </Scene>
      );
    }
  } else if (denouement && (denouement.type === "tir" || partie?.bilan)) {
    ecran = <Denouement {...denouement} bilan={partie?.bilan ?? null} plumage={plumage} continuer={() => setDenouement(null)} />;
  } else if (partie?.bilan) {
    ecran = <Resultat partie={partie} bilan={partie.bilan} reglages={etat.reglages} rafraichir={rafraichir} rejouer={rejouer} />;
  } else if (partie?.etape === "camp" || partie?.etape === "pret") {
    ecran = <ChoixCamp partie={partie} agir={lancer} plumage={plumage} />;
  } else if (partie) {
    ecran = <Debat partie={partie} setPartie={setPartie} agir={lancer} tirer={tirer} rafraichir={rafraichir} plumage={plumage} />;
  } else if (etat.retiree && !etat.reglages.rejouer) {
    ecran = (
      <Scene className="vide">
        <h1>C'est effacé.</h1>
        <p>Il ne reste rien de ta partie dans l'étude. Tu peux fermer cette page.</p>
      </Scene>
    );
  } else {
    ecran = entree[pas]();
  }

  return (
    <div className="jeu" style={{ "--bulle": PLUMAGES[plumage].bulle } as CSSProperties}>
      {ecran}
      {erreur && (
        <p className="erreur" role="alert">
          {erreur}
        </p>
      )}
    </div>
  );
}

/** Les oiseaux suivent le pointeur des yeux. */
function useRegard() {
  useEffect(() => {
    const suivre = (e: PointerEvent) => {
      const s = document.documentElement.style;
      s.setProperty("--rx", ((e.clientX / innerWidth) * 2 - 1).toFixed(2));
      s.setProperty("--ry", ((e.clientY / innerHeight) * 2 - 1).toFixed(2));
    };
    addEventListener("pointermove", suivre, { passive: true });
    return () => removeEventListener("pointermove", suivre);
  }, []);
}
