export type GenerationMode = 'live_ai' | 'demo_fallback';

export interface TeacherProfile {
  id: number;
  user_id: number;
  email: string;
  full_name: string;
  school_institution?: string | null;
  subject_specialty?: string | null;
  created_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  teacher: TeacherProfile;
}

export interface LessonStep {
  step: number;
  title: string;
  duration: string;
  description: string;
}

export interface LessonContent {
  lesson_title: string;
  learning_objectives: string[];
  introduction: string;
  teaching_explanation: string;
  step_by_step_activities: LessonStep[];
  required_materials: string[];
  classroom_activities: string[];
  assessment_questions: string[];
  homework: string;
  expected_learning_outcomes: string[];
}

export interface LessonGeneratedResponse {
  subject: string;
  topic: string;
  grade_level: string;
  duration: string;
  difficulty_level: string;
  teaching_style: string;
  learning_objectives_input: string;
  content: LessonContent;
  generation_mode: GenerationMode;
  model_used: string;
  ai_notice?: string | null;
}

export interface LessonPlanRecord {
  id: number;
  teacher_id: number;
  title: string;
  subject: string;
  topic: string;
  grade_level: string;
  duration: string;
  difficulty_level: string;
  teaching_style: string;
  learning_objectives_input: string;
  content: LessonContent;
  generation_mode: GenerationMode;
  created_at: string;
  updated_at: string;
}

export interface WorksheetQuestion {
  id: number;
  type: string;
  question: string;
  options?: string[] | null;
  answer: string;
  explanation?: string | null;
}

export interface WorksheetContent {
  title: string;
  instructions: string;
  questions: WorksheetQuestion[];
}

export interface WorksheetGeneratedResponse {
  subject: string;
  topic: string;
  grade_level: string;
  num_questions: number;
  question_types: string[];
  difficulty_level: string;
  content: WorksheetContent;
  generation_mode: GenerationMode;
  model_used: string;
  ai_notice?: string | null;
}

export interface WorksheetRecord {
  id: number;
  teacher_id: number;
  title: string;
  subject: string;
  topic: string;
  grade_level: string;
  num_questions: number;
  difficulty_level: string;
  question_types: string[];
  content: WorksheetContent;
  generation_mode: GenerationMode;
  created_at: string;
  updated_at: string;
}

export interface AssessmentQuestionConfig {
  type: string;
  count: number;
  marks_per_question: number;
}

export interface AssessmentQuestion {
  id: number;
  type: string;
  question: string;
  options?: string[] | null;
  marks: number;
  answer: string;
  rubric?: string | null;
}

export interface AssessmentContent {
  title: string;
  instructions: string;
  duration_minutes: number;
  questions: AssessmentQuestion[];
}

export interface AssessmentGeneratedResponse {
  subject: string;
  topic: string;
  grade_level: string;
  assessment_type: string;
  difficulty_level: string;
  total_marks: number;
  content: AssessmentContent;
  generation_mode: GenerationMode;
  model_used: string;
  ai_notice?: string | null;
}

export interface AssessmentRecord {
  id: number;
  teacher_id: number;
  title: string;
  subject: string;
  topic: string;
  grade_level: string;
  assessment_type: string;
  difficulty_level: string;
  total_marks: number;
  content: AssessmentContent;
  generation_mode: GenerationMode;
  created_at: string;
  updated_at: string;
}

export interface TierQuestion {
  question: string;
  answer: string;
  hint?: string | null;
}

export interface DifferentiationTier {
  level_name: string;
  summary: string;
  explanation: string;
  activities: string[];
  questions: TierQuestion[];
  support_notes: string[];
}

export interface DifferentiationContent {
  title: string;
  beginner: DifferentiationTier;
  intermediate: DifferentiationTier;
  advanced: DifferentiationTier;
}

export interface DifferentiationGeneratedResponse {
  subject: string;
  topic: string;
  grade_level: string;
  learning_goals: string;
  content: DifferentiationContent;
  generation_mode: GenerationMode;
  model_used: string;
  ai_notice?: string | null;
}

export interface DifferentiationRecord {
  id: number;
  teacher_id: number;
  title: string;
  subject: string;
  topic: string;
  grade_level: string;
  learning_goals: string;
  content: DifferentiationContent;
  generation_mode: GenerationMode;
  created_at: string;
  updated_at: string;
}

export interface ClassroomRecord {
  id: number;
  teacher_id: number;
  name: string;
  grade_level: string;
  subject: string;
  description?: string | null;
  student_count: number;
  created_at: string;
}

export interface StudentRecord {
  id: number;
  teacher_id: number;
  class_id?: number | null;
  class_name?: string | null;
  full_name: string;
  email?: string | null;
  grade_level: string;
  learning_level: 'Beginner' | 'Intermediate' | 'Advanced' | string;
  performance_score: number;
  attendance_rate: number;
  progress_summary?: string | null;
  notes?: string | null;
  created_at: string;
  updated_at: string;
}

export interface FeedbackGeneratedResponse {
  student_id?: number | null;
  student_name: string;
  subject: string;
  performance_level: string;
  strengths: string;
  areas_needing_improvement: string;
  teacher_comments?: string | null;
  feedback_text: string;
  generation_mode: GenerationMode;
  model_used: string;
  ai_notice?: string | null;
}

export interface FeedbackRecord {
  id: number;
  teacher_id: number;
  student_id?: number | null;
  student_name: string;
  subject: string;
  performance_level: string;
  strengths: string;
  areas_needing_improvement: string;
  teacher_comments?: string | null;
  feedback_text: string;
  generation_mode: GenerationMode;
  created_at: string;
  updated_at: string;
}

export interface SavedMaterialRecord {
  id: number;
  teacher_id: number;
  material_type: 'lesson_plan' | 'worksheet' | 'assessment' | 'differentiated' | string;
  reference_id: number;
  title: string;
  subject: string;
  topic: string;
  grade_level: string;
  summary?: string | null;
  generation_mode: GenerationMode;
  created_at: string;
  updated_at: string;
}

export interface ActivityItem {
  id: number;
  action_type: string;
  entity_type: string;
  entity_id?: number | null;
  description: string;
  created_at: string;
}

export interface WeeklyActivityPoint {
  day: string;
  date: string;
  lessons: number;
  worksheets: number;
  assessments: number;
  other: number;
  total: number;
}

export interface DashboardStats {
  teacher_name: string;
  school_institution?: string | null;
  total_lesson_plans: number;
  total_worksheets: number;
  total_assessments: number;
  total_differentiated: number;
  total_students: number;
  total_classes: number;
  total_feedback: number;
  weekly_activity: WeeklyActivityPoint[];
  recent_materials: SavedMaterialRecord[];
  recent_activities: ActivityItem[];
}
