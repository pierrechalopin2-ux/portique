# Portique

[Ouvrir Portique](https://pierrechalopin2-ux.github.io/portique/) · [Installation sur iPhone](https://pierrechalopin2-ux.github.io/portique/?installer=1)

Portique propose une lecture quotidienne de philosophie et une bibliothèque de 315 passages issus de 66 œuvres. Les 42 séances et les 29 thèmes permettent aussi de suivre un fil de lecture. Les traductions et les résumés servent à la découverte. Pour une citation, consulter l’édition de référence.

## Lire hors ligne

Dans Safari, ouvrir Portique, toucher **Partager** puis **Sur l’écran d’accueil**. Activer **Ouvrir comme app web** si l’option apparaît et toucher **Ajouter**. Ouvrir une première fois l’icône avec une connexion. Dans les réglages, attendre la mention « Installée et prête sans réseau ».

Les favoris, la progression et les réglages sont conservés dans le stockage local de l’application. Une installation depuis une autre adresse possède son propre historique.

## Mettre à jour le site

GitHub Pages sert la racine de la branche `main`. Les chemins sont relatifs pour que le site fonctionne sous `/portique/`.

- `data.js` contient les œuvres, les passages, les thèmes et les séances. Conserver les identifiants existants pour préserver les favoris et les repères de lecture.
- `app.js` gère la navigation et la progression. `index.html` contient les styles et les réglages d’affichage de l’iPhone.
- Après une modification, lancer `python3 preparer.py` depuis la racine du dépôt. Le script actualise les liens des scripts et la version du cache dans `sw.js`. Inclure les fichiers générés dans le même commit.
- Pour tester avant publication, lancer `python3 -m http.server 8000 --bind 127.0.0.1`, ouvrir le site local, vérifier le mode hors ligne puis arrêter le serveur et recharger la page.

La police EB Garamond est distribuée sous [licence SIL Open Font](fonts/OFL.txt).
