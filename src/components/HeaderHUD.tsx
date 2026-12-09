import React from 'react';
import { Coins, Flame, HelpCircle, Home, Pause, Volume2, VolumeX } from 'lucide-react';
import { GameMode, StageConfig } from '../types/game';
import { getPlayerRank } from '../utils/boardEngine';

interface HeaderHUDProps {
  mode: GameMode;
  score: number;
  bestScore: number;
  streak: number;
  resonance: number;
  overdriveTurns: number;
  rushSeconds: number;
  stonesLeft: number;
  dailyTargetScore: number;
  stageConfig?: StageConfig;
  stageScore: number;
  stageMovesLeft: number;
  coins: number;
  muted: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onOpenRules: () => void;
  onReturnMenu: () => void;
}

export const HeaderHUD: React.FC<HeaderHUDProps> = ({
  mode,
  score,
  bestScore,
  streak,
  resonance,
  overdriveTurns,
  rushSeconds,
  stonesLeft,
  dailyTargetScore,
  stageConfig,
  stageScore,
  stageMovesLeft,
  coins,
  muted,
  onToggleMute,
  onPause,
  onOpenRules,
  onReturnMenu,
}) => {
  const rank = getPlayerRank(score);
  const modeLabel =
    mode === 'ROGUELIKE'
      ? `Stage ${stageConfig?.stage ?? 1}${stageConfig?.isBoss ? ' · Boss' : ''}`
      : mode === 'ENDLESS'
        ? 'Endless'
        : mode === 'DAILY'
          ? 'Daily'
          : 'Rush';

  const mins = Math.floor(rushSeconds / 60);
  const secs = String(rushSeconds % 60).padStart(2, '0');

  const stageTarget = stageConfig?.targetScore ?? 500;
  const stagePct = Math.min(100, Math.round((stageScore / stageTarget) * 100));

  return (
    <header className="w-full border-b border-[#232D41] bg-[#121823]/95 sticky top-0 z-30">
      <div className="max-w-[1120px] mx-auto px-3 sm:px-6 py-2 flex items-center justify-between gap-2 sm:gap-4">
        {/* Zone 1: Brand + Mode/Stage */}
        <div className="flex items-baseline gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={onReturnMenu}
            className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#F4F2ED] hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded min-h-[44px] flex items-center"
          >
            Lattice
          </button>
          <span
            className={`text-[11px] sm:text-xs whitespace-nowrap truncate ${
              mode === 'ROGUELIKE' && stageConfig?.isBoss ? 'text-rose-300 font-semibold' : 'text-slate-400'
            }`}
          >
            {modeLabel}
            {mode !== 'ROGUELIKE' && <span className="hidden md:inline"> · {rank}</span>}
          </span>
        </div>

        {/* Zone 2: Live Meters */}
        <div className="flex items-center gap-2.5 sm:gap-5 shrink-0">
          {mode === 'ROGUELIKE' ? (
            <>
              <div className="text-left">
                <div className="text-[10px] sm:text-[11px] text-slate-400 leading-none mb-0.5">Goal</div>
                <div className="font-mono-num text-xs sm:text-base font-bold text-[#F4F2ED] leading-none">
                  {stageScore.toLocaleString()}
                  <span className="text-slate-400 font-normal hidden sm:inline">/{stageTarget.toLocaleString()}</span>
                </div>
              </div>

              <div className="text-left">
                <div className="text-[10px] sm:text-[11px] text-slate-400 leading-none mb-0.5">Moves</div>
                <div
                  className={`font-mono-num text-sm sm:text-lg font-bold leading-none ${
                    stageMovesLeft <= 2 ? 'text-rose-400' : 'text-emerald-300'
                  }`}
                >
                  {stageMovesLeft}
                </div>
              </div>

              <div className="flex items-center gap-1 text-amber-300 font-mono-num text-xs sm:text-sm font-bold whitespace-nowrap">
                <Coins className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400 shrink-0" />
                <span>{coins}</span>
              </div>
            </>
          ) : (
            <>
              <div className="text-right sm:text-left">
                <div className="text-[10px] sm:text-[11px] text-slate-400 leading-none mb-0.5">Score</div>
                <div className="font-mono-num text-base sm:text-xl font-bold text-[#F4F2ED] leading-none">
                  {score.toLocaleString()}
                </div>
              </div>

              <div className="hidden sm:block text-left">
                <div className="text-[11px] text-slate-400 leading-none mb-0.5">Best</div>
                <div className="font-mono-num text-sm sm:text-base font-medium text-slate-300 leading-none">
                  {Math.max(bestScore, score).toLocaleString()}
                </div>
              </div>
            </>
          )}

          {mode === 'RUSH' && (
            <div className="text-left">
              <div className="text-[10px] sm:text-[11px] text-slate-400 leading-none mb-0.5">Time</div>
              <div
                className={`font-mono-num text-sm sm:text-lg font-bold leading-none ${
                  rushSeconds <= 15 ? 'text-rose-400' : 'text-amber-300'
                }`}
              >
                {mins}:{secs}
              </div>
            </div>
          )}

          {mode === 'DAILY' && (
            <div className="text-left">
              <div className="text-[10px] sm:text-[11px] text-slate-400 leading-none mb-0.5">Goal</div>
              <div className="font-mono-num text-[11px] sm:text-sm font-medium text-slate-200 leading-none">
                {stonesLeft}S <span aria-hidden="true">·</span> {Math.min(score, dailyTargetScore)}/{dailyTargetScore}
              </div>
            </div>
          )}

          {streak >= 2 && (
            <div className="flex items-center gap-0.5 sm:gap-1 text-amber-300 font-mono-num text-xs sm:text-sm font-bold whitespace-nowrap">
              <Flame className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400 shrink-0" />
              <span>×{streak}</span>
            </div>
          )}
        </div>

        {/* Zone 3: Controls (>= 44px touch targets) */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="min-w-[44px] min-h-[44px] rounded-lg border border-[#283347] bg-[#161D2A] hover:bg-[#1E2738] text-slate-300 flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onOpenRules}
            aria-label="How to play"
            className="hidden sm:flex min-w-[44px] min-h-[44px] rounded-lg border border-[#283347] bg-[#161D2A] hover:bg-[#1E2738] text-slate-300 items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            <HelpCircle className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onPause}
            aria-label="Pause game"
            className="min-w-[44px] min-h-[44px] rounded-lg border border-[#283347] bg-[#161D2A] hover:bg-[#1E2738] text-slate-300 flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            <Pause className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onReturnMenu}
            aria-label="Main menu"
            className="hidden md:flex min-w-[44px] min-h-[44px] rounded-lg border border-[#283347] bg-[#161D2A] hover:bg-[#1E2738] text-slate-300 items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            <Home className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Progress Strip: Stage Goal + Overdrive Resonance */}
      <div className="max-w-[960px] mx-auto px-4 pb-2 flex items-center gap-4">
        {mode === 'ROGUELIKE' && (
          <div className="flex-1 flex items-center gap-2">
            <span className="text-[11px] font-medium text-slate-400 whitespace-nowrap">Stage</span>
            <div className="flex-1 h-1.5 rounded-full bg-[#1C2434] overflow-hidden">
              <div
                className="h-full bg-[#D98A2B] transition-all duration-300"
                style={{ width: `${stagePct}%` }}
              />
            </div>
            <span className="font-mono-num text-[11px] text-slate-400">{stagePct}%</span>
          </div>
        )}

        <div className="flex-1 flex items-center gap-2">
          <span className="text-[11px] font-medium text-slate-400 whitespace-nowrap shrink-0">
            {overdriveTurns > 0 ? (
              <span className="text-amber-300 font-semibold">
                Overdrive · {overdriveTurns}t
              </span>
            ) : (
              <span>Resonance</span>
            )}
          </span>
          <div className="flex-1 h-1.5 rounded-full bg-[#1C2434] overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                overdriveTurns > 0 ? 'bg-amber-400' : 'bg-emerald-500'
              }`}
              style={{
                width: `${overdriveTurns > 0 ? 100 : Math.min(100, resonance)}%`,
              }}
            />
          </div>
          <span className="font-mono-num text-[11px] text-slate-400 shrink-0">
            {overdriveTurns > 0 ? 'MAX' : `${Math.min(100, resonance)}%`}
          </span>
        </div>
      </div>
    </header>
  );
};
