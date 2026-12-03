
import express from "express";
import { eq, and, sql } from "drizzle-orm";

import { db } from "../db/db.js";
import {
    Boosters,
    Contient,
    Cartes,
    Jeux,
    StylesDeJeu,
    Utilisateurs,
    Collection,
    Ouvertures
} from "../db/schema.js";

const router = express.Router();

// Пока используем первого пользователя из базы.
// Позже подключим полноценную авторизацию.
function getUser(req) {
    const userId = req.session.utilisateur.id;
    return db.select()
        .from(Utilisateurs)
        .where(eq(Utilisateurs.Id_Utilisateur, userId))
        .get();
}

function getImageType(image) {

    if (image.toString("utf8").trimStart().startsWith("<svg")) {
        return "image/svg+xml";
    }
    
    if (image.subarray(0, 8).equals(
        Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
    )) return "image/png";

    if (image.subarray(0, 3).equals(
        Buffer.from([255, 216, 255])
    )) return "image/jpeg";

    if (image.subarray(0, 6).toString() === "GIF89a" ||
        image.subarray(0, 6).toString() === "GIF87a") {
        return "image/gif";
    }

    return "application/octet-stream";
}

// Изображение бустера
router.get("/:id/image", (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
        return res.sendStatus(400);
    }

    const booster = db.select({
        Image: Boosters.Image
    })
    .from(Boosters)
    .where(eq(Boosters.Id_Booster, id))
    .get();

    if (!booster?.Image) {
        return res.sendStatus(404);
    }

    res.type(getImageType(booster.Image)).send(booster.Image);
});

// Страница выбора бустеров
router.get("/", (req, res) => {
    try {
        const boosters = db.select()
            .from(Boosters)
            .all();

        const relations = db.select({
            Id_Booster: Contient.Id_Booster,
            Jeu: Jeux.Nom,
            Genre: StylesDeJeu.Nom
        })
        .from(Contient)
        .innerJoin(Cartes, eq(Contient.Id_Carte, Cartes.Id_Carte))
        .innerJoin(Jeux, eq(Cartes.Id_Jeu, Jeux.Id_Jeu))
        .innerJoin(StylesDeJeu, eq(Jeux.Id_Style, StylesDeJeu.Id_Style))
        .all();

        const games = [...new Set(relations.map(x => x.Jeu))];
        const genres = [...new Set(relations.map(x => x.Genre))];

        const enriched = boosters.map(booster => {
            const related = relations.filter(
                x => x.Id_Booster === booster.Id_Booster
            );

            return {
                ...booster,
                Jeux: [...new Set(related.map(x => x.Jeu))],
                Genres: [...new Set(related.map(x => x.Genre))],
                NombreCartes: related.length
            };
        });

        const filtered = enriched.filter(booster => {
            const gameMatch = !req.query.game ||
                booster.Jeux.includes(req.query.game);

            const genreMatch = !req.query.genre ||
                booster.Genres.includes(req.query.genre);

            return gameMatch && genreMatch;
        });

        res.render("boosters", {
            titre: "Choisir un booster",
            boosters: filtered,
            games,
            genres,
            selectedGame: req.query.game || "",
            selectedGenre: req.query.genre || ""
        });

    } catch (error) {
        console.error(error);
        res.status(500).send("Erreur de chargement des boosters");
    }
});

// Страница открытия
router.get("/:id/open", (req, res) => {
    const id = Number(req.params.id);

    const booster = db.select()
        .from(Boosters)
        .where(eq(Boosters.Id_Booster, id))
        .get();

    if (!booster) {
        return res.status(404).send("Booster introuvable");
    }

    res.render("opening", {
        titre: "Ouverture du booster",
        booster
    });
});

// Открытие бустера
router.post("/:id/open", (req, res) => {
    try {
        const id = Number(req.params.id);
        const token = req.body.token;

        if (!Number.isInteger(id) || id <= 0 ||
            typeof token !== "string" ||
            token.length < 10 || token.length > 100) {
            return res.status(400).json({
                error: "Données invalides"
            });
        }

        const user = getUser(req);

        if (!user) {
            return res.status(400).json({
                error: "Aucun utilisateur disponible"
            });
        }

        const booster = db.select()
            .from(Boosters)
            .where(eq(Boosters.Id_Booster, id))
            .get();

        if (!booster) {
            return res.status(404).json({
                error: "Booster introuvable"
            });
        }

        const result = db.transaction((tx) => {
            // Защита от повторного открытия по тому же токену
            const previous = tx.select()
                .from(Ouvertures)
                .where(and(
                    eq(Ouvertures.Token, token),
                    eq(Ouvertures.Id_Utilisateur, user.Id_Utilisateur)
                ))
                .get();

            if (previous) {
                return JSON.parse(previous.Cartes);
            }

            // Случайные карты только из выбранного бустера
            const cards = tx.select({
                Id_Carte: Cartes.Id_Carte
            })
            .from(Contient)
            .innerJoin(
                Cartes,
                eq(Contient.Id_Carte, Cartes.Id_Carte)
            )
            .where(eq(Contient.Id_Booster, id))
            .orderBy(sql`random()`)
            .limit(booster.Nmbr_cartes)
            .all();

            if (cards.length === 0) {
                throw new Error("Ce booster ne contient aucune carte");
            }

            const cardIds = cards.map(card => card.Id_Carte);

            tx.insert(Ouvertures).values({
                Token: token,
                Id_Utilisateur: user.Id_Utilisateur,
                Id_Booster: id,
                Cartes: JSON.stringify(cardIds),
                Date_Ouverture: new Date().toISOString()
            }).run();

            // Добавляем карты в коллекцию или увеличиваем количество
            for (const cardId of cardIds) {
                const existing = tx.select()
                    .from(Collection)
                    .where(and(
                        eq(Collection.Id_Carte, cardId),
                        eq(Collection.Id_Utilisateur, user.Id_Utilisateur)
                    ))
                    .get();

                if (existing) {
                    tx.update(Collection)
                        .set({
                            Quantite: existing.Quantite + 1
                        })
                        .where(and(
                            eq(Collection.Id_Carte, cardId),
                            eq(Collection.Id_Utilisateur, user.Id_Utilisateur)
                        ))
                        .run();
                } else {
                    tx.insert(Collection).values({
                        Id_Carte: cardId,
                        Id_Utilisateur: user.Id_Utilisateur,
                        Quantite: 1
                    }).run();
                }
            }

            return cardIds;
        });

        // Возвращаем подробную информацию о выпавших картах
        const openedCards = result.map(cardId =>
            db.select({
                Id_Carte: Cartes.Id_Carte,
                Nom_Personage: Cartes.Nom_Personage,
                Description: Cartes.Description,
                Rarete: Cartes.Rarete,
                Nom_Jeu: Jeux.Nom,
                Nom_Style: StylesDeJeu.Nom
            })
            .from(Cartes)
            .innerJoin(Jeux, eq(Cartes.Id_Jeu, Jeux.Id_Jeu))
            .innerJoin(
                StylesDeJeu,
                eq(Jeux.Id_Style, StylesDeJeu.Id_Style)
            )
            .where(eq(Cartes.Id_Carte, cardId))
            .get()
        );

        res.json({
            success: true,
            cards: openedCards
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: "Erreur lors de l'ouverture du booster"
        });
    }
});

export default router;
