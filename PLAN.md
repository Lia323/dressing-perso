# Plan v2 — Dressing perso (21/12/2026, à valider)
Le détail des choix et leur historique sont dans CLAUDE.md.

## 1. Fonctionnalités
- **Code d'accès** : avertissement + case à cocher, code de 8 caractères minimum, verrouillage après 2 min en arrière-plan, contenu masqué en arrière-plan, saisie en cours conservée.
- **Fiche du jour** (le cœur de l'appli) : 1 look principal par jour + looks supplémentaires possibles. Photo facultative, note, occasion (liste modifiable). Pas de lieu.
  - Look détouré automatiquement (IA dans l'appli).
  - 3 teintes : cercles qui se chevauchent, nom joli + code couleur.
  - Composition esthétique : barre de parts sur une vingtaine de styles (liste modifiable).
  - Pièces détectées : cartes (découpe, catégorie, description auto). Pour chacune : « Nouvelle pièce » ou « C'est ma … déjà rangée ».
- **Calendrier** : chaque jour montre le look détouré. Il y a aussi une vue galerie.
- **Dressing** : toutes les pièces en cartes. Filtres catégorie / famille de teinte / saison + recherche. Fiche pièce : portée X fois ce mois-ci et cette année, dernière fois portée, coût par utilisation. Photo remplaçable par une photo à plat. Marque et prix facultatifs.
- **Inspiration** (ex-Surprends-moi) : robe OU haut + bas, + chaussures, + veste en automne/hiver ; saison devinée selon la date ; pièces peu portées favorisées ; « Je la porte aujourd'hui ».
- **Stats** : pièces les plus portées, pièces oubliées (60 j, réglable), teintes et styles dominants, catégories, coût par utilisation.
- **Réglages** : code, verrouillage, export / restauration / tout effacer, espace utilisé, liste des styles et des occasions.

## 2. Esthétique
On s'inspire de l'ambiance de l'exemple, mais on ne copie ni son nom, ni son logo, ni ses écrans : fond blanc, beaucoup d'espace, typographie fine, gris doux, un seul accent foncé, cartes arrondies, couleurs en cercles. Mode sombre assorti.

## 3. Technique (choix courants, pris par Claude)
- Vite + Svelte + TypeScript. IndexedDB entièrement chiffrée (Web Crypto). Service worker : met en cache le code et les modèles d'IA, jamais les données.
- IA incluse dans l'appli, qui tourne sur l'iPhone (rien n'est envoyé) : 1 modèle qui découpe les vêtements et le corps, 1 modèle « image ↔ mots » pour les styles, les descriptions et la reconnaissance d'une pièce déjà rangée. Environ 100 Mo à télécharger une fois, au départ, depuis l'adresse de l'appli elle-même. Quelques secondes par photo.
- Sécurité : la règle de sécurité (CSP) reste stricte. Seul ajout : l'autorisation de faire tourner l'IA dans le navigateur (`wasm-unsafe-eval`). Aucun site extérieur n'est autorisé.
- Les teintes (nom joli et code) sont calculées sans IA.

## 4. Étapes
0. **Essai de l'IA** : détourage, pièces et styles, sur des images générées, puis sur ton iPhone. Je te dis honnêtement si c'est assez bon et assez rapide. Si ce n'est pas le cas, on choisit ensemble une solution de repli.
1. **Maquettes** : 2-3 styles dans l'esprit de l'exemple (clair et sombre) + 4-5 noms → tu choisis.
2. Base, code, chiffrement · 3. Fiche du jour + IA · 4. Dressing · 5. Calendrier · 6. Inspiration · 7. Stats · 8. Export/restauration · 9. Hors ligne, installation, finitions.
Après chaque étape : je te montre le résultat et je te pose des questions.

## 5. Ce que ça te demande
- Pour garder le travail d'une session à l'autre : connecter ton compte GitHub à Claude (je te guide). Seul le code y est rangé, jamais tes photos.
- Pour l'essai de l'IA sur ton iPhone, il faut une adresse en ligne (gratuite, GitHub Pages). Je te demanderai ton accord avant de la créer. L'appli y sera vide : tu feras les essais avec tes photos sur ton téléphone, et rien ne sera envoyé.
- Coût : 0 €.
