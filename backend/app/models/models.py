from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
)
from sqlalchemy.orm import relationship

from app.database.session import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(50), default="teacher", nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    teacher = relationship("Teacher", back_populates="user", uselist=False, cascade="all, delete-orphan")


class Teacher(Base):
    __tablename__ = "teachers"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    full_name = Column(String(150), nullable=False)
    school_institution = Column(String(255), nullable=True)
    subject_specialty = Column(String(150), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    user = relationship("User", back_populates="teacher")
    classes = relationship("Classroom", back_populates="teacher", cascade="all, delete-orphan")
    students = relationship("Student", back_populates="teacher", cascade="all, delete-orphan")
    lesson_plans = relationship("LessonPlan", back_populates="teacher", cascade="all, delete-orphan")
    worksheets = relationship("Worksheet", back_populates="teacher", cascade="all, delete-orphan")
    assessments = relationship("Assessment", back_populates="teacher", cascade="all, delete-orphan")
    differentiated_activities = relationship("DifferentiatedActivity", back_populates="teacher", cascade="all, delete-orphan")
    feedback_entries = relationship("GeneratedFeedback", back_populates="teacher", cascade="all, delete-orphan")
    saved_materials = relationship("SavedMaterial", back_populates="teacher", cascade="all, delete-orphan")
    activities = relationship("ActivityHistory", back_populates="teacher", cascade="all, delete-orphan")


class Classroom(Base):
    __tablename__ = "classes"

    id = Column(Integer, primary_key=True, index=True)
    teacher_id = Column(Integer, ForeignKey("teachers.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(150), nullable=False)
    grade_level = Column(String(80), nullable=False)
    subject = Column(String(120), nullable=False)
    description = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    teacher = relationship("Teacher", back_populates="classes")
    students = relationship("Student", back_populates="classroom")


class Student(Base):
    __tablename__ = "students"

    id = Column(Integer, primary_key=True, index=True)
    teacher_id = Column(Integer, ForeignKey("teachers.id", ondelete="CASCADE"), nullable=False, index=True)
    class_id = Column(Integer, ForeignKey("classes.id", ondelete="SET NULL"), nullable=True, index=True)
    full_name = Column(String(150), nullable=False)
    email = Column(String(255), nullable=True)
    grade_level = Column(String(80), nullable=False)
    learning_level = Column(String(50), default="Intermediate", nullable=False)  # Beginner, Intermediate, Advanced
    performance_score = Column(Float, default=75.0, nullable=False)
    attendance_rate = Column(Float, default=95.0, nullable=False)
    progress_summary = Column(Text, nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    teacher = relationship("Teacher", back_populates="students")
    classroom = relationship("Classroom", back_populates="students")
    feedback_entries = relationship("GeneratedFeedback", back_populates="student")


class LessonPlan(Base):
    __tablename__ = "lesson_plans"

    id = Column(Integer, primary_key=True, index=True)
    teacher_id = Column(Integer, ForeignKey("teachers.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(255), nullable=False)
    subject = Column(String(120), nullable=False)
    topic = Column(String(255), nullable=False)
    grade_level = Column(String(80), nullable=False)
    duration = Column(String(80), nullable=False)
    difficulty_level = Column(String(60), nullable=False)
    teaching_style = Column(String(100), nullable=False)
    learning_objectives_input = Column(Text, nullable=False)
    content = Column(JSON, nullable=False)
    generation_mode = Column(String(40), default="live_ai", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    teacher = relationship("Teacher", back_populates="lesson_plans")


class Worksheet(Base):
    __tablename__ = "worksheets"

    id = Column(Integer, primary_key=True, index=True)
    teacher_id = Column(Integer, ForeignKey("teachers.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(255), nullable=False)
    subject = Column(String(120), nullable=False)
    topic = Column(String(255), nullable=False)
    grade_level = Column(String(80), nullable=False)
    num_questions = Column(Integer, nullable=False)
    difficulty_level = Column(String(60), nullable=False)
    question_types = Column(JSON, nullable=False)
    content = Column(JSON, nullable=False)
    generation_mode = Column(String(40), default="live_ai", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    teacher = relationship("Teacher", back_populates="worksheets")


class Assessment(Base):
    __tablename__ = "assessments"

    id = Column(Integer, primary_key=True, index=True)
    teacher_id = Column(Integer, ForeignKey("teachers.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(255), nullable=False)
    subject = Column(String(120), nullable=False)
    topic = Column(String(255), nullable=False)
    grade_level = Column(String(80), nullable=False)
    assessment_type = Column(String(80), nullable=False)  # Quiz, Unit Test, Midterm, Exit Ticket
    difficulty_level = Column(String(60), nullable=False)
    total_marks = Column(Integer, nullable=False)
    content = Column(JSON, nullable=False)
    generation_mode = Column(String(40), default="live_ai", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    teacher = relationship("Teacher", back_populates="assessments")


class DifferentiatedActivity(Base):
    __tablename__ = "differentiated_activities"

    id = Column(Integer, primary_key=True, index=True)
    teacher_id = Column(Integer, ForeignKey("teachers.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(255), nullable=False)
    subject = Column(String(120), nullable=False)
    topic = Column(String(255), nullable=False)
    grade_level = Column(String(80), nullable=False)
    learning_goals = Column(Text, nullable=False)
    content = Column(JSON, nullable=False)
    generation_mode = Column(String(40), default="live_ai", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    teacher = relationship("Teacher", back_populates="differentiated_activities")


class GeneratedFeedback(Base):
    __tablename__ = "generated_feedback"

    id = Column(Integer, primary_key=True, index=True)
    teacher_id = Column(Integer, ForeignKey("teachers.id", ondelete="CASCADE"), nullable=False, index=True)
    student_id = Column(Integer, ForeignKey("students.id", ondelete="SET NULL"), nullable=True, index=True)
    student_name = Column(String(150), nullable=False)
    subject = Column(String(120), nullable=False)
    performance_level = Column(String(80), nullable=False)
    strengths = Column(Text, nullable=False)
    areas_needing_improvement = Column(Text, nullable=False)
    teacher_comments = Column(Text, nullable=True)
    feedback_text = Column(Text, nullable=False)
    generation_mode = Column(String(40), default="live_ai", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    teacher = relationship("Teacher", back_populates="feedback_entries")
    student = relationship("Student", back_populates="feedback_entries")


class SavedMaterial(Base):
    __tablename__ = "saved_materials"

    id = Column(Integer, primary_key=True, index=True)
    teacher_id = Column(Integer, ForeignKey("teachers.id", ondelete="CASCADE"), nullable=False, index=True)
    material_type = Column(String(50), nullable=False, index=True)  # lesson_plan, worksheet, assessment, differentiated
    reference_id = Column(Integer, nullable=False, index=True)
    title = Column(String(255), nullable=False)
    subject = Column(String(120), nullable=False, index=True)
    topic = Column(String(255), nullable=False)
    grade_level = Column(String(80), nullable=False)
    summary = Column(Text, nullable=True)
    generation_mode = Column(String(40), default="live_ai", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    teacher = relationship("Teacher", back_populates="saved_materials")


class ActivityHistory(Base):
    __tablename__ = "activity_history"

    id = Column(Integer, primary_key=True, index=True)
    teacher_id = Column(Integer, ForeignKey("teachers.id", ondelete="CASCADE"), nullable=False, index=True)
    action_type = Column(String(80), nullable=False)  # created, updated, deleted, generated
    entity_type = Column(String(80), nullable=False)  # lesson_plan, worksheet, assessment, differentiated, student, feedback, class
    entity_id = Column(Integer, nullable=True)
    description = Column(String(300), nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    teacher = relationship("Teacher", back_populates="activities")
