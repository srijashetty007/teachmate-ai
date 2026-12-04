import os
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker

# Ensure backend root is on sys.path
BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))

from app.database.session import Base, get_db  # noqa: E402
from app.main import app  # noqa: E402


TEST_DB_PATH = BACKEND_DIR / "test_teachmate.db"
TEST_DATABASE_URL = f"sqlite:///{TEST_DB_PATH}"

test_engine = create_engine(
    TEST_DATABASE_URL,
    connect_args={"check_same_thread": False},
)


@event.listens_for(test_engine, "connect")
def _set_sqlite_pragma(dbapi_connection, connection_record):
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA foreign_keys=ON")
    cursor.close()


TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db


@pytest.fixture(scope="module")
def client():
    if TEST_DB_PATH.exists():
        TEST_DB_PATH.unlink()
    Base.metadata.create_all(bind=test_engine)
    with TestClient(app) as c:
        yield c
    test_engine.dispose()
    if TEST_DB_PATH.exists():
        TEST_DB_PATH.unlink()


def _signup_and_headers(client: TestClient, email: str, name: str):
    resp = client.post(
        "/api/auth/signup",
        json={
            "full_name": name,
            "email": email,
            "password": "Password123!",
            "confirm_password": "Password123!",
            "school_institution": "Test Academy",
        },
    )
    assert resp.status_code == 201, resp.text
    token = resp.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_health_and_auth_flow(client: TestClient):
    health = client.get("/api/health")
    assert health.status_code == 200
    assert health.json()["status"] == "healthy"

    # Unauthenticated access blocked
    assert client.get("/api/auth/me").status_code == 401
    assert client.get("/api/dashboard/stats").status_code == 401

    # Signup teacher A
    headers_a = _signup_and_headers(client, "alice@school.edu", "Alice Teacher")

    # Duplicate email rejected
    dup = client.post(
        "/api/auth/signup",
        json={
            "full_name": "Alice Dup",
            "email": "alice@school.edu",
            "password": "Password123!",
            "confirm_password": "Password123!",
        },
    )
    assert dup.status_code == 409

    # Login works
    login_ok = client.post(
        "/api/auth/login",
        json={"email": "alice@school.edu", "password": "Password123!"},
    )
    assert login_ok.status_code == 200
    assert "access_token" in login_ok.json()

    # Bad password rejected
    login_bad = client.post(
        "/api/auth/login",
        json={"email": "alice@school.edu", "password": "WrongPassword"},
    )
    assert login_bad.status_code == 401

    # /me returns profile
    me = client.get("/api/auth/me", headers=headers_a)
    assert me.status_code == 200
    assert me.json()["full_name"] == "Alice Teacher"


def test_lesson_worksheet_assessment_differentiation_crud_and_isolation(client: TestClient):
    headers_a = _signup_and_headers(client, "teacher.a@school.edu", "Teacher A")
    headers_b = _signup_and_headers(client, "teacher.b@school.edu", "Teacher B")

    # 1. Lesson Plan Generate + Save + Edit + Delete
    gen_lesson = client.post(
        "/api/lessons/generate",
        headers=headers_a,
        json={
            "subject": "Biology",
            "topic": "Cell Mitosis",
            "grade_level": "Grade 9",
            "learning_objectives": "Identify phases of mitosis",
            "duration": "50 mins",
            "difficulty_level": "Intermediate",
            "teaching_style": "Interactive",
        },
    )
    assert gen_lesson.status_code == 200
    lesson_draft = gen_lesson.json()
    assert lesson_draft["generation_mode"] in ("live_ai", "demo_fallback")

    save_lesson = client.post(
        "/api/lessons",
        headers=headers_a,
        json={
            "title": lesson_draft["content"]["lesson_title"],
            "subject": lesson_draft["subject"],
            "topic": lesson_draft["topic"],
            "grade_level": lesson_draft["grade_level"],
            "duration": lesson_draft["duration"],
            "difficulty_level": lesson_draft["difficulty_level"],
            "teaching_style": lesson_draft["teaching_style"],
            "learning_objectives_input": lesson_draft["learning_objectives_input"],
            "content": lesson_draft["content"],
            "generation_mode": lesson_draft["generation_mode"],
        },
    )
    assert save_lesson.status_code == 201
    lesson_id = save_lesson.json()["id"]

    # Teacher B cannot read or edit Teacher A's lesson
    assert client.get(f"/api/lessons/{lesson_id}", headers=headers_b).status_code == 404
    assert client.put(f"/api/lessons/{lesson_id}", headers=headers_b, json={"title": "Hacked"}).status_code == 404

    # Teacher A updates lesson
    upd_lesson = client.put(f"/api/lessons/{lesson_id}", headers=headers_a, json={"title": "Updated Mitosis Lesson"})
    assert upd_lesson.status_code == 200
    assert upd_lesson.json()["title"] == "Updated Mitosis Lesson"

    # 2. Worksheet Generate + Save
    gen_ws = client.post(
        "/api/worksheets/generate",
        headers=headers_a,
        json={
            "subject": "Biology",
            "topic": "Cell Mitosis",
            "grade_level": "Grade 9",
            "num_questions": 5,
            "question_types": ["mcq", "true_false", "short_answer"],
            "difficulty_level": "Intermediate",
        },
    )
    assert gen_ws.status_code == 200
    ws_draft = gen_ws.json()
    assert len(ws_draft["content"]["questions"]) == 5

    save_ws = client.post(
        "/api/worksheets",
        headers=headers_a,
        json={
            "title": ws_draft["content"]["title"],
            "subject": ws_draft["subject"],
            "topic": ws_draft["topic"],
            "grade_level": ws_draft["grade_level"],
            "num_questions": ws_draft["num_questions"],
            "difficulty_level": ws_draft["difficulty_level"],
            "question_types": ws_draft["question_types"],
            "content": ws_draft["content"],
            "generation_mode": ws_draft["generation_mode"],
        },
    )
    assert save_ws.status_code == 201

    # 3. Assessment Generate + Save
    gen_as = client.post(
        "/api/assessments/generate",
        headers=headers_a,
        json={
            "subject": "Physics",
            "topic": "Newton's Laws",
            "grade_level": "Grade 10",
            "assessment_type": "Quiz",
            "difficulty_level": "Challenging",
            "question_configs": [
                {"type": "mcq", "count": 2, "marks_per_question": 2},
                {"type": "short_answer", "count": 2, "marks_per_question": 3},
            ],
        },
    )
    assert gen_as.status_code == 200
    as_draft = gen_as.json()
    assert as_draft["total_marks"] == 10

    save_as = client.post(
        "/api/assessments",
        headers=headers_a,
        json={
            "title": as_draft["content"]["title"],
            "subject": as_draft["subject"],
            "topic": as_draft["topic"],
            "grade_level": as_draft["grade_level"],
            "assessment_type": as_draft["assessment_type"],
            "difficulty_level": as_draft["difficulty_level"],
            "content": as_draft["content"],
            "generation_mode": as_draft["generation_mode"],
        },
    )
    assert save_as.status_code == 201
    assert save_as.json()["total_marks"] == 10

    # 4. Differentiation Generate + Save
    gen_diff = client.post(
        "/api/differentiation/generate",
        headers=headers_a,
        json={
            "subject": "History",
            "topic": "Industrial Revolution",
            "grade_level": "Grade 8",
            "learning_goals": "Analyze causes and social impacts of mechanization",
        },
    )
    assert gen_diff.status_code == 200
    diff_draft = gen_diff.json()
    assert "beginner" in diff_draft["content"]
    assert "intermediate" in diff_draft["content"]
    assert "advanced" in diff_draft["content"]

    save_diff = client.post(
        "/api/differentiation",
        headers=headers_a,
        json={
            "title": diff_draft["content"]["title"],
            "subject": diff_draft["subject"],
            "topic": diff_draft["topic"],
            "grade_level": diff_draft["grade_level"],
            "learning_goals": diff_draft["learning_goals"],
            "content": diff_draft["content"],
            "generation_mode": diff_draft["generation_mode"],
        },
    )
    assert save_diff.status_code == 201

    # 5. Saved Materials Search & Filter
    all_mats = client.get("/api/materials", headers=headers_a)
    assert all_mats.status_code == 200
    assert len(all_mats.json()) == 4

    bio_mats = client.get("/api/materials?subject=Biology", headers=headers_a)
    assert len(bio_mats.json()) == 2

    search_mats = client.get("/api/materials?search=Newton", headers=headers_a)
    assert len(search_mats.json()) == 1

    # Teacher B has 0 saved materials
    assert len(client.get("/api/materials", headers=headers_b).json()) == 0

    # 6. Classroom, Student & Feedback
    cls_resp = client.post(
        "/api/classes",
        headers=headers_a,
        json={"name": "9A Biology", "grade_level": "Grade 9", "subject": "Biology"},
    )
    assert cls_resp.status_code == 201
    class_id = cls_resp.json()["id"]

    stu_resp = client.post(
        "/api/students",
        headers=headers_a,
        json={
            "full_name": "Jordan Lee",
            "grade_level": "Grade 9",
            "class_id": class_id,
            "learning_level": "Intermediate",
            "performance_score": 86.0,
        },
    )
    assert stu_resp.status_code == 201
    student_id = stu_resp.json()["id"]
    assert stu_resp.json()["class_name"] == "9A Biology"

    fb_gen = client.post(
        "/api/feedback/generate",
        headers=headers_a,
        json={
            "student_id": student_id,
            "student_name": "Jordan Lee",
            "subject": "Biology",
            "performance_level": "Intermediate",
            "strengths": "Great microscope lab skills",
            "areas_needing_improvement": "Writing concise hypotheses",
        },
    )
    assert fb_gen.status_code == 200
    fb_save = client.post(
        "/api/feedback",
        headers=headers_a,
        json={
            "student_id": student_id,
            "student_name": "Jordan Lee",
            "subject": "Biology",
            "performance_level": "Intermediate",
            "strengths": "Great microscope lab skills",
            "areas_needing_improvement": "Writing concise hypotheses",
            "feedback_text": fb_gen.json()["feedback_text"],
            "generation_mode": fb_gen.json()["generation_mode"],
        },
    )
    assert fb_save.status_code == 201

    # 7. Dashboard stats reflect actual DB counts
    stats = client.get("/api/dashboard/stats", headers=headers_a)
    assert stats.status_code == 200
    s = stats.json()
    assert s["total_lesson_plans"] == 1
    assert s["total_worksheets"] == 1
    assert s["total_assessments"] == 1
    assert s["total_differentiated"] == 1
    assert s["total_students"] == 1
    assert s["total_classes"] == 1
    assert s["total_feedback"] == 1
    assert len(s["weekly_activity"]) == 7
    assert sum(day["total"] for day in s["weekly_activity"]) >= 6
