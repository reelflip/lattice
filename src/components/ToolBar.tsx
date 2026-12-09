import React from 'react';
import { Hammer, RotateCw, Shuffle, Undo2 } from 'lucide-react';
import { ActiveTool, ToolsInventory } from '../types/game';

interface ToolBarProps {
  tools: ToolsInventory;
  activeTool: ActiveTool;
  canUndo: boolean;
  onUndo: () => void;
  onToggleRotate: () => void;
  onToggleHammer: () => void;
  onReroll: () => void;
}

export const ToolBar: React.FC<ToolBarProps> = ({
  tools,
  activeTool,
  canUndo,
  onUndo,
  onToggleRotate,
  onToggleHammer,
  onReroll,
}) => {
  return (
    <div className="grid grid-cols-4 gap-1.5 sm:gap-2 w-full max-w-[468px]">
      <button
        type="button"
        disabled={!canUndo || tools.undo <= 0}
        onClick={onUndo}
        className="min-h-[44px] px-1.5 sm:px-3 py-2 rounded-lg border border-[#2B374D] bg-[#161D2B] hover:bg-[#1E2739] disabled:opacity-35 disabled:pointer-events-none transition-colors flex items-center justify-center gap-1 sm:gap-1.5 text-[11px] sm:text-xs font-medium text-[#E2E0D8] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
        title="Undo last placement"
      >
        <Undo2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-300 shrink-0" />
        <span>Undo</span>
        <span className="font-mono-num text-slate-400">({tools.undo})</span>
      </button>

      <button
        type="button"
        disabled={tools.rotate <= 0}
        onClick={onToggleRotate}
        className={`min-h-[44px] px-1.5 sm:px-3 py-2 rounded-lg border transition-colors flex items-center justify-center gap-1 sm:gap-1.5 text-[11px] sm:text-xs font-medium whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 disabled:opacity-35 disabled:pointer-events-none ${
          activeTool === 'ROTATE'
            ? 'border-amber-400 bg-amber-500/20 text-amber-200'
            : 'border-[#2B374D] bg-[#161D2B] hover:bg-[#1E2739] text-[#E2E0D8]'
        }`}
        title="Click a tray piece to rotate 90°"
      >
        <RotateCw className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${activeTool === 'ROTATE' ? 'text-amber-300' : 'text-amber-400/90'}`} />
        <span>Rotate</span>
        <span className="font-mono-num text-slate-400">({tools.rotate})</span>
      </button>

      <button
        type="button"
        disabled={tools.hammer <= 0}
        onClick={onToggleHammer}
        className={`min-h-[44px] px-1.5 sm:px-3 py-2 rounded-lg border transition-colors flex items-center justify-center gap-1 sm:gap-1.5 text-[11px] sm:text-xs font-medium whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 disabled:opacity-35 disabled:pointer-events-none ${
          activeTool === 'HAMMER'
            ? 'border-rose-400 bg-rose-500/20 text-rose-200'
            : 'border-[#2B374D] bg-[#161D2B] hover:bg-[#1E2739] text-[#E2E0D8]'
        }`}
        title="Click any occupied board tile to shatter it"
      >
        <Hammer className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${activeTool === 'HAMMER' ? 'text-rose-300' : 'text-rose-400/90'}`} />
        <span>Break</span>
        <span className="font-mono-num text-slate-400">({tools.hammer})</span>
      </button>

      <button
        type="button"
        disabled={tools.reroll <= 0}
        onClick={onReroll}
        className="min-h-[44px] px-1.5 sm:px-3 py-2 rounded-lg border border-[#2B374D] bg-[#161D2B] hover:bg-[#1E2739] disabled:opacity-35 disabled:pointer-events-none transition-colors flex items-center justify-center gap-1 sm:gap-1.5 text-[11px] sm:text-xs font-medium text-[#E2E0D8] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
        title="Deal a fresh set of tray pieces"
      >
        <Shuffle className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-400/90 shrink-0" />
        <span>Swap</span>
        <span className="font-mono-num text-slate-400">({tools.reroll})</span>
      </button>
    </div>
  );
};
