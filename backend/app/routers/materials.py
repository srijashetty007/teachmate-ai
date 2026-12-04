from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.core.security import get_current_teacher
from app.database.session import get_db
from app.models.models import (
    Assessment,
    DifferentiatedActivity,
    LessonPlan,
    SavedMaterial,
    Teacher,
    Worksheet,
)
from app.schemas.schemas import SavedMaterialResponse
from app.services.activity_service import log_activity

router = APIRouter(prefix="/materials", tags=["Saved Materials Library"])


@router.get("", response_model=List[SavedMaterialResponse])
def list_saved_materials(
    search: Optional[str] = Query(None),
    subject: Optional[str] = Query(None),
    material_type: Optional[str] = Query(None),
    teacher: Teacher = Depends(get_current_teacher),
    db: Session = Depends(get_db),
):
    """Search and filter saved classroom materials belonging to the teacher."""
    query = db.query(SavedMaterial).filter(SavedMaterial.teacher_id == teacher.id)

    if material_type and material_type != "all":
        query = query.filter(SavedMaterial.material_type == material_type)
    if subject and subject != "all":
        query = query.filter(SavedMaterial.subject.ilike(subject.strip()))
    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                SavedMaterial.title.ilike(term),
                SavedMaterial.topic.ilike(term),
                SavedMaterial.subject.ilike(term),
                SavedMaterial.grade_level.ilike(term),
            )
        )

    return query.order_by(SavedMaterial.updated_at.desc()).all()


@router.delete("/{material_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_saved_material(
    material_id: int,
    teacher: Teacher = Depends(get_current_teacher),
    db: Session = Depends(get_db),
):
    """Delete a saved material and its underlying lesson/worksheet/assessment/differentiated record."""
    material = (
        db.query(SavedMaterial)
        .filter(SavedMaterial.id == material_id, SavedMaterial.teacher_id == teacher.id)
        .first()
    )
    if not material:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Saved material not found.")

    model_map = {
        "lesson_plan": LessonPlan,
        "worksheet": Worksheet,
        "assessment": Assessment,
        "differentiated": DifferentiatedActivity,
    }
    target_model = model_map.get(material.material_type)
    if target_model:
        record = (
            db.query(target_model)
            .filter(target_model.id == material.reference_id, target_model.teacher_id == teacher.id)
            .first()
        )
        if record:
            db.delete(record)

    title = material.title
    m_type = material.material_type
    db.delete(material)
    log_activity(
        db=db,
        teacher_id=teacher.id,
        action_type="deleted",
        entity_type=m_type,
        entity_id=material_id,
        description=f"Deleted saved material: {title}",
    )
    db.commit()
