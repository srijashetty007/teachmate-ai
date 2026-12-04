import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  Clock,
  FileText,
  FolderKanban,
  Layers,
  MessageSquareHeart,
  Plus,
  Users,
} from 'lucide-react';
import { dashboardApi, getErrorMessage } from '../services/api';
import type { DashboardStats } from '../types';
import { useToast } from '../context/ToastContext';

const MATERIAL_ROUTE_MAP: Record<string, string> = {
  lesson_plan: '/lesson-planner',
  worksheet: '/worksheets',
  assessment: '/assessments',
  differentiated: '/differentiation',
};

const MATERIAL_BADGE_MAP: Record<string, { label: string; cls: string }> = {
  lesson_plan: { label: 'Lesson Plan', cls: 'bg-navy-50 text-navy-700 border-navy-200' },
  worksheet: { label: 'Worksheet', cls: 'bg-lavender-100 text-lavender-700 border-lavender-200' },
  assessment: { label: 'Assessment', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  differentiated: { label: 'Differentiated', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
};

export const DashboardPage: React.FC = () => {
  const { showToast } = useToast();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    dashboardApi
      .getStats()
      .then((data) => {
        if (active) setStats(data);
      })
      .catch((err) => showToast(getErrorMessage(err), 'error'))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [showToast]);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-24 rounded-2xl bg-slate-200/70" />
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-32 rounded-2xl bg-slate-200/70" />
          ))}
        </div>
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 h-72 rounded-2xl bg-slate-200/70" />
          <div className="lg:col-span-5 h-72 rounded-2xl bg-slate-200/70" />
        </div>
      </div>
    );
  }

  const maxWeeklyTotal = Math.max(
    1,
    ...(stats?.weekly_activity.map((d) => d.total) || [1])
  );

  const metricCards = [
    {
      label: 'Lesson Plans',
      value: stats?.total_lesson_plans ?? 0,
      icon: BookOpen,
      accent: 'bg-navy-800 text-white',
      to: '/lesson-planner',
    },
    {
      label: 'Worksheets',
      value: stats?.total_worksheets ?? 0,
      icon: FileText,
      accent: 'bg-lavender-500 text-white',
      to: '/worksheets',
    },
    {
      label: 'Assessments',
      value: stats?.total_assessments ?? 0,
      icon: ClipboardCheck,
      accent: 'bg-emerald-600 text-white',
      to: '/assessments',
    },
    {
      label: 'Students',
      value: stats?.total_students ?? 0,
      icon: Users,
      accent: 'bg-indigo-600 text-white',
      to: '/students',
      sub: `${stats?.total_classes ?? 0} classes`,
    },
  ];

  const quickActions = [
    { label: 'New Lesson Plan', to: '/lesson-planner', icon: BookOpen },
    { label: 'Create Worksheet', to: '/worksheets', icon: FileText },
    { label: 'Build Assessment', to: '/assessments', icon: ClipboardCheck },
    { label: 'Differentiate Topic', to: '/differentiation', icon: Layers },
    { label: 'Manage Students', to: '/students', icon: Users },
    { label: 'Generate Feedback', to: '/feedback', icon: MessageSquareHeart },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Welcome Banner */}
      <div className="rounded-2xl bg-navy-900 text-white p-6 sm:p-7 shadow-card flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-lavender-300">
            Educator Command Center
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">
            Welcome back, {stats?.teacher_name}
          </h1>
          <p className="text-sm text-navy-200 mt-1">
            {stats?.school_institution
              ? `${stats.school_institution} • `
              : ''}
            You have {stats?.total_differentiated ?? 0} differentiated packs and{' '}
            {stats?.total_feedback ?? 0} saved feedback notes ready.
          </p>
        </div>
        <Link
          to="/lesson-planner"
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-lavender-500 text-white text-sm font-semibold hover:bg-lavender-600 transition-colors shrink-0 self-start md:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Prepare New Lesson</span>
        </Link>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {metricCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              to={card.to}
              className="group bg-white rounded-2xl border border-slate-200/90 p-5 shadow-soft hover:border-lavender-300 hover:shadow-card transition-all"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  {card.label}
                </span>
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${card.accent}`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline justify-between">
                <p className="text-3xl font-extrabold text-navy-900">{card.value}</p>
                <span className="text-xs font-semibold text-lavender-600 group-hover:translate-x-0.5 transition-transform inline-flex items-center gap-1">
                  {card.sub ? card.sub : 'Open'} <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-soft">
        <h2 className="text-sm font-bold text-navy-900 uppercase tracking-wide mb-3.5">
          Quick Actions
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {quickActions.map((qa) => {
            const Icon = qa.icon;
            return (
              <Link
                key={qa.label}
                to={qa.to}
                className="flex flex-col items-center text-center gap-2 p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200/80 hover:bg-lavender-50 hover:border-lavender-300 transition-all"
              >
                <div className="w-9 h-9 rounded-lg bg-white border border-slate-200 text-navy-800 flex items-center justify-center shadow-xs">
                  <Icon className="w-4 h-4 text-lavender-600" />
                </div>
                <span className="text-xs font-semibold text-navy-800">{qa.label}</span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Weekly Activity Overview + Recent Activities */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 p-6 shadow-soft flex flex-col">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-base font-bold text-navy-900">Weekly Activity Overview</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Real classroom preparation actions over the last 7 days
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-medium text-slate-600">
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-xs bg-navy-800" /> Lessons
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-xs bg-lavender-500" /> Worksheets
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500" /> Assessments
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-xs bg-amber-400" /> Other
              </span>
            </div>
          </div>

          <div className="flex-1 flex items-end justify-between gap-3 h-52 pt-4 border-b border-slate-100 pb-3">
            {stats?.weekly_activity.map((point) => {
              const heightPct = Math.round((point.total / maxWeeklyTotal) * 100);
              return (
                <div key={point.date} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                  <span className="text-[11px] font-bold text-slate-500">
                    {point.total > 0 ? point.total : ''}
                  </span>
                  <div
                    className="w-full max-w-[42px] rounded-t-lg overflow-hidden flex flex-col-reverse bg-slate-100 transition-all duration-300"
                    style={{ height: point.total > 0 ? `${Math.max(14, heightPct)}%` : '8px' }}
                    title={`${point.day} (${point.date}): ${point.total} actions`}
                  >
                    {point.lessons > 0 && (
                      <div
                        className="bg-navy-800 w-full"
                        style={{ height: `${(point.lessons / point.total) * 100}%` }}
                      />
                    )}
                    {point.worksheets > 0 && (
                      <div
                        className="bg-lavender-500 w-full"
                        style={{ height: `${(point.worksheets / point.total) * 100}%` }}
                      />
                    )}
                    {point.assessments > 0 && (
                      <div
                        className="bg-emerald-500 w-full"
                        style={{ height: `${(point.assessments / point.total) * 100}%` }}
                      />
                    )}
                    {point.other > 0 && (
                      <div
                        className="bg-amber-400 w-full"
                        style={{ height: `${(point.other / point.total) * 100}%` }}
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex justify-between gap-3 pt-2">
            {stats?.weekly_activity.map((point) => (
              <div key={point.date} className="flex-1 text-center text-xs font-semibold text-slate-500">
                {point.day}
              </div>
            ))}
          </div>
        </div>

        {/* Recent Activities */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 p-6 shadow-soft">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-navy-900 flex items-center gap-2">
              <Activity className="w-4 h-4 text-lavender-600" />
              Recent Activities
            </h2>
          </div>

          {!stats?.recent_activities?.length ? (
            <div className="py-10 text-center text-sm text-slate-500">
              No activities recorded yet. Generate your first lesson or add a student to get started!
            </div>
          ) : (
            <ul className="space-y-3.5">
              {stats.recent_activities.slice(0, 6).map((act) => (
                <li key={act.id} className="flex items-start gap-3">
                  <span className="w-2 h-2 rounded-full bg-lavender-500 mt-2 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-slate-800 font-medium leading-snug">
                      {act.description}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(act.created_at).toLocaleString()}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Recent Saved Materials */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-soft">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-bold text-navy-900">Recent Saved Materials</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Quickly jump back into your latest saved teaching resources
            </p>
          </div>
          <Link
            to="/materials"
            className="text-xs font-semibold text-lavender-600 hover:text-lavender-700 inline-flex items-center gap-1"
          >
            <span>View Full Library</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {!stats?.recent_materials?.length ? (
          <div className="py-8 text-center text-sm text-slate-500 flex flex-col items-center gap-2">
            <FolderKanban className="w-8 h-8 text-slate-300" />
            <p>No saved materials yet. Save a lesson plan, worksheet, or assessment to see it here.</p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {stats.recent_materials.map((item) => {
              const badge = MATERIAL_BADGE_MAP[item.material_type] || {
                label: item.material_type,
                cls: 'bg-slate-100 text-slate-700 border-slate-200',
              };
              const targetRoute = `${MATERIAL_ROUTE_MAP[item.material_type] || '/materials'}?editId=${item.reference_id}`;
              return (
                <Link
                  key={item.id}
                  to={targetRoute}
                  className="rounded-xl border border-slate-200 p-4 hover:border-lavender-300 hover:bg-lavender-50/30 transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className={`px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${badge.cls}`}>
                        {badge.label}
                      </span>
                      <span className="text-[11px] text-slate-400">{item.grade_level}</span>
                    </div>
                    <h3 className="text-sm font-bold text-navy-900 line-clamp-1">{item.title}</h3>
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                      {item.summary || `${item.subject} • ${item.topic}`}
                    </p>
                  </div>
                  <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-lavender-600">
                    <span>{item.subject}</span>
                    <span className="inline-flex items-center gap-1">
                      Open <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
