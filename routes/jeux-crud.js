import express from "express";
import multer from "multer";
import { eq } from "drizzle-orm";
import { db } from "../db/db.js";
import { Cartes, Jeux, StylesDeJeu } from "../db/schema.js";

const router = express.Router();
const idValide = (valeur) => Number.isInteger(Number(valeur)) && Number(valeur) > 0;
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

const recevoirImage = (req, res, next) => {
    imageUpload.single("Image")(req, res, (error) => {
        if (error) return res.status(400).send(error.message || "Le fichier image n'a pas pu être reçu.");
        next();
    });
};

const typeImage = (image) => {
    if (image.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "image/png";
    if (image.subarray(0, 3).equals(Buffer.from([255, 216, 255]))) return "image/jpeg";
    if (["GIF89a", "GIF87a"].includes(image.subarray(0, 6).toString())) return "image/gif";
    if (/^\s*(?:<\?xml[^>]*>\s*)?<svg[\s>]/i.test(image.toString("utf8", 0, 512))) return "image/svg+xml";
    return null;
};

// Prépare les styles avec l'option sélectionnée pour le formulaire.
const optionsStyles = (styleSelectionne) => {
    const styles = db.select().from(StylesDeJeu).all();
    styles.sort((a, b) => a.Nom.localeCompare(b.Nom, "fr"));
    return styles.map((style) => ({ ...style, selected: style.Id_Style === Number(styleSelectionne) }));
};

// Affiche les jeux, triés par nom en JavaScript.
router.get("/", (req, res) => {
    try {
        const jeux = db.select().from(Jeux).all().map((jeu) => ({ ...jeu, Image: Boolean(jeu.Image) }));
        jeux.sort((a, b) => a.Nom.localeCompare(b.Nom, "fr"));
        res.render("jeux/index", { titre: "Jeux", jeux });
    } catch (error) {
        console.error(error);
        res.status(500).send("Erreur serveur");
    }
});

// Affiche le formulaire de création avec les styles existants.
router.get("/new", (req, res) => {
    try {
        res.render("jeux/new", { titre: "Nouveau jeu", styles: optionsStyles(null) });
    } catch (error) {
        console.error(error);
        res.status(500).send("Erreur serveur");
    }
});

// Valide et crée un jeu.
router.post("/", recevoirImage, (req, res) => {
    try {
        const nom = (req.body.Nom || "").trim();
        const idStyle = Number(req.body.Id_Style);
        if (!nom || !req.body.Id_Style) return res.status(400).send("Le nom et le style du jeu sont obligatoires.");
        if (!Number.isInteger(idStyle) || !db.select().from(StylesDeJeu).where(eq(StylesDeJeu.Id_Style, idStyle)).get()) return res.status(400).send("Le style choisi n'existe pas.");
        const jeu = db.insert(Jeux).values({
            Nom: nom,
            Studio: (req.body.Studio || "").trim() || null,
            Description: (req.body.Description || "").trim() || null,
            Date_Sortie: (req.body.Date_Sortie || "").trim() || null,
            Image: req.file ? req.file.buffer : null,
            MiseEnAvant: Boolean(req.body.MiseEnAvant),
            Id_Style: idStyle
        }).returning().get();
        res.redirect(`/jeux/${jeu.Id_Jeu}`);
    } catch (error) {
        console.error(error);
        res.status(500).send("Erreur serveur");
    }
});

// Renvoie l'image du jeu avec un type vérifié à partir de son contenu.
router.get("/:id/image", (req, res) => {
    try {
        if (!idValide(req.params.id)) return res.status(404).send("Image introuvable");
        const jeu = db.select({ Image: Jeux.Image }).from(Jeux).where(eq(Jeux.Id_Jeu, Number(req.params.id))).get();
        if (!jeu || !jeu.Image) return res.status(404).send("Image introuvable");
        const mimeType = typeImage(jeu.Image);
        if (!mimeType) return res.status(415).send("Format d'image non supporté. Utilisez PNG, JPEG ou GIF.");
        res.setHeader("Content-Type", mimeType);
        res.setHeader("Content-Disposition", "inline");
        res.setHeader("X-Content-Type-Options", "nosniff");
        if (mimeType === "image/svg+xml") {
            res.setHeader("Content-Security-Policy", "sandbox; default-src 'none'; style-src 'unsafe-inline'");
        }
        res.send(jeu.Image);
    } catch (error) {
        console.error(error);
        res.status(500).send("Erreur serveur");
    }
});

// Affiche les jeux associés à un style.
router.get("/:id/cartes", (req, res) => {
    try {
        if (!idValide(req.params.id)) return res.status(404).send("Jeu introuvable");
        const jeu = db.select().from(Jeux).where(eq(Jeux.Id_Jeu, Number(req.params.id))).get();
        if (!jeu) return res.status(404).send("Jeu introuvable");
        const cartes = db.select().from(Cartes).where(eq(Cartes.Id_Jeu, jeu.Id_Jeu)).all();
        cartes.sort((a, b) => a.Nom_Personage.localeCompare(b.Nom_Personage, "fr"));
        res.render("jeux/cartes", { titre: `Cartes de ${jeu.Nom}`, jeu, cartes });
    } catch (error) {
        console.error(error);
        res.status(500).send("Erreur serveur");
    }
});

// Affiche le formulaire de modification.
router.get("/:id/edit", (req, res) => {
    try {
        if (!idValide(req.params.id)) return res.status(404).send("Jeu introuvable");
        const jeu = db.select().from(Jeux).where(eq(Jeux.Id_Jeu, Number(req.params.id))).get();
        if (!jeu) return res.status(404).send("Jeu introuvable");
        res.render("jeux/edit", { titre: "Modifier un jeu", jeu: { ...jeu, Image: Boolean(jeu.Image) }, styles: optionsStyles(jeu.Id_Style) });
    } catch (error) {
        console.error(error);
        res.status(500).send("Erreur serveur");
    }
});

// Affiche le détail du jeu et son style.
router.get("/:id", (req, res) => {
    try {
        if (!idValide(req.params.id)) return res.status(404).send("Jeu introuvable");
        const jeu = db.select().from(Jeux).where(eq(Jeux.Id_Jeu, Number(req.params.id))).get();
        if (!jeu) return res.status(404).send("Jeu introuvable");
        const style = db.select().from(StylesDeJeu).where(eq(StylesDeJeu.Id_Style, jeu.Id_Style)).get();
        res.render("jeux/details", { titre: jeu.Nom, jeu: { ...jeu, Image: Boolean(jeu.Image) }, style });
    } catch (error) {
        console.error(error);
        res.status(500).send("Erreur serveur");
    }
});

// Valide les champs puis met à jour le jeu.
router.post("/:id", recevoirImage, (req, res) => {
    try {
        if (!idValide(req.params.id)) return res.status(404).send("Jeu introuvable");
        const id = Number(req.params.id);
        const jeu = db.select().from(Jeux).where(eq(Jeux.Id_Jeu, id)).get();
        if (!jeu) return res.status(404).send("Jeu introuvable");
        const nom = (req.body.Nom || "").trim();
        const idStyle = Number(req.body.Id_Style);
        if (!nom || !req.body.Id_Style) return res.status(400).send("Le nom et le style du jeu sont obligatoires.");
        if (!Number.isInteger(idStyle) || !db.select().from(StylesDeJeu).where(eq(StylesDeJeu.Id_Style, idStyle)).get()) return res.status(400).send("Le style choisi n'existe pas.");
        const valeursJeu = {
            Nom: nom,
            Studio: (req.body.Studio || "").trim() || null,
            Description: (req.body.Description || "").trim() || null,
            Date_Sortie: (req.body.Date_Sortie || "").trim() || null,
            MiseEnAvant: Boolean(req.body.MiseEnAvant),
            Id_Style: idStyle
        };
        if (req.file) valeursJeu.Image = req.file.buffer;
        db.update(Jeux).set(valeursJeu).where(eq(Jeux.Id_Jeu, id)).run();
        res.redirect(`/jeux/${id}`);
    } catch (error) {
        console.error(error);
        res.status(500).send("Erreur serveur");
    }
});

// Refuse la suppression d'un jeu auquel des cartes sont liées.
router.post("/:id/delete", (req, res) => {
    try {
        if (!idValide(req.params.id)) return res.status(404).send("Jeu introuvable");
        const id = Number(req.params.id);
        const jeu = db.select().from(Jeux).where(eq(Jeux.Id_Jeu, id)).get();
        if (!jeu) return res.status(404).send("Jeu introuvable");
        const cartes = db.select().from(Cartes).where(eq(Cartes.Id_Jeu, id)).all();
        if (cartes.length > 0) return res.status(400).send("Ce jeu possède encore des cartes. <a href='/jeux/" + id + "'>Retour au jeu</a>");
        db.delete(Jeux).where(eq(Jeux.Id_Jeu, id)).run();
        res.redirect("/jeux");
    } catch (error) {
        console.error(error);
        res.status(500).send("Erreur serveur");
    }
});

export default router;
