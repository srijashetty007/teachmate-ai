import axios from 'axios';
import type {
  AssessmentContent,
  AssessmentGeneratedResponse,
  AssessmentQuestionConfig,
  AssessmentRecord,
  AuthResponse,
  ClassroomRecord,
  DashboardStats,
  DifferentiationContent,
  DifferentiationGeneratedResponse,
  DifferentiationRecord,
  FeedbackGeneratedResponse,
  FeedbackRecord,
  LessonContent,
  LessonGeneratedResponse,
  LessonPlanRecord,
  SavedMaterialRecord,
  StudentRecord,
  TeacherProfile,
  WorksheetContent,
  WorksheetGeneratedResponse,
  WorksheetRecord,
} from '../types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';

export const TOKEN_STORAGE_KEY = 'teachmate_jwt_token';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const currentPath = window.location.pathname;
      if (!['/login', '/signup', '/'].includes(currentPath)) {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const detail = error.response?.data?.detail;
    if (typeof detail === 'string') return detail;
    if (Array.isArray(detail) && detail.length > 0) {
      return detail.map((d: { msg?: string }) => d.msg || 'Validation error').join(', ');
    }
    if (error.message) return error.message;
  }
  return 'An unexpected error occurred. Please try again.';
}

// ── Auth ────────────────────────────────────────────────────────────────────
export const authApi = {
  signup: async (payload: {
    full_name: string;
    email: string;
    password: string;
    confirm_password: string;
    school_institution?: string;
    subject_specialty?: string;
  }): Promise<AuthResponse> => (await api.post('/auth/signup', payload)).data,

  login: async (payload: { email: string; password: string }): Promise<AuthResponse> =>
    (await api.post('/auth/login', payload)).data,

  me: async (): Promise<TeacherProfile> => (await api.get('/auth/me')).data,

  logout: async (): Promise<void> => {
    await api.post('/auth/logout').catch(() => {});
  },
};

// ── Dashboard ───────────────────────────────────────────────────────────────
export const dashboardApi = {
  getStats: async (): Promise<DashboardStats> => (await api.get('/dashboard/stats')).data,
  getRecentActivity: async (limit = 15) =>
    (await api.get(`/dashboard/recent-activity?limit=${limit}`)).data,
};

// ── Lesson Plans ────────────────────────────────────────────────────────────
export const lessonsApi = {
  generate: async (payload: {
    subject: string;
    topic: string;
    grade_level: string;
    learning_objectives: string;
    duration: string;
    difficulty_level: string;
    teaching_style: string;
  }): Promise<LessonGeneratedResponse> => (await api.post('/lessons/generate', payload)).data,

  save: async (payload: {
    title: string;
    subject: string;
    topic: string;
    grade_level: string;
    duration: string;
    difficulty_level: string;
    teaching_style: string;
    learning_objectives_input: string;
    content: LessonContent;
    generation_mode: string;
  }): Promise<LessonPlanRecord> => (await api.post('/lessons', payload)).data,

  list: async (): Promise<LessonPlanRecord[]> => (await api.get('/lessons')).data,
  get: async (id: number): Promise<LessonPlanRecord> => (await api.get(`/lessons/${id}`)).data,
  update: async (id: number, payload: Partial<LessonPlanRecord>): Promise<LessonPlanRecord> =>
    (await api.put(`/lessons/${id}`, payload)).data,
  remove: async (id: number): Promise<void> => {
    await api.delete(`/lessons/${id}`);
  },
};

// ── Worksheets ──────────────────────────────────────────────────────────────
export const worksheetsApi = {
  generate: async (payload: {
    subject: string;
    topic: string;
    grade_level: string;
    num_questions: number;
    question_types: string[];
    difficulty_level: string;
  }): Promise<WorksheetGeneratedResponse> => (await api.post('/worksheets/generate', payload)).data,

  save: async (payload: {
    title: string;
    subject: string;
    topic: string;
    grade_level: string;
    num_questions: number;
    difficulty_level: string;
    question_types: string[];
    content: WorksheetContent;
    generation_mode: string;
  }): Promise<WorksheetRecord> => (await api.post('/worksheets', payload)).data,

  list: async (): Promise<WorksheetRecord[]> => (await api.get('/worksheets')).data,
  get: async (id: number): Promise<WorksheetRecord> => (await api.get(`/worksheets/${id}`)).data,
  update: async (id: number, payload: Partial<WorksheetRecord>): Promise<WorksheetRecord> =>
    (await api.put(`/worksheets/${id}`, payload)).data,
  remove: async (id: number): Promise<void> => {
    await api.delete(`/worksheets/${id}`);
  },
};

// ── Assessments ─────────────────────────────────────────────────────────────
export const assessmentsApi = {
  generate: async (payload: {
    subject: string;
    topic: string;
    grade_level: string;
    assessment_type: string;
    difficulty_level: string;
    question_configs: AssessmentQuestionConfig[];
  }): Promise<AssessmentGeneratedResponse> => (await api.post('/assessments/generate', payload)).data,

  save: async (payload: {
    title: string;
    subject: string;
    topic: string;
    grade_level: string;
    assessment_type: string;
    difficulty_level: string;
    content: AssessmentContent;
    generation_mode: string;
  }): Promise<AssessmentRecord> => (await api.post('/assessments', payload)).data,

  list: async (): Promise<AssessmentRecord[]> => (await api.get('/assessments')).data,
  get: async (id: number): Promise<AssessmentRecord> => (await api.get(`/assessments/${id}`)).data,
  update: async (id: number, payload: Partial<AssessmentRecord>): Promise<AssessmentRecord> =>
    (await api.put(`/assessments/${id}`, payload)).data,
  remove: async (id: number): Promise<void> => {
    await api.delete(`/assessments/${id}`);
  },
};

// ── Differentiated Learning ─────────────────────────────────────────────────
export const differentiationApi = {
  generate: async (payload: {
    subject: string;
    topic: string;
    grade_level: string;
    learning_goals: string;
  }): Promise<DifferentiationGeneratedResponse> =>
    (await api.post('/differentiation/generate', payload)).data,

  save: async (payload: {
    title: string;
    subject: string;
    topic: string;
    grade_level: string;
    learning_goals: string;
    content: DifferentiationContent;
    generation_mode: string;
  }): Promise<DifferentiationRecord> => (await api.post('/differentiation', payload)).data,

  list: async (): Promise<DifferentiationRecord[]> => (await api.get('/differentiation')).data,
  get: async (id: number): Promise<DifferentiationRecord> => (await api.get(`/differentiation/${id}`)).data,
  update: async (id: number, payload: Partial<DifferentiationRecord>): Promise<DifferentiationRecord> =>
    (await api.put(`/differentiation/${id}`, payload)).data,
  remove: async (id: number): Promise<void> => {
    await api.delete(`/differentiation/${id}`);
  },
};

// ── Classes & Students ──────────────────────────────────────────────────────
export const classroomApi = {
  listClasses: async (): Promise<ClassroomRecord[]> => (await api.get('/classes')).data,
  createClass: async (payload: {
    name: string;
    grade_level: string;
    subject: string;
    description?: string;
  }): Promise<ClassroomRecord> => (await api.post('/classes', payload)).data,
  deleteClass: async (id: number): Promise<void> => {
    await api.delete(`/classes/${id}`);
  },

  listStudents: async (params?: {
    class_id?: number;
    learning_level?: string;
    search?: string;
  }): Promise<StudentRecord[]> => (await api.get('/students', { params })).data,

  createStudent: async (payload: {
    full_name: string;
    email?: string;
    class_id?: number | null;
    grade_level: string;
    learning_level: string;
    performance_score: number;
    attendance_rate: number;
    progress_summary?: string;
    notes?: string;
  }): Promise<StudentRecord> => (await api.post('/students', payload)).data,

  updateStudent: async (id: number, payload: Partial<StudentRecord>): Promise<StudentRecord> =>
    (await api.put(`/students/${id}`, payload)).data,

  deleteStudent: async (id: number): Promise<void> => {
    await api.delete(`/students/${id}`);
  },
};

// ── Feedback ────────────────────────────────────────────────────────────────
export const feedbackApi = {
  generate: async (payload: {
    student_id?: number | null;
    student_name: string;
    subject: string;
    performance_level: string;
    strengths: string;
    areas_needing_improvement: string;
    teacher_comments?: string;
  }): Promise<FeedbackGeneratedResponse> => (await api.post('/feedback/generate', payload)).data,

  save: async (payload: {
    student_id?: number | null;
    student_name: string;
    subject: string;
    performance_level: string;
    strengths: string;
    areas_needing_improvement: string;
    teacher_comments?: string;
    feedback_text: string;
    generation_mode: string;
  }): Promise<FeedbackRecord> => (await api.post('/feedback', payload)).data,

  list: async (): Promise<FeedbackRecord[]> => (await api.get('/feedback')).data,
  update: async (id: number, payload: { feedback_text: string }): Promise<FeedbackRecord> =>
    (await api.put(`/feedback/${id}`, payload)).data,
  remove: async (id: number): Promise<void> => {
    await api.delete(`/feedback/${id}`);
  },
};

// ── Saved Materials ─────────────────────────────────────────────────────────
export const materialsApi = {
  list: async (params?: {
    search?: string;
    subject?: string;
    material_type?: string;
  }): Promise<SavedMaterialRecord[]> => (await api.get('/materials', { params })).data,

  remove: async (id: number): Promise<void> => {
    await api.delete(`/materials/${id}`);
  },
};

export default api;
