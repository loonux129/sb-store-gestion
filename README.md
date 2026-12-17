# SB STORE – Gestion

Application de gestion autonome (un seul fichier `index.html`, sans installation ni compilation) qui réunit :

- **Stock** : arrivages, sorties, inventaire hebdomadaire, historique des mouvements, partage de l'état du stock en image, synchronisation GitHub et sauvegarde/restauration.
- **Fournisseurs** : comptes fournisseurs, livraisons, versements, retours, factures imprimables et envoi WhatsApp.

## Utilisation

Ouvrir `index.html` dans un navigateur. La barre du haut permet de passer d'une application à l'autre :

- `index.html#stock`
- `index.html#fournisseurs`

Les données sont enregistrées dans le navigateur de l'appareil.

## Version en ligne (protégée par licence)

- Application : https://sb-store-gestion.loonux129.workers.dev
- Gestion des licences (admin) : https://sb-store-gestion.loonux129.workers.dev/admin

Le site est hébergé sur Cloudflare (Worker `sb-store-gestion`). Sans clé de licence valide,
le navigateur ne reçoit que la page « Accès protégé » : le code de l'application n'est pas envoyé.

- Les clés sont stockées dans le namespace KV Cloudflare `SB_LICENSES` (liaison `LICENSES`).
- Le code d'accès admin est le secret Cloudflare `ADMIN_CODE` (non présent dans ce dépôt).
- Depuis `/admin` : créer une clé (nom du client, jours d'essai ou permanent, nombre d'appareils),
  copier la clé, la révoquer/réactiver, libérer les appareils ou la supprimer.

## Structure du projet

```
index.html          application unifiée autonome (copie de src/app.html)
src/app.html        application servie par le Worker
src/worker.js       Worker Cloudflare (page d'accès + API licences + API admin)
src/lock.html       page « Accès protégé »
src/admin.html      page « Licences » (administration)
wrangler.jsonc      configuration Cloudflare (nom, KV, règles)
deploy.cmd          raccourci Windows pour redéployer
```

## Mettre à jour l'application

1. Remplacer `src/app.html` par la nouvelle version (et copier le même fichier dans `index.html`).
2. Redéployer :
   - Windows : double-cliquer sur `deploy.cmd`
   - ou en ligne de commande : `npx wrangler deploy` (ou `wrangler deploy`)

L'adresse du site ne change pas. Aucune manipulation des licences n'est nécessaire.

## Récupérer le projet après une réinstallation de l'ordinateur

Le code est sauvegardé dans ce dépôt GitHub privé, et le site continue de fonctionner pendant
ce temps (il est hébergé sur Cloudflare, pas sur le PC).

1. Installer **Git** et **Node.js** (version LTS).
2. Cloner le dépôt privé `loonux129/sb-store-gestion` (se connecter à son compte GitHub).
3. Ouvrir un terminal dans le dossier cloné :
   ```
   npx wrangler login      (se connecter au compte Cloudflare : hassansmith330@gmail.com)
   npx wrangler deploy     (redeployer ; le KV LICENSES est deja configure dans wrangler.jsonc)
   ```
4. Le code admin (`ADMIN_CODE`) et les clés créées restent stockés sur Cloudflare, pas sur le PC.
   En cas d'oubli du code admin : le remplacer dans Cloudflare (Workers & Pages → sb-store-gestion
   → Settings → Variables and Secrets → ADMIN_CODE) ou avec `npx wrangler secret put ADMIN_CODE`.

## Notes techniques

- `src/worker.js` importe `src/app.html`, `src/lock.html` et `src/admin.html` comme texte
  (règle `Text` dans `wrangler.jsonc`).
- Les licences SB STORE sont indépendantes de celles de l'application « Crédit téléphone ».
- Après création d'une clé, la liste admin peut mettre quelques secondes à l'afficher
  (cohérence différée de Cloudflare KV) ; la clé est utilisable immédiatement.
