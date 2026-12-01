
import hbs from "hbs";

hbs.registerHelper("eq", (a, b) => a === b);
hbs.registerHelper("gt", (a, b) => Number(a) > Number(b));

import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";

import cardsRouter from "./routes/cards.js";
// import pagesRouter from "./routes/pages.js";
import boostersRouter from "./routes/boosters.js";
import collectionRouter from "./routes/collection.js";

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
// app.use("/", pagesRouter);

app.listen(3000, () => {
    console.log("Serveur démarré : http://localhost:3000");
});
