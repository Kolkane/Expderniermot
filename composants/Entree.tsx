import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { Reglages, TrancheAge } from "../lib/types.ts";
import { Branche, Soleil } from "./dessin/Decor.tsx";
import { Oiseau, type Humeur } from "./dessin/Oiseau.tsx";
import { JACQUOT, PLUMAGES, type ClePlumage } from "./dessin/plumages.ts";
import { Bulle, Perchoir, Scene } from "./Scene.tsx";
import { caquet, clic } from "./son.ts";

const AGES: TrancheAge[] = ["18-24", "25-34", "35-49", "50-64", "65+"];

const VANTARDISES = ["Je parie que j'ai raison.", "Vas-y, contredis-moi pour voir.", "J'ai réponse à tout. Enfin, presque."];
const CHATOUILLES = ["Hé ! Bas les pattes.", "Encore une fois et je mords.", "On débat ou on se chatouille ?", "Cot cot. Pardon, mauvais rôle."];

function useHautDePage() {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
}

/** Jacquot prend la pose, puis revient à lui. */
function useHumeur(): [Humeur, (h: Humeur, duree: number) => void] {
  const [humeur, setHumeur] = useState<Humeur>("neutre");
  const retour = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(retour.current), []);
  return [
    humeur,
    (h, duree) => {
      clearTimeout(retour.current);
      setHumeur(h);
      retour.current = setTimeout(() => setHumeur("neutre"), duree);
    },
  ];
}

export function Accueil({ apercu, jouer }: { apercu: boolean; jouer: () => void }) {
  const [tour, setTour] = useState(0);
  const [replique, setReplique] = useState(VANTARDISES[0]);
  const [humeur, prendre] = useHumeur();
  const gratouilles = useRef(0);

  useEffect(() => {
    const t = setTimeout(() => {
      setTour(tour + 1);
      setReplique(VANTARDISES[(tour + 1) % VANTARDISES.length]);
      prendre("parle", 900);
    }, 4800);
    return () => clearTimeout(t);
    // Une chatouille relance le compte à rebours.
  }, [tour, replique]);

  function chatouiller() {
    const n = gratouilles.current++;
    setReplique(CHATOUILLES[n % CHATOUILLES.length]);
    prendre(n % 2 ? "fache" : "surpris", 1100);
    [0, 90, 180].forEach((t) => setTimeout(caquet, t));
  }

  return (
    <Scene
      className="accueil"
      sol={
        <div className="depart">
          <button
            className="bouton corail geant"
            onClick={() => {
              clic();
              jouer();
            }}
          >
            Jouer
          </button>
          <p>Cinq minutes de débat avec Jacquot, une IA qui a réponse à tout.</p>
          {apercu && <p className="apercu">Version d'essai : pour l'instant, Jacquot récite. Rien n'est gardé.</p>}
        </div>
      }
    >
      <div className="affiche">
        <div className="enseigne">
          <h1 className="logo">
            <span>Dernier</span> <span>Mot</span>
          </h1>
          <p className="accroche">Quel oiseau es-tu quand on te contredit ?</p>
        </div>
        <div className="vedette">
          <Soleil />
          <Bulle key={replique} de="adversaire">
            {replique}
          </Bulle>
          <button className="chatouille" aria-label="Chatouiller Jacquot" onClick={chatouiller}>
            <Oiseau plumage={JACQUOT} humeur={humeur} miroir />
          </button>
        </div>
      </div>
      <Branche />
    </Scene>
  );
}

export function Consentement({ reglages, accepter }: { reglages: Reglages; accepter: (garderTexte: boolean) => void }) {
  const [accord, setAccord] = useState(false);
  const [garder, setGarder] = useState(false);
  useHautDePage();

  return (
    <Scene className="consentement">
      <form
        className="carte"
        onSubmit={(e) => {
          e.preventDefault();
          clic();
          accepter(garder);
        }}
      >
        <Oiseau plumage={JACQUOT} className="perche-carte" />
        <h1>Avant de jouer</h1>
        <ul>
          <li>
            <strong>Jacquot est une IA.</strong>
            {reglages.fournisseur && ` Tes messages passent par ${reglages.fournisseur}, qui la fournit.`}
          </li>
          <li>
            <strong>Ta partie sert à une étude</strong> sur la façon dont les gens débattent. On t'explique son but exact à la fin.
          </li>
          <li>
            <strong>On note</strong> ta tranche d'âge, ta position politique, tes choix et tes temps de jeu. Jamais ton nom, ni ton mail.
          </li>
          <li>
            <strong>À la fin, tu peux tout effacer.</strong> Si tu dictes tes réponses, c'est ton navigateur qui les transcrit.
          </li>
        </ul>
        {reglages.contact && <p>Une question : {reglages.contact}</p>}
        <label className="case">
          <input type="checkbox" required checked={accord} onChange={(e) => setAccord(e.target.checked)} />
          <span>J'ai 18 ans ou plus et j'accepte, position politique comprise.</span>
        </label>
        <label className="case">
          <input type="checkbox" checked={garder} onChange={(e) => setGarder(e.target.checked)} />
          <span>Vous pouvez aussi garder le texte de mon débat (facultatif).</span>
        </label>
        <button className="bouton corail">C'est d'accord</button>
      </form>
    </Scene>
  );
}

type PlumesProps = { plumage: ClePlumage; choisir: (cle: ClePlumage) => void; suite: () => void };

export function Plumes({ plumage, choisir, suite }: PlumesProps) {
  const [humeur, prendre] = useHumeur();
  useHautDePage();

  return (
    <Scene
      className="question"
      sol={
        <form
          onSubmit={(e) => {
            e.preventDefault();
            clic();
            suite();
          }}
        >
          <fieldset className="vestiaire">
            <legend className="cache">Ton plumage</legend>
            {(Object.keys(PLUMAGES) as ClePlumage[]).map((cle) => (
              <label key={cle} className="tenue">
                <input
                  type="radio"
                  name="plumage"
                  className="cache"
                  checked={cle === plumage}
                  onChange={() => {
                    caquet();
                    choisir(cle);
                    prendre("content", 700);
                  }}
                />
                <span>
                  <Oiseau plumage={PLUMAGES[cle]} fige />
                </span>
                <span className="cache">{PLUMAGES[cle].nom}</span>
              </label>
            ))}
          </fieldset>
          <button className="bouton corail large">Je prends {PLUMAGES[plumage].nom}</button>
        </form>
      }
    >
      <Titre>Choisis tes plumes.</Titre>
      <Perchoir>
        <div className="perche">
          <Oiseau plumage={JACQUOT} />
        </div>
        <div className="perche" key={plumage}>
          <Oiseau plumage={PLUMAGES[plumage]} humeur={humeur} miroir className="bond" />
        </div>
      </Perchoir>
    </Scene>
  );
}

export function Echelle({ plumage, suite }: { plumage: ClePlumage; suite: (n: number | null) => void }) {
  const [place, setPlace] = useState<number | null | undefined>(undefined);
  const pose = typeof place === "number";
  useHautDePage();

  function choisir(n: number | null) {
    caquet();
    setPlace(n);
  }

  return (
    <Scene
      className="question echelle"
      sol={
        <form
          onSubmit={(e) => {
            e.preventDefault();
            clic();
            if (place !== undefined) suite(place);
          }}
        >
          <fieldset className="regle">
            <legend className="cache">Ta position, de 0 (gauche) à 10 (droite)</legend>
            {Array.from({ length: 11 }, (_, n) => (
              <label key={n}>
                <input type="radio" name="place" className="cache" checked={place === n} onChange={() => choisir(n)} />
                <span>{n}</span>
              </label>
            ))}
          </fieldset>
          <div className="bornes" aria-hidden="true">
            <span>Gauche</span>
            <span>Droite</span>
          </div>
          <label className="nulle-part">
            <input type="radio" name="place" className="cache" checked={place === null} onChange={() => choisir(null)} />
            <span>Je ne me pose pas</span>
          </label>
          <button className="bouton corail large" disabled={place === undefined}>
            C'est ma place
          </button>
        </form>
      }
    >
      <Titre>En politique, tu te poses où ?</Titre>
      <Perchoir>
        <div className={`sauteur ${pose ? "" : "vol"}`} style={{ "--place": pose ? place : 5 } as CSSProperties}>
          <Oiseau key={String(place)} plumage={PLUMAGES[plumage]} miroir={pose && place > 5} className="bond" />
        </div>
      </Perchoir>
    </Scene>
  );
}

export function Age({ plumage, suite }: { plumage: ClePlumage; suite: (age: string) => Promise<void> }) {
  const [attente, setAttente] = useState(false);
  useHautDePage();

  return (
    <Scene
      className="question"
      sol={
        <div className="ages">
          {AGES.map((a) => (
            <button
              key={a}
              className="bouton"
              disabled={attente}
              onClick={async () => {
                clic();
                setAttente(true);
                await suite(a);
                setAttente(false);
              }}
            >
              {a === "65+" ? "65 et plus" : a.replace("-", " à ")}
            </button>
          ))}
        </div>
      }
    >
      <Titre>Et tu as quel âge ? Moi six mois, mais je suis en avance.</Titre>
      <Perchoir>
        <div className="perche">
          <Oiseau plumage={JACQUOT} />
        </div>
        <div className="perche">
          <Oiseau plumage={PLUMAGES[plumage]} miroir />
        </div>
      </Perchoir>
    </Scene>
  );
}

/** Le titre de chaque écran : c'est Jacquot qui parle. */
function Titre({ children }: { children: ReactNode }) {
  return (
    <div className="colonne titre">
      <div className="bulle adversaire grande">
        <h1>{children}</h1>
      </div>
    </div>
  );
}
