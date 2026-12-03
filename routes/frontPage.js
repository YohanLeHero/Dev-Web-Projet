//Route to the front page of the website
import express from "express";
import { eq, isNotNull } from "drizzle-orm";
import { db } from "../db/db.js";
import { Boosters, Cartes } from "../db/schema.js";

const router = express.Router();

function getImageType(image) {
    const header = image.subarray(0, 512).toString("utf8").trimStart();

    if (/<svg[\s>]/i.test(header)) return "image/svg+xml";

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

    if (
        image.subarray(0, 4).toString() === "RIFF" &&
        image.subarray(8, 12).toString() === "WEBP"
    ) return "image/webp";

    return null;
}

function toImageDataUrl(image) {
    const imageType = getImageType(image);
    return imageType ? `data:${imageType};base64,${image.toString("base64")}` : null;
}

router.get('/', (req, res) => {
    const boostersMisEnAvant = db.select({
        Id_Booster: Boosters.Id_Booster,
        Nom: Boosters.Nom,
        Nmbr_cartes: Boosters.Nmbr_cartes,
        Image: Boosters.Image
    })
        .from(Boosters)
        .where(eq(Boosters.MiseEnAvant, true))
        .all()
        .map((booster) => ({
            ...booster,
            Image: booster.Image ? toImageDataUrl(booster.Image) : null
        }));

    const boosterImages = db.select({ Image: Boosters.Image })
        .from(Boosters)
        .where(isNotNull(Boosters.Image))
        .all();
    const seededCard = db.select({ Image: Cartes.Image })
        .from(Cartes)
        .where(eq(Cartes.Nom_Personage, "Link"))
        .get();
    const cardImages = db.select({ Image: Cartes.Image })
        .from(Cartes)
        .where(isNotNull(Cartes.Image))
        .all();

    const boosterImage = boosterImages
        .map(({ Image }) => toImageDataUrl(Image))
        .find(Boolean) ?? null;
    const cardImage = (seededCard?.Image
        ? toImageDataUrl(seededCard.Image)
        : null) ?? cardImages
            .map(({ Image }) => toImageDataUrl(Image))
            .find(Boolean) ?? null;

    res.render('frontPage', {
        titre: "TCG Collection",
        boostersMisEnAvant,
        boosterImage,
        cardImage
    });
});

export default router;