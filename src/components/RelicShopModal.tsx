import React from 'react';
import { ArrowRight, Coins, Hammer, RefreshCw, RotateCw, Shuffle, Sparkles, Trash2, Undo2 } from 'lucide-react';
import { RelicDef, RelicId, StageConfig, ToolsInventory } from '../types/game';
import { getRelicDef, MAX_RELIC_SLOTS } from '../utils/relics';

interface RelicShopModalProps {
  open: boolean;
  clearedStage: StageConfig;
  nextStage: StageConfig;
  coins: number;
  basePayout: number;
  unusedMoveBonus: number;
  ownedRelics: RelicId[];
  shopRelics: RelicDef[];
  tools: ToolsInventory;
  onBuyRelic: (relic: RelicDef) => void;
  onSellRelic: (relicId: RelicId) => void;
  onBuyTool: (tool: keyof ToolsInventory, cost: number) => void;
  onRerollShop: () => void;
  onNextStage: () => void;
}

export const RelicShopModal: React.FC<RelicShopModalProps> = ({
  open,
  clearedStage,
  nextStage,
  coins,
  basePayout,
  unusedMoveBonus,
  ownedRelics,
  shopRelics,
  tools,
  onBuyRelic,
  onSellRelic,
  onBuyTool,
  onRerollShop,
  onNextStage,
}) => {
  if (!open) return null;

  const isFull = ownedRelics.length >= MAX_RELIC_SLOTS;

  const accentBadge: Record<string, string> = {
    amber: 'text-amber-300',
    emerald: 'text-emerald-300',
    coral: 'text-rose-300',
    cobalt: 'text-blue-300',
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-2xl rounded-xl border border-[#2C3850] bg-[#141B27] p-4 sm:p-6 space-y-4 sm:space-y-5 shadow-2xl max-h-[90dvh] overflow-y-auto">
        {/* Header & Coin Payout */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#222D40] pb-4">
          <div>
            <div className="text-xs font-medium text-emerald-400">
              {clearedStage.isBoss
                ? `Boss Cleared · ${clearedStage.bossName}`
                : `Stage ${clearedStage.stage} Cleared`}
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#F4F2ED]">Relic Workshop</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Payout: +{basePayout} Base <span aria-hidden="true">·</span> +{unusedMoveBonus} Unused Moves
            </p>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="min-h-[44px] px-3 py-2 rounded-lg border border-amber-400/40 bg-[#1B2332] flex items-center gap-2">
              <Coins className="w-4 h-4 text-amber-400" />
              <span className="font-mono-num text-base sm:text-lg font-bold text-amber-200">{coins}</span>
              <span className="text-xs text-slate-400">Coins</span>
            </div>

            <button
              type="button"
              disabled={coins < 2}
              onClick={onRerollShop}
              className="min-h-[44px] px-3 py-2 rounded-lg border border-[#2D3A52] bg-[#192130] hover:bg-[#222D41] disabled:opacity-35 disabled:pointer-events-none text-xs font-medium text-slate-200 flex items-center gap-1.5 whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5 text-emerald-400" />
              <span>Reroll (2c)</span>
            </button>
          </div>
        </div>

        {/* 3 Draftable Relics */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Choose Relics to Stack ({ownedRelics.length}/{MAX_RELIC_SLOTS} Equipped)</span>
            {isFull && <span className="text-amber-300">Slots full — sell an active relic below to make room</span>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {shopRelics.length === 0 ? (
              <div className="sm:col-span-3 p-4 rounded-lg border border-[#253045] bg-[#111722] text-xs text-slate-400 text-center">
                All relics in this pool are currently equipped. Stock up on Boosters below!
              </div>
            ) : (
              shopRelics.map((relic) => {
                const canAfford = coins >= relic.cost && !isFull;
                return (
                  <div
                    key={relic.id}
                    className="p-4 rounded-xl border border-[#29354B] bg-[#182030] flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className={`font-semibold ${accentBadge[relic.accent]}`}>{relic.tag}</span>
                        <span className="font-mono-num text-amber-300 font-semibold">{relic.cost} Coins</span>
                      </div>
                      <div className="font-display text-base font-semibold text-[#F4F2ED] flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        <span>{relic.name}</span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">{relic.description}</p>
                    </div>

                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onBuyRelic(relic)}
                      className="w-full min-h-[44px] px-3 py-2 rounded-lg bg-[#D98A2B] hover:bg-[#E59838] disabled:bg-[#232C3E] disabled:text-slate-500 text-[#10151D] font-semibold text-xs transition-colors whitespace-nowrap"
                    >
                      {isFull ? 'Slots Full' : coins < relic.cost ? `Need ${relic.cost} Coins` : `Equip · ${relic.cost}c`}
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Equipped Relics (Sellable if full or pivoting build) */}
        {ownedRelics.length > 0 && (
          <div className="space-y-2">
            <div className="text-xs text-slate-400">Active Build (Click trash to sell for +3 Coins)</div>
            <div className="flex flex-wrap gap-2">
              {ownedRelics.map((id) => {
                const def = getRelicDef(id);
                return (
                  <div
                    key={id}
                    className="px-3 py-1.5 rounded-lg border border-[#2D3950] bg-[#111722] flex items-center gap-2 text-xs"
                  >
                    <span className="font-medium text-[#F4F2ED]">{def.name}</span>
                    <span className="text-slate-400">{def.shortRule}</span>
                    <button
                      type="button"
                      onClick={() => onSellRelic(id)}
                      aria-label={`Sell ${def.name} for 3 coins`}
                      className="text-slate-500 hover:text-rose-400 transition-colors p-0.5"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Tactical Boosters */}
        <div className="space-y-2">
          <div className="text-xs text-slate-400">Tactical Boosters (3 Coins each)</div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <button
              type="button"
              disabled={coins < 3}
              onClick={() => onBuyTool('hammer', 3)}
              className="min-h-[44px] px-3 py-2 rounded-lg border border-[#2B374D] bg-[#171F2E] hover:bg-[#1F2A3E] disabled:opacity-40 disabled:pointer-events-none text-xs font-medium text-slate-200 flex items-center justify-between gap-2"
            >
              <span className="flex items-center gap-1.5">
                <Hammer className="w-3.5 h-3.5 text-rose-400" />
                <span>+1 Break</span>
              </span>
              <span className="font-mono-num text-slate-400">({tools.hammer})</span>
            </button>

            <button
              type="button"
              disabled={coins < 3}
              onClick={() => onBuyTool('rotate', 3)}
              className="min-h-[44px] px-3 py-2 rounded-lg border border-[#2B374D] bg-[#171F2E] hover:bg-[#1F2A3E] disabled:opacity-40 disabled:pointer-events-none text-xs font-medium text-slate-200 flex items-center justify-between gap-2"
            >
              <span className="flex items-center gap-1.5">
                <RotateCw className="w-3.5 h-3.5 text-amber-400" />
                <span>+1 Rotate</span>
              </span>
              <span className="font-mono-num text-slate-400">({tools.rotate})</span>
            </button>

            <button
              type="button"
              disabled={coins < 3}
              onClick={() => onBuyTool('reroll', 3)}
              className="min-h-[44px] px-3 py-2 rounded-lg border border-[#2B374D] bg-[#171F2E] hover:bg-[#1F2A3E] disabled:opacity-40 disabled:pointer-events-none text-xs font-medium text-slate-200 flex items-center justify-between gap-2"
            >
              <span className="flex items-center gap-1.5">
                <Shuffle className="w-3.5 h-3.5 text-emerald-400" />
                <span>+1 Swap</span>
              </span>
              <span className="font-mono-num text-slate-400">({tools.reroll})</span>
            </button>

            <button
              type="button"
              disabled={coins < 3}
              onClick={() => onBuyTool('undo', 3)}
              className="min-h-[44px] px-3 py-2 rounded-lg border border-[#2B374D] bg-[#171F2E] hover:bg-[#1F2A3E] disabled:opacity-40 disabled:pointer-events-none text-xs font-medium text-slate-200 flex items-center justify-between gap-2"
            >
              <span className="flex items-center gap-1.5">
                <Undo2 className="w-3.5 h-3.5 text-slate-300" />
                <span>+1 Undo</span>
              </span>
              <span className="font-mono-num text-slate-400">({tools.undo})</span>
            </button>
          </div>
        </div>

        {/* Next Stage Preview & Proceed */}
        <div className="pt-2 border-t border-[#222D40] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs space-y-0.5">
            <div className="font-semibold text-[#F4F2ED]">
              Next: Stage {nextStage.stage}
              {nextStage.isBoss ? ` · Boss: ${nextStage.bossName}` : ''}
            </div>
            <div className="text-slate-400">
              Goal <span className="font-mono-num text-slate-200">{nextStage.targetScore.toLocaleString()}</span> pts{' '}
              <span aria-hidden="true">·</span>{' '}
              <span className="font-mono-num text-slate-200">{nextStage.baseMoves}</span> Moves
              {nextStage.bossRule ? ` · ${nextStage.bossRule}` : ''}
            </div>
          </div>

          <button
            type="button"
            onClick={onNextStage}
            className="min-h-[46px] px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <span>Enter Stage {nextStage.stage}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
