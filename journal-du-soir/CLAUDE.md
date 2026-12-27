# Journal du soir — carnet de bord du projet

Projet séparé de Dressing perso, avec la même façon de travailler (voir le carnet à la racine) : interview, plan validé, puis construction par étapes.

⚠️ Ce dépôt doit devenir public. Ne rien écrire de personnel ici, ni dans le code, ni dans les messages de commit : ni ce qui est suivi, ni les jours, ni les thèmes, ni aucune réponse. Ces réglages se font dans l'appli et restent dans le téléphone. Les choix détaillés se voient dans la page privée « Maquette journal de bord » sur Claude.

## Décidé (interview du 27/12/2026)
- Appli installée sur l'iPhone, comme Dressing perso : tout est chiffré dans le téléphone, elle marche hors connexion, sans serveur ni ressource externe.
- Rappel du soir : un rappel natif de l'iPhone à 22 h (une appli web installée ne peut pas programmer seule une notification).
- Ouverture : Face ID + code de secours. À tester sur l'iPhone ; si Face ID ne passe pas dans l'appli installée, on garde le code seul.
- Trois sections côte à côte : Aujourd'hui, Mes jours, Habitudes (eau et pas).
- La fiche se termine par un récap dessiné, et chaque fiche se rouvre.
- Aucune culpabilité : pas de série à casser, pas de croix ni de rouge, un total qui ne fait que monter.
- Formulation choisie pour le champ positif : « Ce qui m'a fait du bien ».

## Maquette (27/12/2026)
- Page privée « Maquette journal de bord », avec des exemples inventés.
- Pêche et bleu doux, avec une version de nuit. Paysage dessiné : le soleil dit l'énergie, le chemin les pas, le lac l'eau. Textes à la première personne.
- Vérifiée dans Chromium : de 320 à 720 px de jour, 390 px de nuit. Pas encore vue sur un vrai iPhone.

## Plan VALIDÉ le 27/12/2026
- Nom sous l'icône : **Lueur**.
- « Mes jours » : le **calendrier**. Le chemin et le ciel étoilé sont abandonnés (pas aimé pour l'un, pas clair pour l'autre). À retenir : préférer ce qui se comprend du premier coup d'œil.
- Un seul mot suffit pour que le jour compte. Un jour passé se remplit ou se corrige sans mention « en retard ». Après minuit, la fiche de la veille reste proposée jusqu'à 4 h.
- Eau : paliers de 25 cl, de 50 cl à 2 L. Le palier suivant est proposé après 5 jours sur 7, jamais imposé.
- Pas : saisis à la main (une page web ne peut pas lire l'app Santé), avec la moyenne de la semaine comme repère.
- Écriture facultative : une question par soir, en trois étapes (phrase à compléter, quelques lignes, question ouverte). On avance selon le nombre de textes écrits, pas selon les dates.
- Réglages personnels demandés au premier lancement et modifiables ensuite.
- Sauvegarde : un fichier chiffré, avec un rappel doux une fois par mois. Code oublié = données perdues.
- Hébergement : un nouveau dépôt public dédié, `journal-du-soir`, + GitHub Pages (gratuit). Accord donné le 27/12/2026 pour créer ce dépôt.
- Étapes : 1. base, code, chiffrement, fiche du jour ; 2. récap et Mes jours ; 3. habitudes ; 4. écriture guidée ; 5. sauvegarde, hors connexion, installation.

## État
- Plan validé, rien n'est encore codé. Prochaine action : création du dépôt `journal-du-soir`, puis étape 1. Ce carnet déménagera dans ce dépôt.
