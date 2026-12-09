import React from 'react';
import {
  Award,
  Calendar,
  Flame,
  Grid,
  Layers,
  Play,
  RotateCcw,
  Shapes,
  Timer,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { GameMode, PlayerStats, SavedEndlessRun } from '../types/game';
import { MILESTONES } from '../utils/storage';
import { SHAPE_LEVELS } from '../utils/shapePuzzles';

interface TitleScreenProps {
  stats: PlayerStats;
  savedRun: SavedEndlessRun | null;
  selectedMode: GameMode;
  onSelectMode: (mode: GameMode) => void;
  onStartGame: (mode: GameMode) => void;
  onOpenShapePacks: () => void;
  onStartDailyShape: () => void;
  onResumeRun: () => void;
  onOpenMilestones: () => void;
  onToggleMute: () => void;
}

const EMBLEM_SRC = '/src/assets/images/lattice_puzzle_emblem_1796755430140.jpg';

export const TitleScreen: React.FC<TitleScreenProps> = ({
  stats,
  savedRun,
  selectedMode,
  onSelectMode,
  onStartGame,
  onOpenShapePacks,
  onStartDailyShape,
  onResumeRun,
  onOpenMilestones,
  onToggleMute,
}) => {
  const [imgError, setImgError] = React.useState(false);
  const totalShapeStars = Object.values(stats.shapeRecords).reduce((s, r) => s + r.stars, 0);
  const solvedShapes = Object.values(stats.shapeRecords).filter((r) => r.solved).length;

  const modes: {
    id: GameMode;
    title: string;
    detail: string;
    bestLabel: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'SHAPECRAFT',
      title: 'Shape Craft',
      detail: 'Fit varied polyomino pieces to build Squares, Rectangles, Crosses, Arches & Tangrams.',
      bestLabel: `${totalShapeStars}/${SHAPE_LEVELS.length * 3} ★`,
      icon: <Shapes className="w-5 h-5 text-amber-400" />,
    },
    {
      id: 'ROGUELIKE',
      title: 'Stage Run',
      detail: '9×9 grid roguelike: clear lines & 3×3 boxes, break Boss stages, and draft Relics.',
      bestLabel: `Best Stage ${stats.bestStageReached}`,
      icon: <Layers className="w-5 h-5 text-emerald-400" />,
    },
    {
      id: 'ENDLESS',
      title: 'Endless 9×9',
      detail: 'Classic block puzzle with no move limit, Overdrive multipliers, and save-resume.',
      bestLabel: `Best ${stats.bestScores.ENDLESS.toLocaleString()}`,
      icon: <Flame className="w-5 h-5 text-blue-400" />,
    },
    {
      id: 'RUSH',
      title: 'Cascade Rush',
      detail: '90-second speed sprint. Every line or box clear adds +5s to keep the combo clock alive.',
      bestLabel: `Best ${stats.bestScores.RUSH.toLocaleString()}`,
      icon: <Timer className="w-5 h-5 text-rose-400" />,
    },
  ];

  const startLabel =
    selectedMode === 'SHAPECRAFT'
      ? 'Play Shape Craft'
      : selectedMode === 'ROGUELIKE'
        ? 'Start Stage Run'
        : selectedMode === 'ENDLESS'
          ? 'Start Endless'
          : 'Start Cascade Rush';

  return (
    <div className="min-h-[100dvh] bg-[#10151D] text-[#F4F2ED] flex flex-col">
      {/* Clean 3-zone Top Bar */}
      <header className="w-full border-b border-[#222B3D]">
        <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between gap-4 sm:gap-8">
          <span className="font-display text-xl font-bold tracking-tight whitespace-nowrap shrink-0">
            Lattice
          </span>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-400">
            <button
              type="button"
              onClick={() => onSelectMode('SHAPECRAFT')}
              className="hover:text-[#F4F2ED] transition-colors whitespace-nowrap shrink-0"
            >
              Shape Craft
            </button>
            <button
              type="button"
              onClick={onOpenShapePacks}
              className="hover:text-[#F4F2ED] transition-colors whitespace-nowrap shrink-0"
            >
              Shape Packs
            </button>
            <button
              type="button"
              onClick={() => onSelectMode('ROGUELIKE')}
              className="hover:text-[#F4F2ED] transition-colors whitespace-nowrap shrink-0"
            >
              Stage Run
            </button>
            <button
              type="button"
              onClick={() => onSelectMode('ENDLESS')}
              className="hover:text-[#F4F2ED] transition-colors whitespace-nowrap shrink-0"
            >
              Endless
            </button>
            <button
              type="button"
              onClick={onOpenMilestones}
              className="hover:text-[#F4F2ED] transition-colors whitespace-nowrap shrink-0"
            >
              Milestones
            </button>
          </nav>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={stats.soundMuted ? 'Unmute audio' : 'Mute audio'}
              className="min-w-[44px] min-h-[44px] rounded-lg border border-[#283347] bg-[#161D2A] hover:bg-[#1E2738] text-slate-300 flex items-center justify-center transition-colors"
            >
              {stats.soundMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => onStartGame(selectedMode)}
              className="min-h-[44px] px-4 py-2 rounded-lg bg-[#D98A2B] hover:bg-[#E59838] text-[#10151D] text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              Play Now
            </button>
          </div>
        </div>
      </header>

      {/* Main Studio Content */}
      <main className="flex-1 max-w-[1120px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 lg:py-10 flex flex-col justify-center gap-6 sm:gap-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-10 items-stretch">
          {/* Left Hero & Mode Cards */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-5 sm:gap-6">
            <div className="space-y-3">
              <p className="text-xs font-medium text-amber-300/90 tracking-wide">
                Polyomino Shape & Block Puzzles <span aria-hidden="true">·</span> {solvedShapes}/
                {SHAPE_LEVELS.length} Shapes Solved
              </p>
              <h1
                className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#F4F2ED] leading-[1.1]"
                style={{ textWrap: 'balance' }}
              >
                Fit different pieces together to craft squares, rectangles, and iconic shapes.
              </h1>
              <p className="text-sm sm:text-base text-slate-300 max-w-xl leading-relaxed">
                Drag and snap L-shapes, T-blocks, steps, and bars into precision silhouettes with zero gaps. Earn Stars and Coins to unlock new shape packs, hints, and rotation challenges.
              </p>
            </div>

            {/* 4-Mode Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {modes.map((m) => {
                const active = selectedMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onSelectMode(m.id)}
                    className={`text-left p-4 rounded-xl border transition-all duration-150 flex flex-col justify-between gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                      active
                        ? 'bg-[#1B2435] border-amber-400/85'
                        : 'bg-[#151C28] border-[#253044] hover:border-[#374763]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {m.icon}
                        <span className="font-display text-base font-semibold text-[#F4F2ED]">
                          {m.title}
                        </span>
                      </div>
                      <span className="font-mono-num text-[11px] text-slate-400 whitespace-nowrap">
                        {m.bestLabel}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed">{m.detail}</p>
                  </button>
                );
              })}
            </div>

            {/* Primary CTA Row */}
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => onStartGame(selectedMode)}
                className="w-full sm:w-auto min-h-[48px] px-6 py-3 rounded-xl bg-[#D98A2B] hover:bg-[#E79A3B] text-[#10151D] font-semibold text-sm flex items-center justify-center gap-2.5 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{startLabel}</span>
              </button>

              <button
                type="button"
                onClick={onOpenShapePacks}
                className="flex-1 sm:flex-none min-h-[46px] px-4 py-2.5 rounded-xl border border-[#32405A] bg-[#171F2E] hover:bg-[#1E283B] text-[#F4F2ED] font-medium text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <Grid className="w-4 h-4 text-amber-400" />
                <span>Shape Packs</span>
              </button>

              <button
                type="button"
                onClick={onStartDailyShape}
                className="flex-1 sm:flex-none min-h-[46px] px-4 py-2.5 rounded-xl border border-[#253044] bg-[#141A26] hover:bg-[#1B2333] text-slate-200 font-medium text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <Calendar className="w-4 h-4 text-emerald-400" />
                <span>Daily Shape</span>
              </button>

              {savedRun && (
                <button
                  type="button"
                  onClick={onResumeRun}
                  className="flex-1 sm:flex-none min-h-[46px] px-4 py-2.5 rounded-xl border border-[#32405A] bg-[#171F2E] hover:bg-[#1E283B] text-[#F4F2ED] font-medium text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-4 h-4 text-emerald-400" />
                  <span>Resume ({savedRun.score.toLocaleString()})</span>
                </button>
              )}

              <button
                type="button"
                onClick={onOpenMilestones}
                className="flex-1 sm:flex-none min-h-[46px] px-4 py-2.5 rounded-xl border border-[#253044] bg-[#141A26] hover:bg-[#1B2333] text-slate-300 font-medium text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <Award className="w-4 h-4 text-amber-400" />
                <span>
                  Milestones ({stats.unlockedMilestones.length}/{MILESTONES.length})
                </span>
              </button>
            </div>
          </div>

          {/* Right Artwork & Roguelike Loop Summary */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            <div className="relative flex-1 min-h-[200px] sm:min-h-[260px] rounded-xl overflow-hidden border border-[#263248] bg-[#161E2C]">
              {!imgError ? (
                <img
                  src={EMBLEM_SRC}
                  alt="Tactile wooden and ceramic puzzle blocks arranged on dark slate"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#1A2334] to-[#111620] p-8">
                  <div className="grid grid-cols-3 gap-2 w-36 h-36">
                    <div className="rounded bg-[#D98A2B]" />
                    <div className="rounded bg-[#179470]" />
                    <div className="rounded bg-[#DFD9CC]" />
                    <div className="rounded bg-[#3574D4]" />
                    <div className="rounded bg-[#D98A2B]" />
                    <div className="rounded bg-[#D65A38]" />
                    <div className="rounded bg-[#DFD9CC]" />
                    <div className="rounded bg-[#179470]" />
                    <div className="rounded bg-[#3574D4]" />
                  </div>
                </div>
              )}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#10151D]/85 via-transparent to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-xs text-slate-200">
                <span>3 Shape Packs · 30+ Verified Puzzles</span>
                <span className="font-mono-num text-amber-300">
                  {stats.shapeCoins} Coins
                </span>
              </div>
            </div>

            <div className="p-4 rounded-xl border border-[#232D41] bg-[#141A26] grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <div className="font-semibold text-[#F4F2ED] mb-1">1. Pick a Shape</div>
                <p className="text-slate-400 leading-snug">Squares, rectangles, arches, crosses, and daily silhouettes.</p>
              </div>
              <div>
                <div className="font-semibold text-[#F4F2ED] mb-1">2. Fit All Pieces</div>
                <p className="text-slate-400 leading-snug">Drag L-shapes, T-blocks, and bars cleanly with zero gaps.</p>
              </div>
              <div>
                <div className="font-semibold text-[#F4F2ED] mb-1">3. Earn Stars</div>
                <p className="text-slate-400 leading-snug">Beat par moves for 3★, collect Coins, and unlock new packs.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Clean Unboxed Career Strip */}
        <div className="border-t border-[#202838] pt-5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <span>
              Shape Stars <strong className="font-mono-num text-amber-300 ml-1">{totalShapeStars} ★</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Coins <strong className="font-mono-num text-slate-200 ml-1">{stats.shapeCoins}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Best Stage <strong className="font-mono-num text-slate-200 ml-1">{stats.bestStageReached}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Best Streak <strong className="font-mono-num text-slate-200 ml-1">×{stats.bestStreak}</strong>
            </span>
          </div>
          <span>
            Drag & drop or tap to place
            <span className="hidden lg:inline"> · R to rotate</span>
          </span>
        </div>
      </main>
    </div>
  );
};
