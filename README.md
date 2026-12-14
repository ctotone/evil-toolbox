# Evilbram Toolbox

Version : 1.7.4

Identifiant technique : `evil-toolbox`

## Compendiums

- EVILBRAM - Playlists JDR
- EVILBRAM - Bruitages & FX
- EVILBRAM - Macros
- EVILBRAM - Règles systèmes de jeu

## Contenu

Evilbram Toolbox regroupe des outils transversaux réutilisables entre plusieurs worlds Foundry VTT :
playlists et bruitages, macros MJ/joueur et utilitaires d'interface.

## Volet Toolbox — réservé au MJ

Un onglet natif Toolbox (icône outils croisés), placé sous le répertoire Actors, regroupe les raccourcis dans la barre latérale droite de Foundry. Il est indépendant de la Console MJ.

### OBS Stream Director

- Limitation de la carte aux bords de l’écran, pause du suivi et sélection du joueur suivi.
- Hors combat : tous les jetons possédés, pion précis, clonage de la vue du MJ, ajustement de la carte à l’écran.
- En combat : tous les jetons possédés, combattant actif, personnages assignés aux comptes joueurs, clonage de la vue du MJ, ajustement de la carte à l’écran.
- Suivi d’un pion précis : priorité au premier token sélectionné sur le canvas ; sinon premier token du personnage assigné au joueur choisi. Sans cible, le suivi reste inchangé. En mode pion précis hors combat, changer de joueur dans le menu actualise directement la cible, si elle existe.
- Les presets statiques et animés de la scène affichée peuvent être lancés directement.
- Les états et icônes de suivi reprennent les commandes natives d’OBS Utils ; le bloc s’actualise avec les réglages, le combat et la scène.

### Gestion partie

Six boutons utilisant les icônes des macros : Amener ici, Stop musique, Reset brouillard, Éclair, Tic Tac et Fermer visuels. Chaque action utilise la même API que les macros et la Console MJ. Fermer visuels ferme les médias Share Media en plein écran sur les clients connectés, MJ et OBS compris.

### Playlists favorites

Clique sur l’étoile près des commandes d’une playlist pour afficher son raccourci dans Toolbox. Un clic sur son nom lance ou arrête la playlist via Foundry. En mode séquentiel ou aléatoire, le bouton **Titre suivant** est disponible pendant la lecture. Les fondus et les répétitions suivent les réglages natifs. Le bouton **Arrêter les bruitages** laisse les playlists intactes.

### Bruitages favoris

Dans les playlists du monde, le MJ clique sur l’étoile d’une piste pour l’ajouter au volet Toolbox ou la retirer. Chaque MJ conserve sa sélection par monde, dans l’ordre d’ajout.

Dans **Bruitages favoris**, le casque lance une préécoute locale. Le nom de la piste déclenche une lecture unique pour tous les comptes connectés, OBS compris. Un second clic sur le même bouton arrête uniquement cette écoute. La préécoute et la diffusion sont indépendantes. Le son utilise le volume de la piste et le canal Interface de chaque client. **Arrêter les bruitages** coupe uniquement les sons du volet, préécoutes comprises. Les playlists poursuivent leur lecture.

## Intégration OBS Utils

- Dépendances requises : OBS Utils (`obs-utils`) et Share Media (`share-media`). Le profil et le bloc de régie OBS sont vérifiés pour OBS Utils **5.3.2** ; ils n’agissent pas sur une version non reconnue. Share Media 2.13.14 est la référence de développement pour la fermeture plein écran.
- À la première initialisation du World par le MJ actif, création du compte exact `OBS` (Joueur de confiance) et de l’Actor `* Caméra OBS` si absents. Le type d’Actor provient du système actif ; caméra liée, 1,5 × 1,5 case, texture ×2, masquée par défaut, nom et ressources non affichés. Le compte OBS reste Propriétaire de cette caméra.
- Les nouveaux Actors World créés/importés/dupliqués reçoivent explicitement le droit Observateur pour OBS si l’option est active (par défaut), même si les données entrantes contiennent un droit Propriétaire ou hérité. La caméra OBS dédiée est exclue de cet automatisme. Les autres comptes, les Actors déjà présents et les attributions manuelles ultérieures ne sont pas modifiés. L’action contextuelle OBS Observateur et l’attribution globale Propriétaire avec confirmation restent disponibles.
- Les options natives de Toolbox contiennent le profil OBS Utils (26 paramètres de référence). Application automatique uniquement si aucun réglage OBS concerné n’est déjà enregistré ; marqueur propre au World, aucune réinitialisation aux redémarrages. Application ou sauvegarde manuelle du profil depuis les options. Les réglages Dice So Nice sont ignorés si le module est inactif.
- Le profil embarqué désactive `trackObserverTokens` afin de limiter le suivi de groupe aux jetons possédés ; les Worlds et profils personnalisés existants ne sont pas écrasés. Les anciens PNJ déjà attribués Propriétaire à OBS doivent être corrigés manuellement si nécessaire.
- Les identifiants locaux OBS, connexions WebSocket, OBS Remote et overlays ne sont pas transférés par le profil.

## Macros et Console MJ

Les 13 macros du compendium appellent l’API publique du module. Leur logique réside dans `scripts/macros/` ; mettre à jour le module suffit pour actualiser les macros déjà converties, sans réimport ni reconstruction du pack.

| Macro | API |
|---|---|
| Afficher fiche personnage | `openCharacterSheet()` |
| Amener ici | `pullPlayers()` |
| Console MJ | `openGMConsole()` |
| FX - Éclair | `playLightning()` |
| FX - Météo | `openWeather()` |
| FX - Tic Tac | `playTickTock()` |
| PROD - Couper musique | `stopMusic()` |
| PROD - Fermer visuels | `closeSharedMedia()` |
| PROD - Gestion MP | `openPrivateMessages()` |
| PROD - Lumière | `openLightPicker()` |
| PROD - Reset brouillard | `resetFog()` |
| PROD - Visuels MJ | `openVisuals()` |
| Régler les volumes | `setVolumes()` |

Exemple :

```js
await game.modules.get("evil-toolbox").api.openGMConsole();
```

La Console MJ conserve ses catégories PROD, FX et JEU. PROD inclut Amener ici (déplacement des clients connectés vers la scène et le niveau choisis) et Fermer visuels. Visuels MJ et MP MJ restent accessibles indépendamment. Les raccourcis intégrés n'exigent plus l'import des macros correspondantes dans le World. Les fonctions réservées au MJ conservent leurs contrôles ; les macros Afficher fiche personnage et Régler les volumes sont utilisables par les joueurs. Les volumes affichés sont 15 % musique, 60 % environnement et 60 % interface, convertis via AudioHelper.

La catégorie JEU reste un emplacement pour les entrées spécifiques au World. Les anciennes copies de macros antérieures à la migration API doivent être remplacées une dernière fois ; la synchronisation du compendium ne modifie pas les macros World.

Les playlists utilisent la bibliothèque externe `assets/Audio/` (non embarquée). FX Tic Tac conserve l'UUID du son dans la playlist importée : il faut importer les playlists en préservant les identifiants, conformément au workflow utilisé. FX Éclair sélectionne le bruitage de tonnerre dans le compendium Bruitages & FX.

## Visualisation des permissions

Evilbram Toolbox intègre la fonctionnalité **Ownership Viewer**.

Elle affiche directement dans les répertoires Foundry des marqueurs visuels indiquant les niveaux de propriété accordés aux joueurs pour les Documents compatibles (Actors, Journals, Items, Macros, RollTables, Cards, etc.).

- losange : accès Limited ;
- carré : accès Observer ;
- cercle : accès Owner ;
- couleur : couleur du joueur ;
- marqueur multicolore : permission appliquée à tous les joueurs.

La fonctionnalité est active automatiquement lorsque Evilbram Toolbox est activé.

## Visuels MJ

Evilbram Toolbox intègre une bibliothèque de visuels propre à chaque world.

- ajout d'images via le File Picker Foundry ;
- ajout possible par glisser-déposer d'une image déjà intégrée dans un Journal du world ;
- classement alphabétique selon le nom défini par le MJ ;
- galerie de vignettes scrollable côté MJ ;
- bordure rouge pour un visuel jamais affiché ;
- bordure verte pour un visuel déjà affiché ;
- confirmation MJ avant le premier affichage d'un visuel ;
- affichages suivants directs jusqu'à réinitialisation ;
- bouton de réinitialisation globale des avertissements ;
- affichage instantané du visuel chez tous les joueurs connectés ;
- un nouveau visuel remplace le précédent ;
- fermeture libre côté joueur ;
- croix de fermeture intégrée au visuel avec effet hover et tooltip ;
- fermeture forcée globale depuis la fenêtre MJ ;
- arrière-plan Foundry flouté pendant l'affichage côté joueur ;
- aucun titre ni nom interne visible côté joueur ;
- aucun changement de scène et aucun message dans le chat.

La bibliothèque ne stocke que les noms, chemins et états d'affichage dans un setting World.
Les fichiers image restent dans les données Foundry.

## Identité technique

- ID Foundry : `evil-toolbox`
- dépôt GitHub : `ctotone/evil-toolbox`
- asset de release : `evil-toolbox.zip`
- manifest : `releases/latest/download/module.json`


## Lighting Toolkit

Evil Toolbox intègre nativement **Evilbram Lighting Toolkit** :

- profils de scène Extérieur / Intérieur / Obscurité ;
- réglages Jour / Crépuscule / Nuit / Restaurer ;
- réglage de l’échelle de grille ;
- intégration optionnelle SmallTime ;
- presets de lumières intégrés ;
- clic pour charger un preset dans la palette native Foundry v14 ;
- glisser-déposer d’un preset directement sur la scène ;
- export d’une lumière sélectionnée en preset JSON.

Les formats historiques `evil-light-toolkit.ambient-light-preset` et les flags `evil-light-toolkit` sont conservés pour rester compatibles avec les presets et lumières existants.


## Messages privés

Evil Toolbox 1.5.2 généralise l'ancien centre `MP MJ` en messagerie privée accessible aux MJ et aux joueurs.

- conversations MJ ↔ joueurs et joueur ↔ joueur ;
- sélection d’un ou plusieurs contacts connectés ;
- un ChatMessage privé distinct est créé pour chaque destinataire ;
- mode classique : message privé dans le chat ;
- mode popup : message privé dans le chat + popup avec flou d’arrière-plan ;
- bouton `Répondre` sous chaque MP Toolbox reçu ;
- popup de réponse avec historique complet de la conversation ;
- notification compacte côté MJ pour un MP classique entrant lorsque le tableau de bord est fermé ;
- historique reconstruit depuis les ChatMessage whispers natifs Foundry ;
- compatibilité avec les anciens échanges `MP MJ` des versions 1.4.x ;
- commandes de jet privées `/r` et `/roll` prises en charge ;
- accès via `game.evilbramToolbox.privateMessages.open()` ;
- bouton `Messages privés` dans le répertoire Actors pour tous les utilisateurs ;
- bouton dans les outils de token accessible aux MJ et aux joueurs, sans sélection de token.

## Assistant MJ CoC7

Evil Toolbox 1.6.0 ajoute un monitoring passif dédié à **L’Appel de Cthulhu 7e édition**.

- activation uniquement lorsque le système du world est `CoC7` ;
- monitoring uniquement côté MJ ; un seul MJ actif émet les alertes ;
- aucune règle n’est appliquée automatiquement : aucun jet, état ou changement de fiche n’est effectué par Toolbox ;
- surveillance des principaux seuils mécaniques liés aux PV, blessures graves, état mourant et SAN ;
- petite notification rouge inspirée de la mini-notification Messenger ;
- détail de la règle et marche à suivre envoyé au MJ sous forme de whisper Foundry privé, sans style spécifique ;
- regroupement des événements liés afin d’éviter les notifications en cascade ou contradictoires.

Le compendium `EVILBRAM - Règles systèmes de jeu` est rangé dans le dossier `EVILBRAM - Toolbox`.

## Gestion des tokens

Dans les options Toolbox, le MJ règle la visibilité de la distance de déplacement pour le monde entier.

- **Désactivée** masque la règle des tokens et leur historique, y compris pour les MJ.
- **Joueur concerné et MJ** (par défaut) réserve le tracé à la personne qui déplace le token et aux MJ. Au survol, les joueurs voient l’historique de leurs propres personnages. Le compte joueur nommé `OBS` ne voit aucune règle de token dans ce mode.
- **Tout le monde** conserve l’affichage habituel de Foundry.

La règle manuelle reste disponible dans les trois modes. Les permissions natives, notamment le partage des mesures, continuent de s’appliquer. Le filtre agit sur l’affichage local. Si Remove the drag ruler of tokens de Ghorin est actif, il garde la main et l’option Toolbox est masquée.

## Tables de tirage réservées aux MJ

Dans le résumé de la fiche en édition, le MJ peut cocher **Réserver les résultats aux MJ**. Le choix est enregistré immédiatement sur la table. Les tirages natifs de cette table sont envoyés en aveugle aux MJ, même si un joueur lance le tirage. Les macros qui composent leur propre message sans référence à la table ne sont pas couvertes.

Toolbox reprend le réglage de GM Only Tables 1.1.1 sans migration. Tant que ce module est actif, il garde la main. Après sa désactivation et le rechargement du monde, Toolbox utilise le même réglage. Gardez au moins l’un des deux modules actif pour protéger les tirages.

## Compatibilité

- Foundry VTT minimum : v14
- Vérifié : v14

## Statut

La version 1.7.4 ajoute les favoris audio, les blocs repliables du volet MJ et le réglage de visibilité des déplacements. Les presets d’éclairage tiennent compte du niveau consulté.

Depuis la version 1.7.3, le MJ peut configurer les valeurs des nouvelles scènes depuis les options Toolbox. Les profils de Ginzzzu’s Portraits & NPC Dock 2.4.0 et de SmallTime 2.0.5 sont proposés ou appliqués une seule fois par World lorsque ces modules sont actifs et sans configuration préalable.

### Messages privés — 1.5.2

La messagerie privée Toolbox reprend désormais les évolutions du module autonome Evil Messenger : conversations utilisateur ↔ utilisateur, envois classiques ou Popup, multi-destinataires individuels, jets privés `/r` et `/roll`, accusés de lecture « Vu », indicateur de saisie « écrit… », présence en ligne/hors ligne, historique par contact et interface harmonisée. Les messages restent des `ChatMessage` whisper natifs Foundry et les historiques Toolbox existants restent compatibles.

