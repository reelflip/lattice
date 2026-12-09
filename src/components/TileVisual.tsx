import React from 'react';
import { Diamond, Flame, Shield } from 'lucide-react';
import { CellKind, TileColor } from '../types/game';

interface TileVisualProps {
  color: TileColor;
  kind?: CellKind;
  isGhost?: boolean;
  ghostInvalid?: boolean;
  isClearingPreview?: boolean;
  size?: 'board' | 'tray';
}

const COLOR_STYLES: Record<
  TileColor,
  {
    bg: string;
    border: string;
    topHighlight: string;
    ghostBg: string;
    ghostBorder: string;
  }
> = {
  amber: {
    bg: 'bg-gradient-to-b from-[#EA9F3F] to-[#C67418]',
    border: 'border-[#96530D]',
    topHighlight: 'shadow-[inset_0_1px_0_rgba(255,236,195,0.55),0_2px_4px_rgba(0,0,0,0.35)]',
    ghostBg: 'bg-amber-400/35',
    ghostBorder: 'border-amber-300/80',
  },
  emerald: {
    bg: 'bg-gradient-to-b from-[#23AD83] to-[#117759]',
    border: 'border-[#0B553F]',
    topHighlight: 'shadow-[inset_0_1px_0_rgba(182,255,230,0.45),0_2px_4px_rgba(0,0,0,0.35)]',
    ghostBg: 'bg-emerald-400/35',
    ghostBorder: 'border-emerald-300/80',
  },
  coral: {
    bg: 'bg-gradient-to-b from-[#E57150] to-[#BD4426]',
    border: 'border-[#8C2F18]',
    topHighlight: 'shadow-[inset_0_1px_0_rgba(255,215,200,0.45),0_2px_4px_rgba(0,0,0,0.35)]',
    ghostBg: 'bg-rose-400/35',
    ghostBorder: 'border-rose-300/80',
  },
  cobalt: {
    bg: 'bg-gradient-to-b from-[#4C89E4] to-[#265AB3]',
    border: 'border-[#1B4184]',
    topHighlight: 'shadow-[inset_0_1px_0_rgba(202,226,255,0.45),0_2px_4px_rgba(0,0,0,0.35)]',
    ghostBg: 'bg-blue-400/35',
    ghostBorder: 'border-blue-300/80',
  },
  ivory: {
    bg: 'bg-gradient-to-b from-[#ECE6DA] to-[#C9C1B0]',
    border: 'border-[#9B9382]',
    topHighlight: 'shadow-[inset_0_1px_0_rgba(255,255,255,0.75),0_2px_4px_rgba(0,0,0,0.3)]',
    ghostBg: 'bg-[#ECE6DA]/35',
    ghostBorder: 'border-[#ECE6DA]/80',
  },
};

export const TileVisual: React.FC<TileVisualProps> = ({
  color,
  kind = 'normal',
  isGhost = false,
  ghostInvalid = false,
  isClearingPreview = false,
  size = 'board',
}) => {
  const palette = COLOR_STYLES[color];

  if (isGhost) {
    return (
      <div
        className={`w-full h-full rounded-[6px] border-2 transition-opacity duration-100 ${
          ghostInvalid
            ? 'bg-rose-500/25 border-rose-400/80'
            : `${palette.ghostBg} ${palette.ghostBorder}`
        }`}
      />
    );
  }

  if (kind === 'stone_2' || kind === 'stone_1') {
    const isCracked = kind === 'stone_1';
    return (
      <div
        className={`relative w-full h-full rounded-[6px] border flex items-center justify-center select-none ${
          isCracked
            ? 'bg-gradient-to-b from-[#4E5A6E] to-[#343E4E] border-[#6A7992]'
            : 'bg-gradient-to-b from-[#3A4454] to-[#242B37] border-[#4E5B70]'
        } shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_2px_4px_rgba(0,0,0,0.45)] ${
          isClearingPreview ? 'ring-2 ring-amber-300 brightness-125' : ''
        }`}
      >
        <Shield className={`w-4 h-4 ${isCracked ? 'text-amber-300/90' : 'text-slate-300/85'}`} />
        <span className="absolute bottom-0.5 right-1 font-mono-num text-[9px] font-bold text-slate-200 leading-none">
          {isCracked ? '1' : '2'}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`relative w-full h-full ${
        size === 'tray' ? 'rounded-[4px]' : 'rounded-[6px]'
      } border ${palette.bg} ${palette.border} ${palette.topHighlight} flex items-center justify-center select-none transition-transform duration-150 ${
        isClearingPreview ? 'ring-2 ring-amber-300 brightness-115 scale-[1.03]' : ''
      }`}
    >
      {kind === 'prism' && (
        <div className="w-5 h-5 rounded-full bg-white/25 flex items-center justify-center">
          <Diamond className="w-3.5 h-3.5 text-white drop-shadow" />
        </div>
      )}
      {kind === 'blast' && (
        <div className="w-5 h-5 rounded-full bg-[#10151D]/35 flex items-center justify-center">
          <Flame className="w-3.5 h-3.5 text-amber-200 drop-shadow" />
        </div>
      )}
    </div>
  );
};
