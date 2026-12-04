from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import get_settings
from app.database.init_db import init_database
from app.routers import (
    assessments,
    auth,
    dashboard,
    differentiation,
    feedback,
    lessons,
    materials,
    students,
    worksheets,
)

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_database()
    yield


app = FastAPI(
    title="TeachMate AI API",
    description=(
        "REST API for TeachMate AI — Teacher Lesson, Worksheet, Assessment, "
        "Differentiated Learning, Classroom & Personalized Feedback Assistant."
    ),
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api")
app.include_router(dashboard.router, prefix="/api")
app.include_router(lessons.router, prefix="/api")
app.include_router(worksheets.router, prefix="/api")
app.include_router(assessments.router, prefix="/api")
app.include_router(differentiation.router, prefix="/api")
app.include_router(students.router, prefix="/api")
app.include_router(feedback.router, prefix="/api")
app.include_router(materials.router, prefix="/api")


@app.get("/api/health", tags=["Health"])
def health_check():
    """Return service health and whether live Gemini AI key is configured."""
    has_gemini_key = bool((settings.GEMINI_API_KEY or "").strip())
    return {
        "status": "healthy",
        "app": settings.APP_NAME,
        "ai_mode": "live_ai" if has_gemini_key else "demo_fallback",
        "gemini_configured": has_gemini_key,
    }
