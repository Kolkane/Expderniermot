import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { agir } from "./appels.ts";
import { Pistolet } from "./dessin/Decor.tsx";
import { ressort } from "./son.ts";

/** Temps d'appui pour tirer : assez long pour qu'on ne tire jamais par accident. */
const APPUI = 900;

const declenche = (e: KeyboardEvent) => e.key === " " || e.key === "Enter";

/** L'avancée de l'appui est lue par toute la scène : le bouton, le pistolet, Jacquot. */
const afficher = (part: number) => document.documentElement.style.setProperty("--appui", String(part));

export function Tir({ tirer, viser }: { tirer: () => void; viser: (oui: boolean) => void }) {
  const debut = useRef<number | null>(null);
  const image = useRef(0);
  const taireRessort = useRef(() => {});
  const [confirmer, setConfirmer] = useState(false);
  // L'appui dure : à l'arrivée, il faut la version du moment, pas celle du début de l'appui.
  const action = useRef(tirer);
  useEffect(() => {
    action.current = tirer;
  });

  function appuyer() {
    if (debut.current !== null) return;
    debut.current = performance.now();
    taireRessort.current = ressort(APPUI);
    viser(true);
    const suivre = () => {
      if (debut.current === null) return;
      const part = (performance.now() - debut.current) / APPUI;
      afficher(Math.min(1, part));
      if (part < 1) {
        image.current = requestAnimationFrame(suivre);
        return;
      }
      debut.current = null;
      taireRessort.current();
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
    taireRessort.current();
    afficher(0);
    viser(false);
  }

  useEffect(
    () => () => {
      cancelAnimationFrame(image.current);
      taireRessort.current();
      afficher(0);
    },
    [],
  );

  return (
    <button
      type="button"
      className="bouton finale tir"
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
      <Pistolet />
      <span>
        {confirmer ? "Confirmer" : "Tirer"}
        <small id="aide-tir">Reste appuyé</small>
      </span>
    </button>
  );
}
