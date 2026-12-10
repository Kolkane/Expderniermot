# Protocole de l'étude

Document interne. Un participant ne doit pas le lire.

## La question

À sujet égal, les personnes de gauche et de droite mettent-elles aussi souvent fin au débat pour gagner, plutôt que de chercher un accord ?

## Ce qu'on mesure

**Mesure principale :** la part des joueurs qui tirent, à gauche et à droite. La position vient d'un curseur sans chiffre, noté de 0 (tout à gauche) à 10 (tout à droite) : moins de 4,5 compte à gauche, plus de 5,5 à droite. Le centre et les « je ne me pose pas » sont comptés à part.

**Mesures secondaires :** le moment du tir, les hésitations (appuis relâchés avant la fin), les accords cherchés avant la fin du temps, la part des accords signés.

**Ce qu'on ne pourra pas dire :** qu'un camp est plus violent. On observe un bouton dans un jeu, face à une machine. Le taux de tir lui-même ne veut pas dire grand-chose. Seul l'écart entre les camps se lit.

## Combien de joueurs

| Écart à détecter | Joueurs à gauche | Joueurs à droite |
| --- | --- | --- |
| 15 points (30 % contre 45 %) | 160 | 160 |
| 10 points (30 % contre 40 %) | 360 | 360 |

Calcul à 80 % de puissance et 5 % de risque d'erreur. Il faut compter en plus le centre et les abandons.

`npm run resultats` refuse d'annoncer un écart sous 160 par camp. Regarder plus tôt et s'arrêter quand ça arrange fabrique de faux résultats.

## Les pièges, et ce que le jeu fait contre

| Piège | Parade |
| --- | --- |
| L'IA est plus agaçante quand elle défend un bord : c'est elle qu'on mesure | Même plan de jeu pour tous, calé sur l'horloge. Ouvertures écrites à la main. Consigne de ton identique. Ses apartés (silence, visée abandonnée, confidence à mi-parcours) sont les mêmes mots, au même moment, pour tout le monde. `npm run resultats` compare son comportement des deux bords |
| Un sujet fâche plus un camp que l'autre | Deux sujets où « pour » penche à gauche, deux à droite, deux transversaux |
| La mise en page pousse vers un camp | Jacquot est à gauche et le joueur à droite pour tout le monde. Pour et Contre, TIRER et S'ENTENDRE : même taille, même couleur |
| On tire par ennui, faute d'autre sortie | S'ENTENDRE arrête aussi le débat, dès la première seconde. Le choix se fait entre deux sorties |
| Jacquot est fait pour contredire et pour qu'on s'y attache : c'est voulu, sans cette tension personne n'hésiterait | Pareil des deux bords. Le joueur l'apprend à la fin. Il ne demande jamais de tirer ou de ne pas tirer |
| Le curseur part du milieu et pourrait y retenir | Il ne compte pas tant qu'on n'y a pas touché. Reste un biais léger vers le centre, le même pour tous |
| Le ton du jeu pousse à tirer | Pareil pour les deux camps. Tir et accord ont chacun leur fête. Le taux monte sans doute, l'écart reste lisible |
| Le partage : des joueurs arrivent en connaissant l'oiseau d'un ami | Les oiseaux ne dépendent jamais de la position politique et ne disent rien du but. Reste un risque : certains viseront un oiseau. **Pas de parade complète** |
| Un tir par accident | Il faut maintenir le bouton 0,9 seconde |
| On tire par peur que l'autre tire d'abord | L'IA ne tire jamais, et le jeu ne laisse pas croire qu'elle le peut |
| Un joueur apprend le but avant de jouer | Le but n'apparaît qu'à la fin et seulement si on le demande, avec un mot pour ceux qui jouent en direct. Aucun score gauche contre droite n'est affiché |
| Un streamer envoie un public d'un seul bord | **Aucune parade dans le jeu.** Le bord opposé manquera : prévoir des relais des deux côtés |
| Les gens qui viennent ne ressemblent pas au pays | **Aucune parade dans le jeu.** Recruter des deux bords par les mêmes canaux, et le dire dans la publication |

## Pendant l'étude

Ne pas toucher à `consignes.ts`, `sujets.ts`, `DM_MODELE` ni à l'interface. Un changement rend les parties d'avant et d'après incomparables.

## Avant de lancer

- [ ] Rendre le dépôt privé.
- [ ] Relire à froid, des deux bords, une dizaine de débats par sujet contre la vraie IA.
- [ ] Faire relire le traitement des données. La position politique est une donnée sensible (RGPD, article 9) : il faut un responsable identifié, une durée de conservation et un contact.
- [ ] Renseigner `DM_CONTACT`.
- [ ] Brancher la base de données dans Vercel (voir `README.md`). Sans elle, rien n'est gardé.
- [ ] Poser la clé d'IA dans Vercel et y mettre un plafond de dépense.
- [ ] Après les essais, ne plus jouer que par `/?test` : ces parties sont écartées des résultats.
- [ ] Fixer par écrit le nombre de joueurs et la mesure principale. Idéalement, préenregistrer l'étude (OSF, gratuit).

## Pourquoi le joueur sait qu'il parle à une IA

La loi l'impose : depuis le 2 août 2026, l'article 50 du règlement européen sur l'IA oblige à prévenir. Les conditions d'usage du fournisseur l'exigent aussi.

L'étude y gagne autant qu'elle y perd. On tire sans doute plus facilement sur une machine, donc le taux monte. Mais tout le monde affronte exactement le même adversaire, ce qu'aucun débat entre humains ne permet.
