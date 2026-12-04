from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.security import get_current_teacher
from app.database.session import get_db
from app.models.models import Classroom, Student, Teacher
from app.schemas.schemas import (
    ClassroomCreate,
    ClassroomResponse,
    ClassroomUpdate,
    StudentCreate,
    StudentResponse,
    StudentUpdate,
)
from app.services.activity_service import log_activity

router = APIRouter(tags=["Students & Classrooms"])


def _student_to_response(student: Student) -> StudentResponse:
    return StudentResponse(
        id=student.id,
        teacher_id=student.teacher_id,
        class_id=student.class_id,
        class_name=student.classroom.name if student.classroom else None,
        full_name=student.full_name,
        email=student.email,
        grade_level=student.grade_level,
        learning_level=student.learning_level,
        performance_score=student.performance_score,
        attendance_rate=student.attendance_rate,
        progress_summary=student.progress_summary,
        notes=student.notes,
        created_at=student.created_at,
        updated_at=student.updated_at,
    )


# ── Classes ─────────────────────────────────────────────────────────────────

@router.get("/classes", response_model=List[ClassroomResponse])
def list_classes(
    teacher: Teacher = Depends(get_current_teacher),
    db: Session = Depends(get_db),
):
    classes = (
        db.query(Classroom)
        .filter(Classroom.teacher_id == teacher.id)
        .order_by(Classroom.created_at.desc())
        .all()
    )
    return [
        ClassroomResponse(
            id=c.id,
            teacher_id=c.teacher_id,
            name=c.name,
            grade_level=c.grade_level,
            subject=c.subject,
            description=c.description,
            student_count=len(c.students),
            created_at=c.created_at,
        )
        for c in classes
    ]


@router.post("/classes", response_model=ClassroomResponse, status_code=status.HTTP_201_CREATED)
def create_class(
    payload: ClassroomCreate,
    teacher: Teacher = Depends(get_current_teacher),
    db: Session = Depends(get_db),
):
    classroom = Classroom(
        teacher_id=teacher.id,
        name=payload.name.strip(),
        grade_level=payload.grade_level.strip(),
        subject=payload.subject.strip(),
        description=payload.description.strip() if payload.description else None,
    )
    db.add(classroom)
    db.flush()
    log_activity(
        db=db,
        teacher_id=teacher.id,
        action_type="created",
        entity_type="class",
        entity_id=classroom.id,
        description=f"Created classroom: {classroom.name}",
    )
    db.commit()
    db.refresh(classroom)
    return ClassroomResponse(
        id=classroom.id,
        teacher_id=classroom.teacher_id,
        name=classroom.name,
        grade_level=classroom.grade_level,
        subject=classroom.subject,
        description=classroom.description,
        student_count=0,
        created_at=classroom.created_at,
    )


@router.put("/classes/{class_id}", response_model=ClassroomResponse)
def update_class(
    class_id: int,
    payload: ClassroomUpdate,
    teacher: Teacher = Depends(get_current_teacher),
    db: Session = Depends(get_db),
):
    classroom = (
        db.query(Classroom)
        .filter(Classroom.id == class_id, Classroom.teacher_id == teacher.id)
        .first()
    )
    if not classroom:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Class not found.")

    if payload.name is not None:
        classroom.name = payload.name.strip()
    if payload.grade_level is not None:
        classroom.grade_level = payload.grade_level.strip()
    if payload.subject is not None:
        classroom.subject = payload.subject.strip()
    if payload.description is not None:
        classroom.description = payload.description.strip()

    db.commit()
    db.refresh(classroom)
    return ClassroomResponse(
        id=classroom.id,
        teacher_id=classroom.teacher_id,
        name=classroom.name,
        grade_level=classroom.grade_level,
        subject=classroom.subject,
        description=classroom.description,
        student_count=len(classroom.students),
        created_at=classroom.created_at,
    )


@router.delete("/classes/{class_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_class(
    class_id: int,
    teacher: Teacher = Depends(get_current_teacher),
    db: Session = Depends(get_db),
):
    classroom = (
        db.query(Classroom)
        .filter(Classroom.id == class_id, Classroom.teacher_id == teacher.id)
        .first()
    )
    if not classroom:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Class not found.")
    name = classroom.name
    db.delete(classroom)
    log_activity(
        db=db,
        teacher_id=teacher.id,
        action_type="deleted",
        entity_type="class",
        entity_id=class_id,
        description=f"Deleted classroom: {name}",
    )
    db.commit()


# ── Students ────────────────────────────────────────────────────────────────

@router.get("/students", response_model=List[StudentResponse])
def list_students(
    class_id: Optional[int] = Query(None),
    learning_level: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    teacher: Teacher = Depends(get_current_teacher),
    db: Session = Depends(get_db),
):
    query = db.query(Student).filter(Student.teacher_id == teacher.id)
    if class_id is not None:
        query = query.filter(Student.class_id == class_id)
    if learning_level:
        query = query.filter(Student.learning_level == learning_level)
    if search:
        term = f"%{search.strip()}%"
        query = query.filter(Student.full_name.ilike(term))
    students = query.order_by(Student.full_name.asc()).all()
    return [_student_to_response(s) for s in students]


@router.post("/students", response_model=StudentResponse, status_code=status.HTTP_201_CREATED)
def create_student(
    payload: StudentCreate,
    teacher: Teacher = Depends(get_current_teacher),
    db: Session = Depends(get_db),
):
    if payload.class_id is not None:
        classroom = (
            db.query(Classroom)
            .filter(Classroom.id == payload.class_id, Classroom.teacher_id == teacher.id)
            .first()
        )
        if not classroom:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Selected class not found.")

    student = Student(
        teacher_id=teacher.id,
        class_id=payload.class_id,
        full_name=payload.full_name.strip(),
        email=payload.email.strip() if payload.email else None,
        grade_level=payload.grade_level.strip(),
        learning_level=payload.learning_level.strip(),
        performance_score=payload.performance_score,
        attendance_rate=payload.attendance_rate,
        progress_summary=payload.progress_summary.strip() if payload.progress_summary else None,
        notes=payload.notes.strip() if payload.notes else None,
    )
    db.add(student)
    db.flush()
    log_activity(
        db=db,
        teacher_id=teacher.id,
        action_type="created",
        entity_type="student",
        entity_id=student.id,
        description=f"Added student: {student.full_name} ({student.learning_level})",
    )
    db.commit()
    db.refresh(student)
    return _student_to_response(student)


@router.get("/students/{student_id}", response_model=StudentResponse)
def get_student(
    student_id: int,
    teacher: Teacher = Depends(get_current_teacher),
    db: Session = Depends(get_db),
):
    student = (
        db.query(Student)
        .filter(Student.id == student_id, Student.teacher_id == teacher.id)
        .first()
    )
    if not student:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found.")
    return _student_to_response(student)


@router.put("/students/{student_id}", response_model=StudentResponse)
def update_student(
    student_id: int,
    payload: StudentUpdate,
    teacher: Teacher = Depends(get_current_teacher),
    db: Session = Depends(get_db),
):
    student = (
        db.query(Student)
        .filter(Student.id == student_id, Student.teacher_id == teacher.id)
        .first()
    )
    if not student:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found.")

    if payload.class_id is not None:
        classroom = (
            db.query(Classroom)
            .filter(Classroom.id == payload.class_id, Classroom.teacher_id == teacher.id)
            .first()
        )
        if not classroom:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Selected class not found.")
        student.class_id = payload.class_id
    elif "class_id" in payload.model_fields_set:
        student.class_id = None

    if payload.full_name is not None:
        student.full_name = payload.full_name.strip()
    if payload.email is not None:
        student.email = payload.email.strip() or None
    if payload.grade_level is not None:
        student.grade_level = payload.grade_level.strip()
    if payload.learning_level is not None:
        student.learning_level = payload.learning_level.strip()
    if payload.performance_score is not None:
        student.performance_score = payload.performance_score
    if payload.attendance_rate is not None:
        student.attendance_rate = payload.attendance_rate
    if payload.progress_summary is not None:
        student.progress_summary = payload.progress_summary.strip() or None
    if payload.notes is not None:
        student.notes = payload.notes.strip() or None

    log_activity(
        db=db,
        teacher_id=teacher.id,
        action_type="updated",
        entity_type="student",
        entity_id=student.id,
        description=f"Updated student profile: {student.full_name}",
    )
    db.commit()
    db.refresh(student)
    return _student_to_response(student)


@router.delete("/students/{student_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_student(
    student_id: int,
    teacher: Teacher = Depends(get_current_teacher),
    db: Session = Depends(get_db),
):
    student = (
        db.query(Student)
        .filter(Student.id == student_id, Student.teacher_id == teacher.id)
        .first()
    )
    if not student:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found.")

    name = student.full_name
    db.delete(student)
    log_activity(
        db=db,
        teacher_id=teacher.id,
        action_type="deleted",
        entity_type="student",
        entity_id=student_id,
        description=f"Removed student: {name}",
    )
    db.commit()
