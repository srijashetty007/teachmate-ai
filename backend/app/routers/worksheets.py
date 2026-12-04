from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.security import get_current_teacher
from app.database.session import get_db
from app.models.models import Teacher, Worksheet
from app.schemas.schemas import (
    WorksheetGeneratedResponse,
    WorksheetGenerateRequest,
    WorksheetResponse,
    WorksheetSaveRequest,
    WorksheetUpdateRequest,
)
from app.services.activity_service import (
    delete_saved_material_ref,
    log_activity,
    upsert_saved_material,
)
from app.services.ai_service import generate_worksheet

router = APIRouter(prefix="/worksheets", tags=["Worksheets"])


@router.post("/generate", response_model=WorksheetGeneratedResponse)
async def generate_worksheet_endpoint(
    payload: WorksheetGenerateRequest,
    teacher: Teacher = Depends(get_current_teacher),
):
    """Generate an interactive worksheet draft via Gemini AI (with transparent demo fallback)."""
    result = await generate_worksheet(payload)
    return WorksheetGeneratedResponse(**result)


@router.post("", response_model=WorksheetResponse, status_code=status.HTTP_201_CREATED)
def save_worksheet(
    payload: WorksheetSaveRequest,
    teacher: Teacher = Depends(get_current_teacher),
    db: Session = Depends(get_db),
):
    worksheet = Worksheet(
        teacher_id=teacher.id,
        title=payload.title.strip(),
        subject=payload.subject.strip(),
        topic=payload.topic.strip(),
        grade_level=payload.grade_level.strip(),
        num_questions=len(payload.content.questions),
        difficulty_level=payload.difficulty_level.strip(),
        question_types=payload.question_types,
        content=payload.content.model_dump(),
        generation_mode=payload.generation_mode,
    )
    db.add(worksheet)
    db.flush()

    upsert_saved_material(
        db=db,
        teacher_id=teacher.id,
        material_type="worksheet",
        reference_id=worksheet.id,
        title=worksheet.title,
        subject=worksheet.subject,
        topic=worksheet.topic,
        grade_level=worksheet.grade_level,
        summary=f"{worksheet.num_questions}-question {worksheet.difficulty_level} worksheet with answer key",
        generation_mode=worksheet.generation_mode,
    )
    log_activity(
        db=db,
        teacher_id=teacher.id,
        action_type="created",
        entity_type="worksheet",
        entity_id=worksheet.id,
        description=f"Saved worksheet: {worksheet.title}",
    )
    db.commit()
    db.refresh(worksheet)
    return worksheet


@router.get("", response_model=List[WorksheetResponse])
def list_worksheets(
    teacher: Teacher = Depends(get_current_teacher),
    db: Session = Depends(get_db),
):
    return (
        db.query(Worksheet)
        .filter(Worksheet.teacher_id == teacher.id)
        .order_by(Worksheet.updated_at.desc())
        .all()
    )


@router.get("/{worksheet_id}", response_model=WorksheetResponse)
def get_worksheet(
    worksheet_id: int,
    teacher: Teacher = Depends(get_current_teacher),
    db: Session = Depends(get_db),
):
    worksheet = (
        db.query(Worksheet)
        .filter(Worksheet.id == worksheet_id, Worksheet.teacher_id == teacher.id)
        .first()
    )
    if not worksheet:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Worksheet not found.")
    return worksheet


@router.put("/{worksheet_id}", response_model=WorksheetResponse)
def update_worksheet(
    worksheet_id: int,
    payload: WorksheetUpdateRequest,
    teacher: Teacher = Depends(get_current_teacher),
    db: Session = Depends(get_db),
):
    worksheet = (
        db.query(Worksheet)
        .filter(Worksheet.id == worksheet_id, Worksheet.teacher_id == teacher.id)
        .first()
    )
    if not worksheet:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Worksheet not found.")

    if payload.title is not None:
        worksheet.title = payload.title.strip()
    if payload.subject is not None:
        worksheet.subject = payload.subject.strip()
    if payload.topic is not None:
        worksheet.topic = payload.topic.strip()
    if payload.grade_level is not None:
        worksheet.grade_level = payload.grade_level.strip()
    if payload.difficulty_level is not None:
        worksheet.difficulty_level = payload.difficulty_level.strip()
    if payload.question_types is not None:
        worksheet.question_types = payload.question_types
    if payload.content is not None:
        worksheet.content = payload.content.model_dump()
        worksheet.num_questions = len(payload.content.questions)

    upsert_saved_material(
        db=db,
        teacher_id=teacher.id,
        material_type="worksheet",
        reference_id=worksheet.id,
        title=worksheet.title,
        subject=worksheet.subject,
        topic=worksheet.topic,
        grade_level=worksheet.grade_level,
        summary=f"{worksheet.num_questions}-question {worksheet.difficulty_level} worksheet with answer key",
        generation_mode=worksheet.generation_mode,
    )
    log_activity(
        db=db,
        teacher_id=teacher.id,
        action_type="updated",
        entity_type="worksheet",
        entity_id=worksheet.id,
        description=f"Updated worksheet: {worksheet.title}",
    )
    db.commit()
    db.refresh(worksheet)
    return worksheet


@router.delete("/{worksheet_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_worksheet(
    worksheet_id: int,
    teacher: Teacher = Depends(get_current_teacher),
    db: Session = Depends(get_db),
):
    worksheet = (
        db.query(Worksheet)
        .filter(Worksheet.id == worksheet_id, Worksheet.teacher_id == teacher.id)
        .first()
    )
    if not worksheet:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Worksheet not found.")

    title = worksheet.title
    delete_saved_material_ref(db, teacher.id, "worksheet", worksheet.id)
    db.delete(worksheet)
    log_activity(
        db=db,
        teacher_id=teacher.id,
        action_type="deleted",
        entity_type="worksheet",
        entity_id=worksheet_id,
        description=f"Deleted worksheet: {title}",
    )
    db.commit()
