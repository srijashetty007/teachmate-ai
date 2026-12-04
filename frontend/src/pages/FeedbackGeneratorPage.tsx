import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Download,
  Loader2,
  MessageSquareHeart,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { classroomApi, feedbackApi, getErrorMessage } from '../services/api';
import type { FeedbackRecord, GenerationMode, StudentRecord } from '../types';
import { useToast } from '../context/ToastContext';
import { AiModeBadge } from '../components/AiModeBadge';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { exportFeedbackPdf } from '../utils/pdfExport';

export const FeedbackGeneratorPage: React.FC = () => {
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();

  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [savedFeedback, setSavedFeedback] = useState<FeedbackRecord[]>([]);

  const [studentId, setStudentId] = useState<string>('');
  const [studentName, setStudentName] = useState('');
  const [subject, setSubject] = useState('Science');
  const [performanceLevel, setPerformanceLevel] = useState('Intermediate');
  const [strengths, setStrengths] = useState('');
  const [areasImprovement, setAreasImprovement] = useState('');
  const [teacherComments, setTeacherComments] = useState('');

  const [editingId, setEditingId] = useState<number | null>(null);
  const [feedbackText, setFeedbackText] = useState('');
  const [generationMode, setGenerationMode] = useState<GenerationMode>('live_ai');
  const [aiNotice, setAiNotice] = useState<string | null>(null);

  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<FeedbackRecord | null>(null);

  useEffect(() => {
    Promise.all([classroomApi.listStudents(), feedbackApi.list()])
      .then(([stuList, fbList]) => {
        setStudents(stuList);
        setSavedFeedback(fbList);
        const preStudentId = searchParams.get('studentId');
        if (preStudentId) {
          const found = stuList.find((s) => s.id === Number(preStudentId));
          if (found) applyStudentSelection(found);
        }
      })
      .catch((err) => showToast(getErrorMessage(err), 'error'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applyStudentSelection = (st: StudentRecord) => {
    setStudentId(String(st.id));
    setStudentName(st.full_name);
    setPerformanceLevel(st.learning_level);
    if (st.progress_summary) setStrengths(st.progress_summary);
  };

  const handleSelectStudent = (idStr: string) => {
    setStudentId(idStr);
    const found = students.find((s) => String(s.id) === idStr);
    if (found) {
      setStudentName(found.full_name);
      setPerformanceLevel(found.learning_level);
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentName.trim() || !strengths.trim() || !areasImprovement.trim()) {
      showToast('Please enter student name, strengths, and areas needing improvement.', 'error');
      return;
    }
    setGenerating(true);
    try {
      const res = await feedbackApi.generate({
        student_id: studentId ? Number(studentId) : null,
        student_name: studentName.trim(),
        subject: subject.trim(),
        performance_level: performanceLevel,
        strengths: strengths.trim(),
        areas_needing_improvement: areasImprovement.trim(),
        teacher_comments: teacherComments.trim() || undefined,
      });
      setEditingId(null);
      setFeedbackText(res.feedback_text);
      setGenerationMode(res.generation_mode);
      setAiNotice(res.ai_notice ?? null);
      showToast('Feedback draft ready! Edit as needed before saving.');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleSave = async () => {
    if (!feedbackText.trim()) return;
    setSaving(true);
    try {
      if (editingId) {
        const updated = await feedbackApi.update(editingId, { feedback_text: feedbackText });
        setSavedFeedback((prev) => prev.map((f) => (f.id === updated.id ? updated : f)));
        showToast('Feedback updated.');
      } else {
        const created = await feedbackApi.save({
          student_id: studentId ? Number(studentId) : null,
          student_name: studentName.trim(),
          subject: subject.trim(),
          performance_level: performanceLevel,
          strengths: strengths.trim(),
          areas_needing_improvement: areasImprovement.trim(),
          teacher_comments: teacherComments.trim() || undefined,
          feedback_text: feedbackText,
          generation_mode: generationMode,
        });
        setEditingId(created.id);
        setSavedFeedback((prev) => [created, ...prev]);
        showToast('Feedback saved!');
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
      await feedbackApi.remove(deleteTarget.id);
      setSavedFeedback((prev) => prev.filter((f) => f.id !== deleteTarget.id));
      if (editingId === deleteTarget.id) {
        setEditingId(null);
        setFeedbackText('');
      }
      showToast('Feedback deleted.');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-extrabold text-navy-900 flex items-center gap-2.5">
          <MessageSquareHeart className="w-6 h-6 text-lavender-600" />
          AI Personalized Feedback Generator
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Craft constructive, encouraging, and actionable feedback for each student — always editable before saving.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleGenerate}
          className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-soft space-y-4"
        >
          <h2 className="text-sm font-bold text-navy-900 uppercase tracking-wide">
            Student Observations
          </h2>

          {students.length > 0 && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Quick Select Roster Student (Optional)
              </label>
              <select
                value={studentId}
                onChange={(e) => handleSelectStudent(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="">— Enter student manually —</option>
                {students.map((st) => (
                  <option key={st.id} value={String(st.id)}>
                    {st.full_name} ({st.grade_level} • {st.learning_level})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Student Name *</label>
              <input
                type="text"
                required
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                placeholder="e.g. Maya Patel"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Subject *</label>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Performance Level</label>
            <select
              value={performanceLevel}
              onChange={(e) => setPerformanceLevel(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="Beginner">Beginner / Needs Support</option>
              <option value="Intermediate">Intermediate / Developing</option>
              <option value="Proficient">Proficient</option>
              <option value="Advanced">Advanced / Exceeding</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Strengths *</label>
            <textarea
              rows={2}
              required
              value={strengths}
              onChange={(e) => setStrengths(e.target.value)}
              placeholder="e.g. Strong curiosity, consistent homework effort, collaborates well"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Areas Needing Improvement *
            </label>
            <textarea
              rows={2}
              required
              value={areasImprovement}
              onChange={(e) => setAreasImprovement(e.target.value)}
              placeholder="e.g. Showing step-by-step justification in multi-step problems"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Additional Teacher Comments
            </label>
            <textarea
              rows={2}
              value={teacherComments}
              onChange={(e) => setTeacherComments(e.target.value)}
              placeholder="Optional personal note..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={generating}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-navy-800 text-white text-sm font-semibold hover:bg-navy-700 disabled:opacity-60 transition-colors"
          >
            {generating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Drafting Feedback...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-lavender-300" />
                <span>Generate Feedback Draft</span>
              </>
            )}
          </button>
        </form>

        <div className="lg:col-span-7 space-y-5">
          {!feedbackText ? (
            <EmptyState
              icon={MessageSquareHeart}
              title="Draft thoughtful student feedback"
              description="Enter a student's strengths and growth areas on the left, then review and personalize the generated feedback before saving."
            />
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-soft space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <AiModeBadge mode={generationMode} notice={aiNotice} />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      exportFeedbackPdf({
                        student_name: studentName || 'Student',
                        subject,
                        performance_level: performanceLevel,
                        feedback_text: feedbackText,
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-lavender-300 bg-lavender-50 text-xs font-semibold text-lavender-700 hover:bg-lavender-100"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-navy-800 text-white text-xs font-semibold hover:bg-navy-700 disabled:opacity-60"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{saving ? 'Saving...' : editingId ? 'Update Feedback' : 'Save Feedback'}</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wide text-slate-500 mb-1.5">
                  Editable Feedback Message (Teacher Review)
                </label>
                <textarea
                  rows={9}
                  value={feedbackText}
                  onChange={(e) => setFeedbackText(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm leading-relaxed focus:ring-2 focus:ring-lavender-400 focus:outline-none"
                />
              </div>
            </div>
          )}

          {/* Saved Feedback History */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-soft">
            <h2 className="text-sm font-bold text-navy-900 uppercase tracking-wide mb-3">
              Saved Feedback History ({savedFeedback.length})
            </h2>
            {savedFeedback.length === 0 ? (
              <p className="text-xs text-slate-500">No saved feedback entries yet.</p>
            ) : (
              <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                {savedFeedback.map((fb) => (
                  <div
                    key={fb.id}
                    className="rounded-xl border border-slate-200 p-3.5 hover:bg-slate-50 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(fb.id);
                          setStudentId(fb.student_id ? String(fb.student_id) : '');
                          setStudentName(fb.student_name);
                          setSubject(fb.subject);
                          setPerformanceLevel(fb.performance_level);
                          setStrengths(fb.strengths);
                          setAreasImprovement(fb.areas_needing_improvement);
                          setTeacherComments(fb.teacher_comments || '');
                          setFeedbackText(fb.feedback_text);
                          setGenerationMode(fb.generation_mode);
                          setAiNotice(null);
                        }}
                        className="text-left flex-1"
                      >
                        <p className="text-xs font-bold text-navy-900">
                          {fb.student_name} • {fb.subject}{' '}
                          <span className="text-lavender-600 font-semibold">({fb.performance_level})</span>
                        </p>
                        <p className="text-xs text-slate-600 mt-1 line-clamp-2">{fb.feedback_text}</p>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(fb)}
                        className="text-slate-400 hover:text-rose-600 p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Feedback Entry"
        description={`Delete saved feedback for "${deleteTarget?.student_name}"?`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
