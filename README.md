# TeachMate AI — Teacher Lesson and Assessment Assistant

**TeachMate AI** is a full-stack educational SaaS web application built with **React + TypeScript + Tailwind CSS** and **Python FastAPI + SQLAlchemy + SQLite**, designed for mixed-ability classrooms. Teachers enter their topic and learning goals to prepare editable, classroom-ready lesson plans, worksheets, weighted assessments, 3-tier differentiated activities, and personalized student feedback—while retaining full control over every final output.

---

## Key Features

1. **Teacher Authentication & Private Workspaces**
   - JWT-based authentication with bcrypt password hashing.
   - Every teacher accesses only their own private classes, students, materials, and feedback records.

2. **Educator Dashboard**
   - Real-time metrics from the database.
   - Weekly Activity Overview, Recent Saved Materials, Quick Actions, and Recent Activities timeline.

3. **AI Lesson Planner**
   - Generates structured lesson plans with objectives, introduction, teaching explanation, activities, materials, assessment questions, homework, and expected outcomes.
   - Editable, regeneratable, saveable, and exportable as PDF.

4. **Worksheet Generator**
   - Supports Multiple Choice, Fill-in-the-Blanks, True/False, Short Answer, and Long Answer questions.
   - Includes answer keys, explanations, editing, saving, and PDF export.

5. **Assessment & Quiz Generator**
   - Configure question types, counts, and marks per question.
   - Includes live total marks calculation, grading rubrics, and printable PDF exam papers.

6. **3-Tier Differentiated Learning Studio**
   - Generates Beginner, Intermediate, and Advanced learning tracks for the same topic.
   - Supports editing, database saving, and PDF export.

7. **Student & Classroom Management**
   - Create and manage classes.
   - Add, edit, and delete students.
   - Track learning levels, performance scores, and attendance.

8. **AI Personalized Feedback Generator**
   - Generates constructive and actionable feedback based on student strengths and growth areas.
   - Feedback can be edited, saved, and exported as PDF.

9. **Saved Materials Library**
   - Search and filter saved materials by type, subject, or keyword.
   - Edit, download as PDF, and delete saved materials.

10. **Gemini AI + Demo Fallback Mode**
    - Integrates Google Gemini API through the backend.
    - API keys are stored only in the backend environment.
    - When Gemini is unavailable, the application uses clearly labeled demo content.

---

## Technology Stack

**Frontend**
- React
- TypeScript
- Vite
- Tailwind CSS
- React Router
- Axios
- Lucide Icons

**Backend**
- Python
- FastAPI
- SQLAlchemy
- SQLite
- JWT Authentication
- Password Hashing
- Google Gemini API

---

## Project Structure

```text
teachmate-ai/
├── backend/
│   ├── app/
│   │   ├── core/
│   │   ├── database/
│   │   ├── models/
│   │   ├── routers/
│   │   ├── schemas/
│   │   ├── services/
│   │   └── main.py
│   ├── tests/
│   ├── .env.example
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── types/
│   │   └── utils/
│   ├── .env.example
│   ├── package.json
│   └── vite.config.ts
└── README.md
```

---

## Sample Teacher Login

The backend initializes the SQLite database and creates a demonstration teacher account on first startup.

- **Email:** `demo.teacher@teachmate.ai`
- **Password:** `Teacher123!`

You can also create a new teacher account using the signup page.

---

## Installation & Running Locally

Run the backend and frontend in two separate terminals.

### 1. Backend Setup

```powershell
cd backend

python -m venv .venv
.venv\Scripts\Activate.ps1

pip install -r requirements.txt

Copy-Item .env.example .env

# Add your GEMINI_API_KEY to backend/.env if you want live Gemini AI.

uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Backend API: http://127.0.0.1:8000

Swagger Documentation: http://127.0.0.1:8000/docs

### 2. Frontend Setup

Open another terminal:

```powershell
cd frontend

npm install

Copy-Item .env.example .env

npm run dev
```

Frontend App: http://localhost:5173

---

## Running Backend Tests

```powershell
cd backend

.venv\Scripts\python.exe -m pytest tests/test_api.py -v
```

---

## Future Improvements

- PostgreSQL database migration.
- More AI-powered teaching resources.
- Additional classroom analytics.
- Improved student progress tracking.

---

## Project Goal

TeachMate AI aims to reduce teachers' preparation time and support inclusive education by making lesson planning, assessment creation, differentiated learning, and student feedback easier and more accessible.