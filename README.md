# SchemeSaathi — AI-Powered Government Scheme Assistant

An educational full-stack prototype that helps users explore public scheme information through a React interface and a Flask API connected to Google Gemini.

## Features

- Search a starter directory of government programmes.
- Ask questions through a Gemini-powered assistant.
- Upload selectable-text PDF documents; extracted text is searchable by a lightweight local retrieval function.
- Basic profile-to-scheme discovery (not official eligibility determination).
- English, Hindi and Bengali response-language selection.
- SQLite works by default; optional MySQL configuration is included.
- Admin upload endpoint for local development.

## Important limitations

This is an independent student prototype, not a government website and not an official eligibility checker. Starter scheme entries are deliberately broad and must be checked against current official scheme guidelines. Do not rely on it for deadlines, benefit amounts or legal eligibility without verifying the official source. The simple retrieval implementation is a starter RAG-style pipeline, not a production vector-embedding implementation. Scanned PDFs need OCR. Add authentication, authorization, rate limiting, validation, audit logging and secure hosting before any public deployment.

## Requirements

- Python 3.10+
- Node.js 18+
- A Gemini API key from https://aistudio.google.com/
- Optional: MySQL Server

## 1. Backend setup (Windows PowerShell)

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
```

Open `backend/.env` and paste your Gemini API key after `GEMINI_API_KEY=`. Keep the key private.

Run the backend:

```powershell
python app.py
```

Backend URL: http://127.0.0.1:5000  
Health check: http://127.0.0.1:5000/api/health

### macOS/Linux activation

```bash
source venv/bin/activate
```

## 2. Frontend setup

Open a second terminal from the project root:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL shown by Vite, usually http://localhost:5173.

## 3. MySQL (optional)

SQLite is the default so the project can run immediately without installing a database server.

To use MySQL:
1. Start MySQL Server.
2. Run `backend/schema_mysql.sql` in MySQL Workbench or the MySQL command line.
3. In `backend/.env`, set `DB_TYPE=mysql`.
4. Fill in `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_USER`, `MYSQL_PASSWORD`, and `MYSQL_DATABASE`.
5. Restart Flask.

## 4. Add knowledge-base PDFs

Open Admin tools in the web app and upload a public, official, selectable-text PDF. Or use the API endpoint `POST /api/upload` with multipart field `file`.

Uploaded content is stored locally in the database. The prototype ranks paragraphs by shared query words. Improve this with a vector database and embedding model as a later enhancement.

## 5. Useful API endpoints

- `GET /api/health`
- `GET /api/schemes?q=education`
- `POST /api/chat` with `{"question":"...","language":"English"}`
- `POST /api/eligibility` with `{"state":"West Bengal","education":"undergraduate","interest":"education"}`
- `POST /api/upload` with a PDF multipart upload
- `POST /api/schemes` with a scheme JSON record

## 6. Before submission

- Verify every scheme against the official source.
- Add last-verified dates and document version tracking.
- Add admin authentication before deployment.
- Test unknown questions and unsupported claims.
- Never collect Aadhaar, bank credentials or other sensitive information for this prototype.
- Document limitations honestly in the report.
