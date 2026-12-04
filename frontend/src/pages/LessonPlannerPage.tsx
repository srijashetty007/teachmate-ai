import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  BookOpen,
  Download,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { getErrorMessage, lessonsApi } from '../services/api';
import type { GenerationMode, LessonContent, LessonPlanRecord } from '../types';
import { useToast } from '../context/ToastContext';
import { AiModeBadge } from '../components/AiModeBadge';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { exportLessonPlanPdf } from '../utils/pdfExport';

const STYLES = ['Interactive', 'Inquiry-Based', 'Direct Instruction', 'Project-Based', 'Flipped Classroom'];
const DIFFICULTIES = ['Foundational', 'Intermediate', 'Challenging'];

export const LessonPlannerPage: React.FC = () => {
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  // Form inputs
  const [subject, setSubject] = useState('Science');
  const [topic, setTopic] = useState('');
  const [gradeLevel, setGradeLevel] = useState('Grade 7');
  const [learningObjectives, setLearningObjectives] = useState('');
  const [duration, setDuration] = useState('45 minutes');
  const [difficultyLevel, setDifficultyLevel] = useState('Intermediate');
  const [teachingStyle, setTeachingStyle] = useState('Inquiry-Based');

  // Editor state
  const [editingId, setEditingId] = useState<number | null>(null);
  const [draft, setDraft] = useState<LessonContent | null>(null);
  const [generationMode, setGenerationMode] = useState<GenerationMode>('live_ai');
  const [aiNotice, setAiNotice] = useState<string | null>(null);

  // Saved list & loading flags
  const [savedLessons, setSavedLessons] = useState<LessonPlanRecord[]>([]);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<LessonPlanRecord | null>(null);

  const loadSaved = async () => {
    try {
      const list = await lessonsApi.list();
      setSavedLessons(list);
      return list;
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
      return [];
    }
  };

  useEffect(() => {
    loadSaved().then((list) => {
      const editIdParam = searchParams.get('editId');
      if (editIdParam) {
        const found = list.find((l) => l.id === Number(editIdParam));
        if (found) loadLessonIntoEditor(found);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadLessonIntoEditor = (lesson: LessonPlanRecord) => {
    setEditingId(lesson.id);
    setSubject(lesson.subject);
    setTopic(lesson.topic);
    setGradeLevel(lesson.grade_level);
    setDuration(lesson.duration);
    setDifficultyLevel(lesson.difficulty_level);
    setTeachingStyle(lesson.teaching_style);
    setLearningObjectives(lesson.learning_objectives_input);
    setDraft(structuredClone(lesson.content));
    setGenerationMode(lesson.generation_mode);
    setAiNotice(
      lesson.generation_mode === 'demo_fallback'
        ? 'Loaded saved lesson created in Demo Mode.'
        : null
    );
  };

  const handleGenerate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!topic.trim() || !learningObjectives.trim()) {
      showToast('Please enter both a topic and learning objectives.', 'error');
      return;
    }
    setGenerating(true);
    try {
      const res = await lessonsApi.generate({
        subject: subject.trim(),
        topic: topic.trim(),
        grade_level: gradeLevel.trim(),
        learning_objectives: learningObjectives.trim(),
        duration: duration.trim(),
        difficulty_level: difficultyLevel,
        teaching_style: teachingStyle,
      });
      setEditingId(null);
      setSearchParams({});
      setDraft(res.content);
      setGenerationMode(res.generation_mode);
      setAiNotice(res.ai_notice ?? null);
      showToast(
        res.generation_mode === 'live_ai'
          ? 'Lesson plan generated with Gemini AI!'
          : 'Lesson plan generated in Demo Mode.'
      );
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleSave = async () => {
    if (!draft) return;
    setSaving(true);
    try {
      if (editingId) {
        const updated = await lessonsApi.update(editingId, {
          title: draft.lesson_title,
          subject,
          topic: topic || draft.lesson_title,
          grade_level: gradeLevel,
          duration,
          difficulty_level: difficultyLevel,
          teaching_style: teachingStyle,
          learning_objectives_input: learningObjectives || draft.learning_objectives.join('; '),
          content: draft,
        });
        setSavedLessons((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
        showToast('Lesson plan updated in your library.');
      } else {
        const created = await lessonsApi.save({
          title: draft.lesson_title,
          subject,
          topic: topic || draft.lesson_title,
          grade_level: gradeLevel,
          duration,
          difficulty_level: difficultyLevel,
          teaching_style: teachingStyle,
          learning_objectives_input: learningObjectives || draft.learning_objectives.join('; '),
          content: draft,
          generation_mode: generationMode,
        });
        setEditingId(created.id);
        setSavedLessons((prev) => [created, ...prev]);
        showToast('Lesson plan saved to your library!');
      }
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await lessonsApi.remove(deleteTarget.id);
      setSavedLessons((prev) => prev.filter((l) => l.id !== deleteTarget.id));
      if (editingId === deleteTarget.id) {
        setEditingId(null);
        setDraft(null);
      }
      showToast('Lesson plan deleted.');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setDeleteTarget(null);
    }
  };

  const updateListField = (
    key: 'learning_objectives' | 'required_materials' | 'classroom_activities' | 'assessment_questions' | 'expected_learning_outcomes',
    value: string
  ) => {
    if (!draft) return;
    setDraft({
      ...draft,
      [key]: value.split('\n'),
    });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900 flex items-center gap-2.5">
            <BookOpen className="w-6 h-6 text-lavender-600" />
            AI Lesson Planner
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Generate structured lesson plans from your topic and objectives, then edit every section before saving.
          </p>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left Form + Saved Lessons */}
        <div className="lg:col-span-4 space-y-5">
          <form
            onSubmit={handleGenerate}
            className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-soft space-y-4"
          >
            <h2 className="text-sm font-bold text-navy-900 uppercase tracking-wide">
              Lesson Parameters
            </h2>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Subject *</label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g. Science"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-lavender-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Grade Level *</label>
                <input
                  type="text"
                  required
                  value={gradeLevel}
                  onChange={(e) => setGradeLevel(e.target.value)}
                  placeholder="e.g. Grade 7"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-lavender-400 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Topic *</label>
              <input
                type="text"
                required
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g. Water Cycle & Precipitation"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-lavender-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Learning Objectives *
              </label>
              <textarea
                rows={3}
                required
                value={learningObjectives}
                onChange={(e) => setLearningObjectives(e.target.value)}
                placeholder="What should students know or be able to do by the end of class?"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-lavender-400 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Duration</label>
                <input
                  type="text"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  placeholder="45 minutes"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-lavender-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Difficulty</label>
                <select
                  value={difficultyLevel}
                  onChange={(e) => setDifficultyLevel(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-lavender-400 focus:outline-none"
                >
                  {DIFFICULTIES.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Teaching Style</label>
              <select
                value={teachingStyle}
                onChange={(e) => setTeachingStyle(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-lavender-400 focus:outline-none"
              >
                {STYLES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={generating}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-navy-800 text-white text-sm font-semibold hover:bg-navy-700 disabled:opacity-60 transition-colors"
            >
              {generating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Generating Lesson Plan...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-lavender-300" />
                  <span>Generate Lesson Plan</span>
                </>
              )}
            </button>
          </form>

          {/* Saved Lessons List */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-soft">
            <h2 className="text-sm font-bold text-navy-900 uppercase tracking-wide mb-3">
              Saved Lesson Plans ({savedLessons.length})
            </h2>
            {savedLessons.length === 0 ? (
              <p className="text-xs text-slate-500">No saved lesson plans yet.</p>
            ) : (
              <ul className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {savedLessons.map((lesson) => (
                  <li
                    key={lesson.id}
                    className={`rounded-xl border p-3 transition-all flex items-start justify-between gap-2 ${
                      editingId === lesson.id
                        ? 'border-lavender-400 bg-lavender-50/50'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => loadLessonIntoEditor(lesson)}
                      className="text-left flex-1 min-w-0"
                    >
                      <p className="text-xs font-bold text-navy-900 truncate">{lesson.title}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {lesson.subject} • {lesson.grade_level} • {lesson.duration}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(lesson)}
                      className="text-slate-400 hover:text-rose-600 p-1"
                      aria-label="Delete lesson"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Right Editor & Preview */}
        <div className="lg:col-span-8">
          {!draft ? (
            <EmptyState
              icon={BookOpen}
              title="Ready to craft your next lesson plan"
              description="Fill in the subject, topic, and learning goals on the left, or select an existing lesson plan to review and edit."
            />
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-soft space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <AiModeBadge mode={generationMode} notice={aiNotice} />
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleGenerate()}
                    disabled={generating}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${generating ? 'animate-spin' : ''}`} />
                    <span>Regenerate</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      exportLessonPlanPdf({
                        subject,
                        grade_level: gradeLevel,
                        duration,
                        teaching_style: teachingStyle,
                        content: draft,
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-lavender-300 bg-lavender-50 text-xs font-semibold text-lavender-700 hover:bg-lavender-100"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-navy-800 text-white text-xs font-semibold hover:bg-navy-700 disabled:opacity-60"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{saving ? 'Saving...' : editingId ? 'Update Lesson' : 'Save Lesson'}</span>
                  </button>
                </div>
              </div>

              {/* Editable Title */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wide text-slate-500 mb-1">
                  Lesson Title
                </label>
                <input
                  type="text"
                  value={draft.lesson_title}
                  onChange={(e) => setDraft({ ...draft, lesson_title: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-base font-bold text-navy-900 focus:ring-2 focus:ring-lavender-400 focus:outline-none"
                />
              </div>

              {/* Objectives */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wide text-slate-500 mb-1">
                  Learning Objectives (one per line)
                </label>
                <textarea
                  rows={3}
                  value={draft.learning_objectives.join('\n')}
                  onChange={(e) => updateListField('learning_objectives', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-lavender-400 focus:outline-none"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wide text-slate-500 mb-1">
                    Introduction & Hook
                  </label>
                  <textarea
                    rows={4}
                    value={draft.introduction}
                    onChange={(e) => setDraft({ ...draft, introduction: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-lavender-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wide text-slate-500 mb-1">
                    Teaching Explanation
                  </label>
                  <textarea
                    rows={4}
                    value={draft.teaching_explanation}
                    onChange={(e) => setDraft({ ...draft, teaching_explanation: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-lavender-400 focus:outline-none"
                  />
                </div>
              </div>

              {/* Step-by-step activities */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold uppercase tracking-wide text-slate-500">
                    Step-by-Step Teaching Activities
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        step_by_step_activities: [
                          ...draft.step_by_step_activities,
                          {
                            step: draft.step_by_step_activities.length + 1,
                            title: 'New Activity Step',
                            duration: '10 mins',
                            description: '',
                          },
                        ],
                      })
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold text-lavender-600 hover:text-lavender-700"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Step
                  </button>
                </div>
                <div className="space-y-3">
                  {draft.step_by_step_activities.map((stepObj, idx) => (
                    <div key={idx} className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5 space-y-2">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-md bg-navy-800 text-white text-xs font-bold">
                          Step {idx + 1}
                        </span>
                        <input
                          type="text"
                          value={stepObj.title}
                          onChange={(e) => {
                            const copy = [...draft.step_by_step_activities];
                            copy[idx] = { ...copy[idx], title: e.target.value, step: idx + 1 };
                            setDraft({ ...draft, step_by_step_activities: copy });
                          }}
                          className="flex-1 px-2.5 py-1 rounded-lg border border-slate-300 text-sm font-semibold bg-white"
                        />
                        <input
                          type="text"
                          value={stepObj.duration}
                          onChange={(e) => {
                            const copy = [...draft.step_by_step_activities];
                            copy[idx] = { ...copy[idx], duration: e.target.value };
                            setDraft({ ...draft, step_by_step_activities: copy });
                          }}
                          className="w-24 px-2.5 py-1 rounded-lg border border-slate-300 text-xs bg-white"
                        />
                        {draft.step_by_step_activities.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              const filtered = draft.step_by_step_activities
                                .filter((_, i) => i !== idx)
                                .map((s, i) => ({ ...s, step: i + 1 }));
                              setDraft({ ...draft, step_by_step_activities: filtered });
                            }}
                            className="text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                      <textarea
                        rows={2}
                        value={stepObj.description}
                        onChange={(e) => {
                          const copy = [...draft.step_by_step_activities];
                          copy[idx] = { ...copy[idx], description: e.target.value };
                          setDraft({ ...draft, step_by_step_activities: copy });
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-sm bg-white"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wide text-slate-500 mb-1">
                    Required Teaching Materials (one per line)
                  </label>
                  <textarea
                    rows={3}
                    value={draft.required_materials.join('\n')}
                    onChange={(e) => updateListField('required_materials', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-lavender-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wide text-slate-500 mb-1">
                    Classroom Activities (one per line)
                  </label>
                  <textarea
                    rows={3}
                    value={draft.classroom_activities.join('\n')}
                    onChange={(e) => updateListField('classroom_activities', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-lavender-400 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wide text-slate-500 mb-1">
                    Assessment Questions (one per line)
                  </label>
                  <textarea
                    rows={3}
                    value={draft.assessment_questions.join('\n')}
                    onChange={(e) => updateListField('assessment_questions', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-lavender-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wide text-slate-500 mb-1">
                    Expected Learning Outcomes (one per line)
                  </label>
                  <textarea
                    rows={3}
                    value={draft.expected_learning_outcomes.join('\n')}
                    onChange={(e) => updateListField('expected_learning_outcomes', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-lavender-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wide text-slate-500 mb-1">
                  Homework Assignment
                </label>
                <textarea
                  rows={2}
                  value={draft.homework}
                  onChange={(e) => setDraft({ ...draft, homework: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-lavender-400 focus:outline-none"
                />
              </div>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Lesson Plan"
        description={`Are you sure you want to delete "${deleteTarget?.title}"? This will also remove it from your Saved Materials library.`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
