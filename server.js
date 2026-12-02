
import hbs from "hbs";

hbs.registerHelper("eq", (a, b) => a === b);
hbs.registerHelper("gt", (a, b) => Number(a) > Number(b));

import express from "express";
import session from "express-session";
import path from "node:path";
import { fileURLToPath } from "node:url";

import authRouter from "./routes/auth.js";
import cardsRouter from "./routes/cards.js";
import boostersRouter from "./routes/boosters.js";
import collectionRouter from "./routes/collection.js";
import pagesRouter from "./routes/pages.js";
import StylesDeJeuRouter from "./routes/stylesDeJeu.js";
//import allCardsRouter from "./routes/allCard.js";
import { db } from "./db/db.js";
import { Cartes, Jeux, StylesDeJeu } from "./db/schema.js";
import { eq } from "drizzle-orm";
import { chargerUtilisateur } from "./middlewares/auth.js";

const app = express();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(express.static(path.join(__dirname, "public"), {
    index: false
}));

app.set("view engine", "hbs");
app.set("views", path.join(__dirname, "views"));

app.use("/api/cards", cardsRouter);
app.use("/boosters", boostersRouter);
app.use("/collection", collectionRouter);

app.get("/", (req, res) => {
    res.redirect("/boosters");
});
// Lecture des formulaires (req.body)
app.use(express.urlencoded({ extended: false }));

// Sessions (stockées en mémoire : perdues au redémarrage du serveur)
app.use(session({
    secret: process.env.SESSION_SECRET ?? "secret-local-dev",
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: "lax" }
}));

// Rend l'utilisateur connecté disponible dans toutes les vues
app.use(chargerUtilisateur);

// Routes
app.use("/", authRouter);
app.use("/api/cards", cardsRouter);
//app.use("/allCards", allCardsRouter);
app.use("/stylesDeJeu", StylesDeJeuRouter);
app.use("/", pagesRouter);

app.listen(3000, () => {
    console.log("Serveur démarré : http://localhost:3000");
});