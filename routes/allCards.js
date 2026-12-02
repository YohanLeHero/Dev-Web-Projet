//pages that show all the cards in the database
import express from "express";
import { db } from "../db/db.js";
import { Cartes, Jeux, StylesDeJeu } from "../db/schema.js";
import { eq } from "drizzle-orm";

const router = express.Router();

// Route pour afficher toutes les cartes
router.get("/", (req, res) => {
    const jeux = db.select().from(Jeux).all();
    const stylesDeJeu = db.select().from(StylesDeJeu).all();
    const cartes = db.select().from(Cartes).all();

    for (const carte of cartes) {
        if (!carte.Jeu) {
            const jeu = jeux.find((jeu) => jeu.Id_Jeu === carte.Id_Jeu);
            carte.Jeu = jeu ? jeu.Nom : "";
        }
    }

    //sends the handlebars template allCards.hbs with the data from the database
    res.render("allCards", {
        titre: "Toutes les cartes",
        cartes,
        jeux,
        stylesDeJeu
    });
});

export default router;