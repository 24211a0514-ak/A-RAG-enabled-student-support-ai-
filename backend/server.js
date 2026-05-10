import fs from 'fs';
import path from 'path';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import multer from 'multer';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const pdfParseModule = require('pdf-parse');
const PDFParse = pdfParseModule.PDFParse || pdfParseModule;
import { initRagPipeline, getRagResponse } from './rag_pipeline.js';
import { addEntry, getAllData, getEntriesByCategory, deleteEntry, initDb } from './db.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 8000;
const FRONTEND_DIR = path.resolve(__dirname, '..', 'frontend');
const KNOWLEDGE_BASE_PATH = path.join(__dirname, 'data', 'knowledge.json');

// Ensure uploads dir exists
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}
const upload = multer({ dest: uploadsDir });

app.use(cors());
app.use(express.json());

// Initialize Database and RAG on startup
initDb().then(() => {
    initRagPipeline();
}).catch(console.error);

app.post('/query', async (req, res) => {
    const { question, department, year } = req.body;
    
    if (!question) {
        return res.json({ answer: "Please ask a valid question." });
    }
    
    const user_query = `[User is a ${year} year student from ${department} department] ${question}`;
    const answer = await getRagResponse(user_query);
    
    res.json({ answer });
});

app.post('/add-data', async (req, res) => {
    try {
        const entry = req.body;
        let category_key = (entry.category || "general").toLowerCase();
        
        if (category_key === "remainders") {
            category_key = "reminders";
        }

        const entry_to_save = { ...entry };
        delete entry_to_save.category;
        
        await addEntry(category_key, entry_to_save);
        
        // Dynamically update index
        initRagPipeline().catch(console.error);
        
        res.json({ status: "success", message: "Data added successfully" });
    } catch (e) {
        res.json({ status: "error", message: e.message });
    }
});

app.get('/get-data', async (req, res) => {
    try {
        const data = await getAllData();
        res.json(data);
    } catch (e) {
        res.json({ status: "error", message: e.message });
    }
});

app.get('/api/admin/stats', (req, res) => {
    res.json({
        totalUsers: 2451,
        queriesToday: 842,
        documents: 156,
        systemStatus: "Online"
    });
});

// New document upload endpoint
app.post('/api/upload', upload.array('documents'), async (req, res) => {
    try {
        const files = req.files;
        if (!files || files.length === 0) {
            return res.status(400).json({ status: "error", message: "No files uploaded." });
        }

        let descriptions = req.body.descriptions;
        if (descriptions && !Array.isArray(descriptions)) {
            descriptions = [descriptions];
        } else if (!descriptions) {
            descriptions = [];
        }

        for (let i = 0; i < files.length; i++) {
            const file = files[i];
            const fallbackDesc = descriptions[i] || "";
            let extractedText = "";
            const fileBuffer = fs.readFileSync(file.path);
            
            if (file.originalname.toLowerCase().endsWith(".pdf")) {
                let parser;
                try {
                    parser = new PDFParse({ data: fileBuffer });
                    const parsedData = await parser.getText();
                    extractedText = parsedData.text;
                } catch (pe) {
                    if (typeof pdfParseModule === 'function') {
                        // Fallback in case they downgrade to 1.1.1
                        const parsedData = await pdfParseModule(fileBuffer);
                        extractedText = parsedData.text;
                    }
                } finally {
                    if (parser && typeof parser.destroy === 'function') await parser.destroy();
                }
            } else if (file.originalname.toLowerCase().endsWith(".txt")) {
                extractedText = fileBuffer.toString('utf-8');
            } else {
                extractedText = "General document file: " + file.originalname + ". (Please download to view the full content)";
            }
            
            const ext = path.extname(file.originalname);
            const savedFilename = path.basename(file.path) + ext;
            const targetPath = file.path + ext;
            fs.renameSync(file.path, targetPath);

            let cleanText = extractedText.replace(/[\r\n]+/g, ' ').replace(/\s{2,}/g, ' ').trim();
            
            if (fallbackDesc.trim()) {
                cleanText = `[Admin Document Summary: ${fallbackDesc.trim()}] ` + cleanText;
            }
            
            const newDoc = {
                title: file.originalname,
                description: cleanText.substring(0, 1500) + (cleanText.length > 1500 ? "..." : ""),
                uploadedAt: new Date().toISOString(),
                fileName: file.originalname,
                fileUrl: 'http://127.0.0.1:8000/uploads/' + savedFilename
            };
            
            await addEntry("documents", newDoc);
            // File is intentionally preserved for downloading
        }

        // Re-initialize FAISS context
        initRagPipeline().catch(console.error);

        res.json({ status: "success", message: "Files successfully parsed and added to Knowledge Base." });
    } catch (e) {
        console.error("Upload Error:", e);
        res.status(500).json({ status: "error", message: e.message });
    }
});

app.get('/api/admin/documents', async (req, res) => {
    try {
        const docs = await getEntriesByCategory("documents");
        
        let responseData = [
            { name: "Fee_Structure_2024.pdf", category: "Finance", date: "Oct 12, 2024", status: "Indexed" },
            { name: "CS_Syllabus_V3.pdf", category: "Academics", date: "Oct 10, 2024", status: "Indexed" },
            { name: "Exam_Guidelines_Midterm.docx", category: "Examinations", date: "Oct 15, 2024", status: "Processing" }
        ];
        
        const uploadedDocs = docs.map(d => {
            const dateStr = d.uploadedAt ? new Date(d.uploadedAt).toLocaleDateString() : 'N/A';
            return {
                name: d.fileName || d.title,
                category: "Local Upload",
                date: dateStr,
                status: "Indexed",
                fileUrl: d.fileUrl
            };
        });
        
        responseData = responseData.concat(uploadedDocs);
        res.json(responseData);
    } catch (e) {
        res.json([
            { name: "Fee_Structure_2024.pdf", category: "Finance", date: "Oct 12, 2024", status: "Indexed" },
            { name: "CS_Syllabus_V3.pdf", category: "Academics", date: "Oct 10, 2024", status: "Indexed" },
            { name: "Exam_Guidelines_Midterm.docx", category: "Examinations", date: "Oct 15, 2024", status: "Processing" }
        ]);
    }
});

app.get('/api/student/events', (req, res) => {
    res.json({
        hackathons: [
            {
                title: "Winter CodeFest 2024",
                status: "Registration Open", statusClass: "status-open",
                schedule: "Dec 15 - Dec 17, 2024",
                timing: "48 Hours Continuous",
                icon: "fa-solid fa-laptop-code"
            },
            {
                title: "AI InnovateThon",
                status: "Coming Soon", statusClass: "status-upcoming",
                schedule: "Jan 10 - Jan 12, 2025",
                timing: "9:00 AM - 9:00 PM (Daily)",
                icon: "fa-solid fa-microchip"
            }
        ],
        events: [
            {
                title: "Cultural Fest: Resonance",
                date: "Nov 20, 2024",
                timing: "5:00 PM - 10:00 PM",
                venue: "Main Auditorium",
                icon: "fa-solid fa-music"
            },
            {
                title: "Inter-Department Sports Meet",
                date: "Nov 25 - Nov 28, 2024",
                timing: "7:00 AM - 4:00 PM",
                venue: "University Stadium",
                icon: "fa-solid fa-trophy"
            }
        ],
        clubs: [
            {
                title: "Robotics Club", badge: "Technical",
                desc: "Learn, build, and compete with autonomous robots.",
                members: "120+", president: "Sarah Jenkins", icon: "fa-solid fa-rocket"
            },
            {
                title: "Photography Club", badge: "Creative",
                desc: "Capture campus moments and participate in workshops.",
                members: "85+", president: "Mark O'Brien", icon: "fa-solid fa-camera"
            }
        ]
    });
});

app.delete('/api/admin/data', async (req, res) => {
    try {
        const { category, identifier } = req.body;
        if (!category || !identifier) {
            return res.status(400).json({ status: "error", message: "Category and identifier required" });
        }

        const result = await deleteEntry(category, identifier);
        
        if (!result.deleted) {
            return res.status(404).json({ status: "error", message: "Item not found" });
        }
        
        const itemToDelete = result.item;
        
        if (itemToDelete && itemToDelete.fileName) {
            // Delete physical file from uploads folder
            let filePath = path.join(uploadsDir, itemToDelete.fileName);
            // Handle if fileUrl basename is different 
            if (itemToDelete.fileUrl) {
               const urlParts = itemToDelete.fileUrl.split('/');
               const lastPart = urlParts[urlParts.length - 1];
               filePath = path.join(uploadsDir, lastPart);
            }
            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
            }
        }

        // Re-initialize FAISS context
        initRagPipeline().catch(console.error);

        res.json({ status: "success", message: "Item deleted successfully" });
    } catch (e) {
        console.error("Delete Error:", e);
        res.status(500).json({ status: "error", message: e.message });
    }
});

app.use('/uploads', express.static(uploadsDir));
app.use('/static', express.static(FRONTEND_DIR));

app.get('/', (req, res) => {
    const indexPath = path.join(FRONTEND_DIR, 'index.html');
    if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
    } else {
        res.json({ error: "Frontend index.html not found! Ensure it is located in the frontend/ folder." });
    }
});

app.get('*', (req, res) => {
    const filePath = path.join(FRONTEND_DIR, req.path);
    if (fs.existsSync(filePath)) {
        res.sendFile(filePath);
    } else {
        const indexPath = path.join(FRONTEND_DIR, 'index.html');
        if (fs.existsSync(indexPath)) {
            res.sendFile(indexPath);
        } else {
            res.status(404).json({ error: "Path not found" });
        }
    }
});

app.listen(PORT, () => {
    console.log(`Starting Express server on http://127.0.0.1:${PORT}`);
});
