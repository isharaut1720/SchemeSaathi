# SchemeSaathi – AI-Powered Government Scheme Assistant 🇮🇳

SchemeSaathi is an AI-powered web application designed to help citizens discover and understand Indian government schemes through an interactive chatbot.

It simplifies access to information about government welfare programmes, scholarships and financial assistance by providing scheme details, eligibility information and official application links.

🌐 **Live Demo:** https://schemesaathi-isharaut-2026.vercel.app/

💻 **GitHub Repository:** https://github.com/isharaut1720/SchemeSaathi

## 🎯 Problem Statement

Many citizens are unaware of government schemes and scholarships available to them. Finding relevant information across multiple government portals can be time-consuming and confusing.

SchemeSaathi aims to make this information easier to discover through a centralised platform with AI-powered assistance.

## ✨ Key Features

- **AI Chatbot:** Ask questions about government schemes using natural language.
- **Multilingual Support:** Interact in English, Hindi and Bengali.
- **Scheme Directory:** Browse available government schemes.
- **Search and Filters:** Find schemes by name, category and government level.
- **Scheme Information:** View descriptions, eligibility details, benefits and official links.
- **Admin Dashboard:** Manage scheme information.
- **Scheme Management:** Add and delete schemes.
- **PDF Knowledge Base:** Upload PDF documents for scheme-related information.
- **Admin Authentication:** Secure administrator login.

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| React.js | Frontend development |
| Vite | Frontend build tool |
| Python | Backend development |
| Flask | REST API |
| Google Gemini API | AI chatbot |
| MySQL / TiDB Cloud | Database |
| HTML5 & CSS3 | UI development |
| JavaScript | Frontend functionality |
| Git & GitHub | Version control |
| Vercel | Frontend deployment |
| Render | Backend deployment |

## 🏗️ System Architecture

The application follows a frontend-backend architecture.

1. Users interact with the React frontend.
2. The frontend communicates with the Flask backend through REST APIs.
3. The backend retrieves scheme information from the MySQL-compatible database.
4. Google Gemini API generates AI-powered responses.
5. The backend returns the information to the frontend for display.

## 🌐 Deployment

- **Frontend:** Vercel
- **Backend:** Render
- **Database:** TiDB Cloud

## 🚀 Local Installation

### Prerequisites

- Python
- Node.js and npm
- Git
- Google Gemini API key

### 1. Clone the repository

```bash
git clone https://github.com/isharaut1720/SchemeSaathi.git
```

### 2. Navigate to the project

```bash
cd SchemeSaathi
```

### 3. Backend setup

```bash
cd backend
python -m venv venv
```

Activate the virtual environment.

Windows PowerShell:

```powershell
.\venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Configure the backend environment variables in a `.env` file.

### 4. Frontend setup

Open another terminal:

```bash
cd frontend
npm install
```

Configure the frontend API URL using the appropriate Vite environment variable.

### 5. Run the application

Start the Flask backend and React development server in separate terminals.

Backend:

```bash
python app.py
```

Frontend:

```bash
npm run dev
```

Open the local frontend URL displayed in the terminal.

## 🔮 Future Enhancements

- More comprehensive government scheme coverage.
- Improved personalised scheme recommendations.
- Enhanced eligibility checking.
- Additional Indian language support.
- Improved document-based AI retrieval.

## 👩‍💻 Developer

**Isha Raut**

B.Tech – Computer Science and Engineering

Individual AI Project

## 📄 License

This project is available for educational and learning purposes.
