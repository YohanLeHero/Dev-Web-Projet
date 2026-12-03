import express from "express";
import multer from "multer";
import { eq } from "drizzle-orm";
import { db } from "../db/db.js";
import { Boosters, Cartes, Contient, Jeux, Ouvertures, StylesDeJeu } from "../db/schema.js";

const router = express.Router();
const stylesGraphiques = {
    rpg: {
        nom: "RPG", couleur: "#bb745e", fond: "#211923", accent: "#f0c77b",
        motif: '<circle cx="210" cy="255" r="145"/><circle cx="210" cy="255" r="112"/><path d="M210 78v354M34 255h352"/>'
    },
    "fps-shooter": {
        nom: "FPS-shooter", couleur: "#4bb9d5", fond: "#101d2d", accent: "#b9efff",
        motif: '<path d="M0 70h420M0 140h420M0 210h420M0 280h420M0 350h420M70 0v590M140 0v590M280 0v590M350 0v590"/><circle cx="210" cy="270" r="72"/><path d="M210 160v220M100 270h220"/>'
    },
    "rogue-like-lite": {
        nom: "Rogue-like/lite", couleur: "#d66e4b", fond: "#25182a", accent: "#ffd18a",
        motif: '<path d="m210 82 22 87 85-35-43 81 85 39-92 13 12 91-69-62-69 62 12-91-92-13 85-39-43-81 85 35z"/><circle cx="72" cy="430" r="9"/><circle cx="344" cy="118" r="7"/>'
    },
    "metroid-vania": {
        nom: "Métroid-vania", couleur: "#54bca9", fond: "#102426", accent: "#c2f0cf",
        motif: '<path d="M62 410V240a148 148 0 0 1 296 0v170M92 410V245a118 118 0 0 1 236 0v165M122 410V250a88 88 0 0 1 176 0v160"/><path d="M40 450h340"/>'
    },
    fighter: {
        nom: "Fighter", couleur: "#df654e", fond: "#281719", accent: "#ffc86e",
        motif: '<path d="M-30 170 150 0M-10 300 290 0M80 590 420 250M210 590 420 380M0 210h420"/><path d="m210 155 18 42 46 4-35 29 11 44-40-24-40 24 11-44-35-29 46-4z"/>'
    },
    "souls-like": {
        nom: "Souls-like", couleur: "#91a7bc", fond: "#171d29", accent: "#d8c6a0",
        motif: '<ellipse cx="210" cy="285" rx="150" ry="205"/><ellipse cx="210" cy="285" rx="120" ry="175"/><path d="M210 78v414M88 285h244M128 203l164 164M292 203 128 367"/>'
    },
    platformer: {
        nom: "Platformer", couleur: "#94c96b", fond: "#17251e", accent: "#f2d36e",
        motif: '<circle cx="84" cy="170" r="28"/><circle cx="336" cy="320" r="38"/><path d="m210 110 38 38-38 38-38-38zM125 350h170M155 390h110M80 440h260"/><circle cx="300" cy="120" r="10"/><circle cx="115" cy="300" r="8"/>'
    },
    moba: {
        nom: "Moba", couleur: "#8888df", fond: "#17182d", accent: "#8ee1df",
        motif: '<path d="m210 70 150 110v220L210 510 60 400V180zM210 118l110 82v160l-110 82-110-82V200z"/><path d="M60 180h300M60 400h300M210 70v440"/>'
    }
};
const optionsStylesGraphiques = (choisi, inclurePersonnalise = false) => [
    ...Object.entries(stylesGraphiques).map(([value, style]) => ({
        value,
        nom: style.nom,
        selected: value === choisi
    })),
    ...(inclurePersonnalise ? [{
        value: "personnalise",
        nom: "Conserver l’image personnalisée actuelle",
        selected: choisi === "personnalise"
    }] : [])
];
const typesImageAcceptes = ["image/png", "image/jpeg", "image/gif"];
const typeImage = (image) => {
    if (image.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "image/png";
    if (image.subarray(0, 3).equals(Buffer.from([255, 216, 255]))) return "image/jpeg";
    if (["GIF89a", "GIF87a"].includes(image.subarray(0, 6).toString())) return "image/gif";
    return null;
};
const imageUpload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, fichier, callback) => {
        if (!typesImageAcceptes.includes(fichier.mimetype)) {
            callback(new Error("Choisis une image PNG, JPEG ou GIF."));
            return;
        }
        callback(null, true);
    }
});
const recevoirImage = (req, res, next) => {
    imageUpload.single("Image")(req, res, (error) => {
        if (error) return res.status(400).send(error.message || "L’image n’a pas pu être reçue.");
        if (req.file && !typeImage(req.file.buffer)) {
            return res.status(400).send("Le fichier choisi n’est pas une image PNG, JPEG ou GIF valide.");
        }
        next();
    });
};

const texteSvg = (texte) => String(texte)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");

const imageParDefaut = (nom, styleGraphique = "rpg") => {
    const palette = stylesGraphiques[styleGraphique] || stylesGraphiques.rpg;
    return Buffer.from(`
<svg xmlns="http://www.w3.org/2000/svg" width="420" height="590" viewBox="0 0 420 590" data-theme="${styleGraphique}">
  <defs>
    <linearGradient id="fond" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${palette.couleur}"/>
      <stop offset="100%" stop-color="${palette.fond}"/>
    </linearGradient>
  </defs>
  <rect width="420" height="590" rx="14" fill="url(#fond)"/>
  <rect x="14" y="14" width="392" height="562" rx="9" fill="none" stroke="${palette.couleur}" stroke-width="3"/>
  <g fill="none" stroke="${palette.accent}" stroke-width="2" opacity=".19">${palette.motif}</g>
  <path d="M48 438h324" stroke="${palette.couleur}" stroke-width="2" opacity=".78"/>
  <circle cx="210" cy="250" r="77" fill="${palette.couleur}" opacity=".14"/>
  <text x="210" y="267" text-anchor="middle" fill="${palette.accent}" font-family="Arial" font-size="42">✦</text>
  <text x="210" y="365" text-anchor="middle" fill="#fff" font-family="Arial" font-size="25" font-weight="bold">${texteSvg(nom)}</text>
  <text x="210" y="405" text-anchor="middle" fill="${palette.accent}" font-family="Arial" font-size="15" letter-spacing="3">${palette.nom.toUpperCase()}</text>
</svg>`, "utf8");
};

const styleGraphiqueDeImage = (image) => {
    if (!image) return "rpg";
    const contenu = image.toString("utf8", 0, 2048);
    const theme = contenu.match(/data-theme="([a-z0-9-]+)"/)?.[1];
    if (theme && stylesGraphiques[theme]) return theme;
    const anciensThemes = { fantasy: "rpg", aventure: "metroid-vania", futuriste: "fps-shooter" };
    if (theme && anciensThemes[theme]) return anciensThemes[theme];
    if (contenu.includes("#7655df")) return "rpg";
    if (contenu.includes("#398d59")) return "metroid-vania";
    if (contenu.includes("#d4a72c")) return "fps-shooter";
    return "personnalise";
};

const chargerOptions = (styleChoisi = "", jeuxChoisis = []) => {
    const styles = db.select().from(StylesDeJeu).all()
        .sort((a, b) => a.Nom.localeCompare(b.Nom, "fr"))
        .map((style) => ({ ...style, selected: style.Id_Style === Number(styleChoisi) }));
    const nomsStyles = new Map(styles.map((style) => [style.Id_Style, style.Nom]));
    const jeux = db.select().from(Jeux).all()
        .sort((a, b) => a.Nom.localeCompare(b.Nom, "fr"))
        .map((jeu) => ({
            ...jeu,
            NomStyle: nomsStyles.get(jeu.Id_Style) || "Style inconnu",
            selected: jeuxChoisis.includes(String(jeu.Id_Jeu))
        }));
    return { styles, jeux };
};

const afficherFormulaire = (res, donnees = {}, erreur = null, statut = 200, succes = false) => {
    const jeuxChoisis = Array.isArray(donnees.Jeux)
        ? donnees.Jeux.map(String)
        : donnees.Jeux ? [String(donnees.Jeux)] : [];
    const options = chargerOptions(donnees.Id_Style || "", jeuxChoisis);
    return res.status(statut).render("boosters/new", {
        titre: "Créer un booster",
        nom: donnees.Nom || "",
        nombreCartes: donnees.Nmbr_cartes || "3",
        styleGraphique: donnees.StyleGraphique || "rpg",
        stylesGraphiques: optionsStylesGraphiques(donnees.StyleGraphique || "rpg"),
        miseEnAvant: Boolean(donnees.MiseEnAvant),
        erreur,
        succes,
        ...options
    });
};

const idValide = (valeur) => Number.isInteger(Number(valeur)) && Number(valeur) > 0;

const relationsBooster = (id) => db.select({
    Id_Carte: Cartes.Id_Carte,
    Nom_Personnage: Cartes.Nom_Personage,
    Id_Jeu: Jeux.Id_Jeu,
    Nom_Jeu: Jeux.Nom,
    Nom_Style: StylesDeJeu.Nom
})
    .from(Contient)
    .innerJoin(Cartes, eq(Contient.Id_Carte, Cartes.Id_Carte))
    .innerJoin(Jeux, eq(Cartes.Id_Jeu, Jeux.Id_Jeu))
    .innerJoin(StylesDeJeu, eq(Jeux.Id_Style, StylesDeJeu.Id_Style))
    .where(eq(Contient.Id_Booster, id))
    .all();

const afficherEdition = (res, booster, donnees, erreur = null, statut = 200) => {
    const jeuxChoisis = Array.isArray(donnees.Jeux)
        ? donnees.Jeux.map(String)
        : donnees.Jeux ? [String(donnees.Jeux)] : [];
    const options = chargerOptions(donnees.Id_Style || "", jeuxChoisis);
    return res.status(statut).render("boosters/edit", {
        titre: `Modifier ${booster.Nom}`,
        booster,
        nom: donnees.Nom ?? booster.Nom,
        nombreCartes: donnees.Nmbr_cartes ?? booster.Nmbr_cartes,
        styleGraphique: donnees.StyleGraphique || styleGraphiqueDeImage(booster.Image),
        stylesGraphiques: optionsStylesGraphiques(donnees.StyleGraphique || styleGraphiqueDeImage(booster.Image), true),
        miseEnAvant: donnees.MiseEnAvantPresent !== undefined
            ? Boolean(donnees.MiseEnAvant)
            : donnees.MiseEnAvant !== undefined
                ? Boolean(donnees.MiseEnAvant)
                : Boolean(booster.MiseEnAvant),
        erreur,
        ...options
    });
};

router.get("/new", (req, res) => {
    afficherFormulaire(res, {}, null, 200, req.query.succes === "1");
});

router.get("/gestion", (req, res) => {
    try {
        const boosters = db.select().from(Boosters).all()
            .sort((a, b) => a.Nom.localeCompare(b.Nom, "fr"))
            .map((booster) => {
                const relations = relationsBooster(booster.Id_Booster);
                return {
                    ...booster,
                    NombreAssociees: relations.length,
                    StyleGraphique: stylesGraphiques[styleGraphiqueDeImage(booster.Image)]?.nom || "Personnalisé",
                    Jeux: [...new Set(relations.map((relation) => relation.Nom_Jeu))],
                    Styles: [...new Set(relations.map((relation) => relation.Nom_Style))]
                };
            });
        res.render("boosters/gestion", { titre: "Gestion des boosters", boosters });
    } catch (error) {
        console.error(error);
        res.status(500).send("Erreur lors du chargement des boosters");
    }
});

router.get("/gestion/:id/edit", (req, res) => {
    try {
        if (!idValide(req.params.id)) return res.status(404).send("Booster introuvable");
        const id = Number(req.params.id);
        const booster = db.select().from(Boosters).where(eq(Boosters.Id_Booster, id)).get();
        if (!booster) return res.status(404).send("Booster introuvable");
        const relations = relationsBooster(id);
        const jeuxChoisis = [...new Set(relations.map((relation) => String(relation.Id_Jeu)))];
        afficherEdition(res, booster, { Jeux: jeuxChoisis, StyleGraphique: styleGraphiqueDeImage(booster.Image) });
    } catch (error) {
        console.error(error);
        res.status(500).send("Erreur lors du chargement du booster");
    }
});

router.get("/gestion/:id", (req, res) => {
    try {
        if (!idValide(req.params.id)) return res.status(404).send("Booster introuvable");
        const id = Number(req.params.id);
        const booster = db.select().from(Boosters).where(eq(Boosters.Id_Booster, id)).get();
        if (!booster) return res.status(404).send("Booster introuvable");
        const cartes = relationsBooster(id);
        const erreur = req.query.erreur === "historique"
            ? "Ce booster a déjà été ouvert ; sa suppression effacerait l’historique des ouvertures."
            : null;
        res.render("boosters/details", {
            titre: booster.Nom,
            booster,
            styleGraphique: stylesGraphiques[styleGraphiqueDeImage(booster.Image)]?.nom || "Image personnalisée",
            cartes,
            nombreCartes: cartes.length,
            erreur,
            jeux: [...new Set(cartes.map((carte) => carte.Nom_Jeu))],
            styles: [...new Set(cartes.map((carte) => carte.Nom_Style))]
        });
    } catch (error) {
        console.error(error);
        res.status(500).send("Erreur lors du chargement du booster");
    }
});

router.post("/", recevoirImage, (req, res) => {
    try {
        const nom = String(req.body.Nom || "").trim();
        const styleGraphique = String(req.body.StyleGraphique || "rpg");
        const idStyle = req.body.Id_Style ? Number(req.body.Id_Style) : null;
        const jeuxBruts = Array.isArray(req.body.Jeux) ? req.body.Jeux : req.body.Jeux ? [req.body.Jeux] : [];
        const idsJeux = jeuxBruts.map(Number);
        const nombreCartes = Number(req.body.Nmbr_cartes);
        const donnees = { ...req.body, Jeux: idsJeux.map(String) };

        if (!nom) return afficherFormulaire(res, donnees, "Le nom du booster est obligatoire.", 400);
        if (styleGraphique !== "personnalise" && !stylesGraphiques[styleGraphique]) {
            return afficherFormulaire(res, donnees, "Le style graphique choisi est invalide.", 400);
        }
        if (!Number.isInteger(nombreCartes) || nombreCartes < 1) {
            return afficherFormulaire(res, donnees, "Le nombre de cartes doit être supérieur à zéro.", 400);
        }
        if (idStyle !== null && (!Number.isInteger(idStyle) || idStyle < 1)) {
            return afficherFormulaire(res, donnees, "Le style choisi est invalide.", 400);
        }
        if (idsJeux.some((id) => !Number.isInteger(id) || id < 1)) {
            return afficherFormulaire(res, donnees, "Un des jeux choisis est invalide.", 400);
        }

        const style = idStyle
            ? db.select().from(StylesDeJeu).where(eq(StylesDeJeu.Id_Style, idStyle)).get()
            : null;
        if (idStyle && !style) return afficherFormulaire(res, donnees, "Le style choisi est introuvable.", 400);

        const tousLesJeux = db.select().from(Jeux).all();
        const jeuxExistants = new Set(tousLesJeux.map((jeu) => jeu.Id_Jeu));
        if (idsJeux.some((id) => !jeuxExistants.has(id))) {
            return afficherFormulaire(res, donnees, "Un des jeux choisis est introuvable.", 400);
        }
        if (!style && idsJeux.length === 0) {
            return afficherFormulaire(res, donnees, "Choisis au moins un style ou un jeu vidéo.", 400);
        }

        let jeuxCibles = tousLesJeux;
        if (style) jeuxCibles = jeuxCibles.filter((jeu) => jeu.Id_Style === style.Id_Style);
        if (idsJeux.length > 0) jeuxCibles = jeuxCibles.filter((jeu) => idsJeux.includes(jeu.Id_Jeu));
        if (jeuxCibles.length === 0) {
            return afficherFormulaire(res, donnees, "Aucun jeu ne correspond à cette combinaison de style et de jeux.", 400);
        }

        const idsJeuxCibles = new Set(jeuxCibles.map((jeu) => jeu.Id_Jeu));
        const cartes = db.select().from(Cartes).all()
            .filter((carte) => idsJeuxCibles.has(carte.Id_Jeu));
        if (cartes.length === 0) {
            return afficherFormulaire(res, donnees, "Aucune carte ne correspond à ces choix. Crée d’abord une ou plusieurs cartes dans le back-office, puis réessaie.", 400);
        }
        if (nombreCartes > cartes.length) {
            return afficherFormulaire(res, donnees, `Il n’y a que ${cartes.length} carte(s) disponible(s) pour ce booster.`, 400);
        }

        const booster = db.transaction((tx) => {
            const nouveauBooster = tx.insert(Boosters).values({
                Nom: nom,
                Nmbr_cartes: nombreCartes,
                MiseEnAvant: Boolean(req.body.MiseEnAvant),
                Image: req.file ? req.file.buffer : imageParDefaut(nom, styleGraphique)
            }).returning().get();

            tx.insert(Contient).values(cartes.map((carte) => ({
                Id_Booster: nouveauBooster.Id_Booster,
                Id_Carte: carte.Id_Carte
            }))).run();

            return nouveauBooster;
        });

        res.redirect("/boosters/new?succes=1");
    } catch (error) {
        console.error(error);
        afficherFormulaire(res, req.body, "Impossible de créer le booster pour le moment.", 500);
    }
});

router.post("/gestion/:id", recevoirImage, (req, res) => {
    try {
        if (!idValide(req.params.id)) return res.status(404).send("Booster introuvable");
        const id = Number(req.params.id);
        const booster = db.select().from(Boosters).where(eq(Boosters.Id_Booster, id)).get();
        if (!booster) return res.status(404).send("Booster introuvable");

        const nom = String(req.body.Nom || "").trim();
        const styleGraphique = String(req.body.StyleGraphique || "personnalise");
        const nombreCartes = Number(req.body.Nmbr_cartes);
        const idStyle = req.body.Id_Style ? Number(req.body.Id_Style) : null;
        const jeuxBruts = Array.isArray(req.body.Jeux) ? req.body.Jeux : req.body.Jeux ? [req.body.Jeux] : [];
        const idsJeux = [...new Set(jeuxBruts.map(Number))];
        const donnees = { ...req.body, Jeux: idsJeux.map(String) };

        if (!nom) return afficherEdition(res, booster, donnees, "Le nom du booster est obligatoire.", 400);
        if (styleGraphique !== "personnalise" && !stylesGraphiques[styleGraphique]) {
            return afficherEdition(res, booster, donnees, "Le style graphique choisi est invalide.", 400);
        }
        if (!Number.isInteger(nombreCartes) || nombreCartes < 1) {
            return afficherEdition(res, booster, donnees, "Le nombre de cartes doit être supérieur à zéro.", 400);
        }
        if (idStyle !== null && (!Number.isInteger(idStyle) || idStyle < 1)) {
            return afficherEdition(res, booster, donnees, "Le style choisi est invalide.", 400);
        }
        if (idsJeux.some((jeuId) => !Number.isInteger(jeuId) || jeuId < 1)) {
            return afficherEdition(res, booster, donnees, "Un des jeux choisis est invalide.", 400);
        }

        const style = idStyle
            ? db.select().from(StylesDeJeu).where(eq(StylesDeJeu.Id_Style, idStyle)).get()
            : null;
        if (idStyle && !style) return afficherEdition(res, booster, donnees, "Le style choisi est introuvable.", 400);

        const tousLesJeux = db.select().from(Jeux).all();
        const idsExistants = new Set(tousLesJeux.map((jeu) => jeu.Id_Jeu));
        if (idsJeux.some((jeuId) => !idsExistants.has(jeuId))) {
            return afficherEdition(res, booster, donnees, "Un des jeux choisis est introuvable.", 400);
        }
        if (!style && idsJeux.length === 0) {
            return afficherEdition(res, booster, donnees, "Choisis au moins un style ou un jeu vidéo.", 400);
        }

        let jeuxCibles = tousLesJeux;
        if (style) jeuxCibles = jeuxCibles.filter((jeu) => jeu.Id_Style === style.Id_Style);
        if (idsJeux.length > 0) jeuxCibles = jeuxCibles.filter((jeu) => idsJeux.includes(jeu.Id_Jeu));
        const idsJeuxCibles = new Set(jeuxCibles.map((jeu) => jeu.Id_Jeu));
        const cartes = db.select().from(Cartes).all()
            .filter((carte) => idsJeuxCibles.has(carte.Id_Jeu));
        if (cartes.length === 0) {
            return afficherEdition(res, booster, donnees, "Aucune carte n’est enregistrée pour ces choix.", 400);
        }
        if (nombreCartes > cartes.length) {
            return afficherEdition(res, booster, donnees, `Il n’y a que ${cartes.length} carte(s) disponible(s).`, 400);
        }

        db.transaction((tx) => {
            const changements = {
                Nom: nom,
                Nmbr_cartes: nombreCartes,
                MiseEnAvant: Boolean(req.body.MiseEnAvant)
            };
            if (req.file) changements.Image = req.file.buffer;
            else if (styleGraphique !== "personnalise") {
                changements.Image = imageParDefaut(nom, styleGraphique);
            }
            tx.update(Boosters).set(changements).where(eq(Boosters.Id_Booster, id)).run();
            tx.delete(Contient).where(eq(Contient.Id_Booster, id)).run();
            tx.insert(Contient).values(cartes.map((carte) => ({
                Id_Booster: id,
                Id_Carte: carte.Id_Carte
            }))).run();
        });

        res.redirect(`/boosters/gestion/${id}`);
    } catch (error) {
        console.error(error);
        res.status(500).send("Impossible de modifier le booster pour le moment.");
    }
});

router.post("/gestion/:id/delete", (req, res) => {
    try {
        if (!idValide(req.params.id)) return res.status(404).send("Booster introuvable");
        const id = Number(req.params.id);
        const booster = db.select().from(Boosters).where(eq(Boosters.Id_Booster, id)).get();
        if (!booster) return res.status(404).send("Booster introuvable");
        const ouvertures = db.select().from(Ouvertures).where(eq(Ouvertures.Id_Booster, id)).get();
        if (ouvertures) return res.redirect(`/boosters/gestion/${id}?erreur=historique`);

        db.transaction((tx) => {
            tx.delete(Contient).where(eq(Contient.Id_Booster, id)).run();
            tx.delete(Boosters).where(eq(Boosters.Id_Booster, id)).run();
        });
        res.redirect("/boosters/gestion");
    } catch (error) {
        console.error(error);
        res.status(500).send("Impossible de supprimer le booster pour le moment.");
    }
});

export default router;
