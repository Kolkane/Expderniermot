# Dernier Mot

Un jeu de débat de cinq minutes contre Jacquot, un perroquet qui a réponse à tout. C'est une intelligence artificielle. À la fin, on découvre quel oiseau on est quand on nous contredit.

Le protocole de l'étude est dans `ETUDE.md`. Ce dépôt doit rester privé tant que l'étude dure : un participant qui le lirait ne pourrait plus jouer.

## Lancer

```bash
npm install
npm run dev        # http://localhost:3000
```

Sans réglage, l'adversaire est **factice** : scripté, gratuit, sans réseau. Il sert à essayer le jeu, pas à mener l'étude.

## L'adversaire réel

Copier `.env.example` en `.env.local`, puis y mettre `DM_ADVERSAIRE=claude` et une clé API. Chaque partie est alors facturée. `DM_PARTIES_MAX_JOUR` (40 par défaut) borne la dépense.

## Commandes

| Commande | Effet |
| --- | --- |
| `npm test` | Vérifie les règles du jeu et les calculs |
| `npm run types` | Vérifie les types |
| `npm run resultats` | Affiche les résultats de l'étude |
| `npm run resultats -- --test` | Pareil, avec les parties factices |

## Où est quoi

- `lib/regles.ts` : les règles de la partie. Le serveur fait foi, le navigateur affiche.
- `lib/sujets.ts` : les six sujets.
- `lib/adversaire/consignes.ts` : ce que l'IA reçoit comme instructions.
- `lib/stockage.ts` : une partie par fichier dans `donnees/parties/`, jamais dans git. À remplacer par une base avant un hébergement sans disque comme Vercel.
- `composants/` : les écrans.
- `composants/dessin/` : les oiseaux et le décor, dessinés en code. `/atelier` les montre tous (en développement seulement).
- `composants/dessin/plumages.ts` : les neuf oiseaux de fin, leurs couleurs et leurs textes.
- `public/cartes/` : les images à partager. Ce sont des captures de `/atelier/post/<oiseau>` (1080 x 1350) et `/atelier/lien/<oiseau>` (1200 x 630), à refaire si un oiseau change.
