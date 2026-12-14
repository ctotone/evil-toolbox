# Evilbram Toolbox — Modules intégrés et suivi de compatibilité

Mise à jour du 14 décembre 2026 · Foundry 14.371 · Toolbox 1.7.4 · base Git locale 0a6f9e5

Ce registre sert à retrouver les projets à comparer après une évolution majeure de Foundry, d’un système de jeu ou d’un module source. Les chemins sont relatifs à la racine de Toolbox. Les liens externes renvoient aux projets d’origine. Une version installée localement ne prouve ni la version du code repris ni la dernière version disponible.

GM Only Tables a rejoint la 1.7.3 dans le commit 7b511c8. La 1.7.4 reprend le principe de la règle de déplacement de Ghorin avec un filtrage propre à Toolbox.

## 1. Projets dont Toolbox assure elle-même la fonction

| Projet de référence | Arrivée dans Toolbox | Base de comparaison connue |
| --- | --- | --- |
| [Ownership Viewer](https://github.com/mclemente/fvtt-ownership-viewer) | 1.1.0 · `38a53c9` | Intégration directe. Version amont exacte non documentée. |
| [Evilbram Lighting Toolkit](https://github.com/ctotone/evil-light-toolkit) · `evil-light-toolkit` | 1.3.0 · `37b25b7` | Version d’origine non documentée. Copie autonome locale 1.1.0 au relevé. |
| [Evil Messenger](https://github.com/ctotone/evil-messenger) · `evil-messenger` | Messagerie en 1.4.0 · `ba1db76`, alignement en 1.5.2 | Référence fonctionnelle 1.0.0 selon le changelog. Copie autonome locale 1.0.2 au relevé. |
| [Quick Scenes & Handouts](https://foundryvtt.com/packages/quick-scenes) · `quick-scenes` | 1.7.3 · `f25b4c6` | Reprise fonctionnelle partielle. Seule la scène par défaut est concernée. |
| [GM Only Tables](https://github.com/Kergalli/gm-only-tables) · `gm-only-tables` | DEV après la publication 1.7.3 | [Source 1.1.1](https://github.com/Kergalli/gm-only-tables/tree/v1.1.1) étudiée lors du portage. Reporté dans le dépôt local en 1.7.3. |
| [Remove the drag ruler of tokens](https://gitlab.com/ghorin/ghorin-no-token-dragruler) · ghorin-no-token-dragruler | 1.7.4 | Ghorin 0.0.3. Reprise du principe avec trois modes de visibilité. |

### Ownership Viewer — affichage des permissions

- **Code** — [JavaScript](../scripts/tools/ownership-viewer.js) et [CSS](../styles/tools/ownership-viewer.css). Crédit Matheus Clemente / KaKaRoTo, CC BY 4.0, voir [les mentions de tiers](../THIRD_PARTY_NOTICES.md).
- **Comparer** les hooks de rendu des répertoires et journaux, les sélecteurs des lignes, l’accès à `_getEntryContextOptions`, la clé `OWNERSHIP.Configure` et les mises à jour des utilisateurs.
- **Recette** — en MJ, modifier les droits par défaut et individuels sur un acteur, une table et une page de journal. Vérifier les indicateurs après actualisation et reconnexion. Contrôler aussi les répertoires objets, macros et cartes. En joueur, vérifier l’absence des indicateurs MJ.

### Evilbram Lighting Toolkit — éclairage

- **Code** — [scripts/lighting-toolkit/](../scripts/lighting-toolkit/), notamment `main.mjs`, `scene-tools.mjs`, `presets.mjs`, `constants.mjs` et `export-import.mjs`. Voir aussi [styles/tools/lighting-toolkit.css](../styles/tools/lighting-toolkit.css) et `presets/`.
- **Préserver** les flags `evil-light-toolkit`, le schéma `evil-light-toolkit.ambient-light-preset`, les anciens presets et les chemins de ressources propres à Toolbox.
- **Report 1.7.4** — preCreateAmbientLight et bindToolkitAmbientLightToViewedLevel adaptés au périmètre de flags historique. Voir [les tests des niveaux](../tests/lighting-levels.test.mjs).
- **Recette** — créer une lumière sur chacun de deux niveaux d’une scène, vérifier sa visibilité en changeant de niveau, puis exporter et réimporter un ancien preset. Refaire le contrôle de l’obscurité avec et sans SmallTime.

### Evil Messenger — messages privés

- **Code** — [scripts/tools/private-messages.js](../scripts/tools/private-messages.js), [CSS](../styles/tools/private-messages.css) et [macro d’accès](../scripts/macros/private-messages.mjs).
- **Comparer** les changements après 1.0.2. La comparaison du 14 décembre confirme que Toolbox intègre déjà les évolutions des non-lus et des contacts. L’alignement documenté exclut la localisation du module autonome. Conserver le canal `module.evil-toolbox`, les messages privés natifs `ChatMessage` et la lecture des anciens historiques.
- **Recette** — ouvrir deux clients et un tiers non destinataire. Tester messages classiques et popup, envois individuels à plusieurs contacts, jets privés `/r` et `/roll`, présence, saisie, « Vu » et historique après reconnexion. Le tiers ne doit recevoir ni contenu ni notification privée. Vérifier les fenêtres déjà ouvertes.

### Quick Scenes & Handouts — scène par défaut uniquement

- **Code** — [scene-prototype.mjs](../scripts/options/scene-prototype.mjs), [main.mjs](../scripts/options/main.mjs) et [tests](../tests/scene-prototype.test.mjs).
- **Périmètre** — configuration sur une fiche temporaire native, sauvegarde dans `evil-toolbox.sceneDefaults`, application via `preCreateScene`. Aucune scène technique visible. Les raccourcis de création rapide et de diffusion de médias du module source sont hors périmètre. Le marqueur `flags["scene-defaults"].prototype` sert à exclure les prototypes.
- **Recette** — vérifier la persistance du profil, les niveaux et les champs explicitement fournis. Comparer une image 1920 × 1080 à la création puis ajoutée après création avec le profil initial 4000 × 3000. Contrôler largeur et hauteur séparément. Dupliquer et importer une scène personnalisée. Les scènes existantes doivent rester intactes.

### GM Only Tables — confidentialité des tirages

- **Fichiers DEV** — `scripts/tools/gm-only-tables.mjs`, `tests/gm-only-tables.test.mjs`, `module.json`, `lang/fr.json`, `lang/en.json`, `README.md` et `THIRD_PARTY_NOTICES.md`. Crédit Matthias Weeks / Kergalli, licence MIT.
- **Compatibilité des mondes** — conserver exactement `flags.gm-only-tables.gmOnly`, y compris la valeur explicite `false`. Lecture directe et écriture ciblée par `table.update`, car le périmètre d’un module désactivé peut être refusé par `getFlag` et `setFlag`. Aucune migration globale. Quand le module autonome est actif, Toolbox lui laisse la main.
- **Comparer** `renderRollTableSheet`, `renderRollTableSheet5e`, `preCreateChatMessage`, le lien `flags.core.RollTable` avec une table du monde et la visibilité `whisper` vers les MJ avec `blind: true`. Une macro produisant un message sans référence à la table échappe à ce contrôle.
- **Recette prioritaire** — sur une copie de monde ancien, désactiver le module autonome, recharger, vérifier une table protégée et une table ordinaire. Tirer depuis la fiche et par macro en mode public avec un joueur, puis vérifier côté MJ, auteur et autre joueur. Décocher, recharger, recocher et recharger. Réactiver le module source et vérifier qu’une seule case apparaît et que le réglage persiste.

### Règle de déplacement des tokens

- [Filtre Toolbox](../scripts/tools/token-ruler.mjs), [options](../scripts/options/main.mjs) et [tests](../tests/token-ruler.test.mjs). Le module autonome conserve la priorité lorsqu’il est actif.
- Revoir CONFIG.Token.rulerClass, isVisible, refresh, Token._refreshRuler, les mouvements planifiés, la permission SHOW_RULER et les règles propres aux systèmes. Préserver la règle manuelle.
- Tester les trois modes avec deux joueurs, le MJ et OBS, notamment le déplacement par un autre propriétaire, les tokens masqués et le survol après déplacement.

### Favoris audio natifs

- [Soundboard](../scripts/sidebar/soundboard.mjs). Vérifier le HTML de PlaylistDirectory, les sélecteurs des deux étoiles, playAll, stopAll, playNext, les requêtes utilisateur et le canal Interface. Tester séparément la préécoute, la diffusion et les playlists.

## 2. Modules dont Toolbox utilise encore l’installation externe

Les deux premières dépendances sont déclarées dans [module.json](../module.json). Les autres intégrations sont conditionnelles. Les versions ci-dessous proviennent des manifestes locaux au jour du relevé.

| Module | Relation | Points à comparer et à tester |
| --- | --- | --- |
| [OBS Utils](https://github.com/FaeyUmbrea/obs-utils) · `obs-utils` 5.3.2 | Requis | [scripts/obs-utils/](../scripts/obs-utils/), [volet MJ](../scripts/sidebar/), [mission initiale](mission-obs-utils-1.7.0.md). Vérifier les 26 paramètres, le compte exact OBS et ses permissions, la caméra, le suivi A → B → A, la scène sans choix, les notifications et le CSS sur `/game` sans effet sur `/stream`. |
| [Share Media](https://github.com/mech-tools/share-media) · `share-media` 3.14.3 | Requis | [close-media.mjs](../scripts/macros/close-media.mjs) et volet MJ. Vérifier la requête `share-media.closeFullscreen` sur les clients connectés et la distinction avec les visuels propres à Toolbox. |
| [Ginzzzu’s Portraits & NPC Dock](https://github.com/Oxy949/ginzzzu-portraits) · `ginzzzu-portraits` 2.4.0 | Profil limité à cette version | [portraits.mjs](../scripts/options/portraits.mjs) et [world-profiles.mjs](../scripts/options/world-profiles.mjs). Comparer clés, types, portées et stockage navigateur avant d’élargir la version. Vérifier `portraitNameFontSize` (10) et `npcDockCollapsed` (true) uniquement si absents. |
| [SmallTime](https://github.com/unsoluble/smalltime) · `smalltime` 2.0.5 | Profil limité à cette version, intégration éclairage distincte | [world-profiles.mjs](../scripts/options/world-profiles.mjs) et [éclairage](../scripts/lighting-toolkit/). Vérifier heure, date, soleil et obscurité. Préserver la date de campagne et la phase lunaire. Tester aussi sans le module. |
| [Dice So Nice](https://gitlab.com/riccisi/foundryvtt-dice-so-nice) · `dice-so-nice` 6.4.6 | Facultatif | [profile.mjs](../scripts/obs-utils/profile.mjs). Comparer les réglages OBS liés aux dés. Vérifier leur exclusion quand le module est inactif. |

Pour les profils, comparer un monde vierge, un monde déjà paramétré et un ancien monde sans réglages. Vérifier qu’un refus mémorisé et les choix modifiés après initialisation survivent au rechargement. Ne pas effacer de marqueurs dans un monde de partie pour reproduire un premier démarrage.

## 3. Éléments à contrôler séparément

- **PopOut!** ne fait pas partie de Toolbox. Tester le détachement natif des fenêtres ApplicationV2 de Foundry et les fenêtres personnalisées des systèmes utilisés.
- **CoC7** est un système. Revoir [coc7-monitor.js](../scripts/tools/coc7-monitor.js) lors de ses mises à jour, en particulier les données observées et la visibilité des notifications MJ.
- La Console MJ, le volet Toolbox, les Visuels MJ, les macros et les compendiums restent à tester comme fonctionnalités de Toolbox. Aucun module source supplémentaire n’a été identifié pour ces éléments dans les références examinées.

## 4. Procédure à chaque mise à jour majeure

1. Relever les versions de Foundry, du système, du DEV et du dépôt publié. Vérifier les écarts entre les fichiers, même à numéro de version égal.
2. Pour chaque projet, ouvrir les notes de version et le diff depuis la dernière référence comparée. Si la base est inconnue, retrouver le premier import dans Git et comparer les fichiers concernés avant de fixer une référence. Distinguer une copie locale d’une release publiée.
3. Examiner les changements d’API Foundry, hooks, DOM, permissions, données persistantes et chemins d’assets. Classer chaque écart comme applicable, déjà couvert, hors périmètre ou à arbitrer. Conserver les adaptations Toolbox et les attributions.
4. Sur le DEV, lancer les contrôles ci-dessous puis les recettes ciblées en monde de test. Vérifier MJ et joueurs avec les fenêtres déjà ouvertes. Consigner séparément les résultats automatisés et les essais réels.

~~~powershell
node --test tests/*.test.mjs
node 'D:\Github\foundry-validation-toolkit\bin\fvt.mjs' validate-fast --project .
~~~

5. Ajouter une ligne de suivi par projet comparé. Après report effectif dans le dépôt, actualiser la référence avec le tag ou le commit correspondant. Garder cette documentation interne hors de l’archive distribuée.

| Date | Foundry / système | Projet et versions comparées | Écart et décision | Tests automatiques / Foundry | Commit Toolbox ou reste à faire |
| --- | --- | --- | --- | --- | --- |
| 13/12/2026 | 14.371 | Lighting Toolkit autonome local 1.1.0 / Toolbox 1.7.3 | Association au niveau consulté à examiner | Inspection statique ciblée | Essai sur deux niveaux à prévoir |
| 13/12/2026 | 14.371 | GM Only Tables 1.1.1 / DEV après 1.7.3 | Réglage historique conservé | 121 tests réussis lors du portage, validation utilisateur dans Foundry | Report local effectué, publication à confirmer |
