# Dernier Mot

Un jeu de débat de cinq minutes contre Jacquot, un perroquet joué par une IA. À la fin, on découvre quel oiseau on est quand on nous contredit.

Le protocole de l'étude est dans `ETUDE.md`. Ce dépôt doit rester privé tant que l'étude dure : un participant qui le lirait ne pourrait plus jouer.

## Lancer

```bash
npm install
npm run dev        # http://localhost:3000
```

Sans clé d'IA, Jacquot est **scripté** : gratuit, sans réseau, il ne comprend que des mots-clés. Ces parties ne comptent pas dans l'étude.

## L'adversaire réel

Il suffit que `ANTHROPIC_API_KEY` existe : dans `.env.local` sur un poste, dans Settings > Environment Variables sur Vercel (puis redéployer). Chaque partie est alors facturée. `DM_PARTIES_MAX_JOUR` (1 000 par défaut) borne la dépense : au-delà, comme en cas de panne ou de crédit épuisé, Jacquot passe au script et ces parties sont écartées des résultats. `DM_MODELE` choisit le modèle (`claude-haiku-5-5`, le moins cher, par défaut). `DM_ADVERSAIRE=factice` revient au script sans retirer la clé.

## En ligne

Chaque push sur `main` redéploie. Les parties vivent dans une base Neon (Postgres), à Francfort, reliée au projet depuis Vercel > Storage. Elle pose elle-même sa variable (`DATABASE_URL`). Sans elle, le jeu marche mais oublie tout.

Chaque nuit, `/api/menage` efface le texte des parties abandonnées par quelqu'un qui n'a pas accepté qu'on le garde.

Chaque personne ne joue qu'une fois. Pour rejouer à volonté sans fausser l'étude, ouvrir le site avec `/?test` au bout de l'adresse.

Pour lire les résultats en ligne, copier l'adresse de la base dans `.env.local` sous le nom `DM_BASE`, puis `npm run resultats`.

## Commandes

| Commande | Effet |
| --- | --- |
| `npm test` | Vérifie les règles du jeu et les calculs |
| `npm run types` | Vérifie les types |
| `npm run resultats` | Affiche les résultats de l'étude |
| `npm run resultats -- --test` | Pareil, avec les parties d'essai |

## Où est quoi

- `lib/regles.ts` : les règles de la partie. Le serveur fait foi, le navigateur affiche.
- `lib/sujets.ts` : les six sujets.
- `lib/adversaire/consignes.ts` : ce que l'IA reçoit comme instructions.
- `lib/stockage.ts` et `lib/coffres.ts` : où vivent les parties. Une base Postgres si elle est branchée (table `parties`, créée toute seule, une ligne par partie) ; sinon, sur Vercel, un cache qui oublie tout après quelques heures ; sinon, un fichier par partie dans `donnees/parties/`, jamais dans git.
- `composants/` : les écrans.
- `composants/dessin/` : les oiseaux et le décor, dessinés en code. `/atelier` les montre tous (en développement seulement).
- `composants/dessin/plumages.ts` : les neuf oiseaux de fin, leurs couleurs et leurs textes.
- `public/cartes/` : les images à partager. Ce sont des captures de `/atelier/post/<oiseau>` (1080 x 1350) et `/atelier/lien/<oiseau>` (1200 x 630), à refaire si un oiseau change.
