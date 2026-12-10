import { useState } from "react";
import type { Vue } from "../lib/types.ts";
import type { Agir } from "./Jeu.tsx";

export function ChoixCamp({ partie, agir }: { partie: Vue; agir: Agir }) {
  const [attente, setAttente] = useState(false);

  async function faire(type: string, corps?: object) {
    setAttente(true);
    await agir(type, corps);
    setAttente(false);
  }

  return (
    <main className="colonne page">
      <h1 className="enonce">{partie.enonce}</h1>
      {partie.etape === "camp" ? (
        <>
          <p>Vous êtes plutôt :</p>
          <div className="rangee">
            <button className="bouton" disabled={attente} onClick={() => faire("camp", { camp: "pour" })}>
              Pour
            </button>
            <button className="bouton" disabled={attente} onClick={() => faire("camp", { camp: "contre" })}>
              Contre
            </button>
          </div>
        </>
      ) : (
        <>
          <p>
            Vous êtes {partie.camp}. Votre adversaire est {partie.camp === "pour" ? "contre" : "pour"}, et il parle en premier.
          </p>
          <p>Vous pouvez tirer dès la première seconde, ou ne jamais le faire. Le chronomètre part quand vous commencez.</p>
          <button className="bouton" disabled={attente} onClick={() => faire("demarrer")}>
            Commencer le débat
          </button>
        </>
      )}
    </main>
  );
}
