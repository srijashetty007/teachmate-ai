from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.security import get_current_teacher
from app.database.session import get_db
from app.models.models import Assessment, Teacher
from app.schemas.schemas import (
    AssessmentGeneratedResponse,
    AssessmentGenerateRequest,
    AssessmentResponse,
    AssessmentSaveRequest,
    AssessmentUpdateRequest,
)
from app.services.activity_service import (
    delete_saved_material_ref,
    log_activity,
    upsert_saved_material,
)
from app.services.ai_service import generate_assessment

router = APIRouter(prefix="/assessments", tags=["Assessments"])


@router.post("/generate", response_model=AssessmentGeneratedResponse)
async def generate_assessment_endpoint(
    payload: AssessmentGenerateRequest,
    teacher: Teacher = Depends(get_current_teacher),
):
    """Generate a formal quiz or test draft via Gemini AI (with transparent demo fallback)."""
    result = await generate_assessment(payload)
    return AssessmentGeneratedResponse(**result)


@router.post("", response_model=AssessmentResponse, status_code=status.HTTP_201_CREATED)
def save_assessment(
    payload: AssessmentSaveRequest,
    teacher: Teacher = Depends(get_current_teacher),
    db: Session = Depends(get_db),
):
    total_marks = sum(q.marks for q in payload.content.questions)
    assessment = Assessment(
        teacher_id=teacher.id,
        title=payload.title.strip(),
        subject=payload.subject.strip(),
        topic=payload.topic.strip(),
        grade_level=payload.grade_level.strip(),
        assessment_type=payload.assessment_type.strip(),
        difficulty_level=payload.difficulty_level.strip(),
        total_marks=total_marks,
        content=payload.content.model_dump(),
        generation_mode=payload.generation_mode,
    )
    db.add(assessment)
    db.flush()

    upsert_saved_material(
        db=db,
        teacher_id=teacher.id,
        material_type="assessment",
        reference_id=assessment.id,
        title=assessment.title,
        subject=assessment.subject,
        topic=assessment.topic,
        grade_level=assessment.grade_level,
        summary=f"{assessment.assessment_type} • {assessment.total_marks} total marks ({len(payload.content.questions)} questions)",
        generation_mode=assessment.generation_mode,
    )
    log_activity(
        db=db,
        teacher_id=teacher.id,
        action_type="created",
        entity_type="assessment",
        entity_id=assessment.id,
        description=f"Saved assessment: {assessment.title} ({assessment.total_marks} marks)",
    )
    db.commit()
    db.refresh(assessment)
    return assessment


@router.get("", response_model=List[AssessmentResponse])
def list_assessments(
    teacher: Teacher = Depends(get_current_teacher),
    db: Session = Depends(get_db),
):
    return (
        db.query(Assessment)
        .filter(Assessment.teacher_id == teacher.id)
        .order_by(Assessment.updated_at.desc())
        .all()
    )


@router.get("/{assessment_id}", response_model=AssessmentResponse)
def get_assessment(
    assessment_id: int,
    teacher: Teacher = Depends(get_current_teacher),
    db: Session = Depends(get_db),
):
    assessment = (
        db.query(Assessment)
        .filter(Assessment.id == assessment_id, Assessment.teacher_id == teacher.id)
        .first()
    )
    if not assessment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assessment not found.")
    return assessment


@router.put("/{assessment_id}", response_model=AssessmentResponse)
def update_assessment(
    assessment_id: int,
    payload: AssessmentUpdateRequest,
    teacher: Teacher = Depends(get_current_teacher),
    db: Session = Depends(get_db),
):
    assessment = (
        db.query(Assessment)
        .filter(Assessment.id == assessment_id, Assessment.teacher_id == teacher.id)
        .first()
    )
    if not assessment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assessment not found.")

    if payload.title is not None:
        assessment.title = payload.title.strip()
    if payload.subject is not None:
        assessment.subject = payload.subject.strip()
    if payload.topic is not None:
        assessment.topic = payload.topic.strip()
    if payload.grade_level is not None:
        assessment.grade_level = payload.grade_level.strip()
    if payload.assessment_type is not None:
        assessment.assessment_type = payload.assessment_type.strip()
    if payload.difficulty_level is not None:
        assessment.difficulty_level = payload.difficulty_level.strip()
    if payload.content is not None:
        assessment.content = payload.content.model_dump()
        assessment.total_marks = sum(q.marks for q in payload.content.questions)

    upsert_saved_material(
        db=db,
        teacher_id=teacher.id,
        material_type="assessment",
        reference_id=assessment.id,
        title=assessment.title,
        subject=assessment.subject,
        topic=assessment.topic,
        grade_level=assessment.grade_level,
        summary=f"{assessment.assessment_type} • {assessment.total_marks} total marks",
        generation_mode=assessment.generation_mode,
    )
    log_activity(
        db=db,
        teacher_id=teacher.id,
        action_type="updated",
        entity_type="assessment",
        entity_id=assessment.id,
        description=f"Updated assessment: {assessment.title}",
    )
    db.commit()
    db.refresh(assessment)
    return assessment


@router.delete("/{assessment_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_assessment(
    assessment_id: int,
    teacher: Teacher = Depends(get_current_teacher),
    db: Session = Depends(get_db),
):
    assessment = (
        db.query(Assessment)
        .filter(Assessment.id == assessment_id, Assessment.teacher_id == teacher.id)
        .first()
    )
    if not assessment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assessment not found.")

    title = assessment.title
    delete_saved_material_ref(db, teacher.id, "assessment", assessment.id)
    db.delete(assessment)
    log_activity(
        db=db,
        teacher_id=teacher.id,
        action_type="deleted",
        entity_type="assessment",
        entity_id=assessment_id,
        description=f"Deleted assessment: {title}",
    )
    db.commit()
