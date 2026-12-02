
import { eq, and } from "drizzle-orm";

import { db } from "./db.js";

import {
    StylesDeJeu,
    Jeux,
    Cartes,
    Utilisateurs,
    Boosters,
    Contient
} from "./schema.js";

// Временные SVG-изображения для тестирования
function createImage(title, color) {
    const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="400" height="560">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${color}"/>
          <stop offset="100%" stop-color="#17152d"/>
        </linearGradient>
      </defs>
      <rect width="400" height="560" rx="25" fill="url(#bg)"/>
      <rect x="14" y="14" width="372" height="532" rx="18"
            fill="none" stroke="#ffffff" stroke-width="5"/>
      <circle cx="200" cy="210" r="95" fill="#ffffff" opacity=".12"/>
      <text x="200" y="225" text-anchor="middle"
            font-size="55" fill="white">✦</text>
      <text x="200" y="390" text-anchor="middle"
            font-family="Arial" font-size="25"
            font-weight="bold" fill="white">${title}</text>
      <text x="200" y="440" text-anchor="middle"
            font-family="Arial" font-size="16"
            fill="#dddddd">COLLECTION</text>
    </svg>`;

    return Buffer.from(svg, "utf8");
}

function getOrCreate(table, column, value, values, idColumn) {
    const existing = db.select()
        .from(table)
        .where(eq(column, value))
        .get();

    if (existing) return existing[idColumn];

    db.insert(table).values(values).run();

    const created = db.select()
        .from(table)
        .where(eq(column, value))
        .get();

    return created[idColumn];
}

function addRelation(cardId, boosterId) {
    const existing = db.select()
        .from(Contient)
        .where(and(
            eq(Contient.Id_Carte, cardId),
            eq(Contient.Id_Booster, boosterId)
        ))
        .get();

    if (!existing) {
        db.insert(Contient).values({
            Id_Carte: cardId,
            Id_Booster: boosterId
        }).run();
    }
}

function seed() {
    console.log("Création des données de test...");

    // 1. Жанры
    const fantasy = getOrCreate(
        StylesDeJeu,
        StylesDeJeu.Nom,
        "Fantasy",
        {
            Nom: "Fantasy",
            Description: "Univers fantastiques et magie"
        },
        "Id_Style"
    );

    const aventure = getOrCreate(
        StylesDeJeu,
        StylesDeJeu.Nom,
        "Aventure",
        {
            Nom: "Aventure",
            Description: "Exploration et aventures"
        },
        "Id_Style"
    );

    const scienceFiction = getOrCreate(
        StylesDeJeu,
        StylesDeJeu.Nom,
        "Science-fiction",
        {
            Nom: "Science-fiction",
            Description: "Univers futuristes"
        },
        "Id_Style"
    );

    // 2. Игры
    const gamesData = [
        {
            Nom: "The Legend of Zelda",
            Studio: "Nintendo",
            Id_Style: fantasy,
            color: "#b58b37"
        },
        {
            Nom: "Final Fantasy",
            Studio: "Square Enix",
            Id_Style: fantasy,
            color: "#6254ad"
        },
        {
            Nom: "Minecraft",
            Studio: "Mojang",
            Id_Style: aventure,
            color: "#4b8b45"
        },
        {
            Nom: "Cyberpunk 2077",
            Studio: "CD Projekt Red",
            Id_Style: scienceFiction,
            color: "#e5bd32"
        }
    ];

    const gameIds = {};

    for (const game of gamesData) {
        gameIds[game.Nom] = getOrCreate(
            Jeux,
            Jeux.Nom,
            game.Nom,
            {
                Nom: game.Nom,
                Studio: game.Studio,
                Description: `Jeu de test : ${game.Nom}`,
                Date_Sortie: null,
                Id_Style: game.Id_Style,
                MiseEnAvant: false,
                Image: createImage(game.Nom, game.color)
            },
            "Id_Jeu"
        );
    }

    // 3. Пользователь для тестирования
    getOrCreate(
        Utilisateurs,
        Utilisateurs.Pseudo,
        "demo",
        {
            Pseudo: "demo",
            Mdp: "demo123",
            IsAdmin: false
        },
        "Id_Utilisateur"
    );

    // 4. Карты
    const cardsData = [
        {
            name: "Link",
            game: "The Legend of Zelda",
            rarity: "Légendaire",
            color: "#b58b37"
        },
        {
            name: "Zelda",
            game: "The Legend of Zelda",
            rarity: "Épique",
            color: "#b58b37"
        },
        {
            name: "Ganondorf",
            game: "The Legend of Zelda",
            rarity: "Rare",
            color: "#8e3030"
        },
        {
            name: "Epona",
            game: "The Legend of Zelda",
            rarity: "Commun",
            color: "#79533b"
        },
        {
            name: "Cloud",
            game: "Final Fantasy",
            rarity: "Légendaire",
            color: "#6254ad"
        },
        {
            name: "Tifa",
            game: "Final Fantasy",
            rarity: "Épique",
            color: "#a84d63"
        },
        {
            name: "Sephiroth",
            game: "Final Fantasy",
            rarity: "Légendaire",
            color: "#aeb7ca"
        },
        {
            name: "Chocobo",
            game: "Final Fantasy",
            rarity: "Commun",
            color: "#c89a36"
        },
        {
            name: "Steve",
            game: "Minecraft",
            rarity: "Commun",
            color: "#4b8b45"
        },
        {
            name: "Ender Dragon",
            game: "Minecraft",
            rarity: "Légendaire",
            color: "#543c80"
        },
        {
            name: "V",
            game: "Cyberpunk 2077",
            rarity: "Épique",
            color: "#e5bd32"
        },
        {
            name: "Johnny Silverhand",
            game: "Cyberpunk 2077",
            rarity: "Rare",
            color: "#4b83a8"
        }
    ];

    const cardIds = {};

    for (const card of cardsData) {
        const gameId = gameIds[card.game];

        cardIds[card.name] = getOrCreate(
            Cartes,
            Cartes.Nom_Personage,
            card.name,
            {
                Nom_Personage: card.name,
                Jeu: card.game,
                Description: `Carte de ${card.name}`,
                Rarete: card.rarity,
                Image: createImage(card.name, card.color),
                MiseEnAvant: false,
                Id_Jeu: gameId
            },
            "Id_Carte"
        );
    }

    // 5. Бустеры
    const boostersData = [
        {
            name: "Booster Fantasy",
            cards: ["Link", "Zelda", "Ganondorf", "Epona", "Cloud", "Tifa", "Sephiroth", "Chocobo"],
            color: "#7655df"
        },
        {
            name: "Booster Aventure",
            cards: ["Steve", "Ender Dragon", "Link", "Epona", "Zelda"],
            color: "#398d59"
        },
        {
            name: "Booster Futuriste",
            cards: ["V", "Johnny Silverhand"],
            color: "#d4a72c"
        }
    ];

    for (const booster of boostersData) {
        const boosterId = getOrCreate(
            Boosters,
            Boosters.Nom,
            booster.name,
            {
                Nom: booster.name,
                Nmbr_cartes: 3,
                MiseEnAvant: true,
                Image: createImage(booster.name, booster.color)
            },
            "Id_Booster"
        );

        for (const cardName of booster.cards) {
            addRelation(cardIds[cardName], boosterId);
        }
    }

    console.log("Données de test ajoutées avec succès !");
    console.log("Utilisateur : demo");
    console.log("Mot de passe temporaire : demo123");
}

try {
    seed();
} catch (error) {
    console.error("Erreur pendant le seed :", error);
    process.exitCode = 1;
}
