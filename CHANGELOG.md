## 1.7.4

### Volet Toolbox et favoris audio

- Les quatre blocs du volet MJ se replient indépendamment et conservent leur état pendant les actualisations. Le volet défile verticalement et les six commandes de gestion de partie tiennent sur deux rangées.
- Une étoile dans les playlists Foundry ajoute ou retire une playlist ou un bruitage des favoris du MJ pour ce monde.
- Les raccourcis de playlists utilisent les commandes natives de lecture, d’arrêt et de passage au titre suivant. Foundry conserve la gestion des fondus, des répétitions et de l’ordre de lecture.
- Un clic diffuse un bruitage aux comptes connectés, OBS compris. Le casque permet une préécoute locale. Un second clic arrête uniquement la lecture choisie. Les boutons actifs passent au bordeaux.
- « Arrêter les bruitages » coupe les effets et les préécoutes du volet sans interrompre les playlists.

### Gestion des tokens

- Le MJ choisit la visibilité de la règle de déplacement par monde. Par défaut, seuls les MJ et la personne qui déplace le token voient son trajet, sous réserve des permissions natives. Les joueurs voient au survol l’historique de leurs propres personnages. Le compte joueur OBS ne voit pas ces tracés.
- Les autres modes masquent la règle pour tous ou rétablissent le comportement natif. La règle de mesure manuelle reste inchangée.

### Éclairage

- Les lumières créées à partir des presets Toolbox sont rattachées au niveau consulté au moment du placement, avec une élévation adaptée. Les affectations explicites des lumières dupliquées sont préservées.
- Les presets exportés ou réutilisés ne transportent plus les identifiants de niveaux de la scène d’origine.

## 1.7.3

### Scènes et profils de configuration

- Ajout du bouton « Configurer la scène par défaut » dans les options MJ. Toolbox utilise une scène temporaire et conserve les réglages par World. Les nouvelles scènes héritent des valeurs manquantes sans dépendance à Quick Scenes.
- Ajout du profil de Chromatopsie pour Ginzzzu’s Portraits & NPC Dock 2.4.0. Chaque navigateur initialise aussi les préférences absentes pour la taille des noms (10) et le repli du dock PNJ.
- Ajout du profil SmallTime 2.0.5 pour le format de la date et de l’heure, les horaires du soleil, l’obscurité et les effets lunaires. La date de campagne et la phase lunaire restent propres au World.
- Le MJ actif initialise les profils une seule fois. Toolbox préserve les configurations existantes et demande confirmation si le World semble déjà utilisé. Les ajustements ultérieurs sont conservés.

### Tables de tirage réservées aux MJ

- Intégration de GM Only Tables. Dans le résumé de la fiche d’une table, le MJ peut cocher « Réserver les résultats aux MJ ». Les tirages natifs de cette table sont alors envoyés en aveugle aux MJ, même si un joueur les déclenche.
- Les tables déjà configurées conservent leur réglage sans migration. Tant que GM Only Tables est actif, il gère les tirages. Après sa désactivation et le rechargement du monde, Toolbox prend le relais.

## 1.7.2

### OBS Stream Director et permissions

- Le mode de suivi et sa cible sont mémorisés par scène et restaurés au retour sur celle-ci. Une scène sans réglage ou dont le jeton suivi a été supprimé revient à « Suivre tous les jetons possédés ».
- Le bouton d’ajustement de la carte utilise désormais une icône à quatre coins.
- Lorsque l’attribution automatique est activée, le compte OBS reçoit explicitement le droit Observateur sur les acteurs créés, importés ou dupliqués dans le monde, même si les données entrantes lui accordaient le droit Propriétaire. La caméra OBS, les acteurs existants et les modifications manuelles ultérieures sont préservés.

## 1.7.1

### Rendu OBS

- Ajout de réglages pour les notifications de chat natives sur `/game`, réservés au compte OBS. Par défaut : 8 s de pleine visibilité, 3 s de fondu et 1 s de marge transparente avant la suppression par Foundry.
- Ajout de décalages horizontaux et verticaux en pixels, appliqués au bloc de notifications. Les deux valeurs sont à zéro par défaut pour conserver sa position native.
- Ajout d’un champ de CSS personnalisé, activé par défaut avec les règles de masquage de référence. Son interrupteur est indépendant de celui des notifications. Le CSS libre est chargé après le CSS des notifications.
- Les réglages sont enregistrés par World et s’appliquent après rechargement du client OBS. La vue `/stream` et les autres comptes conservent leur rendu.

## 1.7.0

### OBS Utils et initialisation du World

- Dépendances OBS Utils et Share Media requises ; profil et régie OBS ciblés sur OBS Utils 5.3.2.
- Options Toolbox natives regroupées par catégorie, compte OBS exact, attribution automatique Observateur aux nouveaux Actors (sans rétrogradation), commande contextuelle Observateur et attribution globale Propriétaire explicite.
- Création unique du compte OBS Joueur de confiance et de l'Actor `* Caméra OBS` compatible avec le système actif, token lié et masqué, 1,5 × 1,5 case, texture ×2, nom et ressources masqués.
- Profil OBS de référence de 26 paramètres, initialisation protégée des Worlds, application/sauvegarde manuelle, suivi des Observateurs désactivé dans le profil embarqué.

### Volet Toolbox et Console MJ

- Nouvel onglet natif MJ dans la sidebar sous Actors, bloc OBS Stream Director avec boutons de suivi contextuels, pause, limitation de carte, joueur suivi et presets de scène.
- Suivi du pion sélectionné ou du personnage assigné au joueur ; changement de joueur direct hors combat si le mode pion précis est actif.
- Bloc Gestion partie : Amener ici, Stop musique, Reset brouillard, Éclair, Tic Tac, Fermer visuels ; icônes des macros, grille à deux colonnes.
- Console MJ : ajout d'Amener ici et Fermer visuels dans PROD ; retrait des raccourcis Visuels MJ et MP MJ, qui restent accessibles ailleurs.
- Fermeture des médias plein écran Share Media sur tous les clients connectés.

### Macros et maintenance

- Migration des 13 macros vers une API publique stable dans `scripts/macros/`, conservation des identifiants du pack, sources JSON versionnables et synchronisation DEV explicite.
- Correction des volumes affichés (15 % musique, 60 % environnement/interface) via la conversion native Foundry.
- Tic Tac conserve son UUID de playlist importée, workflow validé par l'utilisateur.
- Nettoyage de l'ancien template d'options, du compendium non déclaré et des fichiers résiduels LevelDB non requis. Quatre compendiums actifs conservés ; fichiers de développement conservés dans la base complète.

## 1.6.1

- mise à jour du compendium `EVILBRAM - Playlists JDR` depuis le world Foundry dédié à la maintenance des compendiums Toolbox ;
- ajout d’un dossier `Fantasy` ;
- ajout de quatre playlists Fantasy : `Fantasy - Ambiance`, `Fantasy - Mystère`, `Fantasy - Tension` et `Fantasy - Combat` ;
- aucun changement fonctionnel du code du module par rapport à la version 1.6.0.

## 1.6.0

- ajout du compendium `EVILBRAM - Règles systèmes de jeu` (`JournalEntry`) dans le dossier de compendiums `EVILBRAM - Toolbox` ;
- ajout de l’Assistant MJ CoC7, initialisé uniquement lorsque le world utilise le système `CoC7` ;
- monitoring passif uniquement : Toolbox n’effectue aucun jet, n’ajoute/retire aucun état et ne modifie aucune donnée de personnage ;
- surveillance des événements prioritaires liés aux PV : Blessure grave, mort instantanée, passage à 0 PV avec/sans Blessure grave et fin possible de Blessure grave ;
- surveillance des événements prioritaires liés à la SAN : perte ponctuelle de 5+, franchissement du seuil cumulé du cinquième, nouvelle perte pendant une folie sous-jacente et SAN à 0 ;
- collisions regroupées pour éviter les alertes multiples ou contradictoires sur un même événement ;
- notification visuelle compacte inspirée de la mini-notification Messenger, avec thème rouge dédié au monitoring MJ ;
- détail opérationnel envoyé uniquement au MJ actif via un ChatMessage whisper privé, sans style spécifique ajouté par Toolbox ;
- aucune modification fonctionnelle des outils Ownership Viewer, Visuels MJ, Lighting Toolkit ou Messages privés.

## 1.5.2

- alignement sur le comportement final d’Evilbram Messenger 1.0.0 pour la réception, les notifications et le cycle de lecture, sans intégrer sa localisation ;
- un message entrant incrémente désormais toujours le non-lu du bon contact et n’est acquitté qu’après ouverture/sélection/restauration ou interaction utilisateur réelle avec la conversation ;
- suppression des faux « Vu » provoqués par les rendus, scrolls automatiques ou restaurations de focus programmatiques ;
- popup d’envoi supprimée lorsque le centre Messages privés est déjà ouvert et non réduit ; une fenêtre réduite reste éligible à la popup ;
- mini-notification des MP classiques généralisée à tous les destinataires (MJ et joueurs), sans doublon lorsqu’une popup correspondante est déjà visible ;
- rafraîchissement ciblé de la conversation active avec préservation du scroll, du brouillon et du focus ; les autres contacts ne mettent à jour que leur badge ;
- accès Messages privés depuis les outils de token ouvert aux MJ et joueurs, sans modification des permissions Foundry ;
- contact sélectionné sur fond bordeaux `#39000096` et titre `Contacts` centré en 28 px / graisse 700 ;
- correction des chemins CSS des assets Messages privés depuis `styles/tools/` (`../../assets/...`).
### Messages privés — intégration des évolutions Evil Messenger 1.0.0
- intégration dans Evil Toolbox des évolutions fonctionnelles et visuelles validées dans le module autonome Evil Messenger, sans intégrer sa couche de localisation ;
- accusés de lecture persistants « Vu », enregistrés par interlocuteur dans le flag User `evil-toolbox.readThrough` lorsque la conversation est réellement consultée dans l’interface Toolbox ;
- indicateur de saisie « écrit… » synchronisé en temps réel via le canal natif `module.evil-toolbox`, sans transmission ni persistance du texte saisi ;
- contacts regroupés dynamiquement entre utilisateurs connectés et hors ligne, avec actualisation à la connexion/déconnexion ;
- sélection automatique du contact actif comme destinataire, tout en conservant la sélection multiple manuelle ;
- conservation de l’historique consultable pour les contacts hors ligne, avec envoi désactivé vers les destinataires déconnectés ;
- interface Messages privés, popup de réponse et notification MJ alignées sur le design d’Evil Messenger : textures, surfaces, scrollbars, bulles compactes, boutons et palette harmonisés ;
- ajout de `chat-texture.webp`, `gm-avatar.webp` et `pm-read-indicator.webp` aux assets Toolbox ;
- avatar MJ dédié dans les contacts et en-têtes ; portrait du personnage attribué (`user.character.img`) pour les joueurs, avec avatar utilisateur en repli ;
- indicateur « Vu » en image sur les messages sortants effectivement consultés ;
- popup de réponse portée à 670 × 600 px et cohérente avec la fenêtre principale ;
- notification MJ enrichie avec le portrait de l’expéditeur et conservée uniquement lorsque le centre MP n’est ni ouvert ni déjà affiché sur ce contact ;
- comportement de scroll préservé : ouverture sur le dernier message, mais aucun scroll forcé pendant la lecture d’anciens messages lorsque l’interlocuteur commence à écrire ;
- commandes privées `/r` et `/roll`, envoi classique, envoi Popup, multi-destinataires individuels et réponses depuis le chat conservés ;
- compatibilité maintenue avec les anciens flags MP MJ Evil Toolbox 1.4.x (`gmUserId` / `playerUserId`) afin de ne pas perdre les historiques existants ;
- API publique conservée : `game.evilbramToolbox.privateMessages.open()` ;
- aucune modification des compendiums.

# Changelog

## 1.5.0

- bouton `Messages privés` : visuel détouré définitif intégré et ratio CSS ajusté à 2048 × 543.
- ajustement du bouton `Messages privés` dans le répertoire Actors : ratio natif du visuel respecté, suppression du cadre CSS et repositionnement du libellé ;
- généralisation de `MP MJ` en `Messages privés` accessible aux MJ et aux joueurs ;
- ajout des conversations privées joueur ↔ joueur et joueur ↔ MJ ;
- conservation des whispers Foundry comme source de vérité, sans base de messages parallèle ;
- compatibilité de lecture avec les anciens historiques MP MJ 1.4.x ;
- nouveaux messages marqués avec expéditeur et destinataire explicites tout en conservant les champs historiques lorsqu’un MJ est impliqué ;
- accès joueur via un bouton `Messages privés` injecté au-dessus de la liste des Actors dans le volet de droite ;
- intégration du visuel définitif du bouton `Messages privés` fourni par l’utilisateur ;
- conservation des envois `Envoi classique` et `Envoi Popup` ;
- bouton de chat généralisé en `Répondre` pour tout MP Toolbox reçu ;
- popup de réponse généralisée avec historique du contact ;
- commandes `/r` et `/roll` conservées pour tous les échanges privés ;
- accès historique `game.evilbramToolbox.privateMessages.open()` conservé ;
- contrôle Scene `Messages privés` conservé pour le MJ ;
- compendiums inchangés.

## 1.4.2

- correction de l’organisation du compendium `EVILBRAM - Playlists JDR` depuis le world Foundry de production ;
- mise à jour du compendium `EVILBRAM - Playlists JDR` depuis le world Foundry de production ;
- mise à jour du compendium `EVILBRAM - Bruitages & FX` depuis le world Foundry de production ;
- aucun changement fonctionnel du code du module ;
- compendium `EVILBRAM - Macros` conservé sans modification.

## 1.4.1
- MP MJ : historique automatiquement positionné sur le dernier message à l’ouverture et au changement de conversation, côté MJ et joueur.
- Correction du rendu des jets dans l’historique MP : résultat et détail visibles pour les participants du MP.

- MP MJ : prise en charge des commandes de jet `/r` et `/roll` dans les champs de saisie MJ et joueur ;
- les jets sont créés comme de vrais jets Foundry tout en conservant le whisper privé MP MJ ;
- les résultats de jet sont affichés dans l’historique du tableau de bord MJ et dans la popup joueur ;
- en envoi multiple, un jet distinct est effectué pour chaque joueur destinataire ;
- aucun changement des compendiums.

## 1.4.0

- Visuels MJ : ajout du glisser-déposer d’images déjà intégrées dans des Journaux du world ;
- prise en charge des pages de Journal de type Image ;
- prise en charge des images HTML glissées depuis le contenu d’un Journal ;
- les images des pages texte sont explicitement rendues draggables au rendu des feuilles Journal V1/V2 ;
- capture renforcée du drag/drop pour les images HTML des pages texte (payload Toolbox + phase de capture) ;
- normalisation des URLs locales du navigateur vers des chemins Foundry ;
- zone de dépôt visuelle dans la fenêtre Visuels MJ ;
- MP MJ : ajout d’un tableau de bord MJ pour les messages privés ;
- envoi individuel ou multiple avec un ChatMessage distinct par joueur ;
- modes Envoi classique et Popup + chat ;
- bouton de réponse sous les MP reçus par les joueurs ;
- popup de réponse joueur avec flou d’arrière-plan ;
- popup joueur enrichie avec l’historique complet des échanges ;
- notification compacte côté MJ uniquement lorsque le tableau de bord MP MJ est fermé ;
- historique reconstruit depuis les ChatMessage privés natifs Foundry ;
- Console MJ mise à jour avec un accès natif à MP MJ dans la section PROD ;
- ajout de la macro autonome `PROD - Gestion MP` dans `EVILBRAM - Macros`.

## 1.3.0

- intégration native de `Evilbram Lighting Toolkit` dans Evil Toolbox ;
- compatibilité minimale portée à Foundry VTT v14 ;
- conservation des presets intégrés et de l’intégration optionnelle SmallTime ;
- conservation du schéma historique `evil-light-toolkit.ambient-light-preset` et des flags `evil-light-toolkit` ;
- ajout de l’API `game.evilbramToolbox.lighting.open()` ;
- maintien du bouton Lighting Toolkit dans les contrôles d’éclairage Foundry ;
- préparation d’une Console MJ générique avec accès natif à Lighting Toolkit et Visuels MJ.

## 1.2.0

- ID Foundry finalisé en `evil-toolbox` ;
- dépôt et URLs de distribution alignés sur `ctotone/evil-toolbox` ;
- conservation des compendiums existants sans reconstruction des playlists ;
- mise à jour de `FX - Éclair` pour utiliser `evil-toolbox.soundboard-sfx` ;
- ajout de la fonctionnalité `Visuels MJ` :
  - bibliothèque propre à chaque world ;
  - ajout d'images via le File Picker natif ;
  - tri alphabétique selon le nom défini par le MJ ;
  - galerie scrollable avec barre d'actions fixe ;
  - confirmation avant le premier affichage ;
  - mémorisation de l'état déjà affiché ;
  - réinitialisation globale des avertissements ;
  - bordure rouge pour les visuels jamais affichés et verte après affichage ;
  - diffusion aux joueurs via le socket natif `module.evil-toolbox` ;
  - popup sans titre ni nom interne ;
  - centrage automatique dans le viewport ;
  - flou d'arrière-plan ;
  - croix de fermeture intégrée au visuel avec hover et tooltip ;
  - fermeture libre côté joueur et fermeture forcée globale côté MJ ;
  - aucun changement de scène et aucun message dans le chat.
- `Ownership Viewer` conservé sans modification fonctionnelle.

## 1.1.0

- intégration de la fonctionnalité `Ownership Viewer` directement dans Evilbram Toolbox ;
- affichage des marqueurs de permissions/propriété dans les répertoires Foundry compatibles ;
- prise en charge des répertoires Actors, Journals, Items, Macros, RollTables et Cards ainsi que des pages de Journal ;
- conservation du comportement v13/v14 du module d'origine ;
- ajout des fichiers `scripts/tools/ownership-viewer.js` et `styles/tools/ownership-viewer.css` ;
- ajout d'une attribution tierce CC BY 4.0 ;
- aucun changement des compendiums, playlists ou macros existants.

## 1.0.0

- première version stable de `Evilbram Toolbox` ;
- promotion fonctionnelle de la candidate 0.2.1 sans changement de comportement ;
- conservation de l'identifiant technique `evil-playlist` ;
- trois compendiums distribués :
  - `EVILBRAM - Playlists JDR`
  - `EVILBRAM - Bruitages & FX`
  - `EVILBRAM - Macros`

## 0.2.1

- renommage des compendiums avec le préfixe `EVILBRAM -` ;
- intégration du pack Macro final réécrit par Foundry ;
- correction de `FX - Éclair` : sélection aléatoire parmi les quatre coups de tonnerre de la playlist `Bruitages` ;
- lecture du tonnerre comme bruitage ponctuel ;
- conservation du comportement visuel validé de l'éclair.

## 0.2.0

- renommage affiché du module en `Evilbram Toolbox` ;
- conservation de l'identifiant technique `evil-playlist` ;
- mise à jour des packs audio depuis le world atelier ;
- ajout du compendium de macros transversal.
