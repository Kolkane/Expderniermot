import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { Branche } from "../../../composants/dessin/Decor.tsx";
import { Oiseau } from "../../../composants/dessin/Oiseau.tsx";
import { NOMS, PORTRAITS, unOiseau } from "../../../composants/dessin/plumages.ts";
import type { Nom } from "../../../lib/types.ts";

// La page qu'on ouvre quand quelqu'un a partagé son oiseau.

type Props = { params: Promise<{ nom: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => NOMS.map((nom) => ({ nom }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const nom = (await params).nom as Nom;
  const title = `Quand on me contredit, je suis ${unOiseau(nom)}.`;
  const description = "Et toi, quel oiseau es-tu ?";
  return {
    title,
    description,
    openGraph: { title, description, locale: "fr_FR", type: "website", images: [{ url: `/cartes/${nom}-lien.png`, width: 1200, height: 630 }] },
  };
}

export default async function Page({ params }: Props) {
  const p = PORTRAITS[(await params).nom as Nom];
  return (
    <main className="resultat" style={{ "--fond": p.fond } as CSSProperties}>
      <section className="portrait seul">
        <h1>
          <small>Quand on me contredit, je suis {p.article}</small> {p.nom}
        </h1>
        <div className="modele">
          <Oiseau plumage={p.plumage} humeur={p.humeur} titre={p.nom} />
          <Branche />
        </div>
        <div className="legende">
          <p>Et toi ? Cinq minutes de débat avec Jacquot, et tu sauras quel oiseau tu es.</p>
          <div className="partage">
            <a className="bouton corail large" href="/">
              Jouer
            </a>
          </div>
        </div>
      </section>
    </main>
  );
}
