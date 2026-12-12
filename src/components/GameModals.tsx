import React, { useState } from 'react';
import { Award, Check, CheckCircle2, Coins, Play, RotateCcw, Share2, ShieldAlert, Trophy, X } from 'lucide-react';
import { GameMode, PlayerStats } from '../types/game';
import { MILESTONES } from '../utils/storage';
import { getPlayerRank } from '../utils/boardEngine';
import { copyShareText, formatBoardShareText } from '../utils/shareResults';

interface RulesModalProps {
  open: boolean;
  isPaused: boolean;
  onClose: () => void;
  onRestart: () => void;
  onMainMenu: () => void;
}

export const RulesModal: React.FC<RulesModalProps> = ({
  open,
  isPaused,
  onClose,
  onRestart,
  onMainMenu,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-md rounded-xl border border-[#2B374D] bg-[#151C28] p-4 sm:p-6 space-y-4 sm:space-y-5 shadow-2xl max-h-[90dvh] overflow-y-auto">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-lg sm:text-xl font-bold text-[#F4F2ED]">
            {isPaused ? 'Game Paused' : 'How to Play Lattice'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-w-[44px] min-h-[44px] rounded-lg border border-[#283347] hover:bg-[#1E2739] flex items-center justify-center text-slate-300 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 text-sm text-slate-300 leading-relaxed">
          <p>
            <strong className="text-[#F4F2ED]">1. Clear Lines & 3×3 Boxes:</strong> Drag pieces from the tray (or click a piece then click the board) to fill any complete row, column, or shaded 3×3 box.
          </p>
          <p>
            <strong className="text-[#F4F2ED]">2. Stage Goals & Relic Shop:</strong> In Stage Run, reach the Stage Goal before running out of moves. Leftover moves pay bonus <strong className="text-amber-300">Coins</strong> to draft stackable Relics and Boosters.
          </p>
          <p>
            <strong className="text-[#F4F2ED]">3. Catalysts & Overdrive:</strong> Clear <strong className="text-amber-300">Prism Gems</strong> for +150 pts & +1 Coin, detonate <strong className="text-rose-300">Blast Cores</strong> for 3×3 explosions, and fill Resonance for 2× Overdrive.
          </p>
        </div>

        <div className="pt-2 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[44px] px-4 py-2.5 rounded-lg bg-[#D98A2B] hover:bg-[#E59838] text-[#10151D] font-semibold text-sm flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Resume</span>
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="min-h-[44px] px-4 py-2.5 rounded-lg border border-[#2D3950] bg-[#192130] hover:bg-[#222C3F] text-slate-200 font-medium text-sm flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Restart</span>
          </button>
          <button
            type="button"
            onClick={onMainMenu}
            className="min-h-[44px] px-4 py-2.5 rounded-lg border border-[#2D3950] bg-[#192130] hover:bg-[#222C3F] text-slate-300 font-medium text-sm whitespace-nowrap"
          >
            Menu
          </button>
        </div>
      </div>
    </div>
  );
};

interface MilestonesModalProps {
  open: boolean;
  stats: PlayerStats;
  onClose: () => void;
}

export const MilestonesModal: React.FC<MilestonesModalProps> = ({ open, stats, onClose }) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-lg rounded-xl border border-[#2B374D] bg-[#151C28] p-4 sm:p-6 space-y-4 sm:space-y-5 shadow-2xl max-h-[90dvh] flex flex-col">
        <div className="flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <Award className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#F4F2ED]">
                Studio Milestones
              </h2>
              <p className="text-xs text-slate-400">
                <span className="font-mono-num text-amber-300 font-semibold">
                  {stats.unlockedMilestones.length}/{MILESTONES.length}
                </span>{' '}
                Unlocked across all modes
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-w-[44px] min-h-[44px] rounded-lg border border-[#283347] hover:bg-[#1E2739] flex items-center justify-center text-slate-300 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto space-y-2.5 pr-1">
          {MILESTONES.map((m) => {
            const unlocked = stats.unlockedMilestones.includes(m.id);
            return (
              <div
                key={m.id}
                className={`p-3.5 rounded-lg border flex items-center justify-between gap-3 ${
                  unlocked
                    ? 'bg-[#1A2434] border-emerald-500/40'
                    : 'bg-[#121823] border-[#222C3E] opacity-75'
                }`}
              >
                <div className="space-y-0.5">
                  {m.category && (
                    <div className="text-[10px] font-semibold text-amber-300/85 tracking-wide">
                      {m.category}
                    </div>
                  )}
                  <div className="font-semibold text-sm text-[#F4F2ED]">{m.title}</div>
                  <div className="text-xs text-slate-400">{m.description}</div>
                </div>
                <span
                  className={`text-xs font-medium whitespace-nowrap ${
                    unlocked ? 'text-emerald-400 flex items-center gap-1' : 'text-slate-500'
                  }`}
                >
                  {unlocked ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Unlocked</span>
                    </>
                  ) : (
                    'Locked'
                  )}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

interface SecondWindModalProps {
  open: boolean;
  stageNumber: number;
  stageScore: number;
  stageTarget: number;
  freeSecondWindAvailable: boolean;
  coins: number;
  onTakeSecondWind: () => void;
  onDecline: () => void;
}

export const SecondWindModal: React.FC<SecondWindModalProps> = ({
  open,
  stageNumber,
  stageScore,
  stageTarget,
  freeSecondWindAvailable,
  coins,
  onTakeSecondWind,
  onDecline,
}) => {
  if (!open) return null;

  const remaining = Math.max(0, stageTarget - stageScore);
  const canAfford = freeSecondWindAvailable || coins >= 6;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-md rounded-xl border border-amber-400/50 bg-[#151C28] p-4 sm:p-6 space-y-4 sm:space-y-5 shadow-2xl max-h-[90dvh] overflow-y-auto">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-amber-300 text-xs font-semibold">
            <ShieldAlert className="w-4 h-4" />
            <span>Stage {stageNumber} · Out of Moves</span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#F4F2ED]">Second Wind Rescue?</h2>
          <p className="text-sm text-slate-300">
            You reached <strong className="font-mono-num text-[#F4F2ED]">{stageScore.toLocaleString()}</strong> /{' '}
            <strong className="font-mono-num text-[#F4F2ED]">{stageTarget.toLocaleString()}</strong> points
            {remaining > 0 ? ` (${remaining.toLocaleString()} pts short).` : '.'}
          </p>
        </div>

        <div className="p-4 rounded-xl bg-[#101622] border border-[#242F44] text-xs text-slate-300 space-y-1">
          <div className="font-semibold text-[#F4F2ED]">Continue with +3 Extra Moves & Fresh Tray</div>
          <div className="text-slate-400">Keep all your equipped Relics and current stage score intact.</div>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            disabled={!canAfford}
            onClick={onTakeSecondWind}
            className="w-full min-h-[46px] px-4 py-2.5 rounded-lg bg-[#D98A2B] hover:bg-[#E59838] disabled:bg-[#232C3E] disabled:text-slate-500 text-[#10151D] font-semibold text-sm flex items-center justify-center gap-2 whitespace-nowrap"
          >
            {freeSecondWindAvailable ? (
              <span>Use Free Second Wind (+3 Moves)</span>
            ) : (
              <>
                <Coins className="w-4 h-4" />
                <span>Revive for 6 Coins (You have {coins})</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onDecline}
            className="w-full min-h-[44px] px-4 py-2 rounded-lg border border-[#2D3950] bg-[#192130] hover:bg-[#222C3F] text-slate-300 font-medium text-sm"
          >
            End Run
          </button>
        </div>
      </div>
    </div>
  );
};

interface EndGameModalProps {
  open: boolean;
  isVictorySummary: boolean;
  mode: GameMode;
  stageReached: number;
  score: number;
  bestScore: number;
  isNewBest: boolean;
  linesCleared: number;
  boxesCleared: number;
  maxStreak: number;
  multiClears: number;
  newlyUnlocked: string[];
  onPlayAgain: () => void;
  onContinueOvertime?: () => void;
  onMainMenu: () => void;
}

export const EndGameModal: React.FC<EndGameModalProps> = ({
  open,
  isVictorySummary,
  mode,
  stageReached,
  score,
  bestScore,
  isNewBest,
  linesCleared,
  boxesCleared,
  maxStreak,
  multiClears,
  newlyUnlocked,
  onPlayAgain,
  onContinueOvertime,
  onMainMenu,
}) => {
  const [copiedShare, setCopiedShare] = useState(false);

  if (!open) return null;

  const rank = getPlayerRank(score);
  const modeTitle =
    mode === 'ROGUELIKE'
      ? `Stage Run · Reached Stage ${stageReached}`
      : mode === 'ENDLESS'
        ? 'Endless Mastery'
        : mode === 'DAILY'
          ? 'Daily Puzzle'
          : 'Cascade Rush';

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-md rounded-xl border border-[#2B374D] bg-[#151C28] p-4 sm:p-6 space-y-4 sm:space-y-5 shadow-2xl max-h-[90dvh] overflow-y-auto">
        <div className="space-y-1">
          <div className="text-xs font-medium text-amber-300">
            {modeTitle} <span aria-hidden="true">·</span> {rank}
          </div>
          <h2 className="font-display text-2xl font-bold text-[#F4F2ED] flex items-center gap-2.5">
            {isVictorySummary ? (
              <>
                <Trophy className="w-6 h-6 text-amber-400" />
                <span>Daily Puzzle Solved</span>
              </>
            ) : (
              <span>{mode === 'RUSH' ? 'Time Up' : mode === 'ROGUELIKE' ? 'Run Ended' : 'No Moves Remaining'}</span>
            )}
          </h2>
          {isNewBest && (
            <p className="text-xs font-semibold text-emerald-400">New Personal Best Score</p>
          )}
        </div>

        <div className="p-4 rounded-xl bg-[#101622] border border-[#232E42] flex items-baseline justify-between">
          <div>
            <div className="text-xs text-slate-400">Run Score</div>
            <div className="font-mono-num text-3xl font-bold text-[#F4F2ED]">
              {score.toLocaleString()}
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs text-slate-400">Best</div>
            <div className="font-mono-num text-lg font-semibold text-slate-300">
              {Math.max(bestScore, score).toLocaleString()}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="p-3 rounded-lg bg-[#182030] border border-[#242F44]">
            <div className="text-slate-400">Lines Cleared</div>
            <div className="font-mono-num text-base font-semibold text-[#F4F2ED] mt-0.5">{linesCleared}</div>
          </div>
          <div className="p-3 rounded-lg bg-[#182030] border border-[#242F44]">
            <div className="text-slate-400">3×3 Boxes Cleared</div>
            <div className="font-mono-num text-base font-semibold text-[#F4F2ED] mt-0.5">{boxesCleared}</div>
          </div>
          <div className="p-3 rounded-lg bg-[#182030] border border-[#242F44]">
            <div className="text-slate-400">Max Streak</div>
            <div className="font-mono-num text-base font-semibold text-amber-300 mt-0.5">×{maxStreak}</div>
          </div>
          <div className="p-3 rounded-lg bg-[#182030] border border-[#242F44]">
            <div className="text-slate-400">Multi-Clears</div>
            <div className="font-mono-num text-base font-semibold text-emerald-300 mt-0.5">{multiClears}</div>
          </div>
        </div>

        {newlyUnlocked.length > 0 && (
          <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/35 text-xs text-emerald-200">
            Unlocked:{' '}
            {newlyUnlocked
              .map((id) => MILESTONES.find((m) => m.id === id)?.title ?? id)
              .join(' · ')}
          </div>
        )}

        <div className="flex flex-wrap gap-2.5 pt-1">
          {isVictorySummary && onContinueOvertime && (
            <button
              type="button"
              onClick={onContinueOvertime}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm whitespace-nowrap"
            >
              Keep Playing for High Score
            </button>
          )}
          <button
            type="button"
            onClick={async () => {
              const txt = formatBoardShareText({
                modeTitle,
                score,
                linesCleared,
                boxesCleared,
                maxStreak,
                victory: isVictorySummary,
              });
              if (await copyShareText(txt)) {
                setCopiedShare(true);
                window.setTimeout(() => setCopiedShare(false), 2000);
              }
            }}
            className="w-full min-h-[44px] px-4 py-2 rounded-lg border border-[#2D3950] bg-[#192130] hover:bg-[#222C3F] text-amber-300 font-medium text-sm flex items-center justify-center gap-2 whitespace-nowrap"
          >
            {copiedShare ? <Check className="w-4 h-4 text-emerald-400" /> : <Share2 className="w-4 h-4" />}
            <span>{copiedShare ? 'Result Copied!' : 'Share Score Card'}</span>
          </button>
          <button
            type="button"
            onClick={onPlayAgain}
            className="flex-1 min-h-[44px] px-4 py-2.5 rounded-lg bg-[#D98A2B] hover:bg-[#E59838] text-[#10151D] font-semibold text-sm flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Play Again</span>
          </button>
          <button
            type="button"
            onClick={onMainMenu}
            className="min-h-[44px] px-4 py-2.5 rounded-lg border border-[#2D3950] bg-[#192130] hover:bg-[#222C3F] text-slate-200 font-medium text-sm whitespace-nowrap"
          >
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
};
