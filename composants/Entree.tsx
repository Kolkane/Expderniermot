import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { Reglages, TrancheAge } from "../lib/types.ts";
import { Branche, Soleil } from "./dessin/Decor.tsx";
import { Oiseau, type Humeur } from "./dessin/Oiseau.tsx";
import { JACQUOT, PLUMAGES, type ClePlumage } from "./dessin/plumages.ts";
import { Bulle, Perchoir, Scene } from "./Scene.tsx";
import { caquet, clic } from "./son.ts";

const AGES: TrancheAge[] = ["18-24", "25-34", "35-49", "50-64", "65+"];

const VANTARDISES = ["Je parie que j'ai raison.", "Vas-y, contredis-moi pour voir.", "Moi, changer d'avis ? Jamais."];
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

export function Accueil({ jouer }: { jouer: () => void }) {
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
          <p>Cinq minutes de débat avec Jacquot.</p>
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

const MILIEU = 5;

/** Ce qu'entend une personne qui ne voit pas le curseur. */
function dire(place: number): string {
  if (place >= 4.5 && place <= 5.5) return "Au centre";
  const bord = place < MILIEU ? "gauche" : "droite";
  const ecart = Math.abs(place - MILIEU);
  return ecart > 4 ? `Tout à ${bord}` : ecart > 2 ? `À ${bord}` : `Plutôt à ${bord}`;
}

/** La position politique : un curseur sans chiffre. L'oiseau vole tant qu'on ne l'a pas posé. */
export function Curseur({ plumage, suite }: { plumage: ClePlumage; suite: (place: number | null) => void }) {
  const [place, setPlace] = useState<number | null>(null);
  const [vole, setVole] = useState(true);
  const [versGauche, setVersGauche] = useState(false);
  const atterrissage = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(atterrissage.current), []);
  useHautDePage();

  function glisser(vers: number) {
    const n = Math.min(10, Math.max(0, vers));
    const avant = place ?? MILIEU;
    if (n !== avant) setVersGauche(n < avant);
    if (Math.round(n) !== Math.round(avant)) caquet();
    setPlace(n);
    setVole(true);
    clearTimeout(atterrissage.current);
    atterrissage.current = setTimeout(() => setVole(false), 250);
  }

  return (
    <Scene
      className="question placement"
      sol={
        <form
          onSubmit={(e) => {
            e.preventDefault();
            clic();
            if (place !== null) suite(place);
          }}
        >
          <input
            type="range"
            className={`curseur ${place === null ? "intact" : ""}`}
            aria-label="Ta position, de la gauche à la droite"
            aria-valuetext={place === null ? "Pas encore posé" : dire(place)}
            min={0}
            max={10}
            step={0.1}
            value={place ?? MILIEU}
            onPointerDown={() => place === null && glisser(MILIEU)}
            onChange={(e) => glisser(Number(e.target.value))}
            onKeyDown={(e) => {
              const pas = { ArrowLeft: -0.5, ArrowDown: -0.5, ArrowRight: 0.5, ArrowUp: 0.5, " ": 0 }[e.key];
              if (pas === undefined) return;
              e.preventDefault();
              glisser((place ?? MILIEU) + pas);
            }}
          />
          <div className="bornes" aria-hidden="true">
            <span>Gauche</span>
            <span>Droite</span>
          </div>
          <button className="bouton corail large" disabled={place === null}>
            C'est ma place
          </button>
          <button
            type="button"
            className="bouton blanc petit sans-place"
            onClick={() => {
              clic();
              suite(null);
            }}
          >
            Je ne me pose pas
          </button>
        </form>
      }
    >
      <Titre>En politique, tu te poses où ?</Titre>
      <Perchoir>
        <div className={`sauteur ${vole ? "vol" : ""}`} style={{ "--part": (place ?? MILIEU) / 10 } as CSSProperties}>
          <Oiseau plumage={PLUMAGES[plumage]} miroir={versGauche} />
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
      <Titre>Et tu as quel âge, {PLUMAGES[plumage].nom} ? Moi six mois, mais je suis en avance.</Titre>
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
