# Nexus

Chatbot autonome en français. Il tourne entièrement dans le navigateur.
Aucune clé, aucun serveur, aucune installation, aucune étape de build.

## Fichiers

- `index.html` : la page (point d'entrée).
- `styles.css` : le style sombre or et bleu.
- `nexus.js` : le moteur, avec les banques de connaissances.
- `app.js` : l'interface, la mémoire locale, l'export et l'import.
- `.nojekyll` : fichier vide, il évite le traitement Jekyll de GitHub Pages. Laissez-le.

## Mettre le site en ligne sur GitHub Pages

1. Créez un dépôt, par exemple `nexus`.
2. Envoyez ces fichiers à la racine du dépôt. `index.html` doit rester à la racine.
3. Dans le dépôt : Settings, puis Pages.
4. Source : « Deploy from a branch ». Branche : `main`. Dossier : `/ (root)`.
5. Enregistrez, puis attendez une à deux minutes.
6. Ouvrez l'adresse affichée, du type `https://votre-nom.github.io/nexus/`.

## Autres hébergeurs

Le site est statique. Il fonctionne aussi sur Netlify, Cloudflare Pages ou Vercel,
sans commande de build : le dossier publié est la racine du projet.

## Savoir en ligne

Avec une connexion, Nexus cherche sur Wikipédia et lit un résumé. Il garde une
fiche de chaque lecture. Sans connexion, il répond avec son savoir local et ses
fiches gardées.

- Le panneau « Cerveau », section « Savoir en ligne », affiche l'état.
- Le bouton « Recherche en ligne » met la recherche et la veille en pause.
- La veille lit un nouveau sujet toutes les 20 secondes, 30 au maximum par session.
- Aucune clé n'est nécessaire. Le site public de Wikipédia est interrogé directement.
- Ce n'est pas un grand modèle de langage : il lit des résumés, il ne rédige pas.

## Données et sauvegarde

La mémoire de Nexus est dans le `localStorage` du navigateur. Elle dépend donc
du site et du navigateur utilisés.

- « Exporter » dans le panneau « Cerveau » donne un fichier JSON.
- « Importer » recharge ce fichier sur un autre site ou un autre appareil.
- L'export contient aussi les fiches lues en ligne.
- Vider le cache du navigateur efface la mémoire. Exportez de temps en temps.

## Version

v1.2
