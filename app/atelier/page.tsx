import { notFound } from "next/navigation";
import { Oiseau, type Humeur } from "../../composants/dessin/Oiseau.tsx";
import { JACQUOT, PLUMAGES, PORTRAITS } from "../../composants/dessin/plumages.ts";
import { Entente, Pistolet, Soleil } from "../../composants/dessin/Decor.tsx";

/** Planche de dessin, pour travailler les personnages. Absente en production. */
export default function Atelier() {
  if (process.env.NODE_ENV === "production") notFound();
  const humeurs: Humeur[] = ["neutre", "parle", "pense", "content", "fache", "surpris", "triste", "bouche"];
  return (
    <main style={{ background: "#8fdbf5", display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10, padding: 10 }}>
      {humeurs.map((h) => (
        <div key={h} style={{ textAlign: "center" }}>
          <Oiseau plumage={JACQUOT} humeur={h} fige />
          {h}
        </div>
      ))}
      <div style={{ background: "#ffc83d" }}>
        <Oiseau plumage={JACQUOT} miroir fige />
      </div>
      {Object.entries(PLUMAGES).map(([n, p]) => (
        <div key={n} style={{ textAlign: "center" }}>
          <Oiseau plumage={p} fige />
          {p.nom}
        </div>
      ))}
      {Object.values(PORTRAITS).map((p) => (
        <div key={p.nom} style={{ textAlign: "center", background: p.fond, padding: 20 }}>
          <Oiseau plumage={p.plumage} humeur={p.humeur} fige />
          {p.nom}
        </div>
      ))}
      <Pistolet />
      <Entente />
      <Soleil />
    </main>
  );
}
