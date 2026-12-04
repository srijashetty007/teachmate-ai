import React from 'react';
import { Sparkles } from 'lucide-react';

interface BrandLogoProps {
  darkText?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ darkText = true, size = 'md' }) => {
  const iconBox =
    size === 'sm' ? 'w-8 h-8 rounded-lg' : size === 'lg' ? 'w-11 h-11 rounded-xl' : 'w-9 h-9 rounded-xl';
  const textSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${iconBox} bg-navy-800 flex items-center justify-center shadow-sm ring-1 ring-lavender-300/30`}
      >
        <Sparkles className="w-5 h-5 text-lavender-300" />
      </div>
      <div className="flex flex-col leading-none">
        <span
          className={`${textSize} font-bold tracking-tight ${
            darkText ? 'text-navy-900' : 'text-white'
          }`}
        >
          TeachMate <span className="text-lavender-500">AI</span>
        </span>
        <span
          className={`text-[10px] font-medium tracking-wider uppercase mt-0.5 ${
            darkText ? 'text-slate-400' : 'text-navy-200'
          }`}
        >
          Educator Studio
        </span>
      </div>
    </div>
  );
};
