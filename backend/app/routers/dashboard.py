from datetime import datetime, timedelta, timezone
from typing import List

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.security import get_current_teacher
from app.database.session import get_db
from app.models.models import (
    ActivityHistory,
    Assessment,
    Classroom,
    DifferentiatedActivity,
    GeneratedFeedback,
    LessonPlan,
    SavedMaterial,
    Student,
    Teacher,
    Worksheet,
)
from app.schemas.schemas import (
    ActivityItemResponse,
    DashboardStatsResponse,
    WeeklyActivityPoint,
)

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    teacher: Teacher = Depends(get_current_teacher),
    db: Session = Depends(get_db),
):
    """Aggregate real teacher metrics, 7-day weekly activity, and recent materials."""
    total_lessons = db.query(LessonPlan).filter(LessonPlan.teacher_id == teacher.id).count()
    total_worksheets = db.query(Worksheet).filter(Worksheet.teacher_id == teacher.id).count()
    total_assessments = db.query(Assessment).filter(Assessment.teacher_id == teacher.id).count()
    total_differentiated = db.query(DifferentiatedActivity).filter(DifferentiatedActivity.teacher_id == teacher.id).count()
    total_students = db.query(Student).filter(Student.teacher_id == teacher.id).count()
    total_classes = db.query(Classroom).filter(Classroom.teacher_id == teacher.id).count()
    total_feedback = db.query(GeneratedFeedback).filter(GeneratedFeedback.teacher_id == teacher.id).count()

    recent_materials = (
        db.query(SavedMaterial)
        .filter(SavedMaterial.teacher_id == teacher.id)
        .order_by(SavedMaterial.updated_at.desc())
        .limit(5)
        .all()
    )

    recent_activities = (
        db.query(ActivityHistory)
        .filter(ActivityHistory.teacher_id == teacher.id)
        .order_by(ActivityHistory.created_at.desc())
        .limit(8)
        .all()
    )

    # Build 7-day real activity chart from ActivityHistory
    today = datetime.now(timezone.utc).date()
    start_date = today - timedelta(days=6)
    window_start = datetime.combine(start_date, datetime.min.time(), tzinfo=timezone.utc)

    week_rows = (
        db.query(ActivityHistory)
        .filter(
            ActivityHistory.teacher_id == teacher.id,
            ActivityHistory.created_at >= window_start,
        )
        .all()
    )

    buckets = {}
    for offset in range(7):
        d = start_date + timedelta(days=offset)
        buckets[d] = {
            "day": d.strftime("%a"),
            "date": d.isoformat(),
            "lessons": 0,
            "worksheets": 0,
            "assessments": 0,
            "other": 0,
            "total": 0,
        }

    for row in week_rows:
        row_date = row.created_at.date() if row.created_at else today
        if row_date in buckets:
            b = buckets[row_date]
            if row.entity_type == "lesson_plan":
                b["lessons"] += 1
            elif row.entity_type == "worksheet":
                b["worksheets"] += 1
            elif row.entity_type == "assessment":
                b["assessments"] += 1
            else:
                b["other"] += 1
            b["total"] += 1

    weekly_activity = [WeeklyActivityPoint(**buckets[start_date + timedelta(days=i)]) for i in range(7)]

    return DashboardStatsResponse(
        teacher_name=teacher.full_name,
        school_institution=teacher.school_institution,
        total_lesson_plans=total_lessons,
        total_worksheets=total_worksheets,
        total_assessments=total_assessments,
        total_differentiated=total_differentiated,
        total_students=total_students,
        total_classes=total_classes,
        total_feedback=total_feedback,
        weekly_activity=weekly_activity,
        recent_materials=recent_materials,
        recent_activities=recent_activities,
    )


@router.get("/recent-activity", response_model=List[ActivityItemResponse])
def get_recent_activity(
    limit: int = Query(15, ge=1, le=50),
    teacher: Teacher = Depends(get_current_teacher),
    db: Session = Depends(get_db),
):
    """Return chronological activity log for the current teacher."""
    return (
        db.query(ActivityHistory)
        .filter(ActivityHistory.teacher_id == teacher.id)
        .order_by(ActivityHistory.created_at.desc())
        .limit(limit)
        .all()
    )
