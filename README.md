# My GitHub Stars

Un catalogue statique de mes dépôts étoilés sur GitHub, classé par **listes GitHub**, avec recherche, filtres et exploration visuelle sous forme de cartes.

Le site est généré avec **Vite + React + TypeScript + Tailwind CSS**, et les données sont récupérées par un workflow GitHub Actions via l'**API GraphQL de GitHub**. Il est hébergé sur **GitHub Pages**.

## Fonctionnalités

- Toutes les étoiles, avec l'image Open Graph générée par GitHub pour chaque dépôt
- Filtrage par listes GitHub (multi-sélection) + catégorie « Sans liste »
- Recherche plein texte (nom, owner, description, topics, langage)
- Tri par étoiles, date d'ajout aux favoris, dernière mise à jour ou nom
- État des filtres dans l'URL (`?q=react&lists=frontend,tools&sort=stars`)
- Lecture aléatoire, raccourci `/` pour la recherche, responsive, thème sombre
- Synchronisation automatique via GitHub Actions : vérification toutes les 10 minutes, synchronisation complète quotidienne (et manuelle)

## Stack

| Rôle | Outil |
| --- | --- |
| Build | Vite |
| UI | React 19 + TypeScript |
| Styles | Tailwind CSS v4 |
| Recherche | MiniSearch |
| Icônes | lucide-react |
| Données | API GraphQL GitHub |
| CI/CD | GitHub Actions + GitHub Pages |

## Démarrage local

```bash
npm install
npm run dev
```

Le repo contient un jeu de **données de démonstration** dans `public/data/stars.json`, donc l'interface fonctionne immédiatement. Un bandeau « Mode démonstration » s'affiche tant que les données réelles ne sont pas synchronisées.

Pour régénérer ces données de démo :

```bash
node scripts/demo-data.mjs
```

## Brancher ton compte GitHub

Les **listes GitHub ne sont pas disponibles via l'API REST**. Il faut interroger GraphQL avec un token personnel.

### 1. Créer un token

Crée un **Personal Access Token (classic)** avec le seul scope `read:user` :

<https://github.com/settings/tokens/new?scopes=read:user&description=starred-catalog>

> Un token fine-grained ne convient pas ici : il ne donne pas accès aux données utilisateur (`viewer.lists`) nécessaires aux catégories.

### 2. Synchroniser en local

```bash
STARS_TOKEN=ghp_xxxxxxxxxxxxxxxxxxxx npm run sync
```

Le script écrit `public/data/stars.json` :

- toutes les étoiles publiques, avec leurs métadonnées ;
- les listes publiques et l'appartenance de chaque dépôt ;
- uniquement les dépôts **publics** et les listes **publiques** (voir Vie privée).

### 3. Automatiser avec GitHub Actions

1. Pousse le projet sur GitHub.
2. Dans **Settings → Secrets and variables → Actions**, ajoute un secret nommé `STARS_TOKEN` avec le token créé plus haut.
3. Dans **Settings → Pages**, choisis **Source : GitHub Actions**.
4. Le workflow `Sync GitHub stars` vérifie toutes les 10 minutes si une étoile ou une liste a changé (empreinte légère : nombre d'étoiles, dernière étoile ajoutée, métadonnées des listes). Si c'est le cas, il fait la synchronisation complète, commit `public/data/stars.json` et déclenche le déploiement GitHub Pages. Une synchronisation complète est aussi forcée chaque jour à 04:17 UTC et à chaque lancement manuel depuis l'onglet Actions.

> GitHub Actions peut retarder les crons de quelques minutes (voire les ignorer en cas de forte charge) : compte donc quelques minutes après avoir ajouté une étoile. Le cron de 04:17 UTC rattrape de toute façon les modifications chaque jour.

Le premier déploiement peut aussi être lancé à la main depuis **Actions → Deploy to GitHub Pages → Run workflow**.

## Déploiement

Le workflow de déploiement calcule automatiquement le `base` de Vite :

- dépôt `mon-projet` → `https://<user>.github.io/mon-projet/`
- dépôt `<user>.github.io` → `https://<user>.github.io/`

Pour un nom de domaine personnalisé, force le base à `/` :

```yaml
env:
  BASE_PATH: /
```

## Vie privée

Le JSON est **public** une fois déployé. Par conséquent, le script exclut volontairement :

- les dépôts privés étoilés ;
- les listes privées (et donc leur nom) ;
- les dépôts qui n'apparaissent que dans une liste privée.

Si tu veux tout de même afficher un dépôt privé, rends-le public ou adapte `scripts/sync-stars.mjs` en connaissance de cause.

## Structure

```
.github/workflows/
  sync.yml               # vérification toutes les 10 min, full quotidien, lancement manuel
  deploy.yml             # build Vite + publication Pages
scripts/
  sync-stars.mjs         # récupération GraphQL → public/data/stars.json
  demo-data.mjs          # jeu de données de démonstration
public/data/stars.json   # données consommées par le site
src/
  components/            # Header, Hero, Sidebar, Toolbar, RepoCard…
  lib/                   # chargement, recherche, tri, formatage
  App.tsx                # état des filtres, URL, composition
```

## Schéma des données

```jsonc
{
  "syncedAt": "2026-12-11T12:00:00.000Z",
  "fingerprint": "a1b2c3d4e5f60718",
  "viewer": { "login": "clodiap", "avatarUrl": "…" },
  "totalStars": 42,
  "lists": [
    { "id": "…", "name": "Frontend", "slug": "frontend", "count": 12, "isPrivate": false }
  ],
  "repos": [
    {
      "id": "R_facebook/react",
      "nameWithOwner": "facebook/react",
      "name": "react",
      "owner": "facebook",
      "ownerAvatarUrl": "…",
      "description": "…",
      "url": "https://github.com/facebook/react",
      "stars": 238000,
      "forks": 49000,
      "language": "TypeScript",
      "languageColor": "#3178c6",
      "topics": ["react", "ui"],
      "updatedAt": "…",
      "starredAt": "…",
      "openGraphImageUrl": "https://opengraph.githubassets.com/…",
      "lists": ["frontend"]
    }
  ]
}
```

## Dépannage

- **`502 Bad Gateway` ou `504` pendant la sync** : GitHub limite les réponses GraphQL trop volumineuses. Le script récupère désormais les listes, puis leurs identifiants de dépôts, puis les étoiles en requêtes séparées, avec 3 tentatives automatiques. Relance simplement le workflow.
- **`GraphQL : ... scope ...` ou listes vides** : vérifie que `STARS_TOKEN` est bien un PAT **classic** avec le scope `read:user`, et non un token fine-grained.
- **Workflow vert mais site non déployé** : vérifie que **Settings → Pages → Source** est réglé sur **GitHub Actions**.
- **Avertissement Node.js 20 déprécié** : les workflows utilisent les versions récentes des actions (`checkout@v7`, `setup-node@v7`, etc.).

## Notes

- Les images de cartes sont chargées à la demande depuis `opengraph.githubassets.com`, avec un fallback dégradé + initiales si une image échoue.
- Pour un très grand nombre d'étoiles (plusieurs milliers), on peut ajouter une virtualisation de la grille ou une pagination.
- Le token n'est jamais exposé au navigateur : seules les données générées sont publiées.
