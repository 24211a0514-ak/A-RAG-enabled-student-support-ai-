import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { initDb, addEntry } from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const KNOWLEDGE_BASE_PATH = path.join(__dirname, 'data', 'knowledge.json');

async function migrate() {
    try {
        console.log("Starting migration from JSON to SQLite...");
        if (!fs.existsSync(KNOWLEDGE_BASE_PATH)) {
            console.log("No knowledge.json found. Nothing to migrate.");
            return;
        }

        const dataRaw = fs.readFileSync(KNOWLEDGE_BASE_PATH, 'utf-8');
        const data = JSON.parse(dataRaw);
        
        await initDb();
        
        for (const [category, entries] of Object.entries(data)) {
            if (!Array.isArray(entries)) continue;
            
            for (const entry of entries) {
                await addEntry(category, entry);
            }
        }
        console.log("Migration completed successfully!");
    } catch (e) {
        console.error("Migration failed:", e);
    }
}

migrate();
