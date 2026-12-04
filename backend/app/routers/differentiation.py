from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.security import get_current_teacher
from app.database.session import get_db
from app.models.models import DifferentiatedActivity, Teacher
from app.schemas.schemas import (
    DifferentiationGeneratedResponse,
    DifferentiationGenerateRequest,
    DifferentiationResponse,
    DifferentiationSaveRequest,
    DifferentiationUpdateRequest,
)
from app.services.activity_service import (
    delete_saved_material_ref,
    log_activity,
    upsert_saved_material,
)
from app.services.ai_service import generate_differentiation

router = APIRouter(prefix="/differentiation", tags=["Differentiated Learning"])


@router.post("/generate", response_model=DifferentiationGeneratedResponse)
async def generate_differentiation_endpoint(
    payload: DifferentiationGenerateRequest,
    teacher: Teacher = Depends(get_current_teacher),
):
    """Generate Beginner, Intermediate, and Advanced differentiated learning packs."""
    result = await generate_differentiation(payload)
    return DifferentiationGeneratedResponse(**result)


@router.post("", response_model=DifferentiationResponse, status_code=status.HTTP_201_CREATED)
def save_differentiation(
    payload: DifferentiationSaveRequest,
    teacher: Teacher = Depends(get_current_teacher),
    db: Session = Depends(get_db),
):
    item = DifferentiatedActivity(
        teacher_id=teacher.id,
        title=payload.title.strip(),
        subject=payload.subject.strip(),
        topic=payload.topic.strip(),
        grade_level=payload.grade_level.strip(),
        learning_goals=payload.learning_goals.strip(),
        content=payload.content.model_dump(),
        generation_mode=payload.generation_mode,
    )
    db.add(item)
    db.flush()

    upsert_saved_material(
        db=db,
        teacher_id=teacher.id,
        material_type="differentiated",
        reference_id=item.id,
        title=item.title,
        subject=item.subject,
        topic=item.topic,
        grade_level=item.grade_level,
        summary="3-tier differentiated learning activities (Beginner, Intermediate, Advanced)",
        generation_mode=item.generation_mode,
    )
    log_activity(
        db=db,
        teacher_id=teacher.id,
        action_type="created",
        entity_type="differentiated",
        entity_id=item.id,
        description=f"Saved differentiated learning pack: {item.title}",
    )
    db.commit()
    db.refresh(item)
    return item


@router.get("", response_model=List[DifferentiationResponse])
def list_differentiation(
    teacher: Teacher = Depends(get_current_teacher),
    db: Session = Depends(get_db),
):
    return (
        db.query(DifferentiatedActivity)
        .filter(DifferentiatedActivity.teacher_id == teacher.id)
        .order_by(DifferentiatedActivity.updated_at.desc())
        .all()
    )


@router.get("/{item_id}", response_model=DifferentiationResponse)
def get_differentiation(
    item_id: int,
    teacher: Teacher = Depends(get_current_teacher),
    db: Session = Depends(get_db),
):
    item = (
        db.query(DifferentiatedActivity)
        .filter(DifferentiatedActivity.id == item_id, DifferentiatedActivity.teacher_id == teacher.id)
        .first()
    )
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Differentiated learning pack not found.")
    return item


@router.put("/{item_id}", response_model=DifferentiationResponse)
def update_differentiation(
    item_id: int,
    payload: DifferentiationUpdateRequest,
    teacher: Teacher = Depends(get_current_teacher),
    db: Session = Depends(get_db),
):
    item = (
        db.query(DifferentiatedActivity)
        .filter(DifferentiatedActivity.id == item_id, DifferentiatedActivity.teacher_id == teacher.id)
        .first()
    )
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Differentiated learning pack not found.")

    if payload.title is not None:
        item.title = payload.title.strip()
    if payload.subject is not None:
        item.subject = payload.subject.strip()
    if payload.topic is not None:
        item.topic = payload.topic.strip()
    if payload.grade_level is not None:
        item.grade_level = payload.grade_level.strip()
    if payload.learning_goals is not None:
        item.learning_goals = payload.learning_goals.strip()
    if payload.content is not None:
        item.content = payload.content.model_dump()

    upsert_saved_material(
        db=db,
        teacher_id=teacher.id,
        material_type="differentiated",
        reference_id=item.id,
        title=item.title,
        subject=item.subject,
        topic=item.topic,
        grade_level=item.grade_level,
        summary="3-tier differentiated learning activities (Beginner, Intermediate, Advanced)",
        generation_mode=item.generation_mode,
    )
    log_activity(
        db=db,
        teacher_id=teacher.id,
        action_type="updated",
        entity_type="differentiated",
        entity_id=item.id,
        description=f"Updated differentiated pack: {item.title}",
    )
    db.commit()
    db.refresh(item)
    return item


@router.delete("/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_differentiation(
    item_id: int,
    teacher: Teacher = Depends(get_current_teacher),
    db: Session = Depends(get_db),
):
    item = (
        db.query(DifferentiatedActivity)
        .filter(DifferentiatedActivity.id == item_id, DifferentiatedActivity.teacher_id == teacher.id)
        .first()
    )
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Differentiated learning pack not found.")

    title = item.title
    delete_saved_material_ref(db, teacher.id, "differentiated", item.id)
    db.delete(item)
    log_activity(
        db=db,
        teacher_id=teacher.id,
        action_type="deleted",
        entity_type="differentiated",
        entity_id=item_id,
        description=f"Deleted differentiated pack: {title}",
    )
    db.commit()
