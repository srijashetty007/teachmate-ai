import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Layers,
  MessageSquareHeart,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';

const FEATURES = [
  {
    icon: BookOpen,
    title: 'AI Lesson Planner',
    description:
      'Turn any topic and learning objectives into structured, classroom-ready lesson plans with step-by-step activities and homework.',
  },
  {
    icon: FileText,
    title: 'Interactive Worksheets',
    description:
      'Generate MCQs, fill-in-the-blanks, true/false, and short/long-answer worksheets complete with teacher answer keys and PDF export.',
  },
  {
    icon: ClipboardCheck,
    title: 'Assessment Builder',
    description:
      'Design quizzes and tests with custom per-question marks, automatic total mark calculation, rubrics, and printable exam papers.',
  },
  {
    icon: Layers,
    title: '3-Tier Differentiation',
    description:
      'Adapt one topic simultaneously for Beginner, Intermediate, and Advanced learners in mixed-ability classrooms.',
  },
  {
    icon: Users,
    title: 'Student & Class Tracking',
    description:
      'Organize cohorts, monitor performance scores and learning levels, and keep every student profile in one place.',
  },
  {
    icon: MessageSquareHeart,
    title: 'Personalized AI Feedback',
    description:
      'Draft constructive, encouraging student feedback tailored to strengths and growth areas — always editable before saving.',
  },
];

export const LandingPage: React.FC = () => {
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/">
            <BrandLogo />
          </Link>
          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-navy-800 text-white text-sm font-semibold hover:bg-navy-700 transition-colors"
              >
                <span>Open Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-navy-800 hover:bg-navy-50 transition-colors"
                >
                  Log In
                </Link>
                <Link
                  to="/signup"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-navy-800 text-white text-sm font-semibold hover:bg-navy-700 transition-colors shadow-sm"
                >
                  <span>Get Started Free</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-[#F8FAFC] border-b border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-lavender-100 text-lavender-700 text-xs font-bold tracking-wide uppercase">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Built for Mixed-Ability Classrooms</span>
            </div>

            <h1 className="text-4xl sm:text-5xl font-extrabold text-navy-900 tracking-tight leading-[1.12]">
              Prepare classroom-ready lessons in minutes —{' '}
              <span className="text-lavender-600">with you in full control.</span>
            </h1>

            <p className="text-lg text-slate-600 leading-relaxed max-w-xl">
              TeachMate AI helps educators turn topics and learning goals into editable lesson plans,
              worksheets, weighted assessments, 3-tier differentiated activities, and personalized
              student feedback.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Link
                to={isAuthenticated ? '/dashboard' : '/signup'}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-navy-800 text-white font-semibold text-sm hover:bg-navy-700 transition-all shadow-soft"
              >
                <span>{isAuthenticated ? 'Go to Dashboard' : 'Start Teaching Smarter'}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white border border-slate-300 text-navy-800 font-semibold text-sm hover:bg-slate-50 transition-all"
              >
                <span>Try Demo Teacher Account</span>
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs font-medium text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Edit every word before saving
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                One-click printable PDF export
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Transparent AI & Demo Mode
              </span>
            </div>
          </div>

          {/* Interactive Product Preview Card */}
          <div className="lg:col-span-6">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-lavender-600">
                    Differentiated Classroom Pack
                  </span>
                  <h3 className="text-lg font-bold text-navy-900 mt-0.5">
                    Photosynthesis & Energy Transfer • Grade 7
                  </h3>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold">
                  Teacher Approved
                </span>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div className="rounded-xl bg-emerald-50/70 border border-emerald-200/80 p-3.5">
                  <p className="text-xs font-bold text-emerald-800">A. Beginner</p>
                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                    Visual word cards, guided leaf diagram, and sentence starters for foundational support.
                  </p>
                </div>
                <div className="rounded-xl bg-lavender-50 border border-lavender-200 p-3.5">
                  <p className="text-xs font-bold text-lavender-700">B. Intermediate</p>
                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                    Core equation modeling, station tasks, and applied cause-and-effect questions.
                  </p>
                </div>
                <div className="rounded-xl bg-navy-50 border border-navy-200 p-3.5">
                  <p className="text-xs font-bold text-navy-800">C. Advanced</p>
                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                    Limiting-factor inquiry challenge and experimental design extension prompt.
                  </p>
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-navy-800 text-white flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5 text-lavender-300" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-navy-900">Human-in-the-Loop Control</p>
                    <p className="text-xs text-slate-500">
                      Review, edit questions/marks, regenerate, save to library, or export PDF.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-16 lg:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-lavender-600">
              Complete Educator Toolkit
            </span>
            <h2 className="text-3xl font-extrabold text-navy-900 mt-2">
              Everything you need for daily lesson prep and assessment
            </h2>
            <p className="text-slate-600 mt-3 text-sm sm:text-base">
              Built around real classroom workflows so you spend less time formatting documents and more time mentoring students.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-soft hover:border-lavender-300 hover:shadow-card transition-all"
                >
                  <div className="w-11 h-11 rounded-xl bg-lavender-100 text-lavender-700 flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-bold text-navy-900">{feat.title}</h3>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">{feat.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Demo Callout Footer */}
      <section className="bg-navy-900 text-white py-14 mt-auto">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-5">
          <h2 className="text-2xl sm:text-3xl font-bold">
            Ready to transform your classroom preparation?
          </h2>
          <p className="text-navy-200 text-sm sm:text-base max-w-2xl mx-auto">
            Create your free teacher account or explore immediately using the pre-loaded sample educator profile.
          </p>
          <div className="inline-flex flex-wrap items-center justify-center gap-4 pt-2">
            <Link
              to="/signup"
              className="px-6 py-3 rounded-xl bg-lavender-500 text-white font-semibold text-sm hover:bg-lavender-600 transition-colors"
            >
              Create Teacher Account
            </Link>
            <Link
              to="/login"
              className="px-6 py-3 rounded-xl bg-white/10 text-white font-semibold text-sm hover:bg-white/20 transition-colors"
            >
              Sign In to Existing Account
            </Link>
          </div>
          <p className="text-xs text-navy-200/80 pt-3">
            TeachMate AI • Full-Stack Educator Workspace
          </p>
        </div>
      </section>
    </div>
  );
};
