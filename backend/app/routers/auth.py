from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.security import (
    create_access_token,
    get_current_teacher,
    hash_password,
    verify_password,
)
from app.database.session import get_db
from app.models.models import Teacher, User
from app.schemas.schemas import AuthResponse, LoginRequest, SignupRequest, TeacherProfile

router = APIRouter(prefix="/auth", tags=["Authentication"])


def _build_teacher_profile(user: User, teacher: Teacher) -> TeacherProfile:
    return TeacherProfile(
        id=teacher.id,
        user_id=user.id,
        email=user.email,
        full_name=teacher.full_name,
        school_institution=teacher.school_institution,
        subject_specialty=teacher.subject_specialty,
        created_at=teacher.created_at,
    )


@router.post("/signup", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def signup(payload: SignupRequest, db: Session = Depends(get_db)):
    """Register a new teacher account and issue a JWT token."""
    normalized_email = payload.email.strip().lower()
    existing = db.query(User).filter(User.email == normalized_email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email address already exists.",
        )

    user = User(
        email=normalized_email,
        password_hash=hash_password(payload.password),
        role="teacher",
        is_active=True,
    )
    db.add(user)
    db.flush()

    teacher = Teacher(
        user_id=user.id,
        full_name=payload.full_name.strip(),
        school_institution=payload.school_institution.strip() if payload.school_institution else None,
        subject_specialty=payload.subject_specialty.strip() if payload.subject_specialty else None,
    )
    db.add(teacher)
    db.commit()
    db.refresh(user)
    db.refresh(teacher)

    token = create_access_token({"sub": str(user.id), "email": user.email, "role": user.role})
    return AuthResponse(
        access_token=token,
        teacher=_build_teacher_profile(user, teacher),
    )


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    """Authenticate an existing teacher and return a JWT token."""
    normalized_email = payload.email.strip().lower()
    user = db.query(User).filter(User.email == normalized_email).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account is currently disabled.",
        )
    teacher = db.query(Teacher).filter(Teacher.user_id == user.id).first()
    if not teacher:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Teacher profile not found.",
        )

    token = create_access_token({"sub": str(user.id), "email": user.email, "role": user.role})
    return AuthResponse(
        access_token=token,
        teacher=_build_teacher_profile(user, teacher),
    )


@router.get("/me", response_model=TeacherProfile)
def get_me(teacher: Teacher = Depends(get_current_teacher)):
    """Return the authenticated teacher's profile."""
    return _build_teacher_profile(teacher.user, teacher)


@router.post("/logout")
def logout():
    """Stateless JWT logout confirmation endpoint."""
    return {"message": "Logged out successfully."}
