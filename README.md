# SB STORE – Gestion

Application de gestion autonome (un seul fichier `index.html`, sans installation ni compilation) qui réunit :

- **Stock** : arrivages, sorties, inventaire hebdomadaire, historique des mouvements, partage de l'état du stock en image, synchronisation GitHub et sauvegarde/restauration.
- **Fournisseurs** : comptes fournisseurs, livraisons, versements, retours, factures imprimables et envoi WhatsApp.

## Utilisation

Ouvrir `index.html` dans un navigateur. La barre du haut permet de passer d'une application à l'autre :

- `index.html#stock`
- `index.html#fournisseurs`

Les données sont enregistrées dans le navigateur de l'appareil.

## Déploiement Cloudflare Pages

- Framework preset : `None`
- Build command : *(vide)*
- Build output directory : `/`
