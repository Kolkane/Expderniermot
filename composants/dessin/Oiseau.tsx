import { useId, type CSSProperties } from "react";

// Tous les oiseaux du jeu sortent de ce dessin : mêmes rondeurs, mêmes gros yeux, seuls
// changent les couleurs, la huppe, le bec et les accessoires. Ils regardent vers la droite ;
// `miroir` les retourne.

export type Humeur = "neutre" | "parle" | "pense" | "content" | "fache" | "bouche" | "surpris" | "triste";

type Huppe = "toupet" | "iroquois" | "crete" | "boucle" | "aigrette" | "chauve" | "calotte";
type Bec = "court" | "crochu" | "long" | "aigle";
type Accessoire = "noeud" | "lunettes" | "rameau" | "lettre" | "coeur" | "barbillon" | "masque" | "visage" | "plastron" | "moustache" | "nid";

export type Plumage = {
  corps: string;
  ventre: string;
  aile: string;
  queue: [string, string, string];
  bec: string;
  pattes?: string;
  /** Couleur de la tête, si elle diffère du corps. */
  tete?: string;
  huppe: Huppe;
  couleurHuppe?: string;
  formeBec: Bec;
  accessoires?: Accessoire[];
};

type Props = {
  plumage: Plumage;
  humeur?: Humeur;
  /** Il parle : son bec remue, quelle que soit son humeur. */
  jacasse?: boolean;
  miroir?: boolean;
  /** Reste immobile : pour les cartes et les vignettes. */
  fige?: boolean;
  className?: string;
  style?: CSSProperties;
  titre?: string;
};

const ENCRE = "#20303f";

export function Oiseau({ plumage: c, humeur = "neutre", jacasse, miroir, fige, className = "", style, titre }: Props) {
  const id = useId().replace(/:/g, "");
  const tete = c.tete ?? c.corps;
  const a = (x: Accessoire) => c.accessoires?.includes(x);
  const perroquet = c.formeBec === "crochu";
  const paupiere = a("visage") ? "#fff6e3" : tete;

  return (
    <svg
      viewBox="-24 -34 284 284"
      preserveAspectRatio="xMidYMax meet"
      className={`oiseau humeur-${humeur} ${miroir ? "retourne" : ""} ${fige ? "fige" : ""} ${jacasse ? "jacasse" : ""} ${className}`}
      style={style}
      role={titre ? "img" : undefined}
      aria-label={titre}
      aria-hidden={titre ? undefined : true}
    >
      <defs>
        <clipPath id={`corps${id}`}>
          <ellipse cx="112" cy="156" rx="78" ry="64" />
          <circle cx="132" cy="88" r="64" />
        </clipPath>
        <pattern id={`trame${id}`} width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
          <circle cx="4.5" cy="4.5" r="2.5" fill={ENCRE} />
        </pattern>
      </defs>

      <g className="o-pattes" stroke={c.pattes ?? c.bec} strokeWidth="8" strokeLinecap="round" fill="none">
        <path d="M96 208V232M96 232l-13 8M96 232v11M96 232l13 8" />
        <path d="M138 208V232M138 232l-13 8M138 232v11M138 232l13 8" />
      </g>

      <g className="o-tout">
        <g className="o-queue">
          <rect x="-96" y="-13" width="116" height="26" rx="13" fill={c.queue[2]} transform="translate(52 172) rotate(-42)" />
          <rect x="-104" y="-13" width="124" height="26" rx="13" fill={c.queue[1]} transform="translate(50 176) rotate(-24)" />
          <rect x="-96" y="-13" width="116" height="26" rx="13" fill={c.queue[0]} transform="translate(52 182) rotate(-6)" />
        </g>

        <Crete genre={c.huppe} couleur={c.couleurHuppe ?? tete} />

        <ellipse cx="112" cy="156" rx="78" ry="64" fill={c.corps} />
        <circle cx="132" cy="88" r="64" fill={tete} />
        <g clipPath={`url(#corps${id})`}>
          <ellipse cx="156" cy="184" rx="62" ry="60" fill={c.ventre} />
          {c.huppe === "calotte" && <path d="M56 78C60 14 120 8 150 14s62 44 46 58c-40-18-96-14-140 6Z" fill={c.couleurHuppe ?? ENCRE} />}
          {a("plastron") && <ellipse cx="164" cy="152" rx="50" ry="56" fill="#f4623a" />}
          {a("masque") && <path d="M60 92c40-28 100-34 150-18v34c-50-18-104-14-150 12Z" fill={ENCRE} />}
          {/* L'ombre tramée, comme une impression en deux passages. */}
          <path d="M20 60C34 130 50 196 132 222L20 240Z" fill={`url(#trame${id})`} opacity=".22" />
        </g>
        {a("visage") && <ellipse cx="156" cy="92" rx="50" ry="42" fill="#fff6e3" />}

        <g className="o-aile">
          <path d="M58 132c26-18 72-6 84 26 4 12 0 20-12 22 2 10-6 16-18 14 0 8-8 12-18 10-30-6-54-44-36-72Z" fill={c.aile} />
          <path d="M84 148c18 2 34 12 46 30M78 164c14 4 26 12 34 28" stroke={ENCRE} strokeOpacity=".28" strokeWidth="5" strokeLinecap="round" fill="none" />
        </g>

        {a("rameau") && <Rameau />}
        {a("noeud") && (
          <g className="o-noeud" transform="translate(158 182) rotate(-12)">
            <path d="M0 0C-12-18-30-20-36-12c-4 8-4 18 0 26C-28 20-12 16 0 0Z" fill="#f2c230" />
            <path d="M0 0C12-18 30-20 36-12c4 8 4 18 0 26C28 20 12 16 0 0Z" fill="#f2c230" />
            <circle r="9" fill="#e0792b" />
          </g>
        )}
        {a("coeur") && <path d="M170 178c-12-14-32-4-26 13 4 11 16 18 26 26 10-8 22-15 26-26 6-17-14-27-26-13Z" fill="#fff6e3" />}
        {a("lettre") && (
          <g transform="translate(168 186) rotate(-8)">
            <rect x="-34" y="-22" width="68" height="46" rx="5" fill="#fff6e3" />
            <path d="M-34-18 0 8 34-18" stroke={ENCRE} strokeWidth="5" strokeLinejoin="round" fill="none" />
            <circle cy="6" r="7" fill="#f4623a" />
          </g>
        )}
        {a("nid") && (
          <g>
            <path d="M0 196c60 22 170 22 232 0 8 40-40 56-116 56S-8 236 0 196Z" fill="#a9713f" />
            <path d="M14 212c60 18 150 18 204 2M26 230c60 14 130 14 182 0" stroke="#7d4f29" strokeWidth="6" strokeLinecap="round" fill="none" />
            <path d="M8 198-16 184M226 200l26-12M30 250l-14 10M200 248l18 10" stroke="#7d4f29" strokeWidth="6" strokeLinecap="round" />
          </g>
        )}
        {a("barbillon") && <path d="M176 132c10 4 14 22 6 32-10 4-18-6-18-16s4-18 12-16Z" fill={c.couleurHuppe} />}

        {!perroquet && <circle cx="112" cy="122" r="13" fill="#ff8f7a" opacity=".75" />}

        <Museau forme={c.formeBec} couleur={c.bec} bouche={humeur === "bouche"} />
        {a("moustache") && <path d="M118 112c-6 22-2 34 8 44 8-12 8-30 4-46Z" fill={ENCRE} />}

        <g className="o-yeux">
          <Oeil x={132} y={80} r={29} paupiere={paupiere} />
          <Oeil x={182} y={78} r={26} paupiere={paupiere} />
          {humeur === "fache" && <path d="M98 52 148 66M168 66l38-14" stroke={ENCRE} strokeWidth="9" strokeLinecap="round" />}
          {humeur === "triste" && <path d="M96 62 142 44M172 43l36 17" stroke={ENCRE} strokeWidth="9" strokeLinecap="round" />}
        </g>
        {a("lunettes") && (
          <g stroke={ENCRE} strokeWidth="7" fill="none">
            <circle cx="132" cy="80" r="33" />
            <circle cx="182" cy="78" r="30" />
            <path d="M99 76 70 70M165 78h-12" strokeLinecap="round" />
          </g>
        )}

        {humeur === "triste" && <path className="o-larme" d="M112 106c-9 14-12 24-3 29s17-7 3-29Z" fill="#7cd3f2" />}
        {humeur === "surpris" && <path className="o-sueur" d="M84 40c-8 12-10 22-2 26s14-6 2-26Z" fill="#7cd3f2" />}
        {humeur === "pense" && (
          <g className="o-pensees" fill="#fff">
            <circle cx="214" cy="26" r="6" />
            <circle cx="228" cy="6" r="9" />
            <circle cx="244" cy="-18" r="13" />
          </g>
        )}
      </g>
    </svg>
  );
}

function Oeil({ x, y, r, paupiere }: { x: number; y: number; r: number; paupiere: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="o-oeil">
        <clipPath id={`oeil${id}`}>
          <circle r={r} />
        </clipPath>
        <circle r={r} fill="#fff" />
        <g className="o-pupille">
          <circle cx="5" cy="2" r={r * 0.46} fill={ENCRE} />
          <circle cx={5 + r * 0.15} cy={2 - r * 0.17} r={r * 0.15} fill="#fff" />
        </g>
        <g clipPath={`url(#oeil${id})`}>
          <rect className="o-paupiere" x={-r - 2} y={-r - 2} width={2 * r + 4} height={2 * r + 4} fill={paupiere} />
          <rect className="o-paupiere-ombre" x={-r - 2} y={-r - 2} width={2 * r + 4} height={2 * r + 4} fill="#20303f" opacity=".12" />
        </g>
      </g>
      <g className="o-sourire">
        <circle r={r} fill={paupiere} />
        <path d={`M${-r * 0.62} ${r * 0.2}Q0 ${-r * 0.75} ${r * 0.62} ${r * 0.2}`} stroke={ENCRE} strokeWidth="8" strokeLinecap="round" fill="none" />
      </g>
    </g>
  );
}

function Museau({ forme, couleur, bouche }: { forme: Bec; couleur: string; bouche: boolean }) {
  // Le bas s'ouvre autour de (150, 122) quand l'oiseau parle.
  if (forme === "crochu")
    return (
      <g className="o-bec">
        <path className="o-bec-bas" d="M146 124c16-4 36 0 48 12 4 14-12 28-32 24-14-4-20-20-16-36Z" fill="#20303f" />
        {bouche && <Bouchon />}
        <path d="M134 108c8-18 34-26 58-18 28 8 42 34 34 66-1 6-6 8-9 4-8-16-24-26-48-28-22-2-40-8-35-24Z" fill={couleur} />
        <path d="M172 98c16 0 30 10 38 26" stroke="#fff" strokeOpacity=".55" strokeWidth="7" strokeLinecap="round" fill="none" />
      </g>
    );
  if (forme === "aigle")
    return (
      <g className="o-bec">
        <path className="o-bec-bas" d="M144 122c18 0 38 2 52 8-6 14-24 20-40 16-10-4-14-14-12-24Z" fill={couleur} style={{ filter: "brightness(.82)" }} />
        <path d="M136 108c10-12 36-14 58-8 24 6 38 22 34 42-2 8-8 8-11 2-5-9-14-14-30-14-24 0-58-4-51-22Z" fill={couleur} />
      </g>
    );
  if (forme === "long")
    return (
      <g className="o-bec">
        <path className="o-bec-bas" d="M144 120c30 2 60 4 92 0-26 16-58 24-84 18-8-4-10-10-8-18Z" fill={couleur} style={{ filter: "brightness(.82)" }} />
        <path d="M138 108c14-10 34-10 52-6 26 6 50 12 66 16 3 2 3 5-1 6-32 4-76 4-106-2-10-2-16-8-11-14Z" fill={couleur} />
      </g>
    );
  return (
    <g className="o-bec">
      <path className="o-bec-bas" d="M146 122c16 2 32 2 48 0-4 16-18 24-32 22-10-2-16-10-16-22Z" fill={couleur} style={{ filter: "brightness(.82)" }} />
      <path d="M138 110c8-12 26-16 42-10 18 6 32 14 42 22 2 3 0 5-4 5-24 2-50 2-70-3-9-2-14-8-10-14Z" fill={couleur} />
    </g>
  );
}

function Crete({ genre, couleur }: { genre: Huppe; couleur: string }) {
  switch (genre) {
    case "toupet":
      return <path d="M112 34C92 18 92-8 106-10c8 0 12 14 14 24C120-6 130-26 142-22c10 4 4 24-2 36 12-10 26-12 28-2 2 10-16 20-30 26Z" fill={couleur} />;
    case "iroquois":
      return <path d="M78 56C58 40 60 22 76 24c-4-20 8-32 24-20 4-18 24-24 32-6 14-12 30-4 28 14 14-4 22 10 12 24Z" fill={couleur} />;
    case "crete":
      return <path d="M88 42C70 22 80 2 98 10 98-12 122-18 130 0c8-18 32-12 30 8 18-6 26 14 12 32Z" fill={couleur} />;
    case "boucle":
      return <path d="M130 30c-4-20 10-36 26-32 14 4 14 24 0 24-8 0-10-8-5-11" stroke={couleur} strokeWidth="11" strokeLinecap="round" fill="none" />;
    case "aigrette":
      return (
        <g stroke={couleur} strokeWidth="10" strokeLinecap="round" fill={couleur}>
          <path d="M110 32C100 14 82 4 64 4M124 28c-4-18-14-32-30-40M140 28c2-16 0-32-8-48" fill="none" />
          <circle cx="62" cy="4" r="7" />
          <circle cx="92" cy="-14" r="7" />
          <circle cx="131" cy="-22" r="7" />
        </g>
      );
    default:
      return null;
  }
}

function Rameau() {
  return (
    <g transform="translate(196 136) rotate(14)">
      <path d="M-14-8C10 0 34 2 58-6" stroke="#3f7d4e" strokeWidth="6" strokeLinecap="round" fill="none" />
      {[
        [8, -12, -30],
        [26, 12, 24],
        [38, -14, -24],
        [54, 8, 30],
      ].map(([x, y, r]) => (
        <ellipse key={x} cx={x} cy={y} rx="14" ry="8" fill="#58a867" transform={`rotate(${r} ${x} ${y})`} />
      ))}
    </g>
  );
}

function Bouchon() {
  return (
    <g className="o-bouchon" transform="translate(168 146) rotate(24) scale(1.15)">
      <path d="M0-24h44q8 0 8 8v32q0 8-8 8H0q-6-24 0-48Z" fill="#d9a066" />
      <ellipse cx="50" cy="0" rx="9" ry="23" fill="#edc18c" />
      <g fill="#a9713f">
        <circle cx="14" cy="-10" r="3" />
        <circle cx="28" cy="8" r="4" />
        <circle cx="32" cy="-14" r="2.5" />
        <circle cx="10" cy="12" r="2.5" />
      </g>
    </g>
  );
}
