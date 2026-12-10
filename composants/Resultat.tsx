import { useEffect, useState, type CSSProperties } from "react";
import type { Bilan, Nom, Reglages, Vue } from "../lib/types.ts";
import { effacer } from "./appels.ts";
import { Branche } from "./dessin/Decor.tsx";
import { Oiseau } from "./dessin/Oiseau.tsx";
import { PORTRAITS, unOiseau } from "./dessin/plumages.ts";
import { fanfare } from "./son.ts";

const ISSUES = { tir: "Tu as tiré.", accord: "Vous avez signé.", desaccord: "Pas d'accord." };

function duree(s: number): string {
  const m = Math.floor(s / 60);
  const reste = `${s % 60} s`;
  return m ? `${m} min ${reste}` : reste;
}

type Props = { partie: Vue; bilan: Bilan; reglages: Reglages; rafraichir: () => Promise<void>; rejouer: () => void };

export function Resultat({ partie, bilan, reglages, rafraichir, rejouer }: Props) {
  const [effacement, setEffacement] = useState<"non" | "demande" | "echec">("non");
  const [but, setBut] = useState(false);
  const portrait = PORTRAITS[bilan.oiseau];

  useEffect(() => {
    window.scrollTo(0, 0);
    fanfare();
  }, []);

  async function confirmer() {
    try {
      await effacer();
      await rafraichir();
    } catch {
      setEffacement("echec");
    }
  }

  return (
    <main className="resultat" style={{ "--fond": portrait.fond } as CSSProperties}>
      <section className="portrait">
        <h1>
          <small>Tu es {portrait.article}</small> {portrait.nom}
        </h1>
        <div className="modele">
          <Oiseau plumage={portrait.plumage} humeur={portrait.humeur} titre={portrait.nom} />
          <Branche />
        </div>
        <div className="legende">
          <p>{portrait.texte}</p>
          <Partage nom={bilan.oiseau} />
        </div>
      </section>

      <section className="papier">
        <div className="colonne">
          <h2>Ce que cherche l'étude</h2>
          {but ? (
            bilan.objet.map((p) => <p key={p}>{p}</p>)
          ) : (
            <>
              <p>Tu filmes, tu streames ? Attends d'être hors direct pour lire : ceux qui le savent avant de jouer ne comptent plus.</p>
              <div className="rangee">
                <button className="bouton petit blanc" onClick={() => setBut(true)}>
                  Lire le but de l'étude
                </button>
              </div>
            </>
          )}

          <h2>Ta partie</h2>
          <p>
            « {partie.enonce} » Tu étais {partie.camp}. {ISSUES[bilan.type]} Le tout en {duree(bilan.secondes)}
            {bilan.manches > 1 && " et deux manches"}, avec {bilan.messagesJoueur > 1 ? `${bilan.messagesJoueur} messages` : bilan.messagesJoueur ? "un seul message" : "zéro message"}.
          </p>
          {bilan.phrase && <p className="phrase">{bilan.phrase}</p>}

          <h2>Tes réponses</h2>
          {effacement === "non" ? (
            <>
              <p>Tu peux les laisser à l'étude ou les effacer. Si tu fermes cette page, elles sont gardées.</p>
              <div className="rangee">
                <button className="bouton petit blanc" onClick={() => setEffacement("demande")}>
                  Effacer mes réponses
                </button>
                {reglages.rejouer && (
                  <button className="bouton petit" onClick={rejouer}>
                    Rejouer
                  </button>
                )}
              </div>
            </>
          ) : (
            <>
              <p>{effacement === "echec" ? "L'effacement a échoué. Réessaie." : "C'est définitif : ta partie disparaîtra de l'étude."}</p>
              <div className="rangee">
                <button className="bouton petit corail" onClick={confirmer}>
                  Effacer pour de bon
                </button>
                <button className="bouton petit blanc" onClick={() => setEffacement("non")}>
                  Les garder
                </button>
              </div>
            </>
          )}
          {reglages.contact && <p>Une question sur l'étude : {reglages.contact}</p>}
        </div>
      </section>
    </main>
  );
}

function Partage({ nom }: { nom: Nom }) {
  const [natif, setNatif] = useState(false);
  const [copie, setCopie] = useState(false);
  const [lien, setLien] = useState("");

  useEffect(() => {
    setLien(`${location.origin}/oiseau/${nom}`);
    setNatif("share" in navigator);
  }, [nom]);

  const texte = `Quand on me contredit, je suis ${unOiseau(nom)}. Et toi ?`;

  async function copier() {
    try {
      await navigator.clipboard.writeText(`${texte} ${lien}`);
      setCopie(true);
      setTimeout(() => setCopie(false), 2500);
    } catch {
      prompt("Copie ce lien :", lien);
    }
  }

  return (
    <div className="partage">
      {natif && (
        <button className="bouton corail large" onClick={() => void navigator.share({ text: texte, url: lien }).catch(() => {})}>
          Partager mon oiseau
        </button>
      )}
      <div className="rangee">
        <button className={`bouton petit ${natif ? "blanc" : "corail"}`} onClick={copier}>
          {copie ? "C'est copié" : "Copier le lien"}
        </button>
        <a className="bouton petit blanc" href={`https://wa.me/?text=${encodeURIComponent(`${texte} ${lien}`)}`} target="_blank" rel="noreferrer">
          WhatsApp
        </a>
        <a className="bouton petit blanc" href={`/cartes/${nom}.png`} download={`dernier-mot-${nom}.png`}>
          Image
        </a>
      </div>
      <span className="cache" role="status">
        {copie && "Lien copié."}
      </span>
    </div>
  );
}
