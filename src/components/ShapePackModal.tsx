import React from 'react';
import { Check, Coins, Lock, Star, X } from 'lucide-react';
import { PlayerStats, ShapeLevelDef, ShapePackId } from '../types/game';
import { getLevelsByPack, SHAPE_PACKS } from '../utils/shapePuzzles';

interface ShapePackModalProps {
  open: boolean;
  stats: PlayerStats;
  activeLevelId: string;
  selectedPackId: ShapePackId;
  onSelectPackTab: (packId: ShapePackId) => void;
  onUnlockPackWithCoins: (packId: ShapePackId, cost: number) => void;
  onSelectLevel: (level: ShapeLevelDef) => void;
  onClose: () => void;
}

export const ShapePackModal: React.FC<ShapePackModalProps> = ({
  open,
  stats,
  activeLevelId,
  selectedPackId,
  onSelectPackTab,
  onUnlockPackWithCoins,
  onSelectLevel,
  onClose,
}) => {
  if (!open) return null;

  const totalStars = Object.values(stats.shapeRecords).reduce((sum, rec) => sum + rec.stars, 0);
  const currentPack = SHAPE_PACKS.find((p) => p.id === selectedPackId) ?? SHAPE_PACKS[0];
  const isUnlocked =
    stats.unlockedShapePacks.includes(currentPack.id) || totalStars >= currentPack.unlockStars;
  const levels = getLevelsByPack(currentPack.id);

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-2xl rounded-xl border border-[#2B374D] bg-[#151C28] p-4 sm:p-6 space-y-4 sm:space-y-5 shadow-2xl max-h-[90dvh] flex flex-col">
        <div className="flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#F4F2ED]">Shape Packs & Levels</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Total Stars: <strong className="font-mono-num text-amber-300">{totalStars} ★</strong>{' '}
              <span aria-hidden="true">·</span> Coins:{' '}
              <strong className="font-mono-num text-amber-300">{stats.shapeCoins}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-w-[44px] min-h-[44px] rounded-lg border border-[#283347] hover:bg-[#1E2739] flex items-center justify-center text-slate-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Pack Tabs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 shrink-0">
          {SHAPE_PACKS.map((pack) => {
            const packLevels = getLevelsByPack(pack.id);
            const packStars = packLevels.reduce(
              (acc, l) => acc + (stats.shapeRecords[l.id]?.stars ?? 0),
              0
            );
            const unlocked =
              stats.unlockedShapePacks.includes(pack.id) || totalStars >= pack.unlockStars;
            const active = pack.id === selectedPackId;

            return (
              <button
                key={pack.id}
                type="button"
                onClick={() => onSelectPackTab(pack.id)}
                className={`p-3 rounded-lg border text-left transition-colors ${
                  active
                    ? 'border-amber-400 bg-[#1B2435]'
                    : 'border-[#253044] bg-[#121823] hover:border-[#374763]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-semibold text-[#F4F2ED] truncate">
                    {pack.title}
                  </span>
                  {!unlocked && <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />}
                </div>
                <div className="text-[11px] text-slate-400 mt-1 font-mono-num">
                  {packStars}/{packLevels.length * 3} ★
                  {pack.allowRotate ? ' · Rotate' : ''}
                </div>
              </button>
            );
          })}
        </div>

        {/* Pack Description or Unlock Gate */}
        <div className="text-xs text-slate-300 shrink-0 flex flex-wrap items-center justify-between gap-3 bg-[#111722] border border-[#232E42] rounded-lg px-3.5 py-2.5">
          <span>{currentPack.subtitle}</span>
          {!isUnlocked && (
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-slate-400">
                Free at {currentPack.unlockStars} ★ or:
              </span>
                <button
                type="button"
                disabled={stats.shapeCoins < currentPack.unlockCoins}
                onClick={() => onUnlockPackWithCoins(currentPack.id, currentPack.unlockCoins)}
                className="min-h-[44px] px-3.5 py-2 rounded-md bg-[#D98A2B] hover:bg-[#E59838] disabled:bg-[#232C3E] disabled:text-slate-500 text-[#10151D] font-semibold flex items-center gap-1.5 whitespace-nowrap"
              >
                <Coins className="w-3.5 h-3.5" />
                <span>Unlock ({currentPack.unlockCoins})</span>
              </button>
            </div>
          )}
        </div>

        {/* 10-Level Grid */}
        <div className="overflow-y-auto grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2.5 pr-1">
          {levels.map((lvl) => {
            const rec = stats.shapeRecords[lvl.id];
            const isCurrent = lvl.id === activeLevelId;
            return (
              <button
                key={lvl.id}
                type="button"
                disabled={!isUnlocked}
                onClick={() => onSelectLevel(lvl)}
                className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between gap-2 ${
                  !isUnlocked
                    ? 'border-[#202838] bg-[#111621] opacity-45 cursor-not-allowed'
                    : isCurrent
                      ? 'border-amber-400 bg-[#1C2537]'
                      : rec?.solved
                        ? 'border-emerald-500/40 bg-[#15202D] hover:border-emerald-400'
                        : 'border-[#263248] bg-[#141B27] hover:border-[#3A4D6D]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono-num text-xs font-bold text-slate-300">
                    #{lvl.levelNumber}
                  </span>
                  {rec?.solved && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                </div>
                <div>
                  <div className="text-xs font-semibold text-[#F4F2ED] truncate">{lvl.title}</div>
                  <div className="text-[11px] text-slate-400 truncate">{lvl.shapeTag}</div>
                </div>
                <div className="flex items-center gap-0.5 pt-0.5">
                  {[1, 2, 3].map((s) => (
                    <Star
                      key={s}
                      className={`w-3.5 h-3.5 ${
                        (rec?.stars ?? 0) >= s
                          ? 'text-amber-400 fill-amber-400'
                          : 'text-slate-600'
                      }`}
                    />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
