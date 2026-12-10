import { useEffect, useRef, useState } from "react";

// La reconnaissance vocale n'est pas dans les types du DOM : on décrit ce qu'on utilise.
type Reconnaissance = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
};

type Fenetre = Window & {
  SpeechRecognition?: new () => Reconnaissance;
  webkitSpeechRecognition?: new () => Reconnaissance;
};

/** Dictée par le navigateur. `recevoir` reçoit tout le texte dicté depuis le début de la prise. */
export function useDictee(recevoir: (texte: string) => void) {
  const [possible, setPossible] = useState(false);
  const [ecoute, setEcoute] = useState(false);
  const [refus, setRefus] = useState(false);
  const prise = useRef<Reconnaissance | null>(null);

  useEffect(() => {
    const f = window as Fenetre;
    setPossible(Boolean(f.SpeechRecognition ?? f.webkitSpeechRecognition));
    return () => prise.current?.abort();
  }, []);

  function basculer() {
    if (prise.current) {
      prise.current.stop();
      return;
    }
    const f = window as Fenetre;
    const Type = f.SpeechRecognition ?? f.webkitSpeechRecognition;
    if (!Type) return;
    const r = new Type();
    r.lang = "fr-FR";
    r.continuous = true;
    r.interimResults = true;
    r.onresult = (e) => recevoir(Array.from(e.results, (x) => x[0].transcript).join(""));
    r.onerror = (e) => setRefus(e.error === "not-allowed" || e.error === "service-not-allowed");
    r.onend = () => {
      prise.current = null;
      setEcoute(false);
    };
    prise.current = r;
    setRefus(false);
    setEcoute(true);
    r.start();
  }

  /** Arrête la prise et ignore ce qui pourrait encore arriver. */
  function couper() {
    if (!prise.current) return;
    prise.current.onresult = null;
    prise.current.abort();
  }

  return { possible, ecoute, refus, basculer, couper };
}

export function lire(texte: string) {
  if (!("speechSynthesis" in window)) return;
  const u = new SpeechSynthesisUtterance(texte);
  u.lang = "fr-FR";
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}

export function taire() {
  if ("speechSynthesis" in window) speechSynthesis.cancel();
}
