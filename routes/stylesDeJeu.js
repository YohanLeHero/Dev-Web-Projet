//pages montrant tout les styles de jeu et leurs descriptions
import express from "express";
import { db } from "../db/db.js";
import { StylesDeJeu } from "../db/schema.js";

const router = express.Router();

// Route pour afficher tous les styles de jeu
router.get("/", (req, res) => {
    const stylesDeJeu = db.select().from(StylesDeJeu).all();

    // Render the existing singularly named template with the database rows.
    res.render("styleDeJeu", {
        titre: "Styles de jeu",
        stylesDeJeu
    });
});
export default router;