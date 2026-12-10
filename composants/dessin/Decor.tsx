import type { CSSProperties } from "react";

const ENCRE = "#20303f";

export function Soleil({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="-100 -100 200 200" className={`soleil ${className}`} aria-hidden="true">
      <g className="rayons" fill="#ffc83d">
        {Array.from({ length: 12 }, (_, i) => (
          <path key={i} d="M-11-66Q0-104 11-66Z" transform={`rotate(${i * 30})`} stroke="#ffc83d" strokeWidth="8" strokeLinejoin="round" />
        ))}
      </g>
      <circle r="62" fill="#ffc83d" />
    </svg>
  );
}

function Nuage({ style }: { style: CSSProperties }) {
  return (
    <svg viewBox="0 0 200 90" className="nuage" style={style} aria-hidden="true">
      <path d="M36 84a30 30 0 0 1-4-60 46 46 0 0 1 82-10 36 36 0 0 1 54 26 24 24 0 0 1 2 44Z" fill="#fff" />
    </svg>
  );
}

/** Le ciel et les collines, derrière tout le reste. */
export function Decor() {
  return (
    <div className="decor" aria-hidden="true">
      <Nuage style={{ top: "9%", left: "-4%", width: "clamp(110px, 20vw, 230px)" }} />
      <Nuage style={{ top: "24%", left: "72%", width: "clamp(90px, 15vw, 180px)", animationDelay: "-14s" }} />
      <Nuage style={{ top: "46%", left: "22%", width: "clamp(70px, 10vw, 130px)", animationDelay: "-30s" }} />
      <svg viewBox="0 0 1200 300" preserveAspectRatio="none" className="collines">
        <path d="M0 150C160 40 330 60 520 150S900 250 1200 90V300H0Z" fill="#a9dba0" />
        <path d="M0 220C220 110 420 250 660 190S1040 120 1200 200V300H0Z" fill="#86cb8b" />
      </svg>
    </div>
  );
}

export function Branche() {
  return (
    <svg viewBox="0 0 1600 90" preserveAspectRatio="xMidYMid slice" className="branche" aria-hidden="true">
      <g fill="#5fae6e">
        {[
          [90, 8, -34],
          [142, 66, 28],
          [760, 6, -28],
          [818, 70, 30],
          [1490, 10, -30],
          [1440, 70, 22],
        ].map(([x, y, r]) => (
          <ellipse key={x} cx={x} cy={y} rx="34" ry="16" transform={`rotate(${r} ${x} ${y})`} />
        ))}
      </g>
      <path d="M-20 30C200 14 420 46 800 34S1380 20 1620 40V60C1380 48 1100 60 800 60S200 46-20 64Z" fill="#8a5a3c" />
      <path d="M120 40c80-6 150 0 220 4M620 46c90 2 160-2 240-2M1120 42c90-6 160-2 230 2" stroke="#6b432b" strokeWidth="5" strokeLinecap="round" fill="none" />
    </svg>
  );
}

/** Le pistolet à bouchon, qui vise vers la droite. */
export function Pistolet({ vide, className = "" }: { vide?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 170 110" className={`pistolet ${className}`} aria-hidden="true">
      {!vide && <path d="M128 26h26q8 0 8 8v10q0 8-8 8h-26Z" fill="#d9a066" />}
      <path d="M62 30H26Q10 30 8 46L2 86q-2 14 12 15l14 1q12 0 15-12l7-28h16Z" fill="#8a5a3c" />
      <path d="M62 64c0 22 8 28 26 24 10-3 10-14 10-24" stroke={ENCRE} strokeWidth="6" fill="none" />
      <path d="M78 62c0 8 1 13 6 16" stroke={ENCRE} strokeWidth="6" strokeLinecap="round" fill="none" />
      <rect x="46" y="20" width="90" height="38" rx="14" fill="#2f9fd0" />
      <rect x="62" y="20" width="11" height="38" fill="#ffc83d" />
      <rect x="112" y="20" width="11" height="38" fill="#ffc83d" />
      <path d="M44 22q-8-14 6-18 10-2 12 18Z" fill={ENCRE} />
      <circle cx="26" cy="52" r="6" fill="#ffc83d" />
    </svg>
  );
}

export function BouchonVolant({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 60 50" className={className} aria-hidden="true">
      <path d="M4 12Q6 2 14 2h32q10 0 10 10v26q0 10-10 10H14Q6 48 4 38Z" fill="#d9a066" />
      <g fill="#a9713f">
        <circle cx="20" cy="16" r="3" />
        <circle cx="36" cy="30" r="4" />
        <circle cx="42" cy="14" r="3" />
        <circle cx="18" cy="34" r="3" />
      </g>
    </svg>
  );
}

export function Plume({ couleur, style, className = "" }: { couleur: string; style?: CSSProperties; className?: string }) {
  return (
    <svg viewBox="0 0 40 90" className={`plume ${className}`} style={style} aria-hidden="true">
      <path d="M20 2C40 18 40 52 22 72 4 54 0 20 20 2Z" fill={couleur} />
      <path d="M20 14 22 88" stroke="#fff" strokeOpacity=".7" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

/** Une feuille, deux plumes pour la signer. */
export function Entente({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 140 100" className={className} aria-hidden="true">
      <g transform="rotate(-5 70 60)">
        <rect x="10" y="26" width="120" height="68" rx="10" fill="#d8effb" />
        <path d="M26 46h66M26 62h40" stroke={ENCRE} strokeOpacity=".45" strokeWidth="7" strokeLinecap="round" />
      </g>
      <g transform="translate(40 4) rotate(-20) scale(.95)">
        <path d="M20 2C40 18 40 52 22 72 4 54 0 20 20 2Z" fill="#e4502a" />
        <path d="M20 14 23 94" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
      </g>
      <g transform="translate(76 -10) rotate(18) scale(.95)">
        <path d="M20 2C40 18 40 52 22 72 4 54 0 20 20 2Z" fill="#2f9fd0" />
        <path d="M20 14 23 94" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** Le nuage d'impact, façon bande dessinée. */
export function Impact({ mot }: { mot: string }) {
  return (
    <svg viewBox="-110 -80 220 160" className="impact" aria-hidden="true">
      <path d="M-104 4-66-18-84-56-38-44-14-76 10-46 52-70 48-34 98-30 70 4 104 34 58 36 56 70 18 50-12 76-34 46-82 58-70 24Z" fill="#fff" />
      <text textAnchor="middle" y="19" fontSize="56" fill="#f4623a" transform="rotate(-8)">
        {mot}
      </text>
    </svg>
  );
}

/** Des plumes ou des feuilles qui volent. Positions figées : pas de hasard au rendu. */
export function Envol({ couleurs, quantite = 22, className = "" }: { couleurs: string[]; quantite?: number; className?: string }) {
  return (
    <div className={`envol ${className}`} aria-hidden="true">
      {Array.from({ length: quantite }, (_, i) => {
        const angle = i * 2.39996;
        const force = 60 + ((i * 37) % 100);
        return (
          <Plume
            key={i}
            couleur={couleurs[i % couleurs.length]}
            style={
              {
                "--dx": `${Math.round(Math.cos(angle) * force * 2.2)}px`,
                "--dy": `${Math.round(Math.sin(angle) * force * 1.4 - 70)}px`,
                "--tour": `${((i * 131) % 720) - 360}deg`,
                "--retard": `${(i % 5) * 30}ms`,
                "--duree": `${1.5 + ((i * 7) % 10) / 8}s`,
              } as CSSProperties
            }
          />
        );
      })}
    </div>
  );
}

export const Icone = {
  son: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 9h4l5-4v14l-5-4H4Z" fill="currentColor" />
      <path d="M16 9c1.6 1.8 1.6 4.2 0 6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" fill="none" />
    </svg>
  ),
  voix: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M3 9h4l5-4v14l-5-4H3Z" fill="currentColor" />
      <path d="M15 9c1.6 1.8 1.6 4.2 0 6M18 6c3.4 3.4 3.4 8.600 0 12" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" fill="none" />
    </svg>
  ),
  muet: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 9h4l5-4v14l-5-4H4Z" fill="currentColor" />
      <path d="m16 9.500 5 5m0-5-5 5" stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" />
    </svg>
  ),
  micro: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" />
      <path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3" stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" fill="none" />
    </svg>
  ),
  envoyer: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 19V6m-6 6 6-6.500 6 6.500" stroke="currentColor" strokeWidth="3.200" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  ),
};
