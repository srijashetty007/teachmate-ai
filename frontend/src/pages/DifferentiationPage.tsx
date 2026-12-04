import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Columns3,
  Download,
  Layers,
  Loader2,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { differentiationApi, getErrorMessage } from '../services/api';
import type {
  DifferentiationContent,
  DifferentiationRecord,
  DifferentiationTier,
  GenerationMode,
} from '../types';
import { useToast } from '../context/ToastContext';
import { AiModeBadge } from '../components/AiModeBadge';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { exportDifferentiationPdf } from '../utils/pdfExport';

type TierKey = 'beginner' | 'intermediate' | 'advanced';

const TIER_META: Record<
  TierKey,
  { badge: string; border: string; headerBg: string; titleColor: string }
> = {
  beginner: {
    badge: 'A. Beginner Level',
    border: 'border-emerald-200',
    headerBg: 'bg-emerald-50',
    titleColor: 'text-emerald-800',
  },
  intermediate: {
    badge: 'B. Intermediate Level',
    border: 'border-lavender-200',
    headerBg: 'bg-lavender-50',
    titleColor: 'text-lavender-700',
  },
  advanced: {
    badge: 'C. Advanced Level',
    border: 'border-navy-200',
    headerBg: 'bg-navy-50',
    titleColor: 'text-navy-800',
  },
};

export const DifferentiationPage: React.FC = () => {
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [subject, setSubject] = useState('Mathematics');
  const [topic, setTopic] = useState('');
  const [gradeLevel, setGradeLevel] = useState('Grade 7');
  const [learningGoals, setLearningGoals] = useState('');

  const [editingId, setEditingId] = useState<number | null>(null);
  const [draft, setDraft] = useState<DifferentiationContent | null>(null);
  const [generationMode, setGenerationMode] = useState<GenerationMode>('live_ai');
  const [aiNotice, setAiNotice] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'compare' | TierKey>('compare');

  const [savedPacks, setSavedPacks] = useState<DifferentiationRecord[]>([]);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DifferentiationRecord | null>(null);

  const loadIntoEditor = (pack: DifferentiationRecord) => {
    setEditingId(pack.id);
    setSubject(pack.subject);
    setTopic(pack.topic);
    setGradeLevel(pack.grade_level);
    setLearningGoals(pack.learning_goals);
    setDraft(structuredClone(pack.content));
    setGenerationMode(pack.generation_mode);
    setAiNotice(
      pack.generation_mode === 'demo_fallback' ? 'Loaded saved pack created in Demo Mode.' : null
    );
  };

  useEffect(() => {
    differentiationApi
      .list()
      .then((list) => {
        setSavedPacks(list);
        const editId = searchParams.get('editId');
        if (editId) {
          const found = list.find((d) => d.id === Number(editId));
          if (found) loadIntoEditor(found);
        }
      })
      .catch((err) => showToast(getErrorMessage(err), 'error'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim() || !learningGoals.trim()) {
      showToast('Please enter a topic and learning goals.', 'error');
      return;
    }
    setGenerating(true);
    try {
      const res = await differentiationApi.generate({
        subject: subject.trim(),
        topic: topic.trim(),
        grade_level: gradeLevel.trim(),
        learning_goals: learningGoals.trim(),
      });
      setEditingId(null);
      setSearchParams({});
      setDraft(res.content);
      setGenerationMode(res.generation_mode);
      setAiNotice(res.ai_notice ?? null);
      showToast('Generated Beginner, Intermediate, and Advanced versions!');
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
        const updated = await differentiationApi.update(editingId, {
          title: draft.title,
          subject,
          topic: topic || draft.title,
          grade_level: gradeLevel,
          learning_goals: learningGoals,
          content: draft,
        });
        setSavedPacks((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
        showToast('Differentiated pack updated.');
      } else {
        const created = await differentiationApi.save({
          title: draft.title,
          subject,
          topic: topic || draft.title,
          grade_level: gradeLevel,
          learning_goals: learningGoals,
          content: draft,
          generation_mode: generationMode,
        });
        setEditingId(created.id);
        setSavedPacks((prev) => [created, ...prev]);
        showToast('Differentiated pack saved to library!');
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
      await differentiationApi.remove(deleteTarget.id);
      setSavedPacks((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      if (editingId === deleteTarget.id) {
        setEditingId(null);
        setDraft(null);
      }
      showToast('Differentiated pack deleted.');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setDeleteTarget(null);
    }
  };

  const updateTier = (tierKey: TierKey, updated: DifferentiationTier) => {
    if (!draft) return;
    setDraft({ ...draft, [tierKey]: updated });
  };

  const renderTierCard = (tierKey: TierKey) => {
    if (!draft) return null;
    const tier = draft[tierKey];
    const meta = TIER_META[tierKey];

    return (
      <div
        key={tierKey}
        className={`rounded-2xl border ${meta.border} bg-white shadow-soft flex flex-col overflow-hidden`}
      >
        <div className={`${meta.headerBg} px-4 py-3.5 border-b ${meta.border} flex items-center justify-between gap-2`}>
          <div>
            <span className={`text-xs font-extrabold uppercase tracking-wider ${meta.titleColor}`}>
              {meta.badge}
            </span>
            <p className="text-[11px] text-slate-600 mt-0.5 line-clamp-1">{tier.summary}</p>
          </div>
          <button
            type="button"
            onClick={() =>
              exportDifferentiationPdf({
                subject,
                grade_level: gradeLevel,
                topic: topic || draft.title,
                content: draft,
                singleTier: tier,
              })
            }
            className="p-1.5 rounded-lg bg-white/80 text-slate-700 hover:bg-white border border-slate-200/70"
            title={`Download ${meta.badge} PDF`}
          >
            <Download className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="p-4 space-y-4 flex-1">
          <div>
            <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
              Concept Explanation
            </label>
            <textarea
              rows={3}
              value={tier.explanation}
              onChange={(e) => updateTier(tierKey, { ...tier, explanation: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs leading-relaxed focus:ring-2 focus:ring-lavender-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
              Activities (one per line)
            </label>
            <textarea
              rows={3}
              value={tier.activities.join('\n')}
              onChange={(e) =>
                updateTier(tierKey, { ...tier, activities: e.target.value.split('\n') })
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs leading-relaxed focus:ring-2 focus:ring-lavender-400 focus:outline-none"
            />
          </div>

          <div className="space-y-2.5">
            <label className="block text-[11px] font-bold uppercase text-slate-500">
              Tiered Questions & Answers
            </label>
            {tier.questions.map((q, qIdx) => (
              <div key={qIdx} className="rounded-xl bg-[#F8FAFC] border border-slate-200/80 p-3 space-y-1.5">
                <input
                  type="text"
                  value={q.question}
                  onChange={(e) => {
                    const qs = [...tier.questions];
                    qs[qIdx] = { ...qs[qIdx], question: e.target.value };
                    updateTier(tierKey, { ...tier, questions: qs });
                  }}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold bg-white"
                />
                <input
                  type="text"
                  value={q.answer}
                  onChange={(e) => {
                    const qs = [...tier.questions];
                    qs[qIdx] = { ...qs[qIdx], answer: e.target.value };
                    updateTier(tierKey, { ...tier, questions: qs });
                  }}
                  placeholder="Expected answer"
                  className="w-full px-2.5 py-1 rounded-lg border border-emerald-200 bg-emerald-50/40 text-[11px]"
                />
              </div>
            ))}
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
              {tierKey === 'beginner'
                ? 'Learning Support & Scaffolds'
                : tierKey === 'intermediate'
                  ? 'Practice Guidance'
                  : 'Extension Tasks'}
            </label>
            <textarea
              rows={2}
              value={tier.support_notes.join('\n')}
              onChange={(e) =>
                updateTier(tierKey, { ...tier, support_notes: e.target.value.split('\n') })
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs leading-relaxed focus:ring-2 focus:ring-lavender-400 focus:outline-none"
            />
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-extrabold text-navy-900 flex items-center gap-2.5">
          <Layers className="w-6 h-6 text-lavender-600" />
          Differentiated Learning Studio
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Create Beginner, Intermediate, and Advanced learning tracks for the same topic to support mixed-ability classrooms.
        </p>
      </div>

      {/* Top Generator Form + Saved Packs */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleGenerate}
          className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-soft space-y-4"
        >
          <div className="grid sm:grid-cols-3 gap-3">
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
              <label className="block text-xs font-semibold text-slate-700 mb-1">Topic *</label>
              <input
                type="text"
                required
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g. Fractions & Ratios"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Grade Level *</label>
              <input
                type="text"
                required
                value={gradeLevel}
                onChange={(e) => setGradeLevel(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
            <div className="flex-1">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Shared Learning Goals *
              </label>
              <input
                type="text"
                required
                value={learningGoals}
                onChange={(e) => setLearningGoals(e.target.value)}
                placeholder="e.g. Compare equivalent ratios and apply proportional reasoning to word problems"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={generating}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-navy-800 text-white text-sm font-semibold hover:bg-navy-700 disabled:opacity-60 transition-colors shrink-0"
            >
              {generating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Generating 3 Tiers...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-lavender-300" />
                  <span>Generate 3 Levels</span>
                </>
              )}
            </button>
          </div>
        </form>

        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/90 p-5 shadow-soft">
          <h2 className="text-xs font-bold text-navy-900 uppercase tracking-wide mb-2.5">
            Saved Differentiated Packs ({savedPacks.length})
          </h2>
          {savedPacks.length === 0 ? (
            <p className="text-xs text-slate-500">No saved differentiated packs yet.</p>
          ) : (
            <ul className="space-y-2 max-h-36 overflow-y-auto pr-1">
              {savedPacks.map((pack) => (
                <li
                  key={pack.id}
                  className={`rounded-xl border p-2.5 flex items-center justify-between gap-2 ${
                    editingId === pack.id ? 'border-lavender-400 bg-lavender-50/50' : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => loadIntoEditor(pack)}
                    className="text-left flex-1 min-w-0"
                  >
                    <p className="text-xs font-bold text-navy-900 truncate">{pack.title}</p>
                    <p className="text-[11px] text-slate-500">
                      {pack.subject} • {pack.grade_level}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(pack)}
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

      {!draft ? (
        <EmptyState
          icon={Layers}
          title="Design one lesson for every learner level"
          description="Enter a topic and shared learning goals above to generate Beginner, Intermediate, and Advanced versions side-by-side."
        />
      ) : (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-soft flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <AiModeBadge mode={generationMode} notice={aiNotice} />
              <input
                type="text"
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                className="px-3 py-1.5 rounded-xl border border-slate-300 text-sm font-bold text-navy-900 min-w-[240px]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl border border-slate-200 p-0.5 bg-slate-50">
                <button
                  type="button"
                  onClick={() => setViewMode('compare')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold ${
                    viewMode === 'compare' ? 'bg-white text-navy-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  <Columns3 className="w-3.5 h-3.5" /> Compare All
                </button>
                {(['beginner', 'intermediate', 'advanced'] as TierKey[]).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setViewMode(k)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold capitalize ${
                      viewMode === k ? 'bg-white text-navy-900 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    {k}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() =>
                  exportDifferentiationPdf({
                    subject,
                    grade_level: gradeLevel,
                    topic: topic || draft.title,
                    content: draft,
                  })
                }
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-lavender-300 bg-lavender-50 text-xs font-semibold text-lavender-700 hover:bg-lavender-100"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download All 3 Tiers PDF</span>
              </button>

              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-navy-800 text-white text-xs font-semibold hover:bg-navy-700 disabled:opacity-60"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? 'Saving...' : editingId ? 'Update Pack' : 'Save Pack'}</span>
              </button>
            </div>
          </div>

          {viewMode === 'compare' ? (
            <div className="grid lg:grid-cols-3 gap-5">
              {renderTierCard('beginner')}
              {renderTierCard('intermediate')}
              {renderTierCard('advanced')}
            </div>
          ) : (
            <div className="max-w-3xl">{renderTierCard(viewMode)}</div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Differentiated Pack"
        description={`Delete "${deleteTarget?.title}"?`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
