
import express from "express";
import { eq, and, like } from "drizzle-orm";

import { db } from "../db/db.js";
import {
    Collection,
    Cartes,
    Jeux,
    StylesDeJeu,
    Utilisateurs
} from "../db/schema.js";

const router = express.Router();

function getUser() {
    return db.select()
        .from(Utilisateurs)
        .limit(1)
        .get();
}

function getCollection(userId, filters = {}) {
    if (!userId) return [];

    const conditions = [
        eq(Collection.Id_Utilisateur, userId)
    ];

    if (filters.game) {
        conditions.push(eq(Jeux.Nom, filters.game));
    }

    if (filters.genre) {
        conditions.push(eq(StylesDeJeu.Nom, filters.genre));
    }

    if (filters.rarity) {
        conditions.push(eq(Cartes.Rarete, filters.rarity));
    }

    if (filters.search) {
        conditions.push(
            like(Cartes.Nom_Personage, `%${filters.search}%`)
        );
    }

    return db.select({
        Id_Carte: Cartes.Id_Carte,
        Nom_Personage: Cartes.Nom_Personage,
        Description: Cartes.Description,
        Rarete: Cartes.Rarete,
        Quantite: Collection.Quantite,
        Nom_Jeu: Jeux.Nom,
        Nom_Style: StylesDeJeu.Nom
    })
    .from(Collection)
    .innerJoin(Cartes, eq(Collection.Id_Carte, Cartes.Id_Carte))
    .innerJoin(Jeux, eq(Cartes.Id_Jeu, Jeux.Id_Jeu))
    .innerJoin(StylesDeJeu, eq(Jeux.Id_Style, StylesDeJeu.Id_Style))
    .where(and(...conditions))
    .all();
}

router.get("/", (req, res) => {
    try {
        const user = getUser();

        const cartes = getCollection(
            user?.Id_Utilisateur,
            req.query
        );

        const userId = user?.Id_Utilisateur ?? -1;

        const games = db.selectDistinct({
            Nom: Jeux.Nom
        })
        .from(Collection)
        .innerJoin(Cartes, eq(Collection.Id_Carte, Cartes.Id_Carte))
        .innerJoin(Jeux, eq(Cartes.Id_Jeu, Jeux.Id_Jeu))
        .where(eq(Collection.Id_Utilisateur, userId))
        .all();

        const genres = db.selectDistinct({
            Nom: StylesDeJeu.Nom
        })
        .from(Collection)
        .innerJoin(Cartes, eq(Collection.Id_Carte, Cartes.Id_Carte))
        .innerJoin(Jeux, eq(Cartes.Id_Jeu, Jeux.Id_Jeu))
        .innerJoin(StylesDeJeu, eq(Jeux.Id_Style, StylesDeJeu.Id_Style))
        .where(eq(Collection.Id_Utilisateur, userId))
        .all();

        const rarities = db.selectDistinct({
            Nom: Cartes.Rarete
        })
        .from(Collection)
        .innerJoin(Cartes, eq(Collection.Id_Carte, Cartes.Id_Carte))
        .where(eq(Collection.Id_Utilisateur, userId))
        .all()
        .filter(x => x.Nom);

        const totalCards = cartes.reduce(
            (total, carte) => total + carte.Quantite,
            0
        );

        res.render("collection", {
            titre: "Ma collection",
            cartes,
            games: games.map(x => x.Nom),
            genres: genres.map(x => x.Nom),
            rarities: rarities.map(x => x.Nom),
            totalCards,
            selectedGame: req.query.game || "",
            selectedGenre: req.query.genre || "",
            selectedRarity: req.query.rarity || "",
            search: req.query.search || ""
        });

    } catch (error) {
        console.error(error);
        res.status(500).send("Erreur lors du chargement de la collection");
    }
});

router.get("/data", (req, res) => {
    try {
        const user = getUser();

        res.json({
            cards: getCollection(user?.Id_Utilisateur, req.query)
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: "Erreur de chargement"
        });
    }
});

export default router;
