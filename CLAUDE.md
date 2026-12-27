# Dressing perso — carnet de bord du projet

Ce fichier garde nos décisions pour pouvoir reprendre plus tard sans tout réexpliquer.
Le cahier des charges d'origine est dans `CAHIER-DES-CHARGES.md` (il fait foi sauf décision contraire notée ici).

## Qui je suis / comment me parler
- Pas développeuse. Français, tutoiement, explications simples, guidage pas à pas pour tout ce qu'il faut faire soi-même.
- Choix techniques courants : Claude décide seul. Demander avant de publier en ligne, de créer un compte ou d'utiliser un service payant.

## Comment on travaille
- Ne rien coder tout de suite : d'abord une interview pour définir l'appli parfaite.
- Questions par lots de 3-4 max, à choix multiples si possible, avec à chaque fois l'option recommandée et pourquoi.
- Quand il y a assez d'infos : présenter un plan (fonctionnalités, écrans, technique, ce que ça me demande en mise en place) et attendre ma validation.
- Ensuite construire par étapes. À la fin de chaque étape : montrer le résultat et poser les questions utiles pour la suite.
- Aucun choix important (mécanique, design, stockage des données) sans mon accord.
- Noter mes réponses et nos décisions ici.

## Déjà fixé par le cahier des charges
- PWA privée, tout reste sur le téléphone (IndexedDB chiffrée, AES-GCM 256 + PBKDF2 ≥ 600 000 itérations).
- Aucun serveur, compte, IA distante, traceur ni ressource externe. CSP stricte.
- Métadonnées photo supprimées à l'import. Aucune vraie photo dans le dépôt.
- Sauvegarde = export d'un fichier chiffré, restauration sur un autre téléphone.
- 7 étapes : base + code + chiffrement → dressing → journal → tenues → stats → export → hors ligne/finitions.

## Journal de l'interview
- 21/12/2026 — Lot 1 :
  - Téléphone : iPhone en priorité (Safari / appli installée sur l'écran d'accueil).
  - Journal : 1 tenue par jour maximum, photo facultative (on peut juste cocher les pièces).
  - Saison pour « Surprends-moi » : devinée d'après la date, modifiable d'un tap.
  - Couleurs : liste fixe d'environ 15 couleurs nommées, l'appli propose la plus proche, modifiable. (Réexpliqué et précisé au lot 3.)
- 21/12/2026 — Lot 2 :
  - Occasions : liste prête modifiable (Travail, Quotidien, Week-end, Soirée, Sport, Événement).
  - Tenues par jour : 1 tenue principale par jour, MAIS possibilité d'ajouter d'autres tenues dans la journée si besoin (soirée, sport…). Donc « Portée aujourd'hui » alors qu'une tenue existe déjà → proposer « Remplacer » ou « Ajouter une autre tenue du jour ».
  - « Surprends-moi » : base (robe OU haut + bas, + chaussures, + veste en automne/hiver) + favoriser les pièces oubliées.
  - Design : maquettes avec 2-3 styles à choisir avant de coder.
- 21/12/2026 — Lot 3 :
  - Couleurs : des noms simples MAIS avec des nuances (bordeaux ≠ violet, bleu ≠ turquoise). → Proposition : ~30 nuances nommées, rangées en familles pour les filtres (voir PLAN.md).
  - Galeries : vignettes égales (recadrées), MAIS veut voir une option où les pièces sont détourées (sans fond). → Proposition : utiliser « Copier le sujet » de l'iPhone + garder la transparence (voir PLAN.md). Le détourage automatique était « hors V1 » dans le cahier des charges.
  - Nom : Claude propose 4-5 noms avec les maquettes.
  - Verrouillage auto : 2 minutes en arrière-plan (réglable).
- 21/12/2026 — Retours sur le plan (plan accepté dans l'ensemble, avec ces changements) :
  - Référence d'esthétique : l'appli « Lekondo », à suivre « le plus possible ». Règle (cahier des charges + Claude) : s'inspirer de l'ambiance, ne copier ni nom, ni logo, ni écrans. Demander des captures / ce qui lui plaît.
  - Sous la photo du jour : les 3 teintes principales, en TEINTES LIBRES (pastilles exactes, plus de liste de noms imposée).
  - Sous la photo du jour : « la composition esthétique » (sens à clarifier).
  - Pièces détectées automatiquement sur la photo du jour, pour remplir le dressing.
  - « Surprends-moi » renommé « Inspiration » ; privilégie les pièces peu portées.
  - Calendrier avec tous les looks du jour détourés.
  - Dressing : pour chaque pièce, nombre de fois portée dans le mois et dans l'année.
  - ⚠️ Détection et détourage automatiques = de l'IA, qui était « hors V1 » dans le cahier des charges. Seule voie compatible avec la confidentialité : IA incluse dans l'appli, qui tourne sur le téléphone. Choix en attente.
  - Réponses : IA sur l'iPhone, incluse dans l'appli (détourage du look + découpe des pièces, validation par elle, rattachement à une pièce existante). Faire d'abord un petit essai pour vérifier la qualité et la vitesse. Accepte ~50-100 Mo de plus et quelques secondes par photo.
  - Teintes : pastilles libres partout ; l'appli range chaque teinte dans une famille (bleus, turquoises, bordeaux…) pour les filtres.
  - « Composition esthétique » : elle ne sait pas comment le dire, elle va envoyer une photo d'exemple. EN ATTENTE.
- 21/12/2026 — Capture d'écran Lekondo reçue (fiche du jour). Ce qu'on y voit :
  - En haut : date (« 15 déc. 2026 ») + étiquette de lieu (« Rouen »).
  - 3 teintes en cercles qui se chevauchent, avec à droite un nom poétique (Cerise, Café, Brique) et le code couleur (#962E33…).
  - « Composition esthétique — Subjectif ; contextuel » : une barre découpée en parts (noir pour le style principal, gris de plus en plus clair), avec les styles en légende (Hampden, Rétro, Coquette, Parisien).
  - « Pièces détectées » : cartes en grille de 3 (image de la pièce sur fond gris clair, catégorie en petites capitales, description courte, étiquette de marque).
  - Ambiance : fond blanc, beaucoup d'espace, typo fine et sobre, gris doux, un seul accent foncé.
  - Chez Lekondo, les images « produit » propres et les marques viennent sûrement d'une IA en ligne / d'une recherche web : IMPOSSIBLE ici (rien ne quitte le téléphone). Chez nous : découpes de sa propre photo.
  - Réponses :
    - Pièces détectées : découpe tirée de sa photo du jour + description auto simple (« Jupe à carreaux bordeaux ») ; elle peut remplacer l'image par une photo de la pièce à plat ; marque ajoutée à la main.
    - Composition esthétique : l'IA du téléphone compare le look à une liste d'une vingtaine de styles (Hampden, rétro, coquette, parisien, minimaliste, old money, bohème, streetwear, preppy, romantique, grunge, sporty, Y2K…), liste modifiable ; résultat en barre de parts. Tester la justesse avant.
    - Lieu : AUCUN (pas de champ lieu, la position n'est jamais lue).
    - Teintes : couleur exacte + nom joli le plus proche (~150 noms français) + code (#962E33).
  - La capture n'est pas mise dans le dépôt (règle : pas de vraies photos, et c'est l'écran d'une autre appli).

## Décisions
- 21/12/2026 — Plan v2 (PLAN.md) VALIDÉ.
- Technique (choix de Claude) : Vite + TypeScript ; IA locale avec transformers.js (moteur onnxruntime-web en WASM, 1 fil, servi par l'appli).
  - IA 1 : `Xenova/segformer_b2_clothes` (quantifié, 28 Mo) → étiquette chaque pixel (fond, chapeau, cheveux, lunettes, haut, jupe, pantalon, robe, ceinture, chaussures, visage, jambes, bras, sac, écharpe). Sert au détourage du look ET au découpage des pièces. (MediaPipe essayé puis abandonné : il ne distinguait pas les pièces.)
  - IA 3 (27/12) : `Xenova/modnet` (quantifié, 6,4 Mo) → détourage fin de la silhouette (cheveux, épaules). Pieds/jambes vus par l'IA 1 ajoutés ; si MODNet voit < 40 % de ce que voit l'IA 1, on reprend l'IA 1 (sécurité). Si la photo est déjà détourée (transparence, ex. « Copier le sujet » de l'iPhone), on garde sa transparence et MODNet est sauté.
  - IA 1 en 2 passages (27/12) : toute la photo, puis le bas du corps (zone carrée en bas) plus finement, pour les pieds. Coût : ~2× le temps de repérage.
  - Pièces (27/12) : surface minimale en part de la silhouette, petits bouts isolés effacés (on garde le plus gros bloc, 2 pour chaussures/jambes de pantalon), conflits robe ↔ jupe/pantalon et jupe ↔ pantalon résolus en gardant le plus évident. 2 jupes superposées = 1 seule pour l'IA (une seule étiquette « jupe ») → à corriger à la main dans la vraie appli.
  - Teintes (27/12) : seulement les pixels bien dans la silhouette ; couleur d'un groupe = moyenne de sa moitié la plus claire (moins d'effet des ombres).
  - Styles (27/12) : 3 formulations moyennées par style + « indices » tirés des pièces repérées (`vocabulaire.json` → indices : jogging → streetwear/sporty, blazer → bureau…).
  - IA 2 : `Xenova/mobileclip_s0`, partie image seulement (12 Mo) → styles, type précis de pièce, motif. La partie « mots » (41 Mo) reste sur l'ordinateur : `outils-ia/calculer-textes.mjs` précalcule les vecteurs dans `essai-ia/src/vecteurs-textes.json` à partir de `vocabulaire.json`. Conséquence : ajouter un style vraiment nouveau = recalcul + mise à jour de l'appli (la liste modifiable par elle = activer/désactiver parmi une liste prête).
  - Modèles non versionnés : téléchargés depuis Hugging Face au moment de la construction (`npm run build`), puis servis par l'appli. Le téléphone ne contacte jamais Hugging Face.
  - Environnement cloud : huggingface.co et us.aws.cdn.hf.co autorisés (accord donné le 21/12/2026).
  - Poids téléchargé par le téléphone : ~67 Mo (modèles 40 Mo + moteur 26 Mo + code 1 Mo), une seule fois.
  - CSP : celle du cahier des charges + `script-src 'self' 'wasm-unsafe-eval'` et `worker-src 'self' blob:`. Aucun domaine externe.
  - Teintes : k-moyennes en Lab sur les pixels des vêtements, nom le plus proche (distance CIE94) dans `noms-couleurs.ts` (~170 noms, rangés en 17 familles). Accords en genre et en nombre dans `accords.ts`.
  - Motifs : proposés seulement si l'IA est nettement sûre, et les dessins (carreaux, rayures…) seulement si la pièce a plusieurs couleurs (la couleur principale couvre moins de 80 %). Seuils à régler avec de vraies photos (`?debug` affiche les scores dans la console).

## État
- Phase : étape 0 (essai de l'IA), dossier `essai-ia/`. Fonctionne de bout en bout sur ordinateur.
  - La page d'essai affiche la date, le look détouré, 3 teintes (cercles, nom, code), la composition esthétique (barre + 4 styles en %), les pièces détectées (cartes : catégorie, description « Mini-jupe rayée brique ») et les temps de calcul.
  - Vérifié (Chromium, 375 px, silhouette dessinée) : démarrage de l'IA ~4 s, analyse ~6 s (repérage 4 s, pièces 1,6 s, styles 0,2 s), aucune requête externe, aucune erreur CSP, pas de débordement à 375 px.
  - PAS vérifiable ici : la justesse sur de vraies photos (interdit d'en mettre dans les tests ; un dessin trompe l'IA) et la vitesse sur iPhone. → Test sur son iPhone avec ses photos (rien n'est envoyé).
  - 21/12/2026 : accord pour la mise en ligne sur GitHub Pages. Dépôt GitHub Lia323/dressing-perso créé par elle, en PRIVÉ ; travail poussé sur main (sans pull request, à sa demande).
  - Publication automatique prête : `.github/workflows/publier.yml` (construit essai-ia, télécharge les modèles, publie sur Pages). Elle échouera tant que Pages n'est pas activé.
  - BLOCAGE : GitHub Pages n'est pas gratuit pour un dépôt privé. Claude ne peut pas activer Pages lui-même (accès refusé). Question posée → RÉPONSE : passer le dépôt en PUBLIC (le code et ce carnet seront lisibles par tous ; photos et données jamais dans le dépôt). À faire par elle : rendre le dépôt public + Pages source « GitHub Actions ». Adresse prévue : https://lia323.github.io/dressing-perso/ (à garder ensuite pour la vraie appli).
  - 27/12/2026 : dépôt public + Pages (source GitHub Actions) activés par elle. Publication réussie. Guide de test : `essai-ia/GUIDE-TEST-IPHONE.md`. Page en ligne vérifiée par Claude (Chromium, image dessinée) : identique au test local, aucune requête externe. Environnement cloud dédié « dressing-perso » créé (autorise lia323.github.io + Hugging Face). Non testé : Safari/iPhone (le moteur de Safari n'est pas installé ici). En attente de ses retours de test sur iPhone (justesse, temps).
- 27/12/2026 — RETOURS DU TEST SUR SON IPHONE (2 photos) :
  - Vitesse : démarrage 5,4 s ; analyse ~3,7 s (repérage 3,0 s, styles 0,16 s, pièces 0,45 s). → La vitesse n'est PAS un problème : marge pour une IA plus précise.
  - Photo 1 : pieds coupés ; un peu de fond resté autour des trapèzes et des cheveux (afro) ; teintes fausses (blanc cassé → « taupe » et « fumée », sans doute l'éclairage) ; composition esthétique pas juste ; 2 jupes superposées détectées comme 1 seule.
  - Photo 2 (ensemble de jogging) : pièces inventées, silhouette coupée ; couleurs justes ; composition absurde (glamour / old money au lieu de streetwear).
  - Corrections techniques lancées par Claude : 2ᵉ passage plus fin sur le bas du corps (pieds) ; IA de détourage dédiée MODNet (6,6 Mo) pour les bords et les cheveux ; accepter une photo déjà détourée par l'iPhone ; teintes moins sensibles aux ombres ; nettoyage des pièces fantômes ; styles appuyés sur les pièces repérées (jogging → streetwear…).
  - Question posée : passer à une IA spécialisée mode (Marqo fashionSigLIP, +50 à 80 Mo) pour les types de pièces, les motifs et les styles.
- 27/12/2026 — Elle accepte d'essayer l'IA spécialisée mode.
  - `Marqo/marqo-fashionSigLIP`, partie image, version int8 (90 Mo), lancée directement avec onnxruntime-web (même module `onnxruntime-web/webgpu` que transformers.js, pour n'avoir qu'un moteur). Préparation SigLIP : 224 × 224, valeurs entre -1 et 1. Partie « mots » (106 Mo) sur l'ordinateur : `outils-ia/calculer-textes-mode.mjs` → `essai-ia/src/vecteurs-textes-mode.json` (dim 768, texte en minuscules, 64 jetons).
  - int8 choisie plutôt que q4 (59 Mo) : 2× plus rapide dans le navigateur (0,65 s contre 1,3 s par image sur l'ordinateur de Claude), plus fidèle. Si Mode gagne et remplace Standard : ~150 Mo au total (+78 Mo).
  - Page d'essai : interrupteur « Standard / Mode » ; l'IA mode se charge à la demande ; basculer recalcule seulement les pièces et les styles sur la même photo.
  - En attente : sa comparaison sur iPhone (justesse + temps).
- 27/12/2026 — Après la comparaison Standard / Mode (« toujours la même chose »), elle décide d'ABANDONNER le projet (lassée). Rien n'est supprimé : le code, ce carnet et la page d'essai restent là si elle veut reprendre un jour. Piste en cas de reprise : une version sans IA (photo détourée avec « Copier le sujet » de l'iPhone, pièces et styles choisis à la main, teintes calculées automatiquement), qui ne dépend pas de la justesse de l'IA.
