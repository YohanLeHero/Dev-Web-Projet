import express from "express";
import multer from "multer";
import { eq } from "drizzle-orm";
import { db } from "../db/db.js";
import { Cartes, Collection, Jeux } from "../db/schema.js";
import { raretes } from "../utils/raretes.js";

const router = express.Router();
const typesImageAcceptes = ["image/png", "image/jpeg", "image/gif"];
const imageUpload = multer({
    storage: multer.memoryStorage(),
    fileFilter: (req, fichier, callback) => {
        if (!typesImageAcceptes.includes(fichier.mimetype)) {
            callback(new Error("Choisis une image au format PNG, JPEG ou GIF."));
            return;
        }
        callback(null, true);
    }
});

// Reçoit le fichier image et renvoie une erreur claire s'il est invalide.
const recevoirImage = (req, res, next) => {
    imageUpload.single("Image")(req, res, (error) => {
        if (error) return res.status(400).send(error.message || "Le fichier image n'a pas pu être reçu.");
        next();
    });
};

const idValide = (valeur) => Number.isInteger(Number(valeur)) && Number(valeur) > 0;

// Prépare les jeux avec l'option sélectionnée du formulaire.
const donneesFormulaire = (jeuSelectionne) => {
    const jeux = db.select().from(Jeux).all();
    jeux.sort((a, b) => a.Nom.localeCompare(b.Nom, "fr"));
    return jeux.map((jeu) => ({ ...jeu, selected: jeu.Id_Jeu === Number(jeuSelectionne) }));
};

// Affiche les cartes, triées par nom de personnage en JavaScript.
router.get("/", (req, res) => {
    try {
        const cartes = db.select().from(Cartes).all();
        cartes.sort((a, b) => a.Nom_Personage.localeCompare(b.Nom_Personage, "fr"));
        res.render("cartes/index", { titre: "Cartes", cartes });
    } catch (error) {
        console.error(error);
        res.status(500).send("Erreur serveur");
    }
});

// Affiche le formulaire de création.
router.get("/new", (req, res) => {
    try {
        const optionsRaretes = raretes.map((valeur) => ({ valeur, selected: false }));
        res.render("cartes/new", {
            titre: "Nouvelle carte",
            raretes: optionsRaretes,
            jeux: donneesFormulaire(null)
        });
    } catch (error) {
        console.error(error);
        res.status(500).send("Erreur serveur");
    }
});

// Vérifie le jeu choisi puis crée la carte.
router.post("/", recevoirImage, (req, res) => {
    try {
        const nom = (req.body.Nom_Personage || "").trim();
        const rarete = (req.body.Rarete || "").trim().toLowerCase();
        const idJeu = Number(req.body.Id_Jeu);
        if (!nom || !req.body.Id_Jeu || !raretes.includes(rarete)) return res.status(400).send("Le nom du personnage, une rareté valide et un jeu sont obligatoires.");
        const jeu = db.select().from(Jeux).where(eq(Jeux.Id_Jeu, idJeu)).get();
        if (!Number.isInteger(idJeu) || !jeu) return res.status(400).send("Le jeu choisi n'existe pas.");
        const carte = db.insert(Cartes).values({
            Nom_Personage: nom,
            Jeu: jeu.Nom,
            Description: (req.body.Description || "").trim() || null,
            Rarete: rarete,
            Image: req.file ? req.file.buffer : null,
            MiseEnAvant: Boolean(req.body.MiseEnAvant),
            Id_Jeu: idJeu
        }).returning().get();
        res.redirect(`/cartes/${carte.Id_Carte}`);
    } catch (error) {
        console.error(error);
        res.status(500).send("Erreur serveur");
    }
});

// Affiche le formulaire de modification avec les options déjà choisies.
router.get("/:id/edit", (req, res) => {
    try {
        if (!idValide(req.params.id)) return res.status(404).send("Carte introuvable");
        const carte = db.select().from(Cartes).where(eq(Cartes.Id_Carte, Number(req.params.id))).get();
        if (!carte) return res.status(404).send("Carte introuvable");
        const optionsRaretes = raretes.map((valeur) => ({ valeur, selected: valeur.toLowerCase() === String(carte.Rarete || "").toLowerCase() }));
        res.render("cartes/edit", {
            titre: "Modifier une carte",
            carte,
            raretes: optionsRaretes,
            jeux: donneesFormulaire(carte.Id_Jeu)
        });
    } catch (error) {
        console.error(error);
        res.status(500).send("Erreur serveur");
    }
});

// Affiche les détails de la carte et son jeu.
router.get("/:id", (req, res) => {
    try {
        if (!idValide(req.params.id)) return res.status(404).send("Carte introuvable");
        const carte = db.select().from(Cartes).where(eq(Cartes.Id_Carte, Number(req.params.id))).get();
        if (!carte) return res.status(404).send("Carte introuvable");
        const jeu = db.select().from(Jeux).where(eq(Jeux.Id_Jeu, carte.Id_Jeu)).get();
        res.render("cartes/details", { titre: carte.Nom_Personage, carte, jeu });
    } catch (error) {
        console.error(error);
        res.status(500).send("Erreur serveur");
    }
});

// Met à jour les champs modifiables de la carte.
router.post("/:id", recevoirImage, (req, res) => {
    try {
        if (!idValide(req.params.id)) return res.status(404).send("Carte introuvable");
        const id = Number(req.params.id);
        const carte = db.select().from(Cartes).where(eq(Cartes.Id_Carte, id)).get();
        if (!carte) return res.status(404).send("Carte introuvable");
        const nom = (req.body.Nom_Personage || "").trim();
        const rarete = (req.body.Rarete || "").trim().toLowerCase();
        const idJeu = Number(req.body.Id_Jeu);
        if (!nom || !req.body.Id_Jeu || !raretes.includes(rarete)) return res.status(400).send("Le nom du personnage, une rareté valide et un jeu sont obligatoires.");
        const jeu = db.select().from(Jeux).where(eq(Jeux.Id_Jeu, idJeu)).get();
        if (!Number.isInteger(idJeu) || !jeu) return res.status(400).send("Le jeu choisi n'existe pas.");
        const valeursCarte = {
            Nom_Personage: nom,
            Jeu: jeu.Nom,
            Description: (req.body.Description || "").trim() || null,
            Rarete: rarete,
            MiseEnAvant: Boolean(req.body.MiseEnAvant),
            Id_Jeu: idJeu
        };
        if (req.file) valeursCarte.Image = req.file.buffer;
        db.update(Cartes).set(valeursCarte).where(eq(Cartes.Id_Carte, id)).run();
        res.redirect(`/cartes/${id}`);
    } catch (error) {
        console.error(error);
        res.status(500).send("Erreur serveur");
    }
});

// Supprime d'abord les associations, puis la carte.
router.post("/:id/delete", (req, res) => {
    try {
        if (!idValide(req.params.id)) return res.status(404).send("Carte introuvable");
        const id = Number(req.params.id);
        const carte = db.select().from(Cartes).where(eq(Cartes.Id_Carte, id)).get();
        if (!carte) return res.status(404).send("Carte introuvable");
        db.delete(Collection).where(eq(Collection.Id_Carte, id)).run();
        db.delete(Cartes).where(eq(Cartes.Id_Carte, id)).run();
        res.redirect("/cartes");
    } catch (error) {
        console.error(error);
        res.status(500).send("Erreur serveur");
    }
});

export default router;
