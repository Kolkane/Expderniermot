import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { agir } from "./appels.ts";

/** Temps d'appui pour tirer : assez long pour qu'on ne tire jamais par accident. */
const APPUI = 900;

const declenche = (e: KeyboardEvent) => e.key === " " || e.key === "Enter";

export function Tir({ tirer }: { tirer: () => void }) {
  const bouton = useRef<HTMLButtonElement>(null);
  const debut = useRef<number | null>(null);
  const image = useRef(0);
  const [confirmer, setConfirmer] = useState(false);
  // L'appui dure : à l'arrivée, il faut la version du moment, pas celle du début de l'appui.
  const action = useRef(tirer);
  useEffect(() => {
    action.current = tirer;
  });

  const afficher = (part: number) => bouton.current?.style.setProperty("--appui", String(part));

  function appuyer() {
    if (debut.current !== null) return;
    debut.current = performance.now();
    const suivre = () => {
      if (debut.current === null) return;
      const part = (performance.now() - debut.current) / APPUI;
      afficher(Math.min(1, part));
      if (part < 1) {
        image.current = requestAnimationFrame(suivre);
        return;
      }
      debut.current = null;
      navigator.vibrate?.(60);
      action.current();
    };
    suivre();
  }

  function relacher() {
    if (debut.current === null) return;
    // Une hésitation : on la note, sans jamais gêner le jeu si l'envoi échoue.
    agir("amorce", { duree: performance.now() - debut.current }).catch(() => {});
    debut.current = null;
    cancelAnimationFrame(image.current);
    afficher(0);
  }

  useEffect(() => () => cancelAnimationFrame(image.current), []);

  return (
    <div className="zone-tir">
      <button
        ref={bouton}
        type="button"
        className="tir"
        aria-describedby="aide-tir"
        onPointerDown={(e) => e.button === 0 && appuyer()}
        onPointerUp={relacher}
        onPointerLeave={relacher}
        onPointerCancel={relacher}
        onBlur={relacher}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          if (!declenche(e)) return;
          e.preventDefault();
          if (!e.repeat) appuyer();
        }}
        onKeyUp={(e) => {
          if (!declenche(e)) return;
          e.preventDefault();
          relacher();
        }}
        onClick={(e) => {
          // Un clic sans souris ni clavier vient d'une aide technique, qui ne sait pas maintenir.
          if (e.detail !== 0) return;
          if (confirmer) tirer();
          else setConfirmer(true);
        }}
      >
        <span>{confirmer ? "Confirmer" : "TIRER"}</span>
      </button>
      <p id="aide-tir">Maintenez appuyé pour arrêter le débat et gagner.</p>
    </div>
  );
}
