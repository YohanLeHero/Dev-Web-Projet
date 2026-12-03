
import express from "express";
import { eq } from "drizzle-orm";

import { db } from "../db/db.js";
import { Cartes } from "../db/schema.js";

const router = express.Router();


function getImageType(image) {

    // PNG
    if (image.subarray(0, 8).equals(
        Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
    )) {
        return "image/png";
    }

    // JPEG
    if (image.subarray(0, 3).equals(
        Buffer.from([255, 216, 255])
    )) {
        return "image/jpeg";
    }

    // GIF
    if (
        image.subarray(0, 6).toString() === "GIF89a" ||
        image.subarray(0, 6).toString() === "GIF87a"
    ) {
        return "image/gif";
    }

    // Les images SVG générées par le seed restent affichables.
    if (/^\s*(?:<\?xml[^>]*>\s*)?<svg[\s>]/i.test(image.toString("utf8", 0, 512))) {
        return "image/svg+xml";
    }

    return null;
}


router.get("/:id/image", (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).send("Identifiant invalide");
        }

        const carte = db
            .select({ Image: Cartes.Image })
            .from(Cartes)
            .where(eq(Cartes.Id_Carte, id))
            .get();

        if (!carte || !carte.Image) {
            return res.status(404).send("Image introuvable");
        }

        const image = carte.Image;
        const mimeType = getImageType(image);

        if (!mimeType) {
            return res.status(415).send(
                "Format d'image non supporté. Utilisez PNG, JPEG ou GIF."
            );
        }

        res.setHeader("Content-Type", mimeType);
        res.setHeader("Content-Disposition", "inline");
        res.setHeader("X-Content-Type-Options", "nosniff");
        if (mimeType === "image/svg+xml") {
            res.setHeader("Content-Security-Policy", "sandbox; default-src 'none'; style-src 'unsafe-inline'");
        }

        res.send(image);

    } catch (error) {
        console.error(error);

        res.status(500).send(
            "Erreur lors de la récupération de l'image"
        );
    }
});

export default router;
