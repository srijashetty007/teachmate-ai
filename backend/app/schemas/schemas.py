from datetime import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, EmailStr, Field, model_validator


# ── Authentication ──────────────────────────────────────────────────────────

class SignupRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=150)
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=128)
    confirm_password: str = Field(..., min_length=6, max_length=128)
    school_institution: Optional[str] = Field(None, max_length=255)
    subject_specialty: Optional[str] = Field(None, max_length=150)

    @model_validator(mode="after")
    def passwords_match(self) -> "SignupRequest":
        if self.password != self.confirm_password:
            raise ValueError("Passwords do not match.")
        return self


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1)


class TeacherProfile(BaseModel):
    id: int
    user_id: int
    email: str
    full_name: str
    school_institution: Optional[str] = None
    subject_specialty: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    teacher: TeacherProfile


# ── Lesson Planner ──────────────────────────────────────────────────────────

class LessonStep(BaseModel):
    step: int
    title: str
    duration: str
    description: str


class LessonContent(BaseModel):
    lesson_title: str
    learning_objectives: List[str]
    introduction: str
    teaching_explanation: str
    step_by_step_activities: List[LessonStep]
    required_materials: List[str]
    classroom_activities: List[str]
    assessment_questions: List[str]
    homework: str
    expected_learning_outcomes: List[str]


class LessonGenerateRequest(BaseModel):
    subject: str = Field(..., min_length=2, max_length=120)
    topic: str = Field(..., min_length=2, max_length=255)
    grade_level: str = Field(..., min_length=1, max_length=80)
    learning_objectives: str = Field(..., min_length=3)
    duration: str = Field(..., min_length=2, max_length=80)
    difficulty_level: str = Field(..., min_length=2, max_length=60)
    teaching_style: str = Field(..., min_length=2, max_length=100)


class LessonGeneratedResponse(BaseModel):
    subject: str
    topic: str
    grade_level: str
    duration: str
    difficulty_level: str
    teaching_style: str
    learning_objectives_input: str
    content: LessonContent
    generation_mode: str
    model_used: str
    ai_notice: Optional[str] = None


class LessonSaveRequest(BaseModel):
    title: str = Field(..., min_length=2, max_length=255)
    subject: str = Field(..., min_length=2, max_length=120)
    topic: str = Field(..., min_length=2, max_length=255)
    grade_level: str = Field(..., min_length=1, max_length=80)
    duration: str = Field(..., min_length=2, max_length=80)
    difficulty_level: str = Field(..., min_length=2, max_length=60)
    teaching_style: str = Field(..., min_length=2, max_length=100)
    learning_objectives_input: str = Field(..., min_length=1)
    content: LessonContent
    generation_mode: str = "live_ai"


class LessonUpdateRequest(BaseModel):
    title: Optional[str] = Field(None, min_length=2, max_length=255)
    subject: Optional[str] = None
    topic: Optional[str] = None
    grade_level: Optional[str] = None
    duration: Optional[str] = None
    difficulty_level: Optional[str] = None
    teaching_style: Optional[str] = None
    learning_objectives_input: Optional[str] = None
    content: Optional[LessonContent] = None


class LessonResponse(BaseModel):
    id: int
    teacher_id: int
    title: str
    subject: str
    topic: str
    grade_level: str
    duration: str
    difficulty_level: str
    teaching_style: str
    learning_objectives_input: str
    content: Dict[str, Any]
    generation_mode: str
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# ── Worksheet Generator ─────────────────────────────────────────────────────

class WorksheetQuestion(BaseModel):
    id: int
    type: str  # mcq, fill_in_blank, true_false, short_answer, long_answer
    question: str
    options: Optional[List[str]] = None
    answer: str
    explanation: Optional[str] = None


class WorksheetContent(BaseModel):
    title: str
    instructions: str
    questions: List[WorksheetQuestion]


class WorksheetGenerateRequest(BaseModel):
    subject: str = Field(..., min_length=2, max_length=120)
    topic: str = Field(..., min_length=2, max_length=255)
    grade_level: str = Field(..., min_length=1, max_length=80)
    num_questions: int = Field(..., ge=1, le=25)
    question_types: List[str] = Field(..., min_length=1)
    difficulty_level: str = Field(..., min_length=2, max_length=60)


class WorksheetGeneratedResponse(BaseModel):
    subject: str
    topic: str
    grade_level: str
    num_questions: int
    question_types: List[str]
    difficulty_level: str
    content: WorksheetContent
    generation_mode: str
    model_used: str
    ai_notice: Optional[str] = None


class WorksheetSaveRequest(BaseModel):
    title: str = Field(..., min_length=2, max_length=255)
    subject: str
    topic: str
    grade_level: str
    num_questions: int
    difficulty_level: str
    question_types: List[str]
    content: WorksheetContent
    generation_mode: str = "live_ai"


class WorksheetUpdateRequest(BaseModel):
    title: Optional[str] = None
    subject: Optional[str] = None
    topic: Optional[str] = None
    grade_level: Optional[str] = None
    difficulty_level: Optional[str] = None
    question_types: Optional[List[str]] = None
    content: Optional[WorksheetContent] = None


class WorksheetResponse(BaseModel):
    id: int
    teacher_id: int
    title: str
    subject: str
    topic: str
    grade_level: str
    num_questions: int
    difficulty_level: str
    question_types: List[str]
    content: Dict[str, Any]
    generation_mode: str
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# ── Assessment Generator ────────────────────────────────────────────────────

class AssessmentQuestionConfig(BaseModel):
    type: str  # mcq, true_false, short_answer, long_answer, fill_in_blank
    count: int = Field(..., ge=1, le=15)
    marks_per_question: int = Field(..., ge=1, le=50)


class AssessmentQuestion(BaseModel):
    id: int
    type: str
    question: str
    options: Optional[List[str]] = None
    marks: int = Field(..., ge=1)
    answer: str
    rubric: Optional[str] = None


class AssessmentContent(BaseModel):
    title: str
    instructions: str
    duration_minutes: int
    questions: List[AssessmentQuestion]


class AssessmentGenerateRequest(BaseModel):
    subject: str = Field(..., min_length=2, max_length=120)
    topic: str = Field(..., min_length=2, max_length=255)
    grade_level: str = Field(..., min_length=1, max_length=80)
    assessment_type: str = Field(..., min_length=2, max_length=80)
    difficulty_level: str = Field(..., min_length=2, max_length=60)
    question_configs: List[AssessmentQuestionConfig] = Field(..., min_length=1)


class AssessmentGeneratedResponse(BaseModel):
    subject: str
    topic: str
    grade_level: str
    assessment_type: str
    difficulty_level: str
    total_marks: int
    content: AssessmentContent
    generation_mode: str
    model_used: str
    ai_notice: Optional[str] = None


class AssessmentSaveRequest(BaseModel):
    title: str = Field(..., min_length=2, max_length=255)
    subject: str
    topic: str
    grade_level: str
    assessment_type: str
    difficulty_level: str
    content: AssessmentContent
    generation_mode: str = "live_ai"


class AssessmentUpdateRequest(BaseModel):
    title: Optional[str] = None
    subject: Optional[str] = None
    topic: Optional[str] = None
    grade_level: Optional[str] = None
    assessment_type: Optional[str] = None
    difficulty_level: Optional[str] = None
    content: Optional[AssessmentContent] = None


class AssessmentResponse(BaseModel):
    id: int
    teacher_id: int
    title: str
    subject: str
    topic: str
    grade_level: str
    assessment_type: str
    difficulty_level: str
    total_marks: int
    content: Dict[str, Any]
    generation_mode: str
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# ── Differentiated Learning Module ──────────────────────────────────────────

class TierQuestion(BaseModel):
    question: str
    answer: str
    hint: Optional[str] = None


class DifferentiationTier(BaseModel):
    level_name: str
    summary: str
    explanation: str
    activities: List[str]
    questions: List[TierQuestion]
    support_notes: List[str]  # Scaffolding for Beginner, Practice tips for Intermediate, Extension tasks for Advanced


class DifferentiationContent(BaseModel):
    title: str
    beginner: DifferentiationTier
    intermediate: DifferentiationTier
    advanced: DifferentiationTier


class DifferentiationGenerateRequest(BaseModel):
    subject: str = Field(..., min_length=2, max_length=120)
    topic: str = Field(..., min_length=2, max_length=255)
    grade_level: str = Field(..., min_length=1, max_length=80)
    learning_goals: str = Field(..., min_length=3)


class DifferentiationGeneratedResponse(BaseModel):
    subject: str
    topic: str
    grade_level: str
    learning_goals: str
    content: DifferentiationContent
    generation_mode: str
    model_used: str
    ai_notice: Optional[str] = None


class DifferentiationSaveRequest(BaseModel):
    title: str = Field(..., min_length=2, max_length=255)
    subject: str
    topic: str
    grade_level: str
    learning_goals: str
    content: DifferentiationContent
    generation_mode: str = "live_ai"


class DifferentiationUpdateRequest(BaseModel):
    title: Optional[str] = None
    subject: Optional[str] = None
    topic: Optional[str] = None
    grade_level: Optional[str] = None
    learning_goals: Optional[str] = None
    content: Optional[DifferentiationContent] = None


class DifferentiationResponse(BaseModel):
    id: int
    teacher_id: int
    title: str
    subject: str
    topic: str
    grade_level: str
    learning_goals: str
    content: Dict[str, Any]
    generation_mode: str
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# ── Classes & Students ──────────────────────────────────────────────────────

class ClassroomCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=150)
    grade_level: str = Field(..., min_length=1, max_length=80)
    subject: str = Field(..., min_length=1, max_length=120)
    description: Optional[str] = None


class ClassroomUpdate(BaseModel):
    name: Optional[str] = None
    grade_level: Optional[str] = None
    subject: Optional[str] = None
    description: Optional[str] = None


class ClassroomResponse(BaseModel):
    id: int
    teacher_id: int
    name: str
    grade_level: str
    subject: str
    description: Optional[str] = None
    student_count: int = 0
    created_at: datetime

    model_config = {"from_attributes": True}


class StudentCreate(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=150)
    email: Optional[str] = None
    class_id: Optional[int] = None
    grade_level: str = Field(..., min_length=1, max_length=80)
    learning_level: str = Field(default="Intermediate")
    performance_score: float = Field(default=75.0, ge=0.0, le=100.0)
    attendance_rate: float = Field(default=95.0, ge=0.0, le=100.0)
    progress_summary: Optional[str] = None
    notes: Optional[str] = None


class StudentUpdate(BaseModel):
    full_name: Optional[str] = None
    email: Optional[str] = None
    class_id: Optional[int] = None
    grade_level: Optional[str] = None
    learning_level: Optional[str] = None
    performance_score: Optional[float] = Field(None, ge=0.0, le=100.0)
    attendance_rate: Optional[float] = Field(None, ge=0.0, le=100.0)
    progress_summary: Optional[str] = None
    notes: Optional[str] = None


class StudentResponse(BaseModel):
    id: int
    teacher_id: int
    class_id: Optional[int] = None
    class_name: Optional[str] = None
    full_name: str
    email: Optional[str] = None
    grade_level: str
    learning_level: str
    performance_score: float
    attendance_rate: float
    progress_summary: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# ── Feedback Generator ──────────────────────────────────────────────────────

class FeedbackGenerateRequest(BaseModel):
    student_id: Optional[int] = None
    student_name: str = Field(..., min_length=2, max_length=150)
    subject: str = Field(..., min_length=2, max_length=120)
    performance_level: str = Field(..., min_length=2, max_length=80)
    strengths: str = Field(..., min_length=3)
    areas_needing_improvement: str = Field(..., min_length=3)
    teacher_comments: Optional[str] = None


class FeedbackGeneratedResponse(BaseModel):
    student_id: Optional[int] = None
    student_name: str
    subject: str
    performance_level: str
    strengths: str
    areas_needing_improvement: str
    teacher_comments: Optional[str] = None
    feedback_text: str
    generation_mode: str
    model_used: str
    ai_notice: Optional[str] = None


class FeedbackSaveRequest(BaseModel):
    student_id: Optional[int] = None
    student_name: str
    subject: str
    performance_level: str
    strengths: str
    areas_needing_improvement: str
    teacher_comments: Optional[str] = None
    feedback_text: str = Field(..., min_length=5)
    generation_mode: str = "live_ai"


class FeedbackUpdateRequest(BaseModel):
    feedback_text: Optional[str] = None
    performance_level: Optional[str] = None
    strengths: Optional[str] = None
    areas_needing_improvement: Optional[str] = None
    teacher_comments: Optional[str] = None


class FeedbackResponse(BaseModel):
    id: int
    teacher_id: int
    student_id: Optional[int] = None
    student_name: str
    subject: str
    performance_level: str
    strengths: str
    areas_needing_improvement: str
    teacher_comments: Optional[str] = None
    feedback_text: str
    generation_mode: str
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# ── Saved Materials & Dashboard ─────────────────────────────────────────────

class SavedMaterialResponse(BaseModel):
    id: int
    teacher_id: int
    material_type: str
    reference_id: int
    title: str
    subject: str
    topic: str
    grade_level: str
    summary: Optional[str] = None
    generation_mode: str
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class ActivityItemResponse(BaseModel):
    id: int
    action_type: str
    entity_type: str
    entity_id: Optional[int] = None
    description: str
    created_at: datetime

    model_config = {"from_attributes": True}


class WeeklyActivityPoint(BaseModel):
    day: str
    date: str
    lessons: int
    worksheets: int
    assessments: int
    other: int
    total: int


class DashboardStatsResponse(BaseModel):
    teacher_name: str
    school_institution: Optional[str] = None
    total_lesson_plans: int
    total_worksheets: int
    total_assessments: int
    total_differentiated: int
    total_students: int
    total_classes: int
    total_feedback: int
    weekly_activity: List[WeeklyActivityPoint]
    recent_materials: List[SavedMaterialResponse]
    recent_activities: List[ActivityItemResponse]
