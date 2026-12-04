import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Download,
  ExternalLink,
  FolderKanban,
  Search,
  Trash2,
} from 'lucide-react';
import {
  assessmentsApi,
  differentiationApi,
  getErrorMessage,
  lessonsApi,
  materialsApi,
  worksheetsApi,
} from '../services/api';
import type { SavedMaterialRecord } from '../types';
import { useToast } from '../context/ToastContext';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import {
  exportAssessmentPdf,
  exportDifferentiationPdf,
  exportLessonPlanPdf,
  exportWorksheetPdf,
} from '../utils/pdfExport';

const TYPE_OPTIONS = [
  { value: 'all', label: 'All Types' },
  { value: 'lesson_plan', label: 'Lesson Plans' },
  { value: 'worksheet', label: 'Worksheets' },
  { value: 'assessment', label: 'Assessments' },
  { value: 'differentiated', label: 'Differentiated Packs' },
];

const ROUTE_MAP: Record<string, string> = {
  lesson_plan: '/lesson-planner',
  worksheet: '/worksheets',
  assessment: '/assessments',
  differentiated: '/differentiation',
};

export const SavedMaterialsPage: React.FC = () => {
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [materials, setMaterials] = useState<SavedMaterialRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [deleteTarget, setDeleteTarget] = useState<SavedMaterialRecord | null>(null);

  const fetchMaterials = useCallback(async () => {
    setLoading(true);
    try {
      const data = await materialsApi.list({
        search: search.trim() || undefined,
        material_type: typeFilter,
        subject: subjectFilter,
      });
      setMaterials(data);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [search, typeFilter, subjectFilter, showToast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchMaterials();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchMaterials]);

  const uniqueSubjects = Array.from(new Set(materials.map((m) => m.subject))).sort();

  const handleDownloadPdf = async (mat: SavedMaterialRecord) => {
    try {
      if (mat.material_type === 'lesson_plan') {
        const rec = await lessonsApi.get(mat.reference_id);
        exportLessonPlanPdf({
          subject: rec.subject,
          grade_level: rec.grade_level,
          duration: rec.duration,
          teaching_style: rec.teaching_style,
          content: rec.content,
        });
      } else if (mat.material_type === 'worksheet') {
        const rec = await worksheetsApi.get(mat.reference_id);
        exportWorksheetPdf({
          subject: rec.subject,
          grade_level: rec.grade_level,
          difficulty_level: rec.difficulty_level,
          content: rec.content,
        });
      } else if (mat.material_type === 'assessment') {
        const rec = await assessmentsApi.get(mat.reference_id);
        exportAssessmentPdf({
          subject: rec.subject,
          grade_level: rec.grade_level,
          assessment_type: rec.assessment_type,
          total_marks: rec.total_marks,
          content: rec.content,
        });
      } else if (mat.material_type === 'differentiated') {
        const rec = await differentiationApi.get(mat.reference_id);
        exportDifferentiationPdf({
          subject: rec.subject,
          grade_level: rec.grade_level,
          topic: rec.topic,
          content: rec.content,
        });
      }
      showToast('PDF downloaded!');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await materialsApi.remove(deleteTarget.id);
      setMaterials((prev) => prev.filter((m) => m.id !== deleteTarget.id));
      showToast('Saved material deleted.');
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
          <FolderKanban className="w-6 h-6 text-lavender-600" />
          Saved Materials Library
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Search, filter, edit, and export all your saved lesson plans, worksheets, assessments, and differentiated packs.
        </p>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-soft flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, topic, subject, or grade..."
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-lavender-400 focus:outline-none"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
        >
          {TYPE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <select
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
        >
          <option value="all">All Subjects</option>
          {uniqueSubjects.map((sub) => (
            <option key={sub} value={sub}>
              {sub}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-44 rounded-2xl bg-slate-200/60 animate-pulse" />
          ))}
        </div>
      ) : materials.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No saved materials found"
          description="Generate and save a lesson plan, worksheet, assessment, or differentiated pack — it will appear right here."
          actionLabel="Create a Lesson Plan"
          onAction={() => navigate('/lesson-planner')}
        />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {materials.map((mat) => (
            <div
              key={mat.id}
              className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-soft hover:border-lavender-300 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <span className="px-2.5 py-0.5 rounded-full bg-lavender-100 text-lavender-700 text-[11px] font-bold uppercase">
                    {mat.material_type.replace('_', ' ')}
                  </span>
                  <span className="text-[11px] font-medium text-slate-400">{mat.grade_level}</span>
                </div>
                <h3 className="text-base font-bold text-navy-900 line-clamp-2">{mat.title}</h3>
                <p className="text-xs text-slate-500 mt-1.5 line-clamp-2">
                  {mat.summary || `${mat.subject} • ${mat.topic}`}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-navy-700">{mat.subject}</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      navigate(`${ROUTE_MAP[mat.material_type] || '/dashboard'}?editId=${mat.reference_id}`)
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-navy-50 text-navy-800 text-xs font-semibold hover:bg-navy-100"
                    title="Open & Edit"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadPdf(mat)}
                    className="p-1.5 rounded-lg bg-lavender-50 text-lavender-700 hover:bg-lavender-100"
                    title="Download PDF"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(mat)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Saved Material"
        description={`Delete "${deleteTarget?.title}" permanently from your library?`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
