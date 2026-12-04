import json
import logging
import re
from typing import Any, Dict, List, Optional, Tuple

import httpx

from app.core.config import get_settings
from app.schemas.schemas import (
    AssessmentContent,
    AssessmentGenerateRequest,
    AssessmentQuestion,
    DifferentiationContent,
    DifferentiationGenerateRequest,
    DifferentiationTier,
    FeedbackGenerateRequest,
    LessonContent,
    LessonGenerateRequest,
    LessonStep,
    TierQuestion,
    WorksheetContent,
    WorksheetGenerateRequest,
    WorksheetQuestion,
)

logger = logging.getLogger(__name__)


def _extract_json_block(text: str) -> Dict[str, Any]:
    """Extract JSON object from raw LLM response text."""
    cleaned = text.strip()
    fence_match = re.search(r"```(?:json)?\s*([\s\S]*?)```", cleaned)
    if fence_match:
        cleaned = fence_match.group(1).strip()
    return json.loads(cleaned)


async def _call_gemini_json(prompt: str) -> Tuple[Optional[Dict[str, Any]], Optional[str]]:
    """
    Call Google Gemini REST API requesting JSON output.
    Returns (parsed_json, error_reason). If error_reason is None, call succeeded.
    """
    settings = get_settings()
    api_key = (settings.GEMINI_API_KEY or "").strip()
    if not api_key:
        return None, "Gemini API key is not configured in environment variables."

    model = (settings.GEMINI_MODEL or "gemini-2.5-flash").strip()
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"

    payload = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {
            "temperature": 0.7,
            "responseMimeType": "application/json",
        },
    }

    try:
        async with httpx.AsyncClient(timeout=45.0) as client:
            resp = await client.post(url, params={"key": api_key}, json=payload)
            if resp.status_code != 200:
                logger.warning("Gemini API error %s: %s", resp.status_code, resp.text[:300])
                return None, f"Gemini API returned status {resp.status_code}."
            data = resp.json()
            candidates = data.get("candidates") or []
            if not candidates:
                return None, "Gemini API returned no candidates."
            parts = candidates[0].get("content", {}).get("parts", [])
            raw_text = "".join(part.get("text", "") for part in parts)
            if not raw_text.strip():
                return None, "Gemini API returned empty content."
            parsed = _extract_json_block(raw_text)
            return parsed, None
    except Exception as exc:
        logger.warning("Gemini API call failed: %s", exc)
        return None, f"Gemini API unavailable ({type(exc).__name__})."


async def _call_gemini_text(prompt: str) -> Tuple[Optional[str], Optional[str]]:
    """Call Google Gemini REST API for plain/markdown text output."""
    settings = get_settings()
    api_key = (settings.GEMINI_API_KEY or "").strip()
    if not api_key:
        return None, "Gemini API key is not configured in environment variables."

    model = (settings.GEMINI_MODEL or "gemini-2.5-flash").strip()
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"

    payload = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {"temperature": 0.7},
    }

    try:
        async with httpx.AsyncClient(timeout=45.0) as client:
            resp = await client.post(url, params={"key": api_key}, json=payload)
            if resp.status_code != 200:
                return None, f"Gemini API returned status {resp.status_code}."
            data = resp.json()
            candidates = data.get("candidates") or []
            if not candidates:
                return None, "Gemini API returned no candidates."
            parts = candidates[0].get("content", {}).get("parts", [])
            raw_text = "".join(part.get("text", "") for part in parts).strip()
            if not raw_text:
                return None, "Gemini API returned empty text."
            return raw_text, None
    except Exception as exc:
        logger.warning("Gemini API text call failed: %s", exc)
        return None, f"Gemini API unavailable ({type(exc).__name__})."


# ── Demo Fallback Builders (Strictly labeled as demo_fallback) ──────────────

def _build_demo_lesson(req: LessonGenerateRequest) -> LessonContent:
    objectives = [
        line.strip("•- ")
        for line in re.split(r"[\n;]+", req.learning_objectives)
        if line.strip()
    ]
    if not objectives:
        objectives = [
            f"Explain core concepts of {req.topic} in {req.subject}.",
            f"Apply {req.topic} principles to {req.grade_level} level problems.",
            "Collaborate with peers to analyze real-world examples.",
        ]

    return LessonContent(
        lesson_title=f"{req.topic}: Guided {req.teaching_style} Lesson ({req.grade_level})",
        learning_objectives=objectives,
        introduction=(
            f"Begin the {req.duration} {req.subject} session by connecting {req.topic} to a familiar "
            f"real-world scenario appropriate for {req.grade_level} learners. Ask students a brief "
            f"two-minute hook question to surface prior knowledge and frame why {req.topic} matters."
        ),
        teaching_explanation=(
            f"Using a {req.teaching_style.lower()} approach calibrated to {req.difficulty_level.lower()} "
            f"rigor, introduce the foundational principles of {req.topic}. Break the concept into three "
            f"clear chunks: (1) core definitions and visual anchors, (2) worked examples walked through "
            f"step-by-step on the board, and (3) common misconceptions to watch out for. Pause every "
            f"5–7 minutes for quick thumbs-up/sideways checks for understanding."
        ),
        step_by_step_activities=[
            LessonStep(
                step=1,
                title="Warm-Up & Concept Hook",
                duration="8 mins",
                description=f"Display a thought-provoking prompt on {req.topic}. Have pairs discuss for 2 minutes and share initial ideas.",
            ),
            LessonStep(
                step=2,
                title=f"Mini-Lesson ({req.teaching_style})",
                duration="15 mins",
                description=f"Model key {req.topic} strategies using visual diagrams and annotated examples tailored for {req.grade_level}.",
            ),
            LessonStep(
                step=3,
                title="Guided Practice & Peer Stations",
                duration="15 mins",
                description=f"Students work in small mixed-ability groups on structured {req.topic} tasks while the teacher circulates with targeted prompts.",
            ),
            LessonStep(
                step=4,
                title="Synthesis & Exit Check",
                duration="7 mins",
                description=f"Review key takeaways together and complete a quick formative check covering {req.topic}.",
            ),
        ],
        required_materials=[
            "Whiteboard or interactive display & markers",
            f"Printed {req.topic} guided notes & graphic organizer",
            "Student notebooks and highlighters",
            "Exit ticket slips or digital poll tool",
        ],
        classroom_activities=[
            f"Think-Pair-Share: Identify one real-world application of {req.topic} and justify why it fits.",
            f"Error Analysis Challenge: Spot and fix two intentional mistakes in a sample {req.topic} solution.",
            f"Concept Mapping: Connect {req.topic} vocabulary to prior {req.subject} units.",
        ],
        assessment_questions=[
            f"In your own words, what is the primary idea behind {req.topic}?",
            f"Demonstrate how to solve or analyze a {req.difficulty_level.lower()}-level {req.topic} scenario.",
            f"What is one common pitfall when working with {req.topic}, and how can you avoid it?",
        ],
        homework=(
            f"Complete the 5-question {req.topic} reflection sheet and bring one real-life example "
            f"or question to share at the start of the next {req.subject} class."
        ),
        expected_learning_outcomes=[
            f"Students accurately define and apply core principles of {req.topic}.",
            f"Students demonstrate measurable progress toward: {objectives[0]}.",
            "Students can explain their reasoning clearly during class discussion and exit checks.",
        ],
    )


def _demo_question_by_type(
    q_id: int, q_type: str, topic: str, subject: str, grade: str, difficulty: str
) -> Tuple[str, Optional[List[str]], str, str]:
    normalized = q_type.lower().strip()
    if normalized in ("mcq", "multiple_choice", "multiple choice"):
        return (
            f"Which statement best describes a key principle of {topic} in {grade} {subject} (Item #{q_id})?",
            [
                f"A. It establishes a structured relationship within {topic}.",
                f"B. It operates independently of any {subject} principles.",
                f"C. It only applies outside {grade} coursework.",
                f"D. None of the above apply to {topic}.",
            ],
            f"A. It establishes a structured relationship within {topic}.",
            f"Core {topic} concepts rely on structured relationships studied in {subject}.",
        )
    if normalized in ("fill_in_blank", "fill_in_the_blanks", "fill in the blanks", "fill-in-the-blank"):
        return (
            f"In {subject}, understanding ________ is essential when analyzing {topic} at the {difficulty.lower()} level (Item #{q_id}).",
            None,
            f"the foundational principles of {topic}",
            f"Focuses on identifying key vocabulary and core mechanisms in {topic}.",
        )
    if normalized in ("true_false", "true or false", "true/false"):
        is_true = q_id % 2 == 1
        statement = (
            f"True or False: Mastering {topic} helps students solve broader {subject} problems systematically (Item #{q_id})."
            if is_true
            else f"True or False: {topic} has no practical connections to real-world {subject} applications (Item #{q_id})."
        )
        return (
            statement,
            ["True", "False"],
            "True" if is_true else "False",
            f"Demonstrates conceptual understanding of {topic} relevance.",
        )
    if normalized in ("long_answer", "long answer", "essay"):
        return (
            f"Analyze a real-world situation where {topic} plays a critical role. Explain the underlying {subject} concepts step-by-step and evaluate the outcome (Item #{q_id}).",
            None,
            f"Responses should define {topic}, present a clear real-world example, walk through the {subject} reasoning accurately, and draw a supported conclusion.",
            f"Evaluates depth of reasoning, organization, and synthesis at {grade} level.",
        )
    # Default: short_answer
    return (
        f"Briefly explain one key concept of {topic} and provide a concrete {grade} {subject} example (Item #{q_id}).",
        None,
        f"A strong answer clearly states a core rule or feature of {topic} and pairs it with an accurate {subject} example.",
        f"Checks concise recall and applied understanding of {topic}.",
    )


def _build_demo_worksheet(req: WorksheetGenerateRequest) -> WorksheetContent:
    questions: List[WorksheetQuestion] = []
    types = req.question_types or ["mcq", "short_answer"]
    for i in range(1, req.num_questions + 1):
        q_type = types[(i - 1) % len(types)]
        q_text, options, answer, explanation = _demo_question_by_type(
            i, q_type, req.topic, req.subject, req.grade_level, req.difficulty_level
        )
        questions.append(
            WorksheetQuestion(
                id=i,
                type=q_type,
                question=q_text,
                options=options,
                answer=answer,
                explanation=explanation,
            )
        )

    return WorksheetContent(
        title=f"{req.topic} Practice Worksheet — {req.grade_level} ({req.difficulty_level})",
        instructions=(
            f"Read each question carefully. This {req.subject} worksheet covers {req.topic} "
            f"and is designed for {req.grade_level} students at a {req.difficulty_level.lower()} level. "
            f"Show your reasoning where applicable."
        ),
        questions=questions,
    )


def _build_demo_assessment(req: AssessmentGenerateRequest) -> AssessmentContent:
    questions: List[AssessmentQuestion] = []
    q_idx = 1
    for cfg in req.question_configs:
        for _ in range(cfg.count):
            q_text, options, answer, rubric = _demo_question_by_type(
                q_idx, cfg.type, req.topic, req.subject, req.grade_level, req.difficulty_level
            )
            questions.append(
                AssessmentQuestion(
                    id=q_idx,
                    type=cfg.type,
                    question=q_text,
                    options=options,
                    marks=cfg.marks_per_question,
                    answer=answer,
                    rubric=rubric,
                )
            )
            q_idx += 1

    duration = max(15, len(questions) * 4)
    return AssessmentContent(
        title=f"{req.subject} {req.assessment_type}: {req.topic} ({req.grade_level})",
        instructions=(
            f"Attempt all {len(questions)} questions. Marks for each question are indicated in brackets. "
            f"Write clearly and manage your time across sections."
        ),
        duration_minutes=duration,
        questions=questions,
    )


def _build_demo_differentiation(req: DifferentiationGenerateRequest) -> DifferentiationContent:
    return DifferentiationContent(
        title=f"Differentiated Learning Pack: {req.topic} ({req.grade_level})",
        beginner=DifferentiationTier(
            level_name="Beginner (Foundational Support)",
            summary=f"Scaffolded entry into {req.topic} with concrete visuals, plain language, and guided prompts.",
            explanation=(
                f"Introduces {req.topic} using everyday language and step-by-step visual anchors. "
                f"Focuses on one core idea at a time so {req.grade_level} learners build confidence toward: {req.learning_goals}."
            ),
            activities=[
                f"Vocabulary Matching Cards: Pair 6 essential {req.topic} terms with simple definitions and pictures.",
                f"Guided Fill-in Chart: Complete a partially filled {req.topic} organizer with a partner.",
            ],
            questions=[
                TierQuestion(
                    question=f"What is the main purpose of {req.topic} in simple terms?",
                    answer=f"It helps us understand and organize key ideas in {req.subject}.",
                    hint="Think back to the warm-up example we discussed in class.",
                ),
                TierQuestion(
                    question=f"Identify one everyday example connected to {req.topic}.",
                    answer=f"Any accurate real-world observation linked to {req.topic}.",
                    hint="Look at the first picture on your reference sheet.",
                ),
            ],
            support_notes=[
                "Provide a printed word bank and sentence starters ('I noticed that...', 'This shows...').",
                "Check in after the first 5 minutes to verify students understand the starter example.",
            ],
        ),
        intermediate=DifferentiationTier(
            level_name="Intermediate (Grade-Level Core)",
            summary=f"Balanced conceptual explanation and applied practice aligned to {req.grade_level} standards.",
            explanation=(
                f"Connects foundational {req.topic} vocabulary to multi-step reasoning and standard {req.subject} "
                f"applications. Directly targets the teacher's goal: {req.learning_goals}."
            ),
            activities=[
                f"Applied Case Study: Work in pairs to solve two structured {req.topic} scenarios and justify each step.",
                f"Compare & Contrast Matrix: Show how {req.topic} behaves under two different conditions.",
            ],
            questions=[
                TierQuestion(
                    question=f"Explain how two key components of {req.topic} interact in a standard {req.subject} problem.",
                    answer=f"Answers should clearly link both components with cause-and-effect {req.subject} reasoning.",
                    hint="Use your notes on the main process steps.",
                ),
                TierQuestion(
                    question=f"Solve an applied {req.topic} prompt and explain why your strategy works.",
                    answer=f"Correct solution accompanied by a 2–3 sentence justification.",
                    hint="Verify each step against the worked class example.",
                ),
            ],
            support_notes=[
                "Encourage students to compare methods with a table partner before finalizing answers.",
                "Prompt students to label key evidence or reasoning steps.",
            ],
        ),
        advanced=DifferentiationTier(
            level_name="Advanced (Extension & Mastery)",
            summary=f"Open-ended synthesis, critical analysis, and non-routine problem solving on {req.topic}.",
            explanation=(
                f"Challenges ready learners to evaluate edge cases, critique flawed arguments, and transfer "
                f"{req.topic} principles to unfamiliar cross-curricular contexts beyond basic {req.learning_goals}."
            ),
            activities=[
                f"Critique & Redesign Task: Evaluate an incomplete or biased {req.topic} argument and propose a rigorous revision.",
                f"Independent Mini-Investigation: Design an original {req.subject} problem or experiment demonstrating {req.topic}.",
            ],
            questions=[
                TierQuestion(
                    question=f"What happens when a key assumption in {req.topic} changes? Defend your prediction with evidence.",
                    answer=f"Students analyze the boundary condition, trace systemic impacts, and justify their prediction with {req.subject} principles.",
                    hint="Consider counterexamples or extreme cases.",
                ),
                TierQuestion(
                    question=f"Synthesize {req.topic} with another {req.subject} concept to propose a solution to a complex real-world challenge.",
                    answer="Coherent multi-concept synthesis with clear trade-offs and evaluation criteria.",
                    hint="Frame your answer around constraints and evidence.",
                ),
            ],
            support_notes=[
                "Extension Task: Have students create a 2-minute peer mini-lesson or challenge card for classmates.",
                "Push for justification of limitations and alternative interpretations.",
            ],
        ),
    )


def _build_demo_feedback(req: FeedbackGenerateRequest) -> str:
    teacher_note = (
        f" In addition, {req.teacher_comments.strip()}"
        if req.teacher_comments and req.teacher_comments.strip()
        else ""
    )
    return (
        f"Dear {req.student_name},\n\n"
        f"Thank you for your ongoing effort in {req.subject} (Current Level: {req.performance_level}). "
        f"Your work consistently reflects meaningful strengths, particularly in {req.strengths.strip()}. "
        f"These habits give you a strong foundation as we move into more challenging concepts.\n\n"
        f"To take your learning to the next level, our next focus area will be {req.areas_needing_improvement.strip()}. "
        f"Try breaking complex tasks into smaller checkpoints, reviewing worked examples before starting independent practice, "
        f"and asking clarifying questions during guided work.{teacher_note}\n\n"
        f"Next Actionable Step: Choose one specific strategy from our recent {req.subject} lessons to apply in your next "
        f"assignment, and we will review your progress together next week. Keep up the thoughtful effort!"
    )


# ── Public Async Generation Functions ───────────────────────────────────────

async def generate_lesson_plan(req: LessonGenerateRequest) -> Dict[str, Any]:
    settings = get_settings()
    prompt = f"""You are an expert curriculum designer and master K-12/college educator.
Generate a comprehensive, classroom-ready lesson plan in strict JSON format matching this exact schema:
{{
  "lesson_title": "string",
  "learning_objectives": ["string", ...],
  "introduction": "string",
  "teaching_explanation": "string",
  "step_by_step_activities": [
    {{"step": 1, "title": "string", "duration": "string", "description": "string"}}
  ],
  "required_materials": ["string", ...],
  "classroom_activities": ["string", ...],
  "assessment_questions": ["string", ...],
  "homework": "string",
  "expected_learning_outcomes": ["string", ...]
}}

Teacher Inputs:
- Subject: {req.subject}
- Topic: {req.topic}
- Grade/Class Level: {req.grade_level}
- Learning Objectives: {req.learning_objectives}
- Duration: {req.duration}
- Difficulty Level: {req.difficulty_level}
- Teaching Style: {req.teaching_style}

Ensure the content is practical, age-appropriate, engaging, and directly usable in class."""

    parsed, err = await _call_gemini_json(prompt)
    if parsed:
        try:
            content = LessonContent(**parsed)
            return {
                "subject": req.subject,
                "topic": req.topic,
                "grade_level": req.grade_level,
                "duration": req.duration,
                "difficulty_level": req.difficulty_level,
                "teaching_style": req.teaching_style,
                "learning_objectives_input": req.learning_objectives,
                "content": content.model_dump(),
                "generation_mode": "live_ai",
                "model_used": settings.GEMINI_MODEL,
                "ai_notice": None,
            }
        except Exception as exc:
            err = f"AI response validation failed ({exc})."

    demo_content = _build_demo_lesson(req)
    return {
        "subject": req.subject,
        "topic": req.topic,
        "grade_level": req.grade_level,
        "duration": req.duration,
        "difficulty_level": req.difficulty_level,
        "teaching_style": req.teaching_style,
        "learning_objectives_input": req.learning_objectives,
        "content": demo_content.model_dump(),
        "generation_mode": "demo_fallback",
        "model_used": "demo-fallback-engine",
        "ai_notice": f"Demo Mode Active — Sample generated content ({err})",
    }


async def generate_worksheet(req: WorksheetGenerateRequest) -> Dict[str, Any]:
    settings = get_settings()
    types_str = ", ".join(req.question_types)
    prompt = f"""You are an expert educational assessment designer.
Generate an interactive student worksheet in strict JSON format matching this schema:
{{
  "title": "string",
  "instructions": "string",
  "questions": [
    {{
      "id": 1,
      "type": "mcq | fill_in_blank | true_false | short_answer | long_answer",
      "question": "string",
      "options": ["A. ...", "B. ...", "C. ...", "D. ..."] or null,
      "answer": "string",
      "explanation": "string"
    }}
  ]
}}

Requirements:
- Subject: {req.subject}
- Topic: {req.topic}
- Grade Level: {req.grade_level}
- Exact number of questions: {req.num_questions}
- Allowed question types (distribute across these): {types_str}
- Difficulty Level: {req.difficulty_level}
- For "mcq", include 4 options. For "true_false", include ["True", "False"]. For others, set options to null.
- Include accurate answers and brief explanations for the answer key."""

    parsed, err = await _call_gemini_json(prompt)
    if parsed:
        try:
            content = WorksheetContent(**parsed)
            return {
                "subject": req.subject,
                "topic": req.topic,
                "grade_level": req.grade_level,
                "num_questions": len(content.questions),
                "question_types": req.question_types,
                "difficulty_level": req.difficulty_level,
                "content": content.model_dump(),
                "generation_mode": "live_ai",
                "model_used": settings.GEMINI_MODEL,
                "ai_notice": None,
            }
        except Exception as exc:
            err = f"AI response validation failed ({exc})."

    demo_content = _build_demo_worksheet(req)
    return {
        "subject": req.subject,
        "topic": req.topic,
        "grade_level": req.grade_level,
        "num_questions": len(demo_content.questions),
        "question_types": req.question_types,
        "difficulty_level": req.difficulty_level,
        "content": demo_content.model_dump(),
        "generation_mode": "demo_fallback",
        "model_used": "demo-fallback-engine",
        "ai_notice": f"Demo Mode Active — Sample generated content ({err})",
    }


async def generate_assessment(req: AssessmentGenerateRequest) -> Dict[str, Any]:
    settings = get_settings()
    config_desc = "; ".join(
        f"{c.count} x {c.type} ({c.marks_per_question} marks each)" for c in req.question_configs
    )
    expected_total = sum(c.count * c.marks_per_question for c in req.question_configs)

    prompt = f"""You are an expert academic examiner.
Generate a formal {req.assessment_type} in strict JSON format matching this schema:
{{
  "title": "string",
  "instructions": "string",
  "duration_minutes": integer,
  "questions": [
    {{
      "id": 1,
      "type": "mcq | true_false | short_answer | long_answer | fill_in_blank",
      "question": "string",
      "options": ["A. ...", "B. ...", "C. ...", "D. ..."] or null,
      "marks": integer,
      "answer": "string",
      "rubric": "string"
    }}
  ]
}}

Specifications:
- Subject: {req.subject}
- Topic: {req.topic}
- Grade Level: {req.grade_level}
- Assessment Type: {req.assessment_type}
- Difficulty Level: {req.difficulty_level}
- Question Breakdown: {config_desc}
- Total Marks must equal {expected_total}."""

    parsed, err = await _call_gemini_json(prompt)
    if parsed:
        try:
            content = AssessmentContent(**parsed)
            total_marks = sum(q.marks for q in content.questions)
            return {
                "subject": req.subject,
                "topic": req.topic,
                "grade_level": req.grade_level,
                "assessment_type": req.assessment_type,
                "difficulty_level": req.difficulty_level,
                "total_marks": total_marks,
                "content": content.model_dump(),
                "generation_mode": "live_ai",
                "model_used": settings.GEMINI_MODEL,
                "ai_notice": None,
            }
        except Exception as exc:
            err = f"AI response validation failed ({exc})."

    demo_content = _build_demo_assessment(req)
    total_marks = sum(q.marks for q in demo_content.questions)
    return {
        "subject": req.subject,
        "topic": req.topic,
        "grade_level": req.grade_level,
        "assessment_type": req.assessment_type,
        "difficulty_level": req.difficulty_level,
        "total_marks": total_marks,
        "content": demo_content.model_dump(),
        "generation_mode": "demo_fallback",
        "model_used": "demo-fallback-engine",
        "ai_notice": f"Demo Mode Active — Sample generated content ({err})",
    }


async def generate_differentiation(req: DifferentiationGenerateRequest) -> Dict[str, Any]:
    settings = get_settings()
    prompt = f"""You are a specialist in differentiated instruction for mixed-ability classrooms.
Create THREE distinct learning tiers (Beginner, Intermediate, Advanced) for the same topic in strict JSON format:
{{
  "title": "string",
  "beginner": {{
    "level_name": "Beginner (Foundational Support)",
    "summary": "string",
    "explanation": "string (simple, accessible explanation)",
    "activities": ["string", ...],
    "questions": [{{"question": "string", "answer": "string", "hint": "string"}}],
    "support_notes": ["string (scaffolding / learning support)", ...]
  }},
  "intermediate": {{
    "level_name": "Intermediate (Grade-Level Core)",
    "summary": "string",
    "explanation": "string (standard explanation)",
    "activities": ["string", ...],
    "questions": [{{"question": "string", "answer": "string", "hint": "string"}}],
    "support_notes": ["string (practice guidance)", ...]
  }},
  "advanced": {{
    "level_name": "Advanced (Extension & Mastery)",
    "summary": "string",
    "explanation": "string (deep conceptual explanation)",
    "activities": ["string (critical-thinking & problem-solving)", ...],
    "questions": [{{"question": "string", "answer": "string", "hint": "string"}}],
    "support_notes": ["string (extension tasks)", ...]
  }}
}}

Note: Ensure the JSON key for advanced level_name uses a colon: "level_name": "Advanced (Extension & Mastery)".
Context:
- Subject: {req.subject}
- Topic: {req.topic}
- Grade Level: {req.grade_level}
- Learning Goals: {req.learning_goals}"""

    parsed, err = await _call_gemini_json(prompt)
    if parsed:
        try:
            content = DifferentiationContent(**parsed)
            return {
                "subject": req.subject,
                "topic": req.topic,
                "grade_level": req.grade_level,
                "learning_goals": req.learning_goals,
                "content": content.model_dump(),
                "generation_mode": "live_ai",
                "model_used": settings.GEMINI_MODEL,
                "ai_notice": None,
            }
        except Exception as exc:
            err = f"AI response validation failed ({exc})."

    demo_content = _build_demo_differentiation(req)
    return {
        "subject": req.subject,
        "topic": req.topic,
        "grade_level": req.grade_level,
        "learning_goals": req.learning_goals,
        "content": demo_content.model_dump(),
        "generation_mode": "demo_fallback",
        "model_used": "demo-fallback-engine",
        "ai_notice": f"Demo Mode Active — Sample generated content ({err})",
    }


async def generate_feedback(req: FeedbackGenerateRequest) -> Dict[str, Any]:
    settings = get_settings()
    prompt = f"""You are a supportive, experienced educator writing constructive, personalized student feedback.
Write 2-3 clear, encouraging, and actionable paragraphs addressed directly to the student.

Details:
- Student Name: {req.student_name}
- Subject: {req.subject}
- Performance Level: {req.performance_level}
- Strengths: {req.strengths}
- Areas Needing Improvement: {req.areas_needing_improvement}
- Additional Teacher Comments: {req.teacher_comments or "None"}

Output only the feedback text (no JSON wrapper)."""

    text, err = await _call_gemini_text(prompt)
    if text:
        return {
            "student_id": req.student_id,
            "student_name": req.student_name,
            "subject": req.subject,
            "performance_level": req.performance_level,
            "strengths": req.strengths,
            "areas_needing_improvement": req.areas_needing_improvement,
            "teacher_comments": req.teacher_comments,
            "feedback_text": text,
            "generation_mode": "live_ai",
            "model_used": settings.GEMINI_MODEL,
            "ai_notice": None,
        }

    demo_text = _build_demo_feedback(req)
    return {
        "student_id": req.student_id,
        "student_name": req.student_name,
        "subject": req.subject,
        "performance_level": req.performance_level,
        "strengths": req.strengths,
        "areas_needing_improvement": req.areas_needing_improvement,
        "teacher_comments": req.teacher_comments,
        "feedback_text": demo_text,
        "generation_mode": "demo_fallback",
        "model_used": "demo-fallback-engine",
        "ai_notice": f"Demo Mode Active — Sample generated content ({err})",
    }
