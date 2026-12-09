import React from 'react';
import { RelicId } from '../types/game';
import { getRelicDef, MAX_RELIC_SLOTS } from '../utils/relics';

interface RelicBarProps {
  relics: RelicId[];
}

export const RelicBar: React.FC<RelicBarProps> = ({ relics }) => {
  const accentBorder: Record<string, string> = {
    amber: 'border-amber-400/50 text-amber-200',
    emerald: 'border-emerald-400/50 text-emerald-200',
    coral: 'border-rose-400/50 text-rose-200',
    cobalt: 'border-blue-400/50 text-blue-200',
  };

  return (
    <div className="w-full max-w-[468px] flex flex-wrap items-center gap-1.5 justify-center">
      {Array.from({ length: MAX_RELIC_SLOTS }).map((_, idx) => {
        const relicId = relics[idx];
        if (!relicId) {
          return (
            <div
              key={`empty_${idx}`}
              className="px-2.5 py-1 rounded-md border border-dashed border-[#283347] text-[11px] text-slate-600 whitespace-nowrap"
            >
              Empty Relic
            </div>
          );
        }
        const def = getRelicDef(relicId);
        return (
          <div
            key={relicId}
            title={def.description}
            className={`px-2.5 py-1 rounded-md border bg-[#161E2C] text-[11px] font-medium whitespace-nowrap cursor-help ${accentBorder[def.accent]}`}
          >
            {def.name} <span className="text-slate-400 font-normal">· {def.shortRule}</span>
          </div>
        );
      })}
    </div>
  );
};
