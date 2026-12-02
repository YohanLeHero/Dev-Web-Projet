
import { and, eq } from "drizzle-orm";
import { db } from "./db.js";
import {
  StylesDeJeu,
  Jeux,
  Cartes
} from "./schema.js";

function addCardIfMissing(cardData) {
  // Match by game and character so rerunning the seed does not duplicate these cards.
  const existing = db
    .select()
    .from(Cartes)
    .where(and(
      eq(Cartes.Id_Jeu, cardData.Id_Jeu),
      eq(Cartes.Nom_Personage, cardData.Nom_Personage)
    ))
    .get();

  if (existing) return false;

  db.insert(Cartes).values(cardData).run();
  return true;
}

const style = await db
  .insert(StylesDeJeu)
  .values({
    Nom: "RPG",
    Description: "Jeux de rôle"
  })
  .returning();

const jeu = await db
  .insert(Jeux)
  .values({
    Nom: "Pokemon",
    Studio: "Game Freak",
    Description: "Jeu de collection",
    Date_Sortie: "1996-02-27",
    Id_Style: style[0].Id_Style
  })
  .returning();

const carte = await db
  .insert(Cartes)
  .values({
    Nom_Personage: "Pikachu",
    Jeu: "Pokemon",
    Description: "Pokemon électrique",
    Rarete: "Rare",
    MiseEnAvant: true,
    Image: null,
    Id_Jeu: jeu[0].Id_Jeu
  })
  .returning();

console.log("Style créé :", style[0]);
console.log("Jeu créé :", jeu[0]);
console.log("Carte créée :", carte[0]);

const darkSoulsGame = db
  .select()
  .from(Jeux)
  .all()
  .find((game) => /dark\s*souls/i.test(game.Nom));

if (!darkSoulsGame) {
  throw new Error("Aucun jeu Dark Souls trouvé dans la base de données.");
}

const darkSoulsCards = db
  .select()
  .from(Cartes)
  .where(eq(Cartes.Id_Jeu, darkSoulsGame.Id_Jeu))
  .all();

// Reuse an image already stored for a Dark Souls card, or the game image as a fallback.
const darkSoulsImage = darkSoulsCards.find((card) => card.Image?.length)?.Image
  ?? darkSoulsGame.Image;

if (!darkSoulsImage?.length) {
  throw new Error("Aucune image Dark Souls trouvée dans la base de données.");
}

// These sample characters all reuse the existing Dark Souls image blob.
const newCards = [
  {
    Nom_Personage: "Solaire d'Astora",
    Description: "Un chevalier voyageur en quête de son propre soleil.",
    Rarete: "Rare"
  },
  {
    Nom_Personage: "Artorias",
    Description: "Un chevalier légendaire lié aux Abysses.",
    Rarete: "Légendaire"
  },
  {
    Nom_Personage: "Ornstein",
    Description: "Un chevalier réputé pour sa lance et sa rapidité.",
    Rarete: "Épique"
  },
  {
    Nom_Personage: "Gwynevere",
    Description: "La princesse d'Anor Londo.",
    Rarete: "Épique"
  },
  {
    Nom_Personage: "Seath le Dragon blême",
    Description: "Un dragon ancien lié à la magie des cristaux.",
    Rarete: "Légendaire"
  }
];

for (const card of newCards) {
  addCardIfMissing({
    ...card,
    Jeu: darkSoulsGame.Nom,
    MiseEnAvant: false,
    Image: darkSoulsImage,
    Id_Jeu: darkSoulsGame.Id_Jeu
  });
}

console.log(`Seed prêt : Pikachu et ${newCards.length} cartes Dark Souls.`);
