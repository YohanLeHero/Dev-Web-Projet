Fiche Projet
Pitch :
Site ou l'on peut collection des cartes de personnages de jeu vidéo.
Un utilisateur ouvre un booster, tire plusieurs cartes, toutes les cartes
tirer sont ensuite ajouter à sa collection.
Les administrateurs du site peuvent ajouter et modifier des cartes 
et aussi créer de nouveau booster.

Membres groupe :
Paul Augrandjean
Arthur charbonnier
Tymur Funtykov
Yohan Gronchi

Stack technique :
Node
Drizzle
express
SQlite
On a décidé d'utiliser cette stack principalement car c'est celle qu'on à étudier en cours

Les entités :
Carte
jeu
style de jeu
utilisateur
booster
jeu-style-jeu
collection

Relations :
Cartes --1,1-- possède --1,n-- Jeux 
Jeux --1,1-- Jeu-StyleJeu --1,n-- StylesDeJeu
Cartes --0,n-- Collection --0,n-- Utilisateurs
Cartes --0,n-- Contient --1,n-- Boosters
