import type { CSSProperties, ReactNode } from "react";
import { Branche, Decor } from "./dessin/Decor.tsx";

type Props = { className?: string; style?: CSSProperties; sol?: ReactNode; children: ReactNode };

/** Tous les écrans du jeu : le ciel où on parle, le sol où on appuie. */
export function Scene({ className = "", style, sol, children }: Props) {
  return (
    <main className={`scene ${className}`} style={style}>
      <div className="ciel">
        <Decor />
        {children}
      </div>
      {sol && (
        <div className="sol">
          <div className="colonne">{sol}</div>
        </div>
      )}
    </main>
  );
}

export function Perchoir({ children }: { children: ReactNode }) {
  return (
    <div className="perchoir">
      <div className="colonne perches">{children}</div>
      <Branche />
    </div>
  );
}

/** Pas de ligne qui commence par un point d'interrogation ou un guillemet. */
const insecable = (t: string) => t.replace(/ (?=[?!:;»])/g, "\u00a0").replace(/« /g, "«\u00a0");

type BulleProps = { de: "joueur" | "adversaire"; muet?: boolean; className?: string; children: ReactNode };

export function Bulle({ de, muet, className = "", children }: BulleProps) {
  return (
    <div className={`bulle ${de} ${className}`} aria-hidden={muet}>
      <span className="cache">{de === "joueur" ? "Toi :" : "Jacquot :"} </span>
      {typeof children === "string" ? insecable(children) : children}
    </div>
  );
}
