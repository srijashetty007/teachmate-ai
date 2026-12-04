import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FolderPlus,
  MessageSquareHeart,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { classroomApi, getErrorMessage } from '../services/api';
import type { ClassroomRecord, StudentRecord } from '../types';
import { useToast } from '../context/ToastContext';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';

export const StudentsPage: React.FC = () => {
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [classes, setClasses] = useState<ClassroomRecord[]>([]);
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [selectedClassId, setSelectedClassId] = useState<string>('all');
  const [selectedLevel, setSelectedLevel] = useState<string>('all');

  // Class modal
  const [classModalOpen, setClassModalOpen] = useState(false);
  const [className, setClassName] = useState('');
  const [classGrade, setClassGrade] = useState('Grade 7');
  const [classSubject, setClassSubject] = useState('Science');
  const [classDesc, setClassDesc] = useState('');

  // Student modal
  const [studentModalOpen, setStudentModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentRecord | null>(null);
  const [sName, setSName] = useState('');
  const [sEmail, setSEmail] = useState('');
  const [sClassId, setSClassId] = useState<string>('');
  const [sGrade, setSGrade] = useState('Grade 7');
  const [sLevel, setSLevel] = useState('Intermediate');
  const [sScore, setSScore] = useState(80);
  const [sAttendance, setSAttendance] = useState(95);
  const [sProgress, setSProgress] = useState('');
  const [sNotes, setSNotes] = useState('');

  // Confirm delete
  const [deleteStudentTarget, setDeleteStudentTarget] = useState<StudentRecord | null>(null);
  const [deleteClassTarget, setDeleteClassTarget] = useState<ClassroomRecord | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [cls, stu] = await Promise.all([
        classroomApi.listClasses(),
        classroomApi.listStudents(),
      ]);
      setClasses(cls);
      setStudents(stu);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openAddStudent = () => {
    setEditingStudent(null);
    setSName('');
    setSEmail('');
    setSClassId(classes[0]?.id ? String(classes[0].id) : '');
    setSGrade(classes[0]?.grade_level || 'Grade 7');
    setSLevel('Intermediate');
    setSScore(80);
    setSAttendance(95);
    setSProgress('');
    setSNotes('');
    setStudentModalOpen(true);
  };

  const openEditStudent = (st: StudentRecord) => {
    setEditingStudent(st);
    setSName(st.full_name);
    setSEmail(st.email || '');
    setSClassId(st.class_id ? String(st.class_id) : '');
    setSGrade(st.grade_level);
    setSLevel(st.learning_level);
    setSScore(st.performance_score);
    setSAttendance(st.attendance_rate);
    setSProgress(st.progress_summary || '');
    setSNotes(st.notes || '');
    setStudentModalOpen(true);
  };

  const handleSaveClass = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await classroomApi.createClass({
        name: className,
        grade_level: classGrade,
        subject: classSubject,
        description: classDesc || undefined,
      });
      setClassModalOpen(false);
      setClassName('');
      setClassDesc('');
      showToast('Classroom created!');
      loadData();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleSaveStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        full_name: sName,
        email: sEmail || undefined,
        class_id: sClassId ? Number(sClassId) : null,
        grade_level: sGrade,
        learning_level: sLevel,
        performance_score: Number(sScore),
        attendance_rate: Number(sAttendance),
        progress_summary: sProgress || undefined,
        notes: sNotes || undefined,
      };
      if (editingStudent) {
        await classroomApi.updateStudent(editingStudent.id, payload);
        showToast('Student updated!');
      } else {
        await classroomApi.createStudent(payload);
        showToast('Student added!');
      }
      setStudentModalOpen(false);
      loadData();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleDeleteStudent = async () => {
    if (!deleteStudentTarget) return;
    try {
      await classroomApi.deleteStudent(deleteStudentTarget.id);
      showToast('Student removed.');
      loadData();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setDeleteStudentTarget(null);
    }
  };

  const handleDeleteClass = async () => {
    if (!deleteClassTarget) return;
    try {
      await classroomApi.deleteClass(deleteClassTarget.id);
      if (selectedClassId === String(deleteClassTarget.id)) setSelectedClassId('all');
      showToast('Classroom deleted.');
      loadData();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setDeleteClassTarget(null);
    }
  };

  const filteredStudents = students.filter((st) => {
    if (selectedClassId !== 'all' && String(st.class_id || '') !== selectedClassId) return false;
    if (selectedLevel !== 'all' && st.learning_level !== selectedLevel) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      if (
        !st.full_name.toLowerCase().includes(q) &&
        !(st.class_name || '').toLowerCase().includes(q)
      ) {
        return false;
      }
    }
    return true;
  });

  const levelBadge = (level: string) => {
    if (level === 'Advanced') return 'bg-navy-50 text-navy-800 border-navy-200';
    if (level === 'Beginner') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    return 'bg-lavender-100 text-lavender-700 border-lavender-200';
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900 flex items-center gap-2.5">
            <Users className="w-6 h-6 text-lavender-600" />
            Students & Classroom Management
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Organize students into classes, track learning tiers and scores, and launch personalized feedback.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setClassModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-navy-800 hover:bg-slate-50"
          >
            <FolderPlus className="w-4 h-4 text-lavender-600" />
            <span>New Class</span>
          </button>
          <button
            type="button"
            onClick={openAddStudent}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-navy-800 text-white text-xs font-semibold hover:bg-navy-700 shadow-sm"
          >
            <UserPlus className="w-4 h-4" />
            <span>Add Student</span>
          </button>
        </div>
      </div>

      {/* Classes Overview */}
      {classes.length > 0 && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {classes.map((cls) => (
            <div
              key={cls.id}
              onClick={() =>
                setSelectedClassId((prev) => (prev === String(cls.id) ? 'all' : String(cls.id)))
              }
              className={`cursor-pointer rounded-2xl border p-4 transition-all ${
                selectedClassId === String(cls.id)
                  ? 'border-lavender-500 bg-lavender-50/60 shadow-soft'
                  : 'border-slate-200 bg-white hover:border-lavender-300'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wide text-lavender-600">
                    {cls.subject} • {cls.grade_level}
                  </span>
                  <h3 className="text-sm font-bold text-navy-900 mt-0.5">{cls.name}</h3>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeleteClassTarget(cls);
                  }}
                  className="text-slate-400 hover:text-rose-600 p-1"
                  aria-label="Delete class"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-xs text-slate-500 mt-2">
                <strong className="text-navy-800">{cls.student_count}</strong> students enrolled
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Search & Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-soft flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search students by name or class..."
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-lavender-400 focus:outline-none"
          />
        </div>
        <select
          value={selectedClassId}
          onChange={(e) => setSelectedClassId(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
        >
          <option value="all">All Classes</option>
          {classes.map((c) => (
            <option key={c.id} value={String(c.id)}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          value={selectedLevel}
          onChange={(e) => setSelectedLevel(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
        >
          <option value="all">All Learning Levels</option>
          <option value="Beginner">Beginner</option>
          <option value="Intermediate">Intermediate</option>
          <option value="Advanced">Advanced</option>
        </select>
      </div>

      {/* Students Table / Empty State */}
      {loading ? (
        <div className="h-56 rounded-2xl bg-slate-200/60 animate-pulse" />
      ) : filteredStudents.length === 0 ? (
        <EmptyState
          icon={Users}
          title={students.length === 0 ? 'No students added yet' : 'No matching students'}
          description={
            students.length === 0
              ? 'Add your first student to begin tracking mixed-ability learning levels, scores, and personalized feedback.'
              : 'Try adjusting your class filter, learning tier, or search query.'
          }
          actionLabel={students.length === 0 ? 'Add Your First Student' : undefined}
          onAction={students.length === 0 ? openAddStudent : undefined}
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-soft overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-5">Student</th>
                  <th className="py-3.5 px-4">Class / Grade</th>
                  <th className="py-3.5 px-4">Learning Tier</th>
                  <th className="py-3.5 px-4">Performance</th>
                  <th className="py-3.5 px-4">Progress Notes</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredStudents.map((st) => (
                  <tr key={st.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-5">
                      <p className="font-bold text-navy-900">{st.full_name}</p>
                      {st.email && <p className="text-xs text-slate-400">{st.email}</p>}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="text-xs font-semibold text-slate-700">
                        {st.class_name || 'Unassigned'}
                      </p>
                      <p className="text-[11px] text-slate-400">{st.grade_level}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full border text-xs font-semibold ${levelBadge(
                          st.learning_level
                        )}`}
                      >
                        {st.learning_level}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 min-w-[140px]">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-lavender-500 rounded-full"
                            style={{ width: `${Math.min(100, Math.max(0, st.performance_score))}%` }}
                          />
                        </div>
                        <span className="text-xs font-bold text-navy-900">
                          {Math.round(st.performance_score)}%
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Attendance: {Math.round(st.attendance_rate)}%
                      </p>
                    </td>
                    <td className="py-3.5 px-4 max-w-xs">
                      <p className="text-xs text-slate-600 line-clamp-2">
                        {st.progress_summary || st.notes || '—'}
                      </p>
                    </td>
                    <td className="py-3.5 px-5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => navigate(`/feedback?studentId=${st.id}`)}
                          className="p-1.5 rounded-lg text-lavender-600 hover:bg-lavender-50"
                          title="Generate Feedback"
                        >
                          <MessageSquareHeart className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditStudent(st)}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                          title="Edit Student"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteStudentTarget(st)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                          title="Delete Student"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create Class Modal */}
      {classModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-900/40 p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6 animate-slide-up">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-navy-900">Create Classroom</h3>
              <button onClick={() => setClassModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveClass} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Class Name *</label>
                <input
                  type="text"
                  required
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  placeholder="e.g. Grade 7 Science — Section B"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Grade Level *</label>
                  <input
                    type="text"
                    required
                    value={classGrade}
                    onChange={(e) => setClassGrade(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Subject *</label>
                  <input
                    type="text"
                    required
                    value={classSubject}
                    onChange={(e) => setClassSubject(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={classDesc}
                  onChange={(e) => setClassDesc(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setClassModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-navy-800 text-white text-sm font-semibold hover:bg-navy-700"
                >
                  Create Class
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Student Modal */}
      {studentModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-900/40 p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-lg w-full p-6 max-h-[92vh] overflow-y-auto animate-slide-up">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-navy-900">
                {editingStudent ? 'Edit Student Details' : 'Add New Student'}
              </h3>
              <button onClick={() => setStudentModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveStudent} className="space-y-3.5">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={sName}
                    onChange={(e) => setSName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={sEmail}
                    onChange={(e) => setSEmail(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Class</label>
                  <select
                    value={sClassId}
                    onChange={(e) => setSClassId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="">Unassigned</option>
                    {classes.map((c) => (
                      <option key={c.id} value={String(c.id)}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Grade *</label>
                  <input
                    type="text"
                    required
                    value={sGrade}
                    onChange={(e) => setSGrade(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Learning Level</label>
                  <select
                    value={sLevel}
                    onChange={(e) => setSLevel(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Performance Score (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={sScore}
                    onChange={(e) => setSScore(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Attendance Rate (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={sAttendance}
                    onChange={(e) => setSAttendance(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Learning Progress Summary
                </label>
                <textarea
                  rows={2}
                  value={sProgress}
                  onChange={(e) => setSProgress(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Teacher Notes</label>
                <textarea
                  rows={2}
                  value={sNotes}
                  onChange={(e) => setSNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setStudentModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-navy-800 text-white text-sm font-semibold hover:bg-navy-700"
                >
                  <Plus className="w-4 h-4" />
                  <span>{editingStudent ? 'Save Changes' : 'Add Student'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteStudentTarget)}
        title="Remove Student"
        description={`Remove "${deleteStudentTarget?.full_name}" from your roster?`}
        onConfirm={handleDeleteStudent}
        onCancel={() => setDeleteStudentTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteClassTarget)}
        title="Delete Classroom"
        description={`Delete "${deleteClassTarget?.name}"? Students in this class will become unassigned.`}
        onConfirm={handleDeleteClass}
        onCancel={() => setDeleteClassTarget(null)}
      />
    </div>
  );
};
