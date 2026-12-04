# TeachMate AI — Teacher Lesson and Assessment Assistant

**TeachMate AI** is a full-stack educational SaaS web application built with **React + TypeScript + Tailwind CSS** and **Python FastAPI + SQLAlchemy + SQLite**, designed for mixed-ability classrooms. Teachers enter their topic and learning goals to prepare editable, classroom-ready lesson plans, worksheets, weighted assessments, 3-tier differentiated activities, and personalized student feedback—while retaining full control over every final output.

---

## Key Features

1. **Teacher Authentication & Private Workspaces**
   - JWT-based authentication with bcrypt password hashing (`POST /api/auth/signup`, `POST /api/auth/login`, `GET /api/auth/me`).
   - Every teacher accesses only their own private classes, students, materials, and feedback records.
2. **Educator Dashboard**
   - Real-time metrics from the database (Lesson Plans, Worksheets, Assessments, Students, Classes, Differentiated Packs, Feedback).
   - 7-day Weekly Activity Overview chart, Recent Saved Materials, Quick Actions, and Recent Activities timeline.
3. **AI Lesson Planner**
   - Generates structured lesson plans (title, objectives, introduction, teaching explanation, step-by-step activities, required materials, classroom activities, assessment questions, homework, expected outcomes).
   - Fully editable, regeneratable, saveable to DB, and exportable as formatted PDF.
4. **Worksheet Generator**
   - Supports Multiple Choice, Fill-in-the-Blanks, True/False, Short Answer, and Long Answer questions with answer keys and explanations.
   - Toggleable Teacher Answer Key, inline editing, DB persistence, and PDF export.
5. **Assessment & Quiz Generator**
   - Configure custom question types, counts, and marks per question with live total marks calculation, grading rubrics, and printable PDF exam papers.
6. **3-Tier Differentiated Learning Studio**
   - Generates **Beginner**, **Intermediate**, and **Advanced** tracks for the same topic simultaneously.
   - Side-by-side comparison or focused tab editing, DB saving, and full or per-tier PDF export.
7. **Student & Classroom Management**
   - Create/manage classes, add/edit/delete students, track learning levels, performance scores, attendance, and launch personalized feedback directly.
8. **AI Personalized Feedback Generator**
   - Generates constructive, encouraging, actionable feedback tailored to student strengths and growth areas, editable before saving and exportable to PDF.
9. **Saved Materials Library**
   - Unified searchable and filterable library (by type, subject, or keyword) with direct Edit, PDF Download, and Delete actions.
10. **Transparent Gemini AI + Demo Fallback Mode**
    - Integrates Google Gemini API via the backend (`GEMINI_API_KEY` stored only in backend `.env`).
    - When `GEMINI_API_KEY` is not set or the API is unavailable, falls back gracefully to Demo Mode with clearly labeled sample content—never pretending demo content is live AI.

---

## Project Structure

```text
teachmate-ai/
├── backend/
│   ├── app/
│   │   ├── core/          # Settings & JWT/bcrypt security utilities
│   │   ├── database/      # SQLAlchemy engine/session & DB initializer/seeder
│   │   ├── models/        # ORM models (Users, Teachers, Classes, Students, etc.)
│   │   ├── routers/       # FastAPI REST endpoints
│   │   ├── schemas/       # Pydantic v2 validation schemas
│   │   ├── services/      # Gemini AI integration + Demo fallback + Activity logging
│   │   └── main.py        # FastAPI application entrypoint
│   ├── tests/             # Pytest API integration tests
│   ├── .env.example
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/    # Reusable UI components (modals, badges, empty states)
│   │   ├── context/       # AuthContext & ToastContext
│   │   ├── layouts/       # Responsive DashboardLayout with sidebar & drawer
│   │   ├── pages/         # Landing, Login, Signup, Dashboard & all 7 modules + 404
│   │   ├── services/      # Axios API client & auth interceptors
│   │   ├── types/         # TypeScript domain interfaces
│   │   └── utils/         # Multi-page jsPDF document exporters
│   ├── .env.example
│   ├── package.json
│   └── vite.config.ts
└── README.md
```

---

## Sample Teacher Login Credentials

On first startup, the backend initializes the SQLite database (`teachmate.db`) and seeds a realistic demonstration educator account:

- **Email:** `demo.teacher@teachmate.ai`
- **Password:** `Teacher123!`

You can also click **"Auto-fill"** on the Login page or create a brand-new teacher account via `/signup`.

---

## Installation & Running Locally

Run the **backend** and **frontend** in two separate terminals.

### 1. Backend Setup & Run (FastAPI)

```powershell
cd teachmate-ai/backend

# Create & activate virtual environment (if not already created)
python -m venv .venv
.venv\Scripts\Activate.ps1

# Install dependencies
pip install -r requirements.txt

# Configure environment variables
Copy-Item .env.example .env
# Optional: Open .env and add your GEMINI_API_KEY="" to enable Live Gemini AI

# Start FastAPI server (auto-creates & seeds teachmate.db on startup)
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

- **Backend API:** http://127.0.0.1:8000
- **Interactive Swagger Docs:** http://127.0.0.1:8000/docs
- **ReDoc Docs:** http://127.0.0.1:8000/redoc

### 2. Frontend Setup & Run (React + Vite)

```powershell
cd teachmate-ai/frontend

# Install Node packages
npm install

# Configure environment variables
Copy-Item .env.example .env

# Start Vite development server
npm run dev
```

- **Frontend App:** http://localhost:5173

---

## Running Backend Tests

```powershell
cd teachmate-ai/backend
.venv\Scripts\python.exe -m pytest tests/test_api.py -v
```

---

## Migrating to PostgreSQL (Future Production Use)

The SQLAlchemy models and session layer are database-agnostic. To switch from SQLite to PostgreSQL:
1. Install `psycopg2-binary` in your backend environment.
2. Update `DATABASE_URL` in `backend/.env` to:
   `DATABASE_URL="postgresql+psycopg2://user:password@localhost:5432/teachmate_db"`
3. Restart the FastAPI server; tables will initialize cleanly on the target PostgreSQL database.
