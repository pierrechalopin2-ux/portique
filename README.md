# Portique

[Ouvrir Portique](https://pierrechalopin2-ux.github.io/portique/) · [Installation sur iPhone](https://pierrechalopin2-ux.github.io/portique/?installer=1)

Portique 1.2 propose 315 passages de philosophie, 157 passages de lettres et 72 repères de culture générale. La bibliothèque regroupe ces trois rubriques. Les 42 séances de lecture et les 40 thèmes permettent de suivre un fil. Avant de citer un passage, consulter l’édition de référence.

L’onglet **Méditer** propose 16 séances de 3 à 15 minutes. Sur huit semaines, chaque séance revient trois fois. Le minuteur se met en pause quand on quitte l’application.

## Lire hors ligne

Dans Safari, ouvrir Portique, toucher **Partager** puis **Sur l’écran d’accueil**. Activer **Ouvrir comme app web** si l’option apparaît et toucher **Ajouter**. Ouvrir une première fois l’icône avec une connexion. Dans les réglages, attendre la mention « Installée et prête sans réseau ».

Les favoris, la progression et les réglages restent dans le stockage local de l’application. Une installation depuis une autre adresse possède son propre historique. Pour vérifier la version sans changer d’icône, ouvrir **Aujourd’hui → Réglages → Vérifier la mise à jour** avec une connexion.

## Mettre à jour le site

GitHub Pages sert la racine de la branche `main`. Les chemins sont relatifs pour que le site fonctionne sous `/portique/`.

- `data.js` contient les œuvres, les passages, les thèmes et les séances. Conserver les identifiants existants pour préserver les favoris et les repères de lecture.
- `app.js` gère la navigation et la progression. `index.html` contient les styles et les réglages d’affichage de l’iPhone.
- Après une modification, lancer `python3 preparer.py` depuis la racine du dépôt. Le script actualise les liens des scripts et la version du cache dans `sw.js`. Inclure les fichiers générés dans le même commit.
- Pour tester avant publication, lancer `python3 -m http.server 8000 --bind 127.0.0.1`, ouvrir le site local, vérifier le mode hors ligne puis arrêter le serveur et recharger la page.

La police EB Garamond est distribuée sous [licence SIL Open Font](fonts/OFL.txt).
