# Dev-Web-Projet

## Présentation

TCG Collection est une application web de collection de cartes inspirées de jeux vidéo. Les utilisateurs peuvent découvrir des boosters, les ouvrir et retrouver les cartes obtenues dans leur collection. La page d’accueil présente les jeux, cartes et boosters mis en avant.

Un espace d’administration permet de gérer les styles de jeu, les jeux, les cartes et les boosters, notamment leurs images.

## Stack technique

- **Langage :** JavaScript (modules ES)
- **Serveur web :** Node.js et Express
- **Vues :** Handlebars
- **Base de données :** SQLite avec `better-sqlite3`
- **Accès aux données et migrations :** Drizzle ORM et Drizzle Kit
- **Autres librairies :** Multer pour l’envoi d’images, `express-session` pour les sessions
- **Interface :** HTML, CSS et JavaScript

## Prérequis

- Node.js 22 ou une version ultérieure
- npm (fourni avec Node.js)
- Le port `3000` disponible

## Lancement

Depuis un terminal, exécuter les commandes suivantes :

```bash
git clone https://github.com/YohanLeHero/Dev-Web-Projet.git
cd Dev-Web-Projet
npm install
npm run db:migrate
npm run db:seed
npm run db:seed:users
npm start
```

L’application est ensuite disponible à l’adresse : <http://localhost:3000>

Les migrations créent ou mettent à jour le schéma SQLite. Le seed ajoute les données de démonstration ; le seed des utilisateurs crée les comptes de test ci-dessous.

## Comptes de test

| Rôle | Identifiant | Mot de passe |
| --- | --- | --- |
| Utilisateur | `user` | `user123` |
| Administrateur | `admin` | `admin123` |

## Correspondance avec le sujet

La fiche présente les entités, leurs relations, les entités A et B, F11 à F14 et D4. Les exigences N1 à N4 ne sont pas détaillées dans le PDF fourni.

### Données (D1 à D4)

| Exigence | Où la vérifier |
| --- | --- |
| D1 — Entités et champs | `db/schema.js` : `Cartes`, `Jeux`, `StylesDeJeu`, `Boosters`, `Utilisateurs`, `Collection`, `Contient` et `Ouvertures` |
| D2 — Relations 1–N | `db/schema.js` : clé étrangère `Cartes.Id_Jeu` et clé étrangère `Jeux.Id_Style` |
| D3 — Relations N–N | `db/schema.js` : tables de liaison `Contient` (Boosters–Cartes) et `Collection` (Cartes–Utilisateurs) |
| D4 — Seed | `db/seed.js`, `db/seed-utilisateurs.js`, scripts `db:seed` et `db:seed:users` |

La fiche identifie explicitement D4 ; le découpage D1–D3 ci-dessus suit l’ordre des sections entités, relations 1–N et relations N–N.

Le seed actuel crée 3 styles de jeu, 4 jeux, 11 cartes, 3 boosters et 15 associations Booster–Carte. Il ajoute un compte `demo` dans `db/seed.js`; le script `db:seed:users` ajoute les comptes `user` et `admin`. La collection de départ est vide. Les trois boosters de démonstration sont mis en avant ; les cartes et les jeux ne le sont pas.

La fiche prévoit 8 styles, au moins 16 jeux, au moins 50 cartes, 9 boosters, environ 80 associations Booster–Carte, quelques cartes déjà dans une collection et 4 cartes ainsi que 3 jeux mis en avant. **Le seed actuel ne respecte donc pas encore les quantités demandées pour D4.**

### Fonctionnalités (F1 à F14)

| Exigence | Page / URL | Fichiers principaux et état |
| --- | --- | --- |
| F1–F10 — Gestion complète de A (Carte) et B (Jeu) | `/cartes`, `/jeux` ; détails `/:id`, modification `/:id/edit`, suppression `/:id/delete` | `routes/cartes-crud.js`, `routes/jeux-crud.js`, `views/cartes/`, `views/jeux/`. Création, liste, détail, modification et suppression sont présentes. La fiche demande aussi de gérer les boosters depuis la carte ; cette association n’est pas éditable depuis la fiche de carte. |
| F11 — Cartes d’un jeu et jeux d’un style | `/jeux/:id/cartes`, `/styles/:id/jeux` | `routes/jeux-crud.js`, `routes/styles-crud.js`, `views/jeux/cartes.hbs`, `views/styles/jeux.hbs` |
| F12 — Gérer le pool de cartes d’un booster et voir ses boosters sur la fiche carte | `/boosters/gestion/:id`, `/cartes/:id` | `routes/boosters-crud.js`, `views/boosters/details.hbs`, `routes/cartes-crud.js`, `views/cartes/details.hbs`. La fiche du booster affiche ses cartes et le formulaire permet de reconstruire son pool à partir de jeux ou d’un style. L’ajout/retrait individuel de cartes et la liste des boosters sur la fiche carte ne sont pas présents. **Exigence partiellement couverte.** |
| F13 — Accueil avec boosters et bouton d’ouverture | `/`, `/boosters` | `routes/frontPage.js`, `views/frontPage.hbs`, `routes/boosters.js`, `views/boosters.hbs`. L’accueil présente les éléments mis en avant et un lien vers les boosters ; il ne liste pas les boosters avec un bouton d’ouverture direct. **Exigence partiellement couverte.** |
| F14 — Mettre un booster à la une et le remonter dans la liste | `/boosters/gestion/:id/edit`, `/` | `routes/boosters-crud.js`, `views/boosters/edit.hbs`, `routes/frontPage.js`. Le formulaire permet de cocher « Mettre en avant » et l’accueil affiche les boosters concernés. La liste `/boosters` ne les trie pas en tête. **Exigence partiellement couverte.** |

### Exigences non fonctionnelles (N1 à N4)

Les descriptions de N1 à N4 ne figurent pas dans le PDF fourni ; elles restent à associer aux pages et fichiers une fois leurs libellés connus.

### Entités et relations

- **Entité A :** `Cartes` (cartes de personnages).
- **Entité B :** `Jeux`.
- **Relations 1–N :** un style de jeu regroupe plusieurs jeux ; un jeu possède plusieurs cartes.
- **Relations N–N :** un booster peut contenir plusieurs cartes et une carte peut être présente dans plusieurs boosters (`Contient`). Un utilisateur peut posséder plusieurs cartes et une carte peut appartenir à plusieurs utilisateurs (`Collection`), avec la quantité possédée.
- **Ouvertures :** `Ouvertures` conserve l’utilisateur, le booster, les cartes obtenues et la date de chaque ouverture.
