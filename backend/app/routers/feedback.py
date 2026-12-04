from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.security import get_current_teacher
from app.database.session import get_db
from app.models.models import GeneratedFeedback, Student, Teacher
from app.schemas.schemas import (
    FeedbackGeneratedResponse,
    FeedbackGenerateRequest,
    FeedbackResponse,
    FeedbackSaveRequest,
    FeedbackUpdateRequest,
)
from app.services.activity_service import log_activity
from app.services.ai_service import generate_feedback

router = APIRouter(prefix="/feedback", tags=["Feedback Generator"])


@router.post("/generate", response_model=FeedbackGeneratedResponse)
async def generate_feedback_endpoint(
    payload: FeedbackGenerateRequest,
    teacher: Teacher = Depends(get_current_teacher),
):
    """Generate constructive, personalized student feedback via Gemini AI (with demo fallback)."""
    result = await generate_feedback(payload)
    return FeedbackGeneratedResponse(**result)


@router.post("", response_model=FeedbackResponse, status_code=status.HTTP_201_CREATED)
def save_feedback(
    payload: FeedbackSaveRequest,
    teacher: Teacher = Depends(get_current_teacher),
    db: Session = Depends(get_db),
):
    if payload.student_id is not None:
        student = (
            db.query(Student)
            .filter(Student.id == payload.student_id, Student.teacher_id == teacher.id)
            .first()
        )
        if not student:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Referenced student not found.")

    entry = GeneratedFeedback(
        teacher_id=teacher.id,
        student_id=payload.student_id,
        student_name=payload.student_name.strip(),
        subject=payload.subject.strip(),
        performance_level=payload.performance_level.strip(),
        strengths=payload.strengths.strip(),
        areas_needing_improvement=payload.areas_needing_improvement.strip(),
        teacher_comments=payload.teacher_comments.strip() if payload.teacher_comments else None,
        feedback_text=payload.feedback_text.strip(),
        generation_mode=payload.generation_mode,
    )
    db.add(entry)
    db.flush()
    log_activity(
        db=db,
        teacher_id=teacher.id,
        action_type="created",
        entity_type="feedback",
        entity_id=entry.id,
        description=f"Saved feedback for {entry.student_name} ({entry.subject})",
    )
    db.commit()
    db.refresh(entry)
    return entry


@router.get("", response_model=List[FeedbackResponse])
def list_feedback(
    teacher: Teacher = Depends(get_current_teacher),
    db: Session = Depends(get_db),
):
    return (
        db.query(GeneratedFeedback)
        .filter(GeneratedFeedback.teacher_id == teacher.id)
        .order_by(GeneratedFeedback.created_at.desc())
        .all()
    )


@router.put("/{feedback_id}", response_model=FeedbackResponse)
def update_feedback(
    feedback_id: int,
    payload: FeedbackUpdateRequest,
    teacher: Teacher = Depends(get_current_teacher),
    db: Session = Depends(get_db),
):
    entry = (
        db.query(GeneratedFeedback)
        .filter(GeneratedFeedback.id == feedback_id, GeneratedFeedback.teacher_id == teacher.id)
        .first()
    )
    if not entry:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Feedback entry not found.")

    if payload.feedback_text is not None:
        entry.feedback_text = payload.feedback_text.strip()
    if payload.performance_level is not None:
        entry.performance_level = payload.performance_level.strip()
    if payload.strengths is not None:
        entry.strengths = payload.strengths.strip()
    if payload.areas_needing_improvement is not None:
        entry.areas_needing_improvement = payload.areas_needing_improvement.strip()
    if payload.teacher_comments is not None:
        entry.teacher_comments = payload.teacher_comments.strip() or None

    db.commit()
    db.refresh(entry)
    return entry


@router.delete("/{feedback_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_feedback(
    feedback_id: int,
    teacher: Teacher = Depends(get_current_teacher),
    db: Session = Depends(get_db),
):
    entry = (
        db.query(GeneratedFeedback)
        .filter(GeneratedFeedback.id == feedback_id, GeneratedFeedback.teacher_id == teacher.id)
        .first()
    )
    if not entry:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Feedback entry not found.")

    db.delete(entry)
    db.commit()
