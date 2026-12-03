import express from "express";
import { eq } from "drizzle-orm";
import { db } from "../db/db.js";
import { StylesDeJeu, Jeux } from "../db/schema.js";

const router = express.Router();

// Vérifie que l'identifiant demandé correspond à un entier positif.
const idValide = (valeur) => Number.isInteger(Number(valeur)) && Number(valeur) > 0;

// Affiche les styles, triés par nom en JavaScript.
router.get("/", (req, res) => {
    try {
        const styles = db.select().from(StylesDeJeu).all();
        styles.sort((a, b) => a.Nom.localeCompare(b.Nom, "fr"));
        res.render("styles/index", { titre: "Styles de jeu", styles });
    } catch (error) {
        console.error(error);
        res.status(500).send("Erreur serveur");
    }
});

// Affiche le formulaire de création.
router.get("/new", (req, res) => {
    try {
        res.render("styles/new", { titre: "Nouveau style" });
    } catch (error) {
        console.error(error);
        res.status(500).send("Erreur serveur");
    }
});

// Enregistre un style puis ouvre sa page de détail.
router.post("/", (req, res) => {
    try {
        const nom = (req.body.Nom || "").trim();
        if (!nom) return res.status(400).send("Le nom du style est obligatoire.");
        const style = db.insert(StylesDeJeu).values({
            Nom: nom,
            Description: (req.body.Description || "").trim() || null
        }).returning().get();
        res.redirect(`/styles/${style.Id_Style}`);
    } catch (error) {
        console.error(error);
        res.status(500).send("Erreur serveur");
    }
});

// Affiche le formulaire de modification après vérification de l'identifiant.
router.get("/:id/edit", (req, res) => {
    try {
        if (!idValide(req.params.id)) return res.status(404).send("Style introuvable");
        const style = db.select().from(StylesDeJeu).where(eq(StylesDeJeu.Id_Style, Number(req.params.id))).get();
        if (!style) return res.status(404).send("Style introuvable");
        res.render("styles/edit", { titre: "Modifier un style", style });
    } catch (error) {
        console.error(error);
        res.status(500).send("Erreur serveur");
    }
});

// Affiche les jeux rattachés à un style.
router.get("/:id/jeux", (req, res) => {
    try {
        if (!idValide(req.params.id)) return res.status(404).send("Style introuvable");
        const style = db.select().from(StylesDeJeu).where(eq(StylesDeJeu.Id_Style, Number(req.params.id))).get();
        if (!style) return res.status(404).send("Style introuvable");
        const jeux = db.select().from(Jeux).where(eq(Jeux.Id_Style, style.Id_Style)).all();
        jeux.sort((a, b) => a.Nom.localeCompare(b.Nom, "fr"));
        res.render("styles/jeux", { titre: `Jeux du style ${style.Nom}`, style, jeux });
    } catch (error) {
        console.error(error);
        res.status(500).send("Erreur serveur");
    }
});

// Affiche le détail d'un style.
router.get("/:id", (req, res) => {
    try {
        if (!idValide(req.params.id)) return res.status(404).send("Style introuvable");
        const style = db.select().from(StylesDeJeu).where(eq(StylesDeJeu.Id_Style, Number(req.params.id))).get();
        if (!style) return res.status(404).send("Style introuvable");
        res.render("styles/details", { titre: style.Nom, style });
    } catch (error) {
        console.error(error);
        res.status(500).send("Erreur serveur");
    }
});

// Met à jour les champs du style.
router.post("/:id", (req, res) => {
    try {
        if (!idValide(req.params.id)) return res.status(404).send("Style introuvable");
        const id = Number(req.params.id);
        const style = db.select().from(StylesDeJeu).where(eq(StylesDeJeu.Id_Style, id)).get();
        if (!style) return res.status(404).send("Style introuvable");
        const nom = (req.body.Nom || "").trim();
        if (!nom) return res.status(400).send("Le nom du style est obligatoire.");
        db.update(StylesDeJeu).set({ Nom: nom, Description: (req.body.Description || "").trim() || null }).where(eq(StylesDeJeu.Id_Style, id)).run();
        res.redirect(`/styles/${id}`);
    } catch (error) {
        console.error(error);
        res.status(500).send("Erreur serveur");
    }
});

// Refuse la suppression tant que le style contient des jeux.
router.post("/:id/delete", (req, res) => {
    try {
        if (!idValide(req.params.id)) return res.status(404).send("Style introuvable");
        const id = Number(req.params.id);
        const style = db.select().from(StylesDeJeu).where(eq(StylesDeJeu.Id_Style, id)).get();
        if (!style) return res.status(404).send("Style introuvable");
        const jeux = db.select().from(Jeux).where(eq(Jeux.Id_Style, id)).all();
        if (jeux.length > 0) return res.status(400).send("Ce style possède encore des jeux. <a href='/styles/" + id + "'>Retour au style</a>");
        db.delete(StylesDeJeu).where(eq(StylesDeJeu.Id_Style, id)).run();
        res.redirect("/styles");
    } catch (error) {
        console.error(error);
        res.status(500).send("Erreur serveur");
    }
});

export default router;
