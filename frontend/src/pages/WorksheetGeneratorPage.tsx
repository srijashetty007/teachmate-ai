import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Download,
  Eye,
  EyeOff,
  FileText,
  Loader2,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { getErrorMessage, worksheetsApi } from '../services/api';
import type { GenerationMode, WorksheetContent, WorksheetRecord } from '../types';
import { useToast } from '../context/ToastContext';
import { AiModeBadge } from '../components/AiModeBadge';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { exportWorksheetPdf } from '../utils/pdfExport';

const QUESTION_TYPE_OPTIONS = [
  { id: 'mcq', label: 'Multiple Choice' },
  { id: 'fill_in_blank', label: 'Fill in the Blanks' },
  { id: 'true_false', label: 'True or False' },
  { id: 'short_answer', label: 'Short Answer' },
  { id: 'long_answer', label: 'Long Answer' },
];

export const WorksheetGeneratorPage: React.FC = () => {
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [subject, setSubject] = useState('Mathematics');
  const [topic, setTopic] = useState('');
  const [gradeLevel, setGradeLevel] = useState('Grade 8');
  const [numQuestions, setNumQuestions] = useState(6);
  const [difficultyLevel, setDifficultyLevel] = useState('Intermediate');
  const [selectedTypes, setSelectedTypes] = useState<string[]>([
    'mcq',
    'fill_in_blank',
    'true_false',
    'short_answer',
  ]);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [draft, setDraft] = useState<WorksheetContent | null>(null);
  const [generationMode, setGenerationMode] = useState<GenerationMode>('live_ai');
  const [aiNotice, setAiNotice] = useState<string | null>(null);
  const [showAnswerKey, setShowAnswerKey] = useState(true);

  const [savedWorksheets, setSavedWorksheets] = useState<WorksheetRecord[]>([]);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<WorksheetRecord | null>(null);

  const loadIntoEditor = (ws: WorksheetRecord) => {
    setEditingId(ws.id);
    setSubject(ws.subject);
    setTopic(ws.topic);
    setGradeLevel(ws.grade_level);
    setNumQuestions(ws.num_questions);
    setDifficultyLevel(ws.difficulty_level);
    setSelectedTypes(ws.question_types);
    setDraft(structuredClone(ws.content));
    setGenerationMode(ws.generation_mode);
    setAiNotice(
      ws.generation_mode === 'demo_fallback' ? 'Loaded saved worksheet created in Demo Mode.' : null
    );
  };

  useEffect(() => {
    worksheetsApi
      .list()
      .then((list) => {
        setSavedWorksheets(list);
        const editId = searchParams.get('editId');
        if (editId) {
          const found = list.find((w) => w.id === Number(editId));
          if (found) loadIntoEditor(found);
        }
      })
      .catch((err) => showToast(getErrorMessage(err), 'error'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleType = (id: string) => {
    setSelectedTypes((prev) =>
      prev.includes(id) ? (prev.length > 1 ? prev.filter((x) => x !== id) : prev) : [...prev, id]
    );
  };

  const handleGenerate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!topic.trim()) {
      showToast('Please enter a topic for the worksheet.', 'error');
      return;
    }
    setGenerating(true);
    try {
      const res = await worksheetsApi.generate({
        subject: subject.trim(),
        topic: topic.trim(),
        grade_level: gradeLevel.trim(),
        num_questions: numQuestions,
        question_types: selectedTypes,
        difficulty_level: difficultyLevel,
      });
      setEditingId(null);
      setSearchParams({});
      setDraft(res.content);
      setGenerationMode(res.generation_mode);
      setAiNotice(res.ai_notice ?? null);
      showToast('Worksheet generated! Review and edit any question before saving.');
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
        const updated = await worksheetsApi.update(editingId, {
          title: draft.title,
          subject,
          topic: topic || draft.title,
          grade_level: gradeLevel,
          difficulty_level: difficultyLevel,
          question_types: selectedTypes,
          content: draft,
        });
        setSavedWorksheets((prev) => prev.map((w) => (w.id === updated.id ? updated : w)));
        showToast('Worksheet updated in your library.');
      } else {
        const created = await worksheetsApi.save({
          title: draft.title,
          subject,
          topic: topic || draft.title,
          grade_level: gradeLevel,
          num_questions: draft.questions.length,
          difficulty_level: difficultyLevel,
          question_types: selectedTypes,
          content: draft,
          generation_mode: generationMode,
        });
        setEditingId(created.id);
        setSavedWorksheets((prev) => [created, ...prev]);
        showToast('Worksheet saved to your library!');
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
      await worksheetsApi.remove(deleteTarget.id);
      setSavedWorksheets((prev) => prev.filter((w) => w.id !== deleteTarget.id));
      if (editingId === deleteTarget.id) {
        setEditingId(null);
        setDraft(null);
      }
      showToast('Worksheet deleted.');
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
          <FileText className="w-6 h-6 text-lavender-600" />
          Worksheet Generator
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Build multi-format student practice sheets with automatic answer keys and PDF export.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 space-y-5">
          <form
            onSubmit={handleGenerate}
            className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-soft space-y-4"
          >
            <h2 className="text-sm font-bold text-navy-900 uppercase tracking-wide">
              Worksheet Settings
            </h2>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Subject *</label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-lavender-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Grade *</label>
                <input
                  type="text"
                  required
                  value={gradeLevel}
                  onChange={(e) => setGradeLevel(e.target.value)}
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
                placeholder="e.g. Linear Inequalities"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-lavender-400 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Questions (1–25)
                </label>
                <input
                  type="number"
                  min={1}
                  max={25}
                  value={numQuestions}
                  onChange={(e) => setNumQuestions(Number(e.target.value) || 5)}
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
                  <option value="Foundational">Foundational</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Challenging">Challenging</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                Question Types
              </label>
              <div className="space-y-2">
                {QUESTION_TYPE_OPTIONS.map((opt) => (
                  <label
                    key={opt.id}
                    className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={selectedTypes.includes(opt.id)}
                      onChange={() => toggleType(opt.id)}
                      className="rounded border-slate-300 text-lavender-600 focus:ring-lavender-500"
                    />
                    <span>{opt.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={generating}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-navy-800 text-white text-sm font-semibold hover:bg-navy-700 disabled:opacity-60 transition-colors"
            >
              {generating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Generating Worksheet...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-lavender-300" />
                  <span>Generate Worksheet</span>
                </>
              )}
            </button>
          </form>

          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-soft">
            <h2 className="text-sm font-bold text-navy-900 uppercase tracking-wide mb-3">
              Saved Worksheets ({savedWorksheets.length})
            </h2>
            {savedWorksheets.length === 0 ? (
              <p className="text-xs text-slate-500">No saved worksheets yet.</p>
            ) : (
              <ul className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {savedWorksheets.map((ws) => (
                  <li
                    key={ws.id}
                    className={`rounded-xl border p-3 flex items-start justify-between gap-2 ${
                      editingId === ws.id ? 'border-lavender-400 bg-lavender-50/50' : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => loadIntoEditor(ws)}
                      className="text-left flex-1 min-w-0"
                    >
                      <p className="text-xs font-bold text-navy-900 truncate">{ws.title}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {ws.subject} • {ws.num_questions} Qs • {ws.difficulty_level}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(ws)}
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
              icon={FileText}
              title="No worksheet loaded"
              description="Choose your subject, topic, question count, and formats on the left to generate a classroom worksheet."
            />
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-soft space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <AiModeBadge mode={generationMode} notice={aiNotice} />
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAnswerKey((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    {showAnswerKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    <span>{showAnswerKey ? 'Hide Answer Key' : 'Show Answer Key'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      exportWorksheetPdf({
                        subject,
                        grade_level: gradeLevel,
                        difficulty_level: difficultyLevel,
                        content: draft,
                        includeAnswerKey: showAnswerKey,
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
                    <span>{saving ? 'Saving...' : editingId ? 'Update Worksheet' : 'Save Worksheet'}</span>
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wide text-slate-500 mb-1">
                    Worksheet Title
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
                    Student Instructions
                  </label>
                  <textarea
                    rows={2}
                    value={draft.instructions}
                    onChange={(e) => setDraft({ ...draft, instructions: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div className="space-y-4">
                {draft.questions.map((q, idx) => (
                  <div key={idx} className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-lavender-100 text-lavender-700 text-[11px] font-bold uppercase">
                        Q{idx + 1} • {q.type.replace(/_/g, ' ')}
                      </span>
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
                    {showAnswerKey && (
                      <div className="pt-2 border-t border-slate-200/70 grid sm:grid-cols-2 gap-2">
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
                            Explanation
                          </label>
                          <input
                            type="text"
                            value={q.explanation || ''}
                            onChange={(e) => {
                              const copy = [...draft.questions];
                              copy[idx] = { ...copy[idx], explanation: e.target.value };
                              setDraft({ ...draft, questions: copy });
                            }}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Worksheet"
        description={`Delete "${deleteTarget?.title}"? This action cannot be undone.`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
