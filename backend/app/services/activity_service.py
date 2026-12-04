from typing import Optional
from sqlalchemy.orm import Session

from app.models.models import ActivityHistory, SavedMaterial


def log_activity(
    db: Session,
    teacher_id: int,
    action_type: str,
    entity_type: str,
    description: str,
    entity_id: Optional[int] = None,
) -> ActivityHistory:
    """Record a teacher action in ActivityHistory."""
    entry = ActivityHistory(
        teacher_id=teacher_id,
        action_type=action_type,
        entity_type=entity_type,
        entity_id=entity_id,
        description=description[:300],
    )
    db.add(entry)
    return entry


def upsert_saved_material(
    db: Session,
    teacher_id: int,
    material_type: str,
    reference_id: int,
    title: str,
    subject: str,
    topic: str,
    grade_level: str,
    summary: Optional[str] = None,
    generation_mode: str = "live_ai",
) -> SavedMaterial:
    """Create or update an entry in the unified SavedMaterial library."""
    existing = (
        db.query(SavedMaterial)
        .filter(
            SavedMaterial.teacher_id == teacher_id,
            SavedMaterial.material_type == material_type,
            SavedMaterial.reference_id == reference_id,
        )
        .first()
    )
    if existing:
        existing.title = title
        existing.subject = subject
        existing.topic = topic
        existing.grade_level = grade_level
        existing.summary = summary
        existing.generation_mode = generation_mode
        return existing

    material = SavedMaterial(
        teacher_id=teacher_id,
        material_type=material_type,
        reference_id=reference_id,
        title=title,
        subject=subject,
        topic=topic,
        grade_level=grade_level,
        summary=summary,
        generation_mode=generation_mode,
    )
    db.add(material)
    return material


def delete_saved_material_ref(
    db: Session,
    teacher_id: int,
    material_type: str,
    reference_id: int,
) -> None:
    """Remove the unified SavedMaterial entry when its source entity is deleted."""
    (
        db.query(SavedMaterial)
        .filter(
            SavedMaterial.teacher_id == teacher_id,
            SavedMaterial.material_type == material_type,
            SavedMaterial.reference_id == reference_id,
        )
        .delete(synchronize_session=False)
    )
