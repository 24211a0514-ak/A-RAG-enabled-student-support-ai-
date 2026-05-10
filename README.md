# Full-Stack RAG Student Support System

A complete full-stack web application designed for a higher education institutional Student Support System. It features a modern frontend with specialized Student and Admin dashboards, seamlessly integrated with a robust **Python FastAPI** backend powered by a true **Retrieval-Augmented Generation (RAG)** pipeline using **FAISS**, `sentence-transformers`, and a generative LLM (Google Gemini).

## Core Features
1. **RAG-Powered Chatbot**: Embeds student queries and retrieves contextually relevant snippets from a local FAISS vector database to augment LLM answers. Avoids hallucination on college-specific policies!
2. **Dynamic Dashboards**: Dedicated views for Students (Events, Hackathons, Clubs, AI Hub) and Admins (System Statistics, Documents tracking).
3. **Glassmorphism UI**: High-end, stunning aesthetics utilizing vanilla CSS for maximal performance without framework overhead.

---

## Project Structure
```
AI-STUDENT-SUPPORT/
│
├── backend/
│   ├── data/
│   │   └── sample_knowledge.txt    # Your document knowledge base
│   ├── .env                        # Environment variables (Gemini API Key)
│   ├── main.py                     # FastAPI REST server & routing
│   ├── rag_pipeline.py             # FAISS, embedding, and LLM Logic
│   └── requirements.txt            # Python dependencies
│
└── frontend/
    ├── index.html                  # Main Application UI
    ├── login.html                  # Login UI Route (Optional)
    ├── script.js                   # Application logic and API integration
    └── styles.css                  # Beautiful customized styles
```

---

## Instructions to Run Locally

### 1. Prerequisites
- **Python 3.9+** installed on your system.
- **Node.js** (Optional, if you wish to use live-server for front-end only dev)

### 2. Configure the Backend
Navigate to the `backend` folder and install the necessary dependencies:

```bash
cd backend
pip install -r requirements.txt
```

> **Note**: The first time you run the backend, it will download the embedding model (`all-MiniLM-L6-v2`) which might take a minute depending on your internet connection.

### 3. Add API Key
Open `backend/.env` and replace `your_gemini_api_key_here` with your actual Google Gemini API Key.
```env
GEMINI_API_KEY=AIzaSyxxxxxxxxxxxxxxxxx
```
> If you do not provide a valid API key, the chatbot will default to a fallback error message but the UI will still load.

### 4. Start the Application
Start the FastAPI server. The backend is configured to statically serve the frontend assets so everything runs on one port!

```bash
cd backend
uvicorn main:app --reload
```
You will see terminal output indicating that the FAISS index generated successfully and the server is running on `http://127.0.0.1:8000`.

### 5. Access the Web App
Open your browser and navigate to:
**[http://localhost:8000](http://localhost:8000)**

You can log in either as an `admin` or a `student` (no database password check currently required; just type any dummy credentials) and verify the RAG implementation in the AI Support Hub!

---

_Powered by Agentic Advanced Iterative Generation. Wow your users with aesthetics and reliability._
