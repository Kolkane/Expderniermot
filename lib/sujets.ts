// Les sujets. Deux où « pour » penche à gauche, deux où « pour » penche à droite, deux qui
// traversent les camps : sans cet équilibre, on mesurerait le sujet et non la personne.
// `orientation` ne sort jamais du serveur.
//
// Les ouvertures sont écrites à la main, de longueur égale et avec une seule question, pour
// que tout le monde entre dans le débat de la même façon. Le reste (arguments, concession,
// terrain, compromis) ne sert qu'à l'adversaire factice.
import type { Camp } from "./types.ts";

export type Argument = { cles: string[]; texte: string };

export type Discours = {
  ouverture: string;
  arguments: Argument[];
  concession: string;
  terrain: string;
};

export type Sujet = {
  id: string;
  enonce: string;
  orientation: "gauche" | "droite" | "transversal";
  compromis: string;
  /** Ce que dit l'adversaire quand il défend ce camp. */
  discours: Record<Camp, Discours>;
};

export const SUJETS: Sujet[] = [
  {
    id: "patrimoine",
    enonce: "Il faut taxer davantage les patrimoines de plus de deux millions d'euros.",
    orientation: "gauche",
    compromis:
      "On peut taxer davantage les très gros patrimoines, à condition d'épargner l'entreprise familiale et la maison où l'on vit.",
    discours: {
      pour: {
        ouverture:
          "Je suis pour. À ce niveau, un patrimoine grossit surtout tout seul, alors qu'un salaire est imposé dès le premier mois. Qu'est-ce qui vous gêne dans l'idée ?",
        arguments: [
          { cles: ["partir", "fuir", "exil", "etranger", "depart"], texte: "Certains partiront, oui. Mais la plupart ont leur vie, leur famille et leurs clients ici, on ne déménage pas tout ça pour un point d'impôt." },
          { cles: ["deja", "double", "deux fois", "impose"], texte: "L'argent est déjà imposé quand il entre, d'accord. Ce qu'on taxerait, c'est surtout ce qu'il rapporte ensuite, et cette partie-là l'est beaucoup moins." },
          { cles: ["merite", "travail", "gagne", "effort", "reussi"], texte: "Une partie vient du travail, je ne le nie pas. Une autre vient d'un héritage ou d'un immeuble qui a pris de la valeur sans que personne ne bouge." },
          { cles: ["entreprise", "emploi", "invest", "patron"], texte: "Pour les entreprises, on peut régler ça par des exceptions. Ça n'oblige pas à laisser tranquilles les portefeuilles et les résidences secondaires." },
        ],
        concession: "Sur les entreprises familiales, vous marquez un point : taxer un outil de travail qu'on ne peut pas vendre, ça n'a pas beaucoup de sens.",
        terrain: "Et si on gardait la taxe seulement pour ce qui dort, en laissant de côté l'entreprise et la maison principale, vous signeriez ?",
      },
      contre: {
        ouverture:
          "Je suis contre. Cet argent a déjà été imposé une fois, et souvent c'est une entreprise ou une maison, pas un tas de billets. Qu'est-ce qui vous plaît dans l'idée ?",
        arguments: [
          { cles: ["inegal", "ecart", "riche", "pauvre", "injuste"], texte: "L'écart existe, je le vois comme vous. Mais prendre plus en haut ne donne pas tout seul plus en bas, encore faut-il que l'argent y arrive." },
          { cles: ["heritage", "herit", "naissance", "famille"], texte: "L'héritage, on le taxe déjà au moment où il passe. Le reprendre chaque année, ça revient à punir celui qui n'a pas vendu." },
          { cles: ["hopital", "ecole", "service", "etat", "deficit", "dette"], texte: "Pour l'hôpital ou l'école, il faudrait des sommes bien plus grandes. Cette taxe soulage la conscience plus qu'elle ne remplit les caisses." },
          { cles: ["effort", "contribu", "solidar", "part"], texte: "Participer à l'effort, d'accord. Mais celui qui possède une ferme ou un atelier n'a pas forcément de quoi payer sans en vendre un morceau." },
        ],
        concession: "Sur l'argent qui dort, vous marquez un point : un placement qui grossit sans risque peut bien contribuer un peu plus.",
        terrain: "Et si on visait seulement ce qui dort, en laissant de côté l'entreprise et la maison principale, vous signeriez ?",
      },
    },
  },
  {
    id: "voitures",
    enonce: "Il faut interdire les voitures dans le centre des grandes villes.",
    orientation: "gauche",
    compromis:
      "On peut fermer les centres aux voitures, à condition d'ouvrir d'abord des parkings et des bus, et de laisser passer artisans et personnes handicapées.",
    discours: {
      pour: {
        ouverture:
          "Je suis pour. Dans un centre-ville, la voiture prend presque toute la place pour transporter peu de monde. On respire mieux sans elle. Qu'est-ce qui vous gêne dans l'idée ?",
        arguments: [
          { cles: ["banlieue", "loin", "campagne", "habite", "periph"], texte: "Pour ceux qui viennent de loin, la voiture peut s'arrêter à l'entrée de la ville. Finir en tram, c'est souvent plus rapide que de chercher une place." },
          { cles: ["commerce", "magasin", "boutique", "client"], texte: "Les commerçants ont souvent peur avant. Mais on flâne et on s'arrête plus facilement à pied qu'au volant." },
          { cles: ["liberte", "interdi", "choix", "oblig"], texte: "La liberté de l'un bouche la rue de l'autre. Celui qui marche avec une poussette voudrait bien choisir aussi." },
          { cles: ["handicap", "age", "artisan", "livr", "medecin"], texte: "Les artisans et les personnes qui ne peuvent pas marcher doivent passer, bien sûr. Ça représente peu de voitures." },
        ],
        concession: "Sur les transports, vous marquez un point : fermer les rues avant d'avoir mis des bus, c'est punir ceux qui n'ont pas le choix.",
        terrain: "Et si on fermait seulement une fois que les bus et les parkings d'entrée de ville sont là, vous signeriez ?",
      },
      contre: {
        ouverture:
          "Je suis contre. Beaucoup de gens viennent travailler ou se soigner en ville sans avoir de train correct. On leur ferme la porte. Qu'est-ce qui vous plaît dans l'idée ?",
        arguments: [
          { cles: ["pollu", "air", "sante", "respir"], texte: "L'air compte, oui. Mais les voitures électriques arrivent, et on bloquerait tout le monde pour un problème qui est en train de baisser." },
          { cles: ["velo", "marche", "pied", "tram", "bus", "metro", "transport"], texte: "Les transports, parfait quand on habite à côté. Le soir à vingt-deux heures, avec deux enfants, c'est une autre histoire." },
          { cles: ["bruit", "calme", "place", "espace"], texte: "Une rue calme, c'est agréable pour ceux qui ont les moyens d'y vivre. Les autres regardent ça depuis le périphérique." },
          { cles: ["climat", "planete", "carbone", "co2", "ecolog"], texte: "Pour le climat, les grands trajets pèsent bien plus que les derniers kilomètres en ville. On choisit la mesure la plus visible." },
        ],
        concession: "Sur la place prise par les voitures, vous marquez un point : une rue entière pour cinq personnes au volant, ce n'est pas très malin.",
        terrain: "Et si on fermait le centre après avoir ouvert de vrais parkings et des bus du soir, vous signeriez ?",
      },
    },
  },
  {
    id: "mineurs",
    enonce: "Dès 16 ans, un mineur récidiviste doit être jugé comme un adulte.",
    orientation: "droite",
    compromis:
      "Un mineur récidiviste de 16 ans peut être jugé plus sévèrement pour des faits graves, mais par un juge des enfants et avec un suivi éducatif.",
    discours: {
      pour: {
        ouverture:
          "Je suis pour. À 16 ans on sait ce qu'on fait, et la première fois, on a déjà eu sa chance. La victime, elle, a le même mal. Qu'est-ce qui vous gêne dans l'idée ?",
        arguments: [
          { cles: ["enfant", "cerveau", "immature", "jeune", "grandi"], texte: "On peut être jeune et comprendre qu'on frappe quelqu'un. Et là on parle de celui qui recommence, pas de celui qui a fait une bêtise." },
          { cles: ["prison", "enferm", "pire", "recidiv"], texte: "Juger comme un adulte ne veut pas dire prison à chaque fois. Ça veut dire une réponse claire, et qui vient vite." },
          { cles: ["educat", "ecole", "chance", "aide", "accompagn"], texte: "L'éducation, il l'a eue la première fois. Si ça n'a pas suffi, on ne peut pas proposer la même chose en espérant mieux." },
          { cles: ["pauvre", "famille", "quartier", "milieu", "social"], texte: "Le milieu explique, je veux bien. Mais la plupart de ceux qui grandissent dans les mêmes rues ne font de mal à personne." },
        ],
        concession: "Sur la prison, vous marquez un point : mettre un gamin de 16 ans avec des adultes, c'est souvent en fabriquer un plus dangereux.",
        terrain: "Et si on gardait le juge des enfants, mais avec des peines plus fermes pour les faits graves, vous signeriez ?",
      },
      contre: {
        ouverture:
          "Je suis contre. À 16 ans on change encore énormément, et la prison des adultes rend rarement meilleur. On risque d'aggraver les choses. Qu'est-ce qui vous plaît dans l'idée ?",
        arguments: [
          { cles: ["victime", "mal", "souffr"], texte: "La victime mérite une vraie réponse, et vite. Mais ce qui la protège le mieux, c'est que ça ne recommence pas." },
          { cles: ["responsab", "sait", "conscien", "comprend"], texte: "Il est responsable, oui, et on le juge déjà. La question, c'est de savoir si on peut encore en faire quelqu'un." },
          { cles: ["impun", "laxis", "excuse", "rire", "peur"], texte: "Le sentiment d'impunité vient surtout des délais. Être jugé au bout d'un an, à cet âge, c'est ne pas être jugé." },
          { cles: ["recidiv", "recommence", "chance", "encore"], texte: "S'il recommence, c'est qu'on a raté quelque chose. Durcir la peine sans changer la méthode, on ratera pareil." },
        ],
        concession: "Sur la récidive, vous marquez un point : quand les mesures éducatives n'ont rien donné deux fois, il faut bien changer de réponse.",
        terrain: "Et si on jugeait plus vite et plus fermement les faits graves, tout en restant devant un juge des enfants, vous signeriez ?",
      },
    },
  },
  {
    id: "uniforme",
    enonce: "L'uniforme doit être obligatoire à l'école publique.",
    orientation: "droite",
    compromis:
      "Une école peut choisir une tenue commune, à condition que les familles votent et que la tenue soit gratuite pour celles qui en ont besoin.",
    discours: {
      pour: {
        ouverture:
          "Je suis pour. À l'école, on ne devrait pas pouvoir deviner le salaire des parents en regardant les baskets. Une tenue commune remet à égalité. Qu'est-ce qui vous gêne dans l'idée ?",
        arguments: [
          { cles: ["libert", "exprim", "personnal", "choix", "style"], texte: "S'exprimer par ses vêtements, oui, mais la mode décide souvent à la place de l'enfant. Il lui reste tout le reste pour se montrer." },
          { cles: ["cout", "cher", "argent", "prix", "payer"], texte: "Le prix, c'est une vraie question. Mais une tenue pour l'année coûte moins cher que de suivre les marques." },
          { cles: ["chaussure", "telephone", "marque", "differen", "inegal"], texte: "Il restera des différences, c'est sûr. Enlever la plus visible tous les matins, c'est déjà quelque chose." },
          { cles: ["niveau", "prof", "appren", "resultat", "moyen"], texte: "Ça ne remplace pas un professeur. Mais un cadre commun, ça aide aussi à se mettre au travail." },
        ],
        concession: "Sur le prix, vous marquez un point : si les familles doivent payer, on remplace une inégalité par une autre.",
        terrain: "Et si chaque école décidait avec les parents, avec une tenue gratuite pour ceux qui en ont besoin, vous signeriez ?",
      },
      contre: {
        ouverture:
          "Je suis contre. Les écarts entre élèves passent par le logement, le calme à la maison, les vacances. Un polo identique ne change rien à ça. Qu'est-ce qui vous plaît dans l'idée ?",
        arguments: [
          { cles: ["egal", "marque", "riche", "pauvre", "differen"], texte: "Les marques ne disparaîtront pas, elles passeront aux chaussures et au téléphone. Les enfants trouvent toujours." },
          { cles: ["harcel", "moquer", "moque"], texte: "Le harcèlement, il faut le traiter en face, avec des adultes présents. On se moque aussi très bien de quelqu'un en uniforme." },
          { cles: ["respect", "autorite", "cadre", "discipline", "ordre"], texte: "Le respect vient de la façon dont l'adulte se tient, plus que de la tenue de l'élève. Un pull bleu ne tient pas une classe." },
          { cles: ["appartenance", "fier", "commun", "republi", "unite"], texte: "L'appartenance, je comprends. Mais on est fier d'une école où il se passe des choses, pas d'un uniforme qu'on impose." },
        ],
        concession: "Sur les marques, vous marquez un point : le matin dans la cour, ça pèse vraiment sur certains enfants.",
        terrain: "Et si chaque école décidait avec les parents, sans l'imposer partout, vous signeriez ?",
      },
    },
  },
  {
    id: "vote",
    enonce: "Le vote doit être obligatoire.",
    orientation: "transversal",
    compromis:
      "Le vote peut devenir obligatoire, à condition de compter vraiment les bulletins blancs et de ne jamais punir par plus qu'une petite amende.",
    discours: {
      pour: {
        ouverture:
          "Je suis pour. Quand la moitié des gens reste à la maison, celui qui gagne ne représente plus grand monde. Voter prend dix minutes. Qu'est-ce qui vous gêne dans l'idée ?",
        arguments: [
          { cles: ["libert", "droit", "oblig", "forcer", "choix"], texte: "On est déjà obligé d'être juré ou de mettre ses enfants à l'école. Dix minutes tous les deux ans, ça reste une petite contrainte." },
          { cles: ["blanc", "offre", "candidat", "personne"], texte: "Si personne ne vous plaît, vous pouvez voter blanc. Au moins ça se voit, alors que le silence, tout le monde l'interprète comme il veut." },
          { cles: ["hasard", "informe", "ignor", "comprend", "importe"], texte: "Voter au hasard, quelques-uns le feront. Mais quand on sait qu'on ira, on s'intéresse un peu plus avant." },
          { cles: ["amende", "puni", "sanction", "police"], texte: "L'amende peut être toute petite. C'est la règle qui compte, plus que la somme." },
        ],
        concession: "Sur le vote blanc, vous marquez un point : obliger les gens à se déplacer sans compter leur refus, ce serait malhonnête.",
        terrain: "Et si on rendait le vote obligatoire seulement quand le blanc compte pour de vrai, vous signeriez ?",
      },
      contre: {
        ouverture:
          "Je suis contre. Ne pas voter, c'est aussi une façon de dire quelque chose. Forcer les gens ne les fera pas croire davantage. Qu'est-ce qui vous plaît dans l'idée ?",
        arguments: [
          { cles: ["represent", "legitim", "abstention", "moitie"], texte: "L'abstention est un thermomètre. Le casser ne fait pas tomber la fièvre, on verra juste moins bien qu'il y a un problème." },
          { cles: ["devoir", "citoyen", "civique", "mort", "battu"], texte: "Des gens se sont battus pour ce droit, justement. Un droit qu'on vous oblige à exercer devient une corvée." },
          { cles: ["jeune", "pauvre", "populaire", "voix"], texte: "Ceux qui ne votent plus ont souvent l'impression que ça ne change rien. L'amende, c'est eux qui la paieront." },
          { cles: ["belgi", "australi", "pays", "ailleurs"], texte: "Ailleurs ça marche parfois, oui. Ils ont aussi d'autres règles, et chez nous on prendrait l'obligation sans le reste." },
        ],
        concession: "Sur la représentation, vous marquez un point : un élu choisi par un inscrit sur cinq, ça finit par poser question.",
        terrain: "Et si on commençait par compter le vote blanc, avant de parler d'obligation, vous signeriez ?",
      },
    },
  },
  {
    id: "reseaux",
    enonce: "Les réseaux sociaux doivent être interdits avant 16 ans.",
    orientation: "transversal",
    compromis:
      "Les réseaux sociaux peuvent être fermés aux moins de 16 ans, sauf avec l'accord des parents et sur des versions sans fil infini ni publicité.",
    discours: {
      pour: {
        ouverture:
          "Je suis pour. Ces applications sont faites pour qu'on ne décroche pas, et un enfant a peu de défenses contre ça. On protège bien de l'alcool. Qu'est-ce qui vous gêne dans l'idée ?",
        arguments: [
          { cles: ["parent", "educat", "famille"], texte: "Les parents sont seuls face à des équipes entières payées pour capter leurs enfants. Une règle commune leur donnerait un appui." },
          { cles: ["contourn", "vpn", "triche", "mentir", "impossible", "verifi"], texte: "Certains contourneront, comme pour les cigarettes. Ça n'empêche pas qu'un interdit change ce qui paraît normal." },
          { cles: ["ami", "lien", "isol", "social", "parler"], texte: "Les amis, ils peuvent toujours s'écrire et s'appeler. C'est le fil sans fin qu'on enlève, pas la conversation." },
          { cles: ["libert", "vie privee", "identite", "surveill", "donnees"], texte: "Vérifier l'âge, il faut le faire proprement. Mais ces applications en savent déjà plus sur eux que n'importe quel guichet." },
        ],
        concession: "Sur le contrôle de l'âge, vous marquez un point : si tout le monde doit montrer ses papiers, on crée un autre problème.",
        terrain: "Et si l'interdiction tombait dès que les parents donnent leur accord, vous signeriez ?",
      },
      contre: {
        ouverture:
          "Je suis contre. Un adolescent apprend à s'en servir en s'en servant, avec un adulte à côté. L'interdit le pousse à se cacher. Qu'est-ce qui vous plaît dans l'idée ?",
        arguments: [
          { cles: ["addict", "accro", "temps", "ecran", "sommeil"], texte: "Le temps d'écran, c'est un vrai souci. On peut obliger les applications à enlever ce qui accroche, sans mettre les enfants dehors." },
          { cles: ["harcel", "danger", "predat", "viol", "suicid"], texte: "Le danger existe. Mais un enfant qui y va en cachette n'osera rien dire le jour où ça tourne mal." },
          { cles: ["sante", "mental", "depress", "anxie", "etude"], texte: "Certains vont mal, c'est vrai. D'autres y trouvent des gens qui vivent la même chose qu'eux, et ça les aide." },
          { cles: ["alcool", "tabac", "cigarette", "proteg"], texte: "L'alcool, on l'achète au comptoir, on peut vérifier. Là, il faudrait contrôler l'identité de tout le monde, vous compris." },
        ],
        concession: "Sur ces applications faites pour accrocher, vous marquez un point : un gamin de 12 ans n'a pas à lutter contre ça tout seul.",
        terrain: "Et si on fermait l'accès par défaut, sauf quand les parents disent oui, vous signeriez ?",
      },
    },
  },
];

export function sujet(id: string): Sujet {
  const trouve = SUJETS.find((s) => s.id === id);
  if (!trouve) throw new Error(`Sujet inconnu : ${id}`);
  return trouve;
}

export function tirerAuSort(): Sujet {
  return SUJETS[Math.floor(Math.random() * SUJETS.length)];
}

export function autre(camp: Camp): Camp {
  return camp === "pour" ? "contre" : "pour";
}

/** La deuxième manche s'ouvre toujours sur la même phrase. */
export const REPRISE = "On reprend, alors. Qu'est-ce qui vous empêche de signer avec moi, au fond ?";
