import { useEffect, useRef, useState, type CSSProperties, type Dispatch, type ReactNode, type SetStateAction } from "react";
import type { Vue } from "../lib/types.ts";
import { demander, ErreurJeu } from "./appels.ts";
import type { Agir } from "./Jeu.tsx";
import { Tir } from "./Tir.tsx";
import { lire, taire, useDictee } from "./voix.ts";

type Props = {
  partie: Vue;
  setPartie: Dispatch<SetStateAction<Vue | null>>;
  agir: Agir;
  tirer: (coupe: string) => Promise<void>;
  rafraichir: () => Promise<void>;
};

export function Debat({ partie, setPartie, agir, tirer, rafraichir }: Props) {
  const [brouillon, setBrouillon] = useState("");
  /** Réponse de l'adversaire en train d'arriver ; null quand il se tait. */
  const [reponse, setReponse] = useState<string | null>(null);
  const [echec, setEchec] = useState(false);
  const [attente, setAttente] = useState(false);
  const [vocal, setVocal] = useState(false);

  const flux = useRef<AbortController | null>(null);
  const fil = useRef<HTMLDivElement>(null);
  const dicte = useRef(false);
  const avantDictee = useRef("");
  const dictee = useDictee((texte) => {
    dicte.current = true;
    setBrouillon([avantDictee.current, texte.trim()].filter(Boolean).join(" "));
  });

  const enDebat = partie.etape === "debat";
  const reste = useChrono(partie, rafraichir, reponse !== null);
  const fini = enDebat && reste <= 0;

  useEffect(() => {
    fil.current?.scrollTo({ top: fil.current.scrollHeight });
  }, [partie.messages.length, partie.propositions.length, partie.etape, reponse, attente]);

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
    setEchec(false);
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
        setReponse(recu);
      }
      ajouter(setPartie, "adversaire", recu.trim());
      if (vocal) lire(recu);
    } catch (e) {
      if (arret.signal.aborted) return;
      if (e instanceof ErreurJeu) await rafraichir();
      setEchec(true);
    } finally {
      setReponse(null);
    }
  }

  async function negocier(type: string, corps?: object) {
    setAttente(true);
    const ok = await agir(type, corps);
    setAttente(false);
    if (ok) setBrouillon("");
  }

  function proposer() {
    if (brouillon.trim() && !attente) void negocier("proposer", { phrase: brouillon });
  }

  function declencher() {
    const coupe = reponse ?? "";
    flux.current?.abort();
    dictee.couper();
    taire();
    void tirer(coupe);
  }

  const derniere = partie.propositions.at(-1);
  const peutProposer = partie.etape === "accord" && partie.propositionsRestantes > 0;

  return (
    <main className="arene">
      <header className="adversaire">
        <div className="colonne entete">
          <div>
            <h1>{partie.enonce}</h1>
            <p>
              Vous êtes {partie.camp}, votre adversaire est {partie.camp === "pour" ? "contre" : "pour"}.
            </p>
          </div>
          {enDebat && <Horloge reste={reste} duree={partie.dureeDebat} />}
        </div>
      </header>

      <div className="fil" ref={fil} role="log" aria-label="Le débat" tabIndex={0}>
        {partie.messages.map((m, i) => (
          <Bande key={i} de={m.de}>
            <p>{m.texte}</p>
          </Bande>
        ))}
        {reponse !== null && (
          <Bande de="adversaire" muet>
            <p>{reponse || <span className="attente">réfléchit</span>}</p>
          </Bande>
        )}
        {echec && reponse === null && enDebat && !fini && (
          <Bande de="adversaire">
            <p>Pas de réponse cette fois.</p>
            <button className="bouton clair" onClick={() => debattre(true)}>
              Redemander sa réponse
            </button>
          </Bande>
        )}
        {!enDebat &&
          partie.propositions.map((x, i) => (
            <div key={`p${i}`}>
              <Bande de="joueur">
                <p>Je propose : « {x.phrase} »</p>
              </Bande>
              <Bande de="adversaire">
                <p>{x.reponse}</p>
                {x.contre && <p className="phrase">« {x.contre} »</p>}
                {x.contre && x === derniere && partie.etape === "accord" && !attente && (
                  <button className="bouton clair" onClick={() => negocier("signer")}>
                    Signer cette phrase
                  </button>
                )}
              </Bande>
            </div>
          ))}
        {attente && peutProposer && (
          <Bande de="adversaire" muet>
            <p>
              <span className="attente">relit votre phrase</span>
            </p>
          </Bande>
        )}
      </div>

      <footer className="joueur">
        <div className="colonne">
          {enDebat && (
            <form
              className="saisie"
              onSubmit={(e) => {
                e.preventDefault();
                void debattre(false);
              }}
            >
              <Champ
                libelle="Votre message"
                valeur={brouillon}
                changer={setBrouillon}
                indication={fini ? "Le temps est écoulé" : "Répondez à votre adversaire"}
                inactif={fini}
                envoyer={() => debattre(false)}
              />
              <div className="actions">
                {dictee.possible && (
                  <button
                    type="button"
                    className="bouton clair"
                    aria-pressed={dictee.ecoute}
                    disabled={fini}
                    onClick={() => {
                      avantDictee.current = brouillon.trim();
                      dictee.basculer();
                    }}
                  >
                    {dictee.ecoute ? "Arrêter la dictée" : "Dicter"}
                  </button>
                )}
                <button className="bouton clair" disabled={fini || reponse !== null || !brouillon.trim()}>
                  Envoyer
                </button>
              </div>
              {dictee.refus && <p className="note">Votre navigateur bloque le micro. Autorisez-le pour dicter.</p>}
            </form>
          )}

          {partie.etape === "accord" && (
            <form
              className="saisie"
              onSubmit={(e) => {
                e.preventDefault();
                proposer();
              }}
            >
              <p className="consigne">
                {peutProposer
                  ? "Le temps est écoulé. Écrivez une phrase que vous pouvez signer tous les deux."
                  : "Vous avez fait vos quatre propositions. Il reste la sienne."}
              </p>
              {peutProposer && (
                <Champ
                  libelle="Votre phrase commune"
                  valeur={brouillon}
                  changer={setBrouillon}
                  indication="Une phrase qui vous va à tous les deux"
                  inactif={attente}
                  envoyer={proposer}
                />
              )}
              <div className="actions">
                <button type="button" className="bouton clair" disabled={attente} onClick={() => negocier("renoncer")}>
                  Pas d'accord possible
                </button>
                {peutProposer && (
                  <button className="bouton clair" disabled={attente || !brouillon.trim()}>
                    Proposer
                  </button>
                )}
              </div>
            </form>
          )}

          {partie.etape === "impasse" && (
            <div className="saisie">
              <p className="consigne">Vous n'avez pas trouvé de phrase commune.</p>
              <div className="actions">
                <button className="bouton clair" disabled={attente} onClick={() => negocier("arreter")}>
                  En rester là
                </button>
                {partie.peutReprendre && (
                  <button className="bouton clair" disabled={attente} onClick={() => negocier("reprendre")}>
                    Reprendre le débat
                  </button>
                )}
              </div>
            </div>
          )}

          <Tir tirer={declencher} />

          {enDebat && (
            <label className="case petite">
              <input
                type="checkbox"
                checked={vocal}
                onChange={(e) => {
                  setVocal(e.target.checked);
                  if (!e.target.checked) taire();
                }}
              />
              <span>Écouter votre adversaire à voix haute</span>
            </label>
          )}
        </div>
      </footer>
    </main>
  );
}

function ajouter(setPartie: Props["setPartie"], de: "joueur" | "adversaire", texte: string) {
  setPartie((p) => p && { ...p, messages: [...p.messages, { de, texte, manche: p.manche }] });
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
    // On laisse l'adversaire finir sa phrase avant de passer à la suite.
    if (!ecoule || occupe) return;
    const t = setInterval(rafraichir, 800);
    return () => clearInterval(t);
  }, [ecoule, occupe, rafraichir]);

  return reste;
}

function Horloge({ reste, duree }: { reste: number; duree: number }) {
  const s = Math.ceil(reste / 1000);
  return (
    <div className="horloge" style={{ "--part": reste / duree } as CSSProperties}>
      <span role="timer" aria-label={`Il reste ${Math.floor(s / 60)} minutes et ${s % 60} secondes`}>
        {Math.floor(s / 60)}:{String(s % 60).padStart(2, "0")}
      </span>
    </div>
  );
}

function Bande({ de, muet, children }: { de: "joueur" | "adversaire"; muet?: boolean; children: ReactNode }) {
  return (
    <div className={`bande ${de}`} aria-hidden={muet}>
      <div className="colonne">
        <p className="qui">{de === "joueur" ? "Vous" : "Votre adversaire"}</p>
        {children}
      </div>
    </div>
  );
}

type ChampProps = {
  libelle: string;
  valeur: string;
  changer: (v: string) => void;
  indication: string;
  inactif: boolean;
  envoyer: () => void;
};

function Champ({ libelle, valeur, changer, indication, inactif, envoyer }: ChampProps) {
  return (
    <textarea
      aria-label={libelle}
      rows={2}
      maxLength={600}
      value={valeur}
      placeholder={indication}
      disabled={inactif}
      onChange={(e) => changer(e.target.value)}
      onKeyDown={(e) => {
        if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
        e.preventDefault();
        envoyer();
      }}
    />
  );
}
