import fs from 'fs';
import path from 'path';
import { pipeline } from '@xenova/transformers';
import { GoogleGenAI } from '@google/genai';
import { fileURLToPath } from 'url';
import { getAllData } from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Global state
let extractor = null;
let documents = [];
let embeddingsCache = [];
let isInitialized = false;

// Simple L2 distance (squared distance) - equivalent to faiss.IndexFlatL2
function l2Distance(vecA, vecB) {
  let sum = 0;
  for (let i = 0; i < vecA.length; i++) {
    let diff = vecA[i] - vecB[i];
    sum += diff * diff;
  }
  return sum;
}

export async function initRagPipeline() {
  try {
    if (!extractor) {
      console.log("Loading embedding model (this may take a moment on first run)...");
      try {
        extractor = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');
      } catch (e) {
        console.error(`Error loading embedding model: ${e}`);
        console.warn("Warning: RAG Pipeline is unavailable. Server will continue to start for basic CRUD operations.");
        return;
      }
    }

    const data = await getAllData();
    let tempDocuments = [];
    
    for (const [category, entries] of Object.entries(data)) {
        if (!Array.isArray(entries)) continue;
        for (const entry of entries) {
            const dept_info = entry.department ? `[Dept: ${entry.department}]` : `[Dept: All]`;
            const year_info = entry.year ? `[Year: ${entry.year}]` : `[Year: All]`;
            
            let details = [];
            for (const [k, v] of Object.entries(entry)) {
                if (k !== 'department' && k !== 'year') {
                    let cleanV = typeof v === 'string' ? v.replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim() : v;
                    details.push(`${k}: ${cleanV}`);
                }
            }
            
            const chunk = `[Category: ${category}] ${dept_info} ${year_info} - ${details.join(' | ')}`;
            tempDocuments.push(chunk);
        }
    }

    if (tempDocuments.length === 0) {
        console.log("No valid elements found in the dataset.");
        documents = [];
        embeddingsCache = [];
        isInitialized = false;
        return;
    }

    console.log(`Generating embeddings for ${tempDocuments.length} context blocks...`);
    // 'pooling': 'mean' mimics SentenceTransformer default behavior
    const output = await extractor(tempDocuments, { pooling: 'mean', normalize: true });
    
    // Swap atomically
    documents = tempDocuments;
    embeddingsCache = output.tolist();
    isInitialized = true;
    console.log("Custom JS L2 Index initialized successfully. RAG system is ready!");

  } catch (error) {
    console.error("Initialization error:", error);
  }
}

export async function getRagResponse(query) {
    if (!isInitialized || documents.length === 0 || embeddingsCache.length === 0) {
        return "⚠️ System Warning: Knowledge base is empty or the RAG pipeline failed to initialize.";
    }

    if (!extractor) {
        return "⚠️ System Warning: Could not load the required AI embedding model. Please check logs.";
    }

    try {
        const queryOutput = await extractor([query], { pooling: 'mean', normalize: true });
        const queryVector = queryOutput.tolist()[0];
        
        // Brute force L2 Search
        const distances = [];
        for (let i = 0; i < embeddingsCache.length; i++) {
            distances.push({
                index: i,
                distance: l2Distance(queryVector, embeddingsCache[i])
            });
        }
        distances.sort((a, b) => a.distance - b.distance);

        const k = 4; // Look at top 4 chunks 
        let context = "";
        for (let i = 0; i < k; i++) {
            const resultObj = distances[i];
            if (resultObj) {
                // Unconditionally include top most relevant chunks
                context += documents[resultObj.index] + "\n\n";
            }
        }

        const prompt = `You are 'CampusAI', a friendly and helpful university AI assistant.
If the user is just greeting you or making general conversation (e.g. saying "hi", "how are you"), respond nicely and conversationally like ChatGPT.
However, if the user asks a specific question about the university, timetable, events, or documents, you MUST strictly use ONLY the information contained within the RETRIEVED CONTEXT below.
If a university-related question cannot be explicitly answered using the context, you MUST respond EXACTLY with: "I do not have specific information about that in my knowledge base. Please contact the administration." Do not hallucinate institutional facts.

RETRIEVED CONTEXT:
${context}

STUDENT QUESTION: ${query}`;

        const api_key = process.env.GEMINI_API_KEY;
        
        if (api_key && api_key !== "your_gemini_api_key_here") {
            try {
                const ai = new GoogleGenAI({ apiKey: api_key });
                const response = await ai.models.generateContent({
                    model: 'gemini-2.5-flash',
                    contents: prompt,
                });
                return response.text;
            } catch (e) {
                console.error("Error calling Gemini LLM:", e);
                return "Oops! I encountered an error with the configured Gemini API key.";
            }
        }
        
        // Free AI Fallback (OpenAI compatible API)
        try {
            console.log("Using free AI fallback for RAG response...");
            const response = await fetch('https://text.pollinations.ai/openai', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    messages: [
                        { role: 'system', content: 'You are a strict CampusAI agent responding ONLY based on the provided context.' },
                        { role: 'user', content: prompt }
                    ],
                    model: 'openai',
                    temperature: 0.1
                })
            });
            
            const data = await response.json();
            if (data.choices && data.choices.length > 0) {
                return data.choices[0].message.content;
            } else {
                throw new Error("Invalid response format from free AI");
            }
        } catch (err) {
            console.error("Free AI fallback error:", err);
            return "Oops! The AI server is currently overloaded or unreachable. Please try again later or add a Gemini API key.";
        }
    } catch (e) {
        console.error("Pipeline error:", e);
        return "Oops! I encountered a memory retrieval error. Please check the backend logs.";
    }
}
