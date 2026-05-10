import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.join(__dirname, 'data', 'campusai.sqlite');

let dbPromise = null;

export async function initDb() {
    if (!dbPromise) {
        dbPromise = open({
            filename: dbPath,
            driver: sqlite3.Database
        }).then(async (db) => {
            // Create a general entries table mapping category -> JSON data
            await db.exec(`
                CREATE TABLE IF NOT EXISTS entries (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    category TEXT NOT NULL,
                    data TEXT NOT NULL,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
                );
            `);
            console.log("SQLite database initialized successfully.");
            return db;
        });
    }
    return dbPromise;
}

export async function addEntry(category, entryData) {
    const db = await initDb();
    const result = await db.run(
        'INSERT INTO entries (category, data) VALUES (?, ?)',
        [category, JSON.stringify(entryData)]
    );
    return result.lastID;
}

export async function getEntriesByCategory(category) {
    const db = await initDb();
    const rows = await db.all('SELECT * FROM entries WHERE category = ?', [category]);
    return rows.map(row => JSON.parse(row.data));
}

export async function getAllData() {
    const db = await initDb();
    const rows = await db.all('SELECT * FROM entries');
    const dataObj = {};
    for (const row of rows) {
        if (!dataObj[row.category]) {
            dataObj[row.category] = [];
        }
        dataObj[row.category].push(JSON.parse(row.data));
    }
    return dataObj;
}

export async function deleteEntry(category, identifier) {
    const db = await initDb();
    const rows = await db.all('SELECT id, data FROM entries WHERE category = ?', [category]);
    
    for (const row of rows) {
        const item = JSON.parse(row.data);
        if (item.fileName === identifier || item.title === identifier) {
            await db.run('DELETE FROM entries WHERE id = ?', [row.id]);
            return { deleted: true, item: item };
        }
    }
    return { deleted: false, item: null };
}
