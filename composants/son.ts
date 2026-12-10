// Tous les bruitages sont fabriqués par le navigateur : aucun fichier à charger.

export type ModeSon = "son" | "voix" | "muet";

const CLE = "dm_son";
let mode: ModeSon = "son";
let ctx: AudioContext | null = null;

export function lireMode(): ModeSon {
  try {
    const garde = localStorage.getItem(CLE);
    if (garde === "son" || garde === "voix" || garde === "muet") mode = garde;
  } catch {}
  return mode;
}

export function changerMode(suivant: ModeSon) {
  mode = suivant;
  if (mode !== "voix") taire();
  try {
    localStorage.setItem(CLE, suivant);
  } catch {}
}

function audio(): AudioContext | null {
  if (mode === "muet") return null;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function note(type: OscillatorType, de: number, a: number, duree: number, volume: number, quand = 0) {
  const c = audio();
  if (!c) return;
  const t = c.currentTime + quand;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(de, t);
  o.frequency.exponentialRampToValueAtTime(a, t + duree);
  g.gain.setValueAtTime(volume, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + duree);
}

/** Un petit caquètement par mot de Jacquot. */
export function caquet() {
  if (mode === "voix") return;
  const f = 520 + Math.random() * 380;
  note("square", f, f * 1.25, 0.05, 0.025);
}

export const clic = () => note("sine", 420, 620, 0.07, 0.12);

export function poc() {
  note("sine", 950, 110, 0.13, 0.6);
  note("triangle", 240, 60, 0.18, 0.4, 0.01);
  // Et Jacquot qui proteste, le bec plein.
  [0.5, 0.68, 0.82].forEach((t, i) => note("sawtooth", 190 - i * 14, 150, 0.12, 0.05, t));
}

export function fanfare() {
  [523, 659, 784, 1047].forEach((f, i) => note("triangle", f, f, 0.3, 0.16, i * 0.11));
}

/** Le ressort qui se tend pendant l'appui. Renvoie de quoi l'arrêter. */
export function ressort(duree: number): () => void {
  const c = audio();
  if (!c) return () => {};
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = "triangle";
  o.frequency.setValueAtTime(140, c.currentTime);
  o.frequency.exponentialRampToValueAtTime(680, c.currentTime + duree / 1000);
  g.gain.value = 0.07;
  o.connect(g).connect(c.destination);
  o.start();
  return () => {
    g.gain.setTargetAtTime(0, c.currentTime, 0.015);
    o.stop(c.currentTime + 0.1);
  };
}

/** Jacquot lit sa réponse, avec une voix de perroquet. */
export function lire(texte: string) {
  if (mode !== "voix" || !("speechSynthesis" in window)) return;
  const u = new SpeechSynthesisUtterance(texte);
  u.lang = "fr-FR";
  u.pitch = 1.7;
  u.rate = 1.1;
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}

export function taire() {
  if ("speechSynthesis" in window) speechSynthesis.cancel();
}
