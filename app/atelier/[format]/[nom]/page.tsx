import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import { Branche, Soleil } from "../../../../composants/dessin/Decor.tsx";
import { Oiseau } from "../../../../composants/dessin/Oiseau.tsx";
import { JACQUOT, PORTRAITS } from "../../../../composants/dessin/plumages.ts";
import type { Nom } from "../../../../lib/types.ts";
import "./carte.css";

// Les images à partager, à photographier en 1080 x 1350 (post) ou 1200 x 630 (lien).
// Elles vivent dans public/cartes : à refaire si un oiseau change.

export default async function Carte({ params }: { params: Promise<{ format: string; nom: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const { format, nom } = await params;

  if (nom === "accueil")
    return (
      <div className="image lien accueil-carte" style={{ "--fond": "#8fdbf5" } as CSSProperties}>
        <div className="mots">
          <h1 className="logo">
            <span>Dernier</span>
            <span>Mot</span>
          </h1>
          <p>Quel oiseau es-tu quand on te contredit ?</p>
        </div>
        <Soleil />
        <Oiseau plumage={JACQUOT} miroir fige />
        <Branche />
      </div>
    );

  const p = PORTRAITS[nom as Nom];
  if (!p) notFound();
  const longueur = p.nom.length > 11 ? "tres-long" : p.nom.length > 8 ? "long" : "";
  return (
    <div className={`image ${format} ${longueur}`} style={{ "--fond": p.fond } as CSSProperties}>
      <div className="mots">
        <p>
          Quand on me contredit, {format === "lien" && <br />}je suis {p.article}
        </p>
        <h1>{p.nom}</h1>
        {format === "lien" && <p className="toi">Et toi ?</p>}
      </div>
      <Oiseau plumage={p.plumage} humeur={p.humeur} fige />
      <Branche />
      {format === "post" && (
        <div className="pied">
          <span className="logo">
            <span>Dernier</span> <span>Mot</span>
          </span>
          <span>Et toi ?</span>
        </div>
      )}
    </div>
  );
}
