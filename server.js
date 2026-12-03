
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
import boostersCrudRouter from "./routes/boosters-crud.js";
import collectionRouter from "./routes/collection.js";
import frontPageRouter from "./routes/frontPage.js";
import stylesCrudRouter from "./routes/styles-crud.js";
import jeuxCrudRouter from "./routes/jeux-crud.js";
import cartesCrudRouter from "./routes/cartes-crud.js";
//import allCardsRouter from "./routes/allCard.js";
import { chargerUtilisateur, requireAuth, requireUser, requireAdmin } from "./middlewares/auth.js";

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

// Sessions (stockées en mémoire : perdues au redémarrage du serveur)
app.use(session({
    secret: process.env.SESSION_SECRET ?? "secret-local-dev",
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: "lax" }
}));

// Rend l'utilisateur connecté disponible dans toutes les vues
app.use(chargerUtilisateur);

// Accueil public et connexion accessibles à tous.
app.use("/", frontPageRouter);
app.use("/", authRouter);

// La création de boosters est réservée à l'admin; les autres pages boosters sont le front utilisateur.
const requireBoosterRole = (req, res, next) => {
    const imageUtilisateurOuAdmin = req.method === "GET" && /^\/\d+\/image$/.test(req.path);
    const creationAdmin = (req.method === "GET" && req.path === "/new") ||
        (req.method === "POST" && req.path === "/") ||
        req.path === "/gestion" || req.path.startsWith("/gestion/");
    if (imageUtilisateurOuAdmin) return requireAuth(req, res, next);
    if (creationAdmin) return next();
    return requireUser(req, res, next);
};

// Pages du front : réservées aux comptes utilisateur.
app.use("/api/cards", requireAuth, cardsRouter);
app.use("/boosters", requireBoosterRole, boostersRouter);
app.use("/collection", requireUser, collectionRouter);
app.use("/boosters", requireAdmin, boostersCrudRouter);

// Back-office : réservé aux administrateurs.
app.use("/styles", requireAdmin, stylesCrudRouter);
app.use("/jeux", requireAdmin, jeuxCrudRouter);
app.use("/cartes", requireAdmin, cartesCrudRouter);

app.listen(3000, () => {
    console.log("Serveur démarré : http://localhost:3000");
});
