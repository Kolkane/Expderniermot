"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import type { Vue } from "../lib/types.ts";
import { Accueil, Profil } from "./Entree.tsx";
import { agir, creerPartie, ErreurJeu, lireEtat, type Etat } from "./appels.ts";
import { ChoixCamp } from "./ChoixCamp.tsx";
import { Debat } from "./Debat.tsx";
import { Fin, Rideau } from "./Fin.tsx";

export type Agir = (type: string, corps?: object) => Promise<boolean>;

export function Jeu() {
  const [etat, setEtat] = useState<Etat | null>(null);
  const [partie, setPartie] = useState<Vue | null>(null);
  const [profil, setProfil] = useState<{ garderTexte: boolean } | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  /** Le dénouement, montré une fois. `coupe` : ce que l'adversaire était en train de dire. */
  const [rideau, setRideau] = useState<{ tir: boolean; coupe: string } | null>(null);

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

  useEffect(() => void rafraichir(), [rafraichir]);

  const lancer = useCallback<Agir>(
    async (type, corps) => {
      setErreur(null);
      try {
        const suite = await agir(type, corps);
        if (suite.bilan?.type === "accord") setRideau({ tir: false, coupe: "" });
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
    setRideau({ tir: true, coupe });
    if (!(await lancer("tirer"))) setRideau(null);
  }

  async function participer(p: { echelle: number | null; age: string }) {
    setErreur(null);
    try {
      setPartie(await creerPartie({ ...p, ...profil, accepte: true }));
    } catch (e) {
      setErreur((e as Error).message);
    }
  }

  function rejouer() {
    setProfil(null);
    setPartie(null);
  }

  let ecran: ReactNode = null;
  if (!etat) {
    if (erreur) {
      ecran = (
        <main className="colonne page">
          <button className="bouton" onClick={rafraichir}>
            Réessayer
          </button>
        </main>
      );
    }
  } else if (rideau && (rideau.tir || partie?.bilan)) {
    ecran = <Rideau {...rideau} bilan={partie?.bilan ?? null} continuer={() => setRideau(null)} />;
  } else if (partie?.bilan) {
    ecran = <Fin partie={partie} bilan={partie.bilan} reglages={etat.reglages} rafraichir={rafraichir} rejouer={rejouer} />;
  } else if (partie?.etape === "camp" || partie?.etape === "pret") {
    ecran = <ChoixCamp partie={partie} agir={lancer} />;
  } else if (partie) {
    ecran = <Debat partie={partie} setPartie={setPartie} agir={lancer} tirer={tirer} rafraichir={rafraichir} />;
  } else if (etat.retiree) {
    ecran = (
      <main className="colonne page">
        <h1>Vos réponses sont effacées.</h1>
        <p>Il n'en reste rien dans l'étude. Vous pouvez fermer cette page.</p>
      </main>
    );
  } else if (profil) {
    ecran = <Profil participer={participer} />;
  } else {
    ecran = <Accueil reglages={etat.reglages} accepter={setProfil} />;
  }

  return (
    <>
      {ecran}
      {erreur && (
        <p className="erreur" role="alert">
          {erreur}
        </p>
      )}
    </>
  );
}
