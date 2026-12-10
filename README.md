# Dernier Mot

Un jeu de débat de cinq minutes contre une intelligence artificielle.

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
