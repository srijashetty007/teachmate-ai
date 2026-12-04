from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.database.session import Base, SessionLocal, engine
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
    User,
    Worksheet,
)


def init_database() -> None:
    """Create all database tables and seed a sample teacher account if DB is empty."""
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_demo_teacher(db)
    finally:
        db.close()


def seed_demo_teacher(db: Session) -> None:
    """Seed an idempotent demo teacher account for hackathon/local demonstration."""
    demo_email = "demo.teacher@teachmate.ai"
    existing_user = db.query(User).filter(User.email == demo_email).first()
    if existing_user:
        return

    now = datetime.now(timezone.utc)

    user = User(
        email=demo_email,
        password_hash=hash_password("Teacher123!"),
        role="teacher",
        is_active=True,
    )
    db.add(user)
    db.flush()

    teacher = Teacher(
        user_id=user.id,
        full_name="Elena Vance",
        school_institution="Oakridge Preparatory Academy",
        subject_specialty="STEM & Middle School Science",
    )
    db.add(teacher)
    db.flush()

    # Classes
    class_a = Classroom(
        teacher_id=teacher.id,
        name="Grade 7 Science — Section A",
        grade_level="Grade 7",
        subject="Science",
        description="Mixed-ability life and physical science cohort.",
    )
    class_b = Classroom(
        teacher_id=teacher.id,
        name="Grade 8 Algebra Foundations",
        grade_level="Grade 8",
        subject="Mathematics",
        description="Core linear equations and problem-solving cohort.",
    )
    db.add_all([class_a, class_b])
    db.flush()

    # Students
    students = [
        Student(
            teacher_id=teacher.id,
            class_id=class_a.id,
            full_name="Maya Patel",
            email="maya.patel@oakridge.edu",
            grade_level="Grade 7",
            learning_level="Advanced",
            performance_score=93.5,
            attendance_rate=98.0,
            progress_summary="Consistently excels in lab inquiry and data synthesis.",
            notes="Enjoys extension challenges and peer mentoring.",
        ),
        Student(
            teacher_id=teacher.id,
            class_id=class_a.id,
            full_name="Lucas Bennett",
            email="lucas.bennett@oakridge.edu",
            grade_level="Grade 7",
            learning_level="Intermediate",
            performance_score=81.0,
            attendance_rate=94.0,
            progress_summary="Solid grasp of core concepts; working on scientific explanations.",
            notes="Benefits from structured graphic organizers.",
        ),
        Student(
            teacher_id=teacher.id,
            class_id=class_a.id,
            full_name="Sofia Morales",
            email="sofia.morales@oakridge.edu",
            grade_level="Grade 7",
            learning_level="Beginner",
            performance_score=69.5,
            attendance_rate=91.0,
            progress_summary="Improving steadily with visual scaffolds and vocabulary cards.",
            notes="Prefer hands-on models and check-ins during guided work.",
        ),
        Student(
            teacher_id=teacher.id,
            class_id=class_b.id,
            full_name="Ethan Brooks",
            email="ethan.brooks@oakridge.edu",
            grade_level="Grade 8",
            learning_level="Intermediate",
            performance_score=84.0,
            attendance_rate=96.0,
            progress_summary="Strong mental math; occasionally rushes multi-step equations.",
            notes="Remind to verify solutions by substitution.",
        ),
        Student(
            teacher_id=teacher.id,
            class_id=class_b.id,
            full_name="Aisha Rahman",
            email="aisha.rahman@oakridge.edu",
            grade_level="Grade 8",
            learning_level="Advanced",
            performance_score=96.0,
            attendance_rate=99.0,
            progress_summary="Mastered linear modeling and algebraic proofs.",
            notes="Ready for enrichment problems.",
        ),
        Student(
            teacher_id=teacher.id,
            class_id=class_b.id,
            full_name="Noah Kim",
            email="noah.kim@oakridge.edu",
            grade_level="Grade 8",
            learning_level="Beginner",
            performance_score=72.0,
            attendance_rate=89.0,
            progress_summary="Needs extra practice isolating variables with negative coefficients.",
            notes="Responds well to step-by-step worked examples.",
        ),
    ]
    db.add_all(students)
    db.flush()

    # Sample Lesson Plan
    lesson = LessonPlan(
        teacher_id=teacher.id,
        title="Photosynthesis & Cellular Energy Flow",
        subject="Science",
        topic="Photosynthesis",
        grade_level="Grade 7",
        duration="45 minutes",
        difficulty_level="Intermediate",
        teaching_style="Inquiry-Based",
        learning_objectives_input="Explain inputs and outputs of photosynthesis; model energy transformation in chloroplasts.",
        generation_mode="demo_fallback",
        created_at=now - timedelta(days=2),
        updated_at=now - timedelta(days=2),
        content={
            "lesson_title": "Photosynthesis & Cellular Energy Flow",
            "learning_objectives": [
                "Identify sunlight, water, and carbon dioxide as inputs of photosynthesis.",
                "Explain how glucose and oxygen are produced and used by living organisms.",
                "Construct a labeled diagram of energy transformation inside plant leaves.",
            ],
            "introduction": "Start with a time-lapse video of a seedling growing from a tiny seed and ask: 'Where does the plant's mass actually come from?'",
            "teaching_explanation": "Guide students through the light-capturing role of chlorophyll inside chloroplasts and connect the word equation to real leaf structures (stomata, xylem, chloroplasts).",
            "step_by_step_activities": [
                {"step": 1, "title": "Phenomenon Hook", "duration": "7 mins", "description": "Students predict what makes a tree gain weight over time."},
                {"step": 2, "title": "Interactive Mini-Lesson", "duration": "15 mins", "description": "Trace inputs and outputs using color-coded molecule cards."},
                {"step": 3, "title": "Leaf Model Lab Stations", "duration": "15 mins", "description": "Small groups map sunlight, CO2, and water pathways on leaf diagrams."},
                {"step": 4, "title": "Exit Ticket Check", "duration": "8 mins", "description": "Students write a 3-sentence summary explaining why plants need both light and CO2."},
            ],
            "required_materials": [
                "Leaf cross-section poster",
                "Color-coded molecule cards (CO2, H2O, O2, Glucose)",
                "Student science notebooks",
            ],
            "classroom_activities": [
                "Think-Pair-Share: Why do leaves look green?",
                "Molecule Rearrangement Puzzle in groups of 3",
            ],
            "assessment_questions": [
                "Write the word equation for photosynthesis.",
                "What would happen to glucose production if a plant's stomata stayed closed?",
            ],
            "homework": "Observe one plant at home or nearby and list three environmental factors helping it photosynthesize.",
            "expected_learning_outcomes": [
                "Students accurately model inputs and outputs of photosynthesis.",
                "Students connect plant survival to solar energy conversion.",
            ],
        },
    )
    db.add(lesson)
    db.flush()

    # Sample Worksheet
    worksheet = Worksheet(
        teacher_id=teacher.id,
        title="Linear Equations Practice Set",
        subject="Mathematics",
        topic="Solving Two-Step Linear Equations",
        grade_level="Grade 8",
        num_questions=4,
        difficulty_level="Intermediate",
        question_types=["mcq", "fill_in_blank", "true_false", "short_answer"],
        generation_mode="demo_fallback",
        created_at=now - timedelta(days=1),
        updated_at=now - timedelta(days=1),
        content={
            "title": "Linear Equations Practice Set",
            "instructions": "Solve each problem carefully and show all inverse operations.",
            "questions": [
                {
                    "id": 1,
                    "type": "mcq",
                    "question": "What is the solution to 3x + 5 = 20?",
                    "options": ["A. x = 3", "B. x = 5", "C. x = 7", "D. x = 15"],
                    "answer": "B. x = 5",
                    "explanation": "Subtract 5 from both sides (3x = 15), then divide by 3 (x = 5).",
                },
                {
                    "id": 2,
                    "type": "fill_in_blank",
                    "question": "To isolate x in 4x - 8 = 12, the first inverse operation is to ________ 8 to both sides.",
                    "options": None,
                    "answer": "add",
                    "explanation": "Addition undoes subtraction.",
                },
                {
                    "id": 3,
                    "type": "true_false",
                    "question": "True or False: x = -2 satisfies the equation 5x + 10 = 0.",
                    "options": ["True", "False"],
                    "answer": "True",
                    "explanation": "5(-2) + 10 = -10 + 10 = 0.",
                },
                {
                    "id": 4,
                    "type": "short_answer",
                    "question": "Solve 2(x - 3) = 14 and check your answer.",
                    "options": None,
                    "answer": "x = 10",
                    "explanation": "Divide by 2 -> x - 3 = 7 -> x = 10. Check: 2(10 - 3) = 14.",
                },
            ],
        },
    )
    db.add(worksheet)
    db.flush()

    # Sample Assessment
    assessment = Assessment(
        teacher_id=teacher.id,
        title="Unit Quiz: Ecosystems & Energy Transfer",
        subject="Science",
        topic="Ecosystems & Food Webs",
        grade_level="Grade 7",
        assessment_type="Quiz",
        difficulty_level="Intermediate",
        total_marks=15,
        generation_mode="demo_fallback",
        created_at=now - timedelta(days=3),
        updated_at=now - timedelta(days=3),
        content={
            "title": "Unit Quiz: Ecosystems & Energy Transfer",
            "instructions": "Answer all questions clearly. Total marks: 15.",
            "duration_minutes": 20,
            "questions": [
                {
                    "id": 1,
                    "type": "mcq",
                    "question": "Which organisms convert solar energy into chemical energy at the base of a food web?",
                    "options": ["A. Primary consumers", "B. Producers", "C. Decomposers", "D. Secondary consumers"],
                    "marks": 3,
                    "answer": "B. Producers",
                    "rubric": "3 marks for correct option.",
                },
                {
                    "id": 2,
                    "type": "short_answer",
                    "question": "Explain why only about 10% of energy passes from one trophic level to the next.",
                    "options": None,
                    "marks": 5,
                    "answer": "Most energy is used for life processes (movement, growth, respiration) or released as heat.",
                    "rubric": "3 marks for mentioning heat/life processes, 2 marks for clarity.",
                },
                {
                    "id": 3,
                    "type": "long_answer",
                    "question": "Predict two ecological impacts if all apex predators were removed from a forest food web.",
                    "options": None,
                    "marks": 7,
                    "answer": "Herbivore populations surge, causing overgrazing and reduced plant biodiversity, destabilizing soil and smaller species.",
                    "rubric": "4 marks for trophic cascade cause-effect, 3 marks for ecological evidence.",
                },
            ],
        },
    )
    db.add(assessment)
    db.flush()

    # Sample Differentiated Activity
    diff = DifferentiatedActivity(
        teacher_id=teacher.id,
        title="Differentiated Pack: Fractions & Ratios",
        subject="Mathematics",
        topic="Ratios and Proportional Reasoning",
        grade_level="Grade 7",
        learning_goals="Represent ratios visually, compute equivalent ratios, and solve multi-step proportion problems.",
        generation_mode="demo_fallback",
        created_at=now - timedelta(days=1),
        updated_at=now - timedelta(days=1),
        content={
            "title": "Differentiated Pack: Fractions & Ratios",
            "beginner": {
                "level_name": "Beginner (Foundational Support)",
                "summary": "Visual ratio strips and step-by-step equivalent ratio tables.",
                "explanation": "A ratio compares two quantities side by side, like 2 red tiles for every 3 blue tiles.",
                "activities": ["Color-tile ratio building mat", "Guided 2-column ratio table"],
                "questions": [
                    {"question": "If there are 2 apples and 3 oranges, what is the ratio of apples to oranges?", "answer": "2:3", "hint": "List apples first, then oranges."}
                ],
                "support_notes": ["Provide physical counters or color tiles.", "Highlight the order of words in the prompt."],
            },
            "intermediate": {
                "level_name": "Intermediate (Grade-Level Core)",
                "summary": "Scaling recipes and unit-rate word problems.",
                "explanation": "Equivalent ratios scale both quantities by the same nonzero multiplier or divisor.",
                "activities": ["Class recipe scaling challenge", "Double number line partner task"],
                "questions": [
                    {"question": "A paint mix uses 3 parts blue to 5 parts yellow. How much yellow is needed for 12 parts blue?", "answer": "20 parts yellow", "hint": "Multiply both parts by 4."}
                ],
                "support_notes": ["Encourage students to show the scale factor arrow."],
            },
            "advanced": {
                "level_name": "Advanced (Extension & Mastery)",
                "summary": "Multi-step ratio comparisons and algebraic proportions.",
                "explanation": "Compare competing unit rates across changing constraints and justify optimal choices.",
                "activities": ["Best-buy consumer comparison inquiry", "Design a 3-ingredient proportional mixture puzzle"],
                "questions": [
                    {"question": "Two blends have sugar-to-water ratios of 2:5 and 3:7. Which is sweeter and why?", "answer": "3:7 is sweeter (3/7 ≈ 0.429 > 2/5 = 0.40).", "hint": "Compare common denominators or decimals."}
                ],
                "support_notes": ["Challenge students to prove their comparison two different ways."],
            },
        },
    )
    db.add(diff)
    db.flush()

    # Sample Feedback
    fb = GeneratedFeedback(
        teacher_id=teacher.id,
        student_id=students[1].id,
        student_name=students[1].full_name,
        subject="Science",
        performance_level="Intermediate",
        strengths="Active participation in lab observations and accurate data collection.",
        areas_needing_improvement="Explaining scientific reasoning using complete evidence-based sentences.",
        teacher_comments="Keep asking thoughtful questions during group labs!",
        feedback_text=(
            "Dear Lucas,\n\nThank you for your curiosity and teamwork in Science! Your strengths in active "
            "lab participation and accurate data recording make you a reliable collaborator during investigations.\n\n"
            "As we move forward, let's focus on turning your observations into complete evidence-based explanations. "
            "Before turning in lab responses, try using the 'Claim -> Evidence -> Reasoning' checklist. Keep asking "
            "thoughtful questions during group labs!"
        ),
        generation_mode="demo_fallback",
        created_at=now - timedelta(days=1),
    )
    db.add(fb)

    # Saved Materials unified index
    db.add_all([
        SavedMaterial(
            teacher_id=teacher.id,
            material_type="lesson_plan",
            reference_id=lesson.id,
            title=lesson.title,
            subject=lesson.subject,
            topic=lesson.topic,
            grade_level=lesson.grade_level,
            summary="45-minute inquiry-based lesson on plant energy transformation.",
            generation_mode=lesson.generation_mode,
            created_at=lesson.created_at,
            updated_at=lesson.updated_at,
        ),
        SavedMaterial(
            teacher_id=teacher.id,
            material_type="worksheet",
            reference_id=worksheet.id,
            title=worksheet.title,
            subject=worksheet.subject,
            topic=worksheet.topic,
            grade_level=worksheet.grade_level,
            summary="4-question mixed-format practice worksheet with answer key.",
            generation_mode=worksheet.generation_mode,
            created_at=worksheet.created_at,
            updated_at=worksheet.updated_at,
        ),
        SavedMaterial(
            teacher_id=teacher.id,
            material_type="assessment",
            reference_id=assessment.id,
            title=assessment.title,
            subject=assessment.subject,
            topic=assessment.topic,
            grade_level=assessment.grade_level,
            summary="15-mark quiz covering trophic levels and ecosystem stability.",
            generation_mode=assessment.generation_mode,
            created_at=assessment.created_at,
            updated_at=assessment.updated_at,
        ),
        SavedMaterial(
            teacher_id=teacher.id,
            material_type="differentiated",
            reference_id=diff.id,
            title=diff.title,
            subject=diff.subject,
            topic=diff.topic,
            grade_level=diff.grade_level,
            summary="Beginner, Intermediate, and Advanced tiered activities on ratios.",
            generation_mode=diff.generation_mode,
            created_at=diff.created_at,
            updated_at=diff.updated_at,
        ),
    ])

    # Activity History across recent days
    db.add_all([
        ActivityHistory(
            teacher_id=teacher.id,
            action_type="created",
            entity_type="assessment",
            entity_id=assessment.id,
            description="Created assessment: Unit Quiz: Ecosystems & Energy Transfer",
            created_at=now - timedelta(days=3),
        ),
        ActivityHistory(
            teacher_id=teacher.id,
            action_type="created",
            entity_type="lesson_plan",
            entity_id=lesson.id,
            description="Saved lesson plan: Photosynthesis & Cellular Energy Flow",
            created_at=now - timedelta(days=2),
        ),
        ActivityHistory(
            teacher_id=teacher.id,
            action_type="created",
            entity_type="worksheet",
            entity_id=worksheet.id,
            description="Saved worksheet: Linear Equations Practice Set",
            created_at=now - timedelta(days=1, hours=3),
        ),
        ActivityHistory(
            teacher_id=teacher.id,
            action_type="created",
            entity_type="differentiated",
            entity_id=diff.id,
            description="Saved differentiated learning pack: Ratios and Proportional Reasoning",
            created_at=now - timedelta(days=1),
        ),
        ActivityHistory(
            teacher_id=teacher.id,
            action_type="created",
            entity_type="feedback",
            entity_id=fb.id,
            description="Saved personalized feedback for Lucas Bennett (Science)",
            created_at=now - timedelta(hours=5),
        ),
    ])

    db.commit()
