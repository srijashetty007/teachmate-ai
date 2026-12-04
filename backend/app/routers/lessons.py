from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.security import get_current_teacher
from app.database.session import get_db
from app.models.models import LessonPlan, Teacher
from app.schemas.schemas import (
    LessonGeneratedResponse,
    LessonGenerateRequest,
    LessonResponse,
    LessonSaveRequest,
    LessonUpdateRequest,
)
from app.services.activity_service import (
    delete_saved_material_ref,
    log_activity,
    upsert_saved_material,
)
from app.services.ai_service import generate_lesson_plan

router = APIRouter(prefix="/lessons", tags=["Lesson Plans"])


@router.post("/generate", response_model=LessonGeneratedResponse)
async def generate_lesson(
    payload: LessonGenerateRequest,
    teacher: Teacher = Depends(get_current_teacher),
):
    """Generate a structured lesson plan draft via Gemini AI (with transparent demo fallback)."""
    result = await generate_lesson_plan(payload)
    return LessonGeneratedResponse(**result)


@router.post("", response_model=LessonResponse, status_code=status.HTTP_201_CREATED)
def save_lesson(
    payload: LessonSaveRequest,
    teacher: Teacher = Depends(get_current_teacher),
    db: Session = Depends(get_db),
):
    """Save a reviewed/edited lesson plan to the database and Saved Materials library."""
    lesson = LessonPlan(
        teacher_id=teacher.id,
        title=payload.title.strip(),
        subject=payload.subject.strip(),
        topic=payload.topic.strip(),
        grade_level=payload.grade_level.strip(),
        duration=payload.duration.strip(),
        difficulty_level=payload.difficulty_level.strip(),
        teaching_style=payload.teaching_style.strip(),
        learning_objectives_input=payload.learning_objectives_input.strip(),
        content=payload.content.model_dump(),
        generation_mode=payload.generation_mode,
    )
    db.add(lesson)
    db.flush()

    upsert_saved_material(
        db=db,
        teacher_id=teacher.id,
        material_type="lesson_plan",
        reference_id=lesson.id,
        title=lesson.title,
        subject=lesson.subject,
        topic=lesson.topic,
        grade_level=lesson.grade_level,
        summary=f"{lesson.duration} {lesson.teaching_style} lesson ({lesson.difficulty_level})",
        generation_mode=lesson.generation_mode,
    )
    log_activity(
        db=db,
        teacher_id=teacher.id,
        action_type="created",
        entity_type="lesson_plan",
        entity_id=lesson.id,
        description=f"Saved lesson plan: {lesson.title}",
    )
    db.commit()
    db.refresh(lesson)
    return lesson


@router.get("", response_model=List[LessonResponse])
def list_lessons(
    teacher: Teacher = Depends(get_current_teacher),
    db: Session = Depends(get_db),
):
    """List all saved lesson plans belonging to the authenticated teacher."""
    return (
        db.query(LessonPlan)
        .filter(LessonPlan.teacher_id == teacher.id)
        .order_by(LessonPlan.updated_at.desc())
        .all()
    )


@router.get("/{lesson_id}", response_model=LessonResponse)
def get_lesson(
    lesson_id: int,
    teacher: Teacher = Depends(get_current_teacher),
    db: Session = Depends(get_db),
):
    lesson = (
        db.query(LessonPlan)
        .filter(LessonPlan.id == lesson_id, LessonPlan.teacher_id == teacher.id)
        .first()
    )
    if not lesson:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lesson plan not found.")
    return lesson


@router.put("/{lesson_id}", response_model=LessonResponse)
def update_lesson(
    lesson_id: int,
    payload: LessonUpdateRequest,
    teacher: Teacher = Depends(get_current_teacher),
    db: Session = Depends(get_db),
):
    lesson = (
        db.query(LessonPlan)
        .filter(LessonPlan.id == lesson_id, LessonPlan.teacher_id == teacher.id)
        .first()
    )
    if not lesson:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lesson plan not found.")

    if payload.title is not None:
        lesson.title = payload.title.strip()
    if payload.subject is not None:
        lesson.subject = payload.subject.strip()
    if payload.topic is not None:
        lesson.topic = payload.topic.strip()
    if payload.grade_level is not None:
        lesson.grade_level = payload.grade_level.strip()
    if payload.duration is not None:
        lesson.duration = payload.duration.strip()
    if payload.difficulty_level is not None:
        lesson.difficulty_level = payload.difficulty_level.strip()
    if payload.teaching_style is not None:
        lesson.teaching_style = payload.teaching_style.strip()
    if payload.learning_objectives_input is not None:
        lesson.learning_objectives_input = payload.learning_objectives_input.strip()
    if payload.content is not None:
        lesson.content = payload.content.model_dump()

    upsert_saved_material(
        db=db,
        teacher_id=teacher.id,
        material_type="lesson_plan",
        reference_id=lesson.id,
        title=lesson.title,
        subject=lesson.subject,
        topic=lesson.topic,
        grade_level=lesson.grade_level,
        summary=f"{lesson.duration} {lesson.teaching_style} lesson ({lesson.difficulty_level})",
        generation_mode=lesson.generation_mode,
    )
    log_activity(
        db=db,
        teacher_id=teacher.id,
        action_type="updated",
        entity_type="lesson_plan",
        entity_id=lesson.id,
        description=f"Updated lesson plan: {lesson.title}",
    )
    db.commit()
    db.refresh(lesson)
    return lesson


@router.delete("/{lesson_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_lesson(
    lesson_id: int,
    teacher: Teacher = Depends(get_current_teacher),
    db: Session = Depends(get_db),
):
    lesson = (
        db.query(LessonPlan)
        .filter(LessonPlan.id == lesson_id, LessonPlan.teacher_id == teacher.id)
        .first()
    )
    if not lesson:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lesson plan not found.")

    title = lesson.title
    delete_saved_material_ref(db, teacher.id, "lesson_plan", lesson.id)
    db.delete(lesson)
    log_activity(
        db=db,
        teacher_id=teacher.id,
        action_type="deleted",
        entity_type="lesson_plan",
        entity_id=lesson_id,
        description=f"Deleted lesson plan: {title}",
    )
    db.commit()
