# Dressing perso : appli privée de tenues et garde-robe

## Ta mission

Construis une appli web installable (PWA) qui me sert de journal de tenues et de dressing numérique. Elle est pour moi seule. Mes photos ne doivent jamais quitter mon téléphone, sauf si je fais moi-même un export.

Je ne suis pas développeuse : parle-moi en français, simplement, et fais les choix techniques courants sans me demander. Demande-moi avant de publier en ligne, de créer un compte ou d'utiliser un service payant.

## Règles de confidentialité (non négociables)

1. Aucun serveur, aucun compte, aucune base de données en ligne.
2. Aucune IA distante, aucune statistique d'usage, aucun traceur, aucun rapport d'erreur envoyé.
3. Aucune ressource externe au lancement : polices, icônes et bibliothèques sont incluses dans l'appli.
4. Une Content-Security-Policy stricte bloque les connexions externes : `default-src 'self'; connect-src 'self'; img-src 'self' blob: data:; object-src 'none'; base-uri 'none'; form-action 'none'`. Adapte-la seulement si nécessaire, sans jamais autoriser un domaine externe.
5. Les métadonnées des photos (GPS, date, appareil) sont supprimées à l'import, en réencodant l'image.
6. Aucune vraie photo dans le code, les tests ou le dépôt Git. Utilise des images générées pour les tests.

## Fonctionnalités de la V1

### Journal
- Ajouter une tenue : photo (appareil ou galerie), date, note libre, occasion.
- Relier la tenue aux pièces du dressing.
- Vue calendrier et vue galerie.

### Dressing
- Ajouter une pièce : photo, nom, catégorie, couleurs, saisons, marque (facultatif), prix (facultatif).
- Catégories : hauts, bas, robes, vestes et manteaux, chaussures, sacs, accessoires.
- Couleurs dominantes proposées automatiquement, calculées sur le téléphone, et modifiables.
- Filtres par catégorie, couleur et saison, et recherche par nom.

### Création de tenues
- Composer une tenue à partir de mes pièces et l'enregistrer.
- Bouton « Surprends-moi » : combinaison aléatoire cohérente selon la catégorie et la saison.
- Bouton « Portée aujourd'hui » qui l'ajoute au journal.

### Stats
- Pièces les plus portées.
- Pièces oubliées (pas portées depuis 60 jours, durée réglable).
- Répartition par couleur et catégorie.
- Coût par utilisation si le prix est rempli.

### Réglages
- Changer le code, verrouiller maintenant, délai de verrouillage automatique.
- Exporter, restaurer, tout effacer (avec double confirmation).
- Espace utilisé et date du dernier export.

**Hors V1 :** réseau social, notifications, achats, analyse par IA, détourage automatique.

## Verrouillage et chiffrement

- Utiliser uniquement l'API Web Crypto du navigateur, sans algorithme maison.
- Au premier lancement, je choisis un code d'au moins 8 caractères. Conseille une phrase facile à retenir et explique qu'un code court se devine plus vite.
- Une clé de données aléatoire AES-GCM 256 bits chiffre les photos, les miniatures et toutes les informations (notes, noms, dates, étiquettes).
- Cette clé est elle-même chiffrée par une clé dérivée de mon code : PBKDF2-SHA-256, sel aléatoire, au moins 600 000 itérations. Changer de code ne doit donc pas obliger à tout rechiffrer.
- Un vecteur d'initialisation neuf et aléatoire à chaque chiffrement.
- Ne jamais enregistrer le code ni la clé en clair. La clé ouverte reste en mémoire seulement.
- Verrouillage automatique après 2 minutes en arrière-plan (réglable). Prévoir que le choix d'une photo met parfois l'appli en arrière-plan : ne pas perdre la saisie en cours.
- Masquer le contenu dès que l'appli passe en arrière-plan.
- Avant la création du code, afficher clairement : « Si tu oublies ce code, tes photos sont perdues. Personne ne peut les récupérer. » Je dois cocher une case pour continuer.

## Sauvegarde

- Export en un seul fichier chiffré, protégé par mon code, avec un numéro de version du format.
- Restauration possible sur un autre téléphone avec ce fichier et le code utilisé lors de l'export.
- Vérifier le fichier entier avant de remplacer les données existantes.
- Rappel discret dans l'appli si le dernier export date de plus de 30 jours.
- Demander le stockage persistant (`navigator.storage.persist()`) et m'expliquer que cela ne remplace pas une sauvegarde.

## Technique

- Vite, TypeScript et une interface légère. Le moins de dépendances possible, toutes justifiées.
- Stockage dans IndexedDB, avec un système de migration.
- Photos redimensionnées à 1600 px maximum, plus une miniature d'environ 400 px.
- Service worker pour fonctionner hors ligne. Il ne met en cache que le code, jamais mes données.
- Manifest et icônes pour l'ajout à l'écran d'accueil sur iPhone et Android.
- Gérer proprement : photo illisible, stockage plein, mauvais code, fichier d'export abîmé.

## Design

- Pensé pour le téléphone d'abord, utilisable à une main.
- Interface en français, tutoiement, textes courts.
- Sobre et éditorial : les photos au centre, peu de couleurs, modes clair et sombre.
- Design original : ne reprends ni le nom, ni le logo, ni les écrans d'une appli existante.
- Contrastes lisibles, boutons d'au moins 44 px.

## Étapes

Avance dans cet ordre et vérifie que chaque étape marche avant la suivante :

1. Base du projet, écran de code, chiffrement et stockage.
2. Dressing.
3. Journal.
4. Création de tenues.
5. Stats.
6. Export et restauration.
7. Mode hors ligne, installation et finitions.

## Vérifications avant de dire que c'est fini

- [ ] Tests automatiques : chiffrement, mauvais code, changement de code, export puis restauration.
- [ ] IndexedDB ne contient ni photo ni texte lisible en clair.
- [ ] Aucune requête vers un domaine externe pendant un parcours complet.
- [ ] Une photo contenant une position GPS n'en contient plus après import.
- [ ] L'appli s'ouvre et fonctionne en mode avion.
- [ ] Essai avec 300 photos générées : le défilement reste fluide.
- [ ] Affichage correct à 375 px de large.

Dis-moi honnêtement ce que tu n'as pas pu tester, surtout sur un vrai téléphone.

## Mise sur mon téléphone

L'installation et le chiffrement demandent une adresse HTTPS. Quand tout marche sur l'ordinateur, propose-moi un hébergement statique gratuit et explique que seul le code y sera, jamais mes photos. Attends mon accord avant de publier.

Garde ensuite la même adresse : en changer donnerait une appli vide, et il faudrait restaurer un export.

Donne-moi enfin un guide court :
1. ouvrir l'adresse sur mon téléphone ;
2. l'ajouter à l'écran d'accueil **avant** d'ajouter des photos (sur iPhone, les données de Safari et de l'appli installée peuvent être séparées) ;
3. créer mon code ;
4. faire un premier export et tester la restauration.
