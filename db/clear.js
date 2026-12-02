//Pour vider la base des donnee ne laisse le pas dans projet final
import Database from "better-sqlite3";

const db = new Database("database.db");

try {
    db.pragma("foreign_keys = OFF");

    const tables = db.prepare(`
        SELECT name
        FROM sqlite_master
        WHERE type = 'table'
        AND name NOT LIKE 'sqlite_%'
        AND name != 'Boosters'
    `).all();

    const clearTables = db.transaction(() => {
        for (const table of tables) {
            db.exec(`DELETE FROM "${table.name.replaceAll('"', '""')}"`);
        }
    });

    clearTables();

    db.pragma("foreign_keys = ON");

    console.log("Toutes les tables ont été vidées sauf Boosters.");
} catch (error) {
    console.error("Erreur :", error);
} finally {
    db.close();
}
