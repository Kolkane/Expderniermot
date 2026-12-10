import { useEffect, useRef, useState, type CSSProperties, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { lireHumeur } from "../lib/humeur.ts";
import type { HumeurJacquot, Vue } from "../lib/types.ts";
import { demander, ErreurJeu } from "./appels.ts";
import type { Agir } from "./Jeu.tsx";
import { Decor, Entente, Icone, Pistolet, Soleil } from "./dessin/Decor.tsx";
import { Oiseau, type Humeur } from "./dessin/Oiseau.tsx";
import { JACQUOT, PLUMAGES, type ClePlumage } from "./dessin/plumages.ts";
import { Bulle, Perchoir } from "./Scene.tsx";
import { caquet, changerMode, clic, lire, lireMode, taire, type ModeSon } from "./son.ts";
import { Tir } from "./Tir.tsx";
import { useDictee } from "./voix.ts";

type Props = {
  partie: Vue;
  setPartie: Dispatch<SetStateAction<Vue | null>>;
  agir: Agir;
  tirer: (coupe: string) => Promise<void>;
  rafraichir: () => Promise<void>;
  plumage: ClePlumage;
};

type Aparte = { texte: string; humeur: Humeur; passager?: boolean };

/** Ce que lâche Jacquot sans qu'on lui ait répondu. Les mêmes mots, au même moment, pour tout le monde. */
const SILENCE = 25_000;
const SILENCES = ["Alors, NOM ? Plus rien à dire ?", "Qui ne dit mot consent. Donc j'ai raison.", "Serait-ce moi qui t'ai cloué le bec ?"];
const ROMAN = "Tu écris un roman, NOM ?";
/** À mi-parcours, il se confie. */
const CONFIDENCE: Aparte = { texte: "Tu sais, NOM, avant, quand je parlais trop, on posait un drap sur ma cage. Alors j'aime bien qu'on me réponde.", humeur: "triste" };
const VISE = 4000;
const VISEES: Aparte[] = [
  { texte: "Hé ! J'ai vu ton aile bouger.", humeur: "surpris" },
  { texte: "Encore ? Je commence à me vexer, NOM.", humeur: "fache" },
  { texte: "Moi qui croyais qu'on s'entendait bien.", humeur: "triste" },
];

export function Debat({ partie, setPartie, agir, tirer, rafraichir, plumage }: Props) {
  const [brouillon, setBrouillon] = useState("");
  /** Réponse de Jacquot en train d'arriver ; null quand il se tait. */
  const [reponse, setReponse] = useState<string | null>(null);
  const [attente, setAttente] = useState(false);
  const [vise, setVise] = useState(false);
  const [aparte, setAparte] = useState<Aparte | null>(null);
  const [tape, frapper] = useFrappe();

  const flux = useRef<AbortController | null>(null);
  const fil = useRef<HTMLDivElement>(null);
  const dicte = useRef(false);
  const avantDictee = useRef("");
  const silences = useRef(0);
  const visees = useRef(0);
  const confie = useRef(false);
  const ecrit = useRef(false);
  const dictee = useDictee((texte) => {
    dicte.current = true;
    frapper();
    setBrouillon([avantDictee.current, texte.trim()].filter(Boolean).join(" "));
  });

  const enDebat = partie.etape === "debat";
  const reste = useChrono(partie, rafraichir, reponse !== null);
  const fini = enDebat && reste <= 0;
  const sansReponse = enDebat && !fini && reponse === null && partie.messages.at(-1)?.de === "joueur";
  const attendu = enDebat && !fini && reponse === null && !sansReponse;

  useEffect(() => {
    ecrit.current = Boolean(brouillon.trim());
  });

  function glisserUnMot(a: Aparte) {
    const texte = a.texte.replace("NOM", PLUMAGES[plumage].nom);
    setAparte({ ...a, texte });
    [0, 90, 180].forEach((t) => setTimeout(caquet, t));
    lire(texte);
  }

  // Jacquot s'impatiente quand on le laisse sans réponse.
  useEffect(() => {
    if (!attendu) return;
    const t = setTimeout(() => {
      if (silences.current >= SILENCES.length) return;
      glisserUnMot(ecrit.current ? { texte: ROMAN, humeur: "pense" } : { texte: SILENCES[silences.current], humeur: "neutre" });
      silences.current += 1;
    }, SILENCE);
    return () => clearTimeout(t);
  }, [attendu, partie.messages.length, aparte]);

  const moitie = enDebat && reste < partie.dureeDebat / 2;
  useEffect(() => {
    if (!moitie || !attendu || confie.current) return;
    const t = setTimeout(() => {
      confie.current = true;
      glisserUnMot(CONFIDENCE);
    }, 2500);
    return () => clearTimeout(t);
  }, [moitie, attendu]);

  // Une visée abandonnée : il l'a vue, il le dit, puis il se reprend.
  function viser(oui: boolean) {
    setVise(oui);
    if (oui || !attendu) return;
    glisserUnMot({ ...VISEES[visees.current % VISEES.length], passager: true });
    visees.current += 1;
  }

  useEffect(() => {
    if (!aparte?.passager) return;
    const t = setTimeout(() => setAparte(null), VISE);
    return () => clearTimeout(t);
  }, [aparte]);

  useEffect(() => {
    fil.current?.scrollTo({ top: fil.current.scrollHeight });
  }, [partie.messages.length, partie.propositions.length, partie.etape, reponse, attente, sansReponse, aparte]);

  useEffect(
    () => () => {
      flux.current?.abort();
      taire();
    },
    [],
  );

  async function debattre(relance: boolean) {
    const texte = brouillon.trim();
    if (reponse !== null || (!relance && !texte)) return;
    const voix = dicte.current;
    dictee.couper();
    dicte.current = false;
    taire();
    setAparte(null);
    if (!relance) {
      setBrouillon("");
      ajouter(setPartie, "joueur", texte);
    }
    setReponse("");
    const arret = new AbortController();
    flux.current = arret;
    try {
      const r = await demander("/api/partie/message", {
        method: "POST",
        body: JSON.stringify(relance ? { relance: true } : { texte, voix }),
        signal: arret.signal,
      });
      const lecteur = r.body!.pipeThrough(new TextDecoderStream()).getReader();
      let recu = "";
      for (;;) {
        const { done, value } = await lecteur.read();
        if (done) break;
        recu += value;
        caquet();
        setReponse(recu);
      }
      const dit = lireHumeur(recu);
      ajouter(setPartie, "adversaire", dit.texte.trim(), dit.humeur);
      lire(dit.texte);
    } catch (e) {
      if (!arret.signal.aborted && e instanceof ErreurJeu) await rafraichir();
    } finally {
      setReponse(null);
    }
  }

  /** Jacquot se tait, on passe à autre chose. Renvoie ce qu'il était en train de dire. */
  function couperCourt(): string {
    const coupe = lireHumeur(reponse ?? "").texte;
    flux.current?.abort();
    dictee.couper();
    taire();
    return coupe;
  }

  async function negocier(type: string, corps?: object) {
    clic();
    couperCourt();
    setAttente(true);
    const ok = await agir(type, corps);
    setAttente(false);
    if (ok) setBrouillon("");
  }

  function envoyer() {
    if (enDebat) void debattre(false);
    else if (brouillon.trim() && !attente) void negocier("proposer", { phrase: brouillon });
  }

  const derniere = partie.propositions.at(-1);
  const enAccord = partie.etape === "accord";
  const peutProposer = enAccord && partie.propositionsRestantes > 0;
  const relit = attente && peutProposer && Boolean(brouillon.trim());

  const dit = reponse === null ? null : lireHumeur(reponse);
  const jacasse = Boolean(dit?.texte) || (sansReponse && !attente);
  let humeur: Humeur = "neutre";
  if (vise) humeur = "surpris";
  else if ((dit && !dit.texte) || relit) humeur = "pense";
  else if (dit) humeur = dit.humeur;
  else if (enDebat) humeur = aparte?.humeur ?? partie.messages.at(-1)?.humeur ?? "neutre";

  const part = reste / partie.dureeDebat;
  const heure = !enDebat || part < 0.2 ? "soir" : part < 0.5 ? "dore" : "jour";

  let consigne: string | null = null;
  if (peutProposer) consigne = derniere ? "Encore un effort : ajuste ta phrase, ou signe la sienne." : "Écris une phrase que vous pouvez signer tous les deux.";
  else if (enAccord) consigne = "Tu as fait tes quatre propositions. Il reste la sienne.";
  else if (partie.etape === "impasse") consigne = "Pas de phrase commune.";

  return (
    <main className={`scene debat ${vise ? "vise" : ""}`} data-heure={heure}>
      <div className="ciel">
        <Decor />
        <header className="colonne entete">
          <Chrono reste={enDebat ? reste : null} />
          <div>
            <h1>{partie.enonce}</h1>
            <p>
              Toi {partie.camp}, Jacquot {partie.camp === "pour" ? "contre" : "pour"}.
            </p>
          </div>
          <BoutonSon />
        </header>

        <div className="fil" ref={fil} role="log" aria-label="Le débat" tabIndex={0}>
          <div className="colonne">
            {partie.messages.map((m, i) => (
              <Bulle key={i} de={m.de}>
                {m.texte}
              </Bulle>
            ))}
            {dit && (
              <Bulle de="adversaire" muet>
                {dit.texte || <Points />}
              </Bulle>
            )}
            {aparte && attendu && (
              <Bulle key={aparte.texte} de="adversaire">
                {aparte.texte}
              </Bulle>
            )}
            {sansReponse && (
              <Bulle de="adversaire">
                <p>Pardon, j'ai perdu le fil.</p>
                <button className="bouton petit" onClick={() => debattre(true)}>
                  Redemander à Jacquot
                </button>
              </Bulle>
            )}
            {!enDebat &&
              partie.propositions.map((x, i) => (
                <div key={`p${i}`} className="echange">
                  <Bulle de="joueur">
                    <p className="phrase">{x.phrase}</p>
                  </Bulle>
                  <Bulle de="adversaire">
                    <p>{x.reponse}</p>
                    {x.contre && <p className="phrase">{x.contre}</p>}
                    {x.contre && x === derniere && enAccord && !attente && (
                      <button className="bouton petit" onClick={() => negocier("signer")}>
                        Signer sa phrase
                      </button>
                    )}
                  </Bulle>
                </div>
              ))}
            {relit && (
              <Bulle de="adversaire" muet>
                <Points />
              </Bulle>
            )}
          </div>
        </div>

        <Perchoir>
          <div className="perche jacquot">
            <Oiseau plumage={JACQUOT} humeur={humeur} jacasse={jacasse} />
          </div>
          <div className="perche">
            <Oiseau plumage={PLUMAGES[plumage]} humeur={vise ? "fache" : tape ? "parle" : "neutre"} miroir />
            <Pistolet className="degaine" />
          </div>
        </Perchoir>
      </div>

      <div className="sol">
        <div className="colonne">
          {consigne && <p className="consigne">{consigne}</p>}
          {(enDebat || peutProposer) && (
            <form
              className="saisie"
              onSubmit={(e) => {
                e.preventDefault();
                envoyer();
              }}
            >
              <textarea
                aria-label={enDebat ? "Ton message" : "Votre phrase commune"}
                rows={2}
                maxLength={600}
                value={brouillon}
                placeholder={fini ? "Temps écoulé !" : enDebat ? "Réponds à Jacquot" : "Une phrase qui vous va à tous les deux"}
                disabled={fini || (enAccord && attente)}
                onChange={(e) => {
                  setBrouillon(e.target.value);
                  frapper();
                }}
                onKeyDown={(e) => {
                  if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
                  e.preventDefault();
                  envoyer();
                }}
              />
              {dictee.possible && (
                <button
                  type="button"
                  className="rond"
                  aria-label={dictee.ecoute ? "Arrêter la dictée" : "Dicter"}
                  aria-pressed={dictee.ecoute}
                  disabled={fini}
                  onClick={() => {
                    avantDictee.current = brouillon.trim();
                    dictee.basculer();
                  }}
                >
                  {Icone.micro}
                </button>
              )}
              <button className="rond plein" aria-label={enDebat ? "Envoyer" : "Proposer cette phrase"} disabled={fini || reponse !== null || attente || !brouillon.trim()}>
                {Icone.envoyer}
              </button>
            </form>
          )}
          {dictee.refus && <p className="consigne">Ton navigateur bloque le micro. Autorise-le pour dicter.</p>}

          <div className="finir">
            <Tir tirer={() => void tirer(couperCourt())} viser={viser} />
            {enDebat && (
              <button className="bouton finale" disabled={attente} onClick={() => negocier("accord")}>
                <Entente />
                <span>
                  S'entendre
                  <small>À deux</small>
                </span>
              </button>
            )}
            {enAccord &&
              (partie.peutRevenir && peutProposer ? (
                <button className="bouton finale" disabled={attente} onClick={() => negocier("revenir")}>
                  Revenir au débat
                </button>
              ) : (
                <button className="bouton finale" disabled={attente} onClick={() => negocier("renoncer")}>
                  Pas d'accord possible
                </button>
              ))}
            {partie.etape === "impasse" && partie.peutReprendre && (
              <button className="bouton finale" disabled={attente} onClick={() => negocier("reprendre")}>
                Encore cinq minutes
              </button>
            )}
            {partie.etape === "impasse" && (
              <button className="bouton finale" disabled={attente} onClick={() => negocier("arreter")}>
                En rester là
              </button>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}

function ajouter(setPartie: Props["setPartie"], de: "joueur" | "adversaire", texte: string, humeur?: HumeurJacquot) {
  setPartie((p) => p && { ...p, messages: [...p.messages, { de, texte, manche: p.manche, humeur }] });
}

/** Vrai tant que le joueur écrit : son oiseau ouvre le bec. */
function useFrappe(): [boolean, () => void] {
  const [tape, setTape] = useState(false);
  const fin = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(fin.current), []);
  return [
    tape,
    () => {
      clearTimeout(fin.current);
      setTape(true);
      fin.current = setTimeout(() => setTape(false), 500);
    },
  ];
}

/** Millisecondes restantes. À zéro, interroge le serveur jusqu'à ce qu'il ferme le débat. */
function useChrono(partie: Vue, rafraichir: () => Promise<void>, occupe: boolean): number {
  const [reste, setReste] = useState(partie.tempsRestant ?? 0);
  const { manche, etape, tempsRestant } = partie;
  const enDebat = etape === "debat";

  useEffect(() => {
    if (!enDebat || tempsRestant === null) return;
    const fin = performance.now() + tempsRestant;
    const battre = () => setReste(Math.max(0, fin - performance.now()));
    battre();
    const t = setInterval(battre, 250);
    return () => clearInterval(t);
  }, [enDebat, manche, tempsRestant]);

  const ecoule = enDebat && reste <= 0;
  useEffect(() => {
    // On laisse Jacquot finir sa phrase avant de passer à la suite.
    if (!ecoule || occupe) return;
    const t = setInterval(rafraichir, 800);
    return () => clearInterval(t);
  }, [ecoule, occupe, rafraichir]);

  return reste;
}

/** Le soleil fait l'horloge. Il se couche quand il faut s'entendre. */
function Chrono({ reste }: { reste: number | null }) {
  const s = Math.ceil((reste ?? 0) / 1000);
  return (
    <div className={`chrono ${reste !== null && s <= 20 ? "presse" : ""}`}>
      <Soleil />
      {reste !== null && (
        <span role="timer" aria-label={`Il reste ${Math.floor(s / 60)} minutes et ${s % 60} secondes`}>
          {Math.floor(s / 60)}:{String(s % 60).padStart(2, "0")}
        </span>
      )}
    </div>
  );
}

const MODES: Record<ModeSon, { icone: ReactNode; nom: string; suivant: ModeSon }> = {
  son: { icone: Icone.son, nom: "Bruitages", suivant: "voix" },
  voix: { icone: Icone.voix, nom: "Jacquot parle à voix haute", suivant: "muet" },
  muet: { icone: Icone.muet, nom: "Muet", suivant: "son" },
};

function BoutonSon() {
  const [mode, setMode] = useState<ModeSon>("son");
  useEffect(() => setMode(lireMode()), []);
  return (
    <button
      type="button"
      className="rond son"
      title={MODES[mode].nom}
      aria-label={`Son : ${MODES[mode].nom}`}
      onClick={() => {
        changerMode(MODES[mode].suivant);
        setMode(MODES[mode].suivant);
      }}
    >
      {MODES[mode].icone}
    </button>
  );
}

function Points() {
  return (
    <span className="points">
      {[0, 1, 2].map((i) => (
        <i key={i} style={{ "--i": i } as CSSProperties} />
      ))}
    </span>
  );
}
