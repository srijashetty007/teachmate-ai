import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center px-4 text-center">
      <div className="mb-8">
        <BrandLogo size="lg" />
      </div>
      <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-8 sm:p-10 max-w-md w-full">
        <div className="w-14 h-14 rounded-2xl bg-lavender-100 text-lavender-600 flex items-center justify-center mx-auto mb-5">
          <Compass className="w-7 h-7" />
        </div>
        <span className="text-xs font-bold uppercase tracking-widest text-lavender-600">Error 404</span>
        <h1 className="text-2xl font-extrabold text-navy-900 mt-1">Page not found</h1>
        <p className="text-sm text-slate-600 mt-2 leading-relaxed">
          The page you are looking for does not exist or may have been moved. Let’s get you back to your workspace.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center mt-6">
          <Link
            to="/dashboard"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-navy-800 text-white text-sm font-semibold hover:bg-navy-700 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Dashboard</span>
          </Link>
          <Link
            to="/"
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors"
          >
            Home Page
          </Link>
        </div>
      </div>
    </div>
  );
};
