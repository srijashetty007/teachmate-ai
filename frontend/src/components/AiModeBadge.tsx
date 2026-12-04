import React from 'react';
import { Info, Sparkles } from 'lucide-react';
import type { GenerationMode } from '../types';

interface AiModeBadgeProps {
  mode: GenerationMode;
  notice?: string | null;
}

export const AiModeBadge: React.FC<AiModeBadgeProps> = ({ mode, notice }) => {
  if (mode === 'live_ai') {
    return (
      <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-700">
        <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
        <span>Live Gemini AI Output</span>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-2 rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2 text-xs text-amber-800">
      <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
      <div>
        <span className="font-semibold">Demo Mode (Sample Content)</span>
        {notice ? <span className="block text-amber-700/90 mt-0.5">{notice}</span> : null}
      </div>
    </div>
  );
};
