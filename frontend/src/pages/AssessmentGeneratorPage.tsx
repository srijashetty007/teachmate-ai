import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ClipboardCheck,
  Download,
  Loader2,
  Plus,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { assessmentsApi, getErrorMessage } from '../services/api';
import type {
  AssessmentContent,
  AssessmentQuestionConfig,
  AssessmentRecord,
  GenerationMode,
} from '../types';
import { useToast } from '../context/ToastContext';
import { AiModeBadge } from '../components/AiModeBadge';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { exportAssessmentPdf } from '../utils/pdfExport';

const QUESTION_TYPES = [
  { value: 'mcq', label: 'Multiple Choice' },
  { value: 'true_false', label: 'True / False' },
  { value: 'fill_in_blank', label: 'Fill in the Blank' },
  { value: 'short_answer', label: 'Short Answer' },
  { value: 'long_answer', label: 'Long Answer / Essay' },
];

export const AssessmentGeneratorPage: React.FC = () => {
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [subject, setSubject] = useState('Science');
  const [topic, setTopic] = useState('');
  const [gradeLevel, setGradeLevel] = useState('Grade 7');
  const [assessmentType, setAssessmentType] = useState('Quiz');
  const [difficultyLevel, setDifficultyLevel] = useState('Intermediate');
  const [configs, setConfigs] = useState<AssessmentQuestionConfig[]>([
    { type: 'mcq', count: 3, marks_per_question: 2 },
    { type: 'short_answer', count: 2, marks_per_question: 4 },
  ]);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [draft, setDraft] = useState<AssessmentContent | null>(null);
  const [generationMode, setGenerationMode] = useState<GenerationMode>('live_ai');
  const [aiNotice, setAiNotice] = useState<string | null>(null);

  const [savedList, setSavedList] = useState<AssessmentRecord[]>([]);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AssessmentRecord | null>(null);

  const loadIntoEditor = (item: AssessmentRecord) => {
    setEditingId(item.id);
    setSubject(item.subject);
    setTopic(item.topic);
    setGradeLevel(item.grade_level);
    setAssessmentType(item.assessment_type);
    setDifficultyLevel(item.difficulty_level);
    setDraft(structuredClone(item.content));
    setGenerationMode(item.generation_mode);
    setAiNotice(
      item.generation_mode === 'demo_fallback' ? 'Loaded saved assessment created in Demo Mode.' : null
    );
  };

  useEffect(() => {
    assessmentsApi
      .list()
      .then((list) => {
        setSavedList(list);
        const editId = searchParams.get('editId');
        if (editId) {
          const found = list.find((a) => a.id === Number(editId));
          if (found) loadIntoEditor(found);
        }
      })
      .catch((err) => showToast(getErrorMessage(err), 'error'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const plannedTotalMarks = configs.reduce((sum, c) => sum + c.count * c.marks_per_question, 0);
  const draftTotalMarks = draft
    ? draft.questions.reduce((sum, q) => sum + (Number(q.marks) || 0), 0)
    : 0;

  const handleGenerate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!topic.trim()) {
      showToast('Please enter a topic for the assessment.', 'error');
      return;
    }
    setGenerating(true);
    try {
      const res = await assessmentsApi.generate({
        subject: subject.trim(),
        topic: topic.trim(),
        grade_level: gradeLevel.trim(),
        assessment_type: assessmentType,
        difficulty_level: difficultyLevel,
        question_configs: configs,
      });
      setEditingId(null);
      setSearchParams({});
      setDraft(res.content);
      setGenerationMode(res.generation_mode);
      setAiNotice(res.ai_notice ?? null);
      showToast('Assessment generated with marking scheme!');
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
        const updated = await assessmentsApi.update(editingId, {
          title: draft.title,
          subject,
          topic: topic || draft.title,
          grade_level: gradeLevel,
          assessment_type: assessmentType,
          difficulty_level: difficultyLevel,
          content: draft,
        });
        setSavedList((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
        showToast('Assessment updated.');
      } else {
        const created = await assessmentsApi.save({
          title: draft.title,
          subject,
          topic: topic || draft.title,
          grade_level: gradeLevel,
          assessment_type: assessmentType,
          difficulty_level: difficultyLevel,
          content: draft,
          generation_mode: generationMode,
        });
        setEditingId(created.id);
        setSavedList((prev) => [created, ...prev]);
        showToast('Assessment saved to your library!');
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
      await assessmentsApi.remove(deleteTarget.id);
      setSavedList((prev) => prev.filter((a) => a.id !== deleteTarget.id));
      if (editingId === deleteTarget.id) {
        setEditingId(null);
        setDraft(null);
      }
      showToast('Assessment deleted.');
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
          <ClipboardCheck className="w-6 h-6 text-lavender-600" />
          Assessment & Quiz Generator
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Configure question sections with custom mark weightings, edit rubrics, and export printable papers.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 space-y-5">
          <form
            onSubmit={handleGenerate}
            className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-soft space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-navy-900 uppercase tracking-wide">
                Paper Blueprint
              </h2>
              <span className="px-2.5 py-1 rounded-full bg-lavender-100 text-lavender-700 text-xs font-bold">
                Total: {plannedTotalMarks} Marks
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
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
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Grade *</label>
                <input
                  type="text"
                  required
                  value={gradeLevel}
                  onChange={(e) => setGradeLevel(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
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
                placeholder="e.g. Force, Motion & Friction"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Type</label>
                <select
                  value={assessmentType}
                  onChange={(e) => setAssessmentType(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="Quiz">Quiz</option>
                  <option value="Unit Test">Unit Test</option>
                  <option value="Midterm Exam">Midterm Exam</option>
                  <option value="Exit Ticket">Exit Ticket</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Difficulty</label>
                <select
                  value={difficultyLevel}
                  onChange={(e) => setDifficultyLevel(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="Foundational">Foundational</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Challenging">Challenging</option>
                </select>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700">Question Sections</label>
                <button
                  type="button"
                  onClick={() =>
                    setConfigs([...configs, { type: 'long_answer', count: 1, marks_per_question: 5 }])
                  }
                  className="inline-flex items-center gap-1 text-xs font-semibold text-lavender-600"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Row
                </button>
              </div>
              {configs.map((cfg, idx) => (
                <div key={idx} className="rounded-xl border border-slate-200 p-2.5 bg-[#F8FAFC] space-y-2">
                  <div className="flex items-center gap-2">
                    <select
                      value={cfg.type}
                      onChange={(e) => {
                        const copy = [...configs];
                        copy[idx] = { ...copy[idx], type: e.target.value };
                        setConfigs(copy);
                      }}
                      className="flex-1 px-2 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                    >
                      {QUESTION_TYPES.map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                    {configs.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setConfigs(configs.filter((_, i) => i !== idx))}
                        className="text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="block text-[10px] text-slate-500">Count</span>
                      <input
                        type="number"
                        min={1}
                        max={15}
                        value={cfg.count}
                        onChange={(e) => {
                          const copy = [...configs];
                          copy[idx] = { ...copy[idx], count: Math.max(1, Number(e.target.value) || 1) };
                          setConfigs(copy);
                        }}
                        className="w-full px-2 py-1 rounded-lg border border-slate-300 text-xs bg-white"
                      />
                    </div>
                    <div>
                      <span className="block text-[10px] text-slate-500">Marks / Q</span>
                      <input
                        type="number"
                        min={1}
                        max={50}
                        value={cfg.marks_per_question}
                        onChange={(e) => {
                          const copy = [...configs];
                          copy[idx] = {
                            ...copy[idx],
                            marks_per_question: Math.max(1, Number(e.target.value) || 1),
                          };
                          setConfigs(copy);
                        }}
                        className="w-full px-2 py-1 rounded-lg border border-slate-300 text-xs bg-white"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <button
              type="submit"
              disabled={generating}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-navy-800 text-white text-sm font-semibold hover:bg-navy-700 disabled:opacity-60 transition-colors"
            >
              {generating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Generating Assessment...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-lavender-300" />
                  <span>Generate Assessment</span>
                </>
              )}
            </button>
          </form>

          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-soft">
            <h2 className="text-sm font-bold text-navy-900 uppercase tracking-wide mb-3">
              Saved Assessments ({savedList.length})
            </h2>
            {savedList.length === 0 ? (
              <p className="text-xs text-slate-500">No saved assessments yet.</p>
            ) : (
              <ul className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {savedList.map((item) => (
                  <li
                    key={item.id}
                    className={`rounded-xl border p-3 flex items-start justify-between gap-2 ${
                      editingId === item.id ? 'border-lavender-400 bg-lavender-50/50' : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => loadIntoEditor(item)}
                      className="text-left flex-1 min-w-0"
                    >
                      <p className="text-xs font-bold text-navy-900 truncate">{item.title}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {item.assessment_type} • {item.total_marks} Marks • {item.grade_level}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      className="text-slate-400 hover:text-rose-600 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="lg:col-span-8">
          {!draft ? (
            <EmptyState
              icon={ClipboardCheck}
              title="Build a custom quiz or exam paper"
              description="Define your question breakdown and marks per question on the left to generate a ready-to-print assessment with answer keys."
            />
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-soft space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div className="flex flex-wrap items-center gap-2.5">
                  <AiModeBadge mode={generationMode} notice={aiNotice} />
                  <span className="px-3 py-1 rounded-full bg-navy-800 text-white text-xs font-bold">
                    Total Marks: {draftTotalMarks}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      exportAssessmentPdf({
                        subject,
                        grade_level: gradeLevel,
                        assessment_type: assessmentType,
                        total_marks: draftTotalMarks,
                        content: draft,
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-lavender-300 bg-lavender-50 text-xs font-semibold text-lavender-700 hover:bg-lavender-100"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Printable Paper PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-navy-800 text-white text-xs font-semibold hover:bg-navy-700 disabled:opacity-60"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{saving ? 'Saving...' : editingId ? 'Update Assessment' : 'Save Assessment'}</span>
                  </button>
                </div>
              </div>

              <div className="grid sm:grid-cols-4 gap-3">
                <div className="sm:col-span-3">
                  <label className="block text-xs font-bold uppercase tracking-wide text-slate-500 mb-1">
                    Assessment Title
                  </label>
                  <input
                    type="text"
                    value={draft.title}
                    onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-base font-bold text-navy-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wide text-slate-500 mb-1">
                    Duration (mins)
                  </label>
                  <input
                    type="number"
                    min={5}
                    value={draft.duration_minutes}
                    onChange={(e) =>
                      setDraft({ ...draft, duration_minutes: Number(e.target.value) || 30 })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wide text-slate-500 mb-1">
                  Instructions
                </label>
                <textarea
                  rows={2}
                  value={draft.instructions}
                  onChange={(e) => setDraft({ ...draft, instructions: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="space-y-4">
                {draft.questions.map((q, idx) => (
                  <div key={idx} className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-navy-800 text-white text-[11px] font-bold uppercase">
                        Q{idx + 1} • {q.type.replace(/_/g, ' ')}
                      </span>
                      <div className="flex items-center gap-2">
                        <label className="text-xs font-semibold text-slate-600">Marks:</label>
                        <input
                          type="number"
                          min={1}
                          value={q.marks}
                          onChange={(e) => {
                            const copy = [...draft.questions];
                            copy[idx] = { ...copy[idx], marks: Math.max(1, Number(e.target.value) || 1) };
                            setDraft({ ...draft, questions: copy });
                          }}
                          className="w-16 px-2 py-1 rounded-lg border border-slate-300 text-xs font-bold bg-white text-center"
                        />
                        {draft.questions.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setDraft({
                                ...draft,
                                questions: draft.questions.filter((_, i) => i !== idx),
                              })
                            }
                            className="text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    <textarea
                      rows={2}
                      value={q.question}
                      onChange={(e) => {
                        const copy = [...draft.questions];
                        copy[idx] = { ...copy[idx], question: e.target.value };
                        setDraft({ ...draft, questions: copy });
                      }}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-medium bg-white"
                    />

                    {q.options && q.options.length > 0 && (
                      <div className="grid sm:grid-cols-2 gap-2">
                        {q.options.map((opt, oIdx) => (
                          <input
                            key={oIdx}
                            type="text"
                            value={opt}
                            onChange={(e) => {
                              const copy = [...draft.questions];
                              const opts = [...(copy[idx].options || [])];
                              opts[oIdx] = e.target.value;
                              copy[idx] = { ...copy[idx], options: opts };
                              setDraft({ ...draft, questions: copy });
                            }}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                          />
                        ))}
                      </div>
                    )}

                    <div className="grid sm:grid-cols-2 gap-2 pt-2 border-t border-slate-200/70">
                      <div>
                        <label className="block text-[11px] font-bold text-emerald-700 mb-0.5">
                          Answer Key
                        </label>
                        <input
                          type="text"
                          value={q.answer}
                          onChange={(e) => {
                            const copy = [...draft.questions];
                            copy[idx] = { ...copy[idx], answer: e.target.value };
                            setDraft({ ...draft, questions: copy });
                          }}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50/40 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-500 mb-0.5">
                          Grading Rubric
                        </label>
                        <input
                          type="text"
                          value={q.rubric || ''}
                          onChange={(e) => {
                            const copy = [...draft.questions];
                            copy[idx] = { ...copy[idx], rubric: e.target.value };
                            setDraft({ ...draft, questions: copy });
                          }}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Assessment"
        description={`Delete "${deleteTarget?.title}"? This will also remove it from Saved Materials.`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
