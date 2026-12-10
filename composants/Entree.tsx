import { useEffect, useState } from "react";
import type { Reglages } from "../lib/types.ts";

export function Accueil({ reglages, accepter }: { reglages: Reglages; accepter: (c: { garderTexte: boolean }) => void }) {
  const [accord, setAccord] = useState(false);
  const [garderTexte, setGarderTexte] = useState(false);

  return (
    <main>
      <h1 className="titre">
        <span className="adversaire">
          <span className="colonne large">Dernier</span>
        </span>{" "}
        <span className="joueur">
          <span className="colonne large">Mot</span>
        </span>
      </h1>

      <div className="colonne large page">
        {reglages.apercu && <p className="apercu">Version d'essai : l'adversaire est un script provisoire et rien n'est conservé.</p>}
        <p className="chapeau">Cinq minutes pour défendre votre avis face à une intelligence artificielle.</p>

        <div className="deux">
          <section>
            <h2>Comment ça se passe</h2>
            <p>Un sujet de société est tiré au sort. Vous êtes pour ou contre, votre adversaire prend l'autre côté.</p>
            <p>
              Vous débattez cinq minutes, au clavier ou à la voix. Ensuite, vous cherchez une phrase que vous pouvez signer tous les deux.
            </p>
            <p>
              À tout moment, vous pouvez <strong>tirer</strong>. Le débat s'arrête, vous gagnez, et votre position est retenue seule, sans rien prendre à
              celle d'en face.
            </p>
            <p>Comptez huit minutes. On ne joue qu'une fois.</p>
          </section>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              accepter({ garderTexte });
            }}
          >
            <h2>Ce que vous acceptez</h2>
            <p>
              Cette partie sert à une étude sur la façon dont les gens débattent. Son but précis vous sera expliqué à la fin, et vous pourrez alors effacer
              vos réponses.
            </p>
            <p>
              L'étude enregistre votre tranche d'âge, votre position politique, vos choix et vos temps de jeu. Elle ne demande ni votre nom, ni votre e-mail.
              {reglages.fournisseur && ` Vos messages sont transmis à ${reglages.fournisseur}, qui fournit l'intelligence artificielle.`} Si vous dictez,
              c'est votre navigateur qui transcrit, avec son propre service.
            </p>
            {reglages.contact && <p>Une question : {reglages.contact}</p>}

            <label className="case">
              <input type="checkbox" required checked={accord} onChange={(e) => setAccord(e.target.checked)} />
              <span>J'ai 18 ans ou plus et j'accepte de participer, position politique comprise.</span>
            </label>
            <label className="case">
              <input type="checkbox" checked={garderTexte} onChange={(e) => setGarderTexte(e.target.checked)} />
              <span>J'accepte aussi que le texte de mon débat soit conservé (facultatif).</span>
            </label>
            <button className="bouton">Participer</button>
          </form>
        </div>
      </div>
    </main>
  );
}

const AGES = ["18-24", "25-34", "35-49", "50-64", "65+"];

export function Profil({ participer }: { participer: (p: { echelle: number | null; age: string }) => Promise<void> }) {
  const [echelle, setEchelle] = useState<number | null | undefined>(undefined);
  const [age, setAge] = useState("");
  const [attente, setAttente] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <main className="colonne page">
      <h1>Avant de commencer</h1>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setAttente(true);
          await participer({ echelle: echelle ?? null, age });
          setAttente(false);
        }}
      >
        <fieldset>
          <legend>En politique, où vous situez-vous ?</legend>
          <div className="echelle">
            {Array.from({ length: 11 }, (_, n) => (
              <label key={n}>
                <input type="radio" name="echelle" required checked={echelle === n} onChange={() => setEchelle(n)} />
                <span>{n}</span>
              </label>
            ))}
          </div>
          <div className="bornes">
            <span>0, très à gauche</span>
            <span>10, très à droite</span>
          </div>
          <label className="choix">
            <input type="radio" name="echelle" required checked={echelle === null} onChange={() => setEchelle(null)} />
            <span>Je ne me situe pas</span>
          </label>
        </fieldset>

        <fieldset>
          <legend>Quel âge avez-vous ?</legend>
          <div className="rangee">
            {AGES.map((a) => (
              <label key={a} className="choix">
                <input type="radio" name="age" required checked={age === a} onChange={() => setAge(a)} />
                <span>{a === "65+" ? "65 ans ou plus" : `${a.replace("-", " à ")} ans`}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <button className="bouton" disabled={attente}>
          Découvrir mon sujet
        </button>
      </form>
    </main>
  );
}
