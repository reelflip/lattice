import React, { useState } from 'react';
import {
  Award,
  Calendar,
  Check,
  ChevronDown,
  Copy,
  Download,
  Film,
  Flame,
  Grid,
  Layers,
  Play,
  RotateCcw,
  Shapes,
  Timer,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { GameMode, PlayerStats, SavedEndlessRun } from '../types/game';
import { MILESTONES } from '../utils/storage';
import { SHAPE_LEVELS, SHAPE_PACKS } from '../utils/shapePuzzles';
import { RELIC_CATALOG } from '../utils/relics';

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

const FAQ_ITEMS = [
  {
    q: 'How do you play Lattice Shape Craft?',
    a: 'Drag polyomino blocks from the piece bank into the target silhouette—such as squares, rectangles, arches, crosses, and crowns—until every cell is filled with zero gaps. Beat the par move count to earn up to 3 Stars and Coins for unlocking new packs.',
  },
  {
    q: 'What are the 9×9 puzzle modes in Lattice?',
    a: 'Alongside Shape Craft, Lattice includes Stage Run (a roguelike progression mode with stackable Relics and Boss stages every 3rd round), Endless 9×9 (classic row, column, and 3×3 box clearing with Overdrive multipliers and automatic save-resume), and Cascade Rush (a 90-second speed sprint where every clear adds +5 seconds).',
  },
  {
    q: 'Is Lattice free to play on mobile, tablet, and desktop?',
    a: 'Yes. Lattice is 100% free to play directly in any modern phone, tablet, or laptop browser with no downloads, sign-ups, or installations required. Layouts and touch targets adapt automatically to your screen size.',
  },
  {
    q: 'Does Lattice save my stars, coins, and high scores?',
    a: 'Yes. All solved levels, stars, coins, unlocked shape packs, mastery milestones, high scores, and paused Endless 9×9 runs are saved automatically in your browser local storage.',
  },
  {
    q: 'What controls and keyboard shortcuts does Lattice support?',
    a: 'On touchscreens and mice, drag pieces directly onto the board or tap a piece and tap the grid to place it. On desktop keyboards, press 1–3 to pick tray pieces, R to rotate, Z to undo, and Escape to pause.',
  },
  {
    q: 'How does the Daily Shape challenge work?',
    a: 'Every calendar day generates a fresh, deterministic polyomino silhouette puzzle using that date’s seed. Completing the Daily Shape awards bonus Coins and extends your daily streak.',
  },
];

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
  const [imgError, setImgError] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [legalDoc, setLegalDoc] = useState<'privacy' | 'terms' | null>(null);
  const [reelOpen, setReelOpen] = useState(false);
  const [copiedCaption, setCopiedCaption] = useState(false);

  const REEL_CAPTION =
    'Can you fit all 4 pieces with zero gaps? 🧩 Try Shape Craft, Stage Run, and Endless 9×9 free in your browser — no downloads needed! #puzzlegame #brainteaser #blockpuzzle #polyomino #casualgaming';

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

  const modeGuides: {
    num: string;
    mode: GameMode;
    title: string;
    summary: string;
    mechanics: string;
    cta: string;
  }[] = [
    {
      num: '01.',
      mode: 'SHAPECRAFT',
      title: 'Shape Craft — Precision Polyomino Assembly',
      summary:
        'Assemble L-shapes, T-blocks, steps, and straight bars inside exact target molds with zero empty tiles.',
      mechanics: `30 verified levels across ${SHAPE_PACKS.length} unlockable packs plus a new deterministic Daily Shape every day.`,
      cta: 'Play Shape Craft',
    },
    {
      num: '02.',
      mode: 'ROGUELIKE',
      title: 'Stage Run — Roguelike 9×9 Progression',
      summary:
        'Reach escalating score targets within limited moves by clearing full rows, columns, and shaded 3×3 boxes.',
      mechanics: `Earn Coins from leftover moves to draft ${RELIC_CATALOG.length} stackable Relics and tactical Boosters, and conquer Boss rules every 3rd stage.`,
      cta: 'Play Stage Run',
    },
    {
      num: '03.',
      mode: 'ENDLESS',
      title: 'Endless 9×9 — Unhurried Spatial Strategy',
      summary:
        'Plan multi-line cascades with no move timer. Build consecutive streaks to charge Resonance and trigger 2× Overdrive turns.',
      mechanics:
        'Detonate Blast Cores for 3×3 explosions, collect Prism Gems, and pause anytime with automatic local save-resume.',
      cta: 'Play Endless 9×9',
    },
    {
      num: '04.',
      mode: 'RUSH',
      title: 'Cascade Rush — 90-Second Speed Sprint',
      summary:
        'Race against a 90-second clock where quick board clears reward both combo points and extra survival time.',
      mechanics:
        'Every cleared row, column, or 3×3 box adds +5 seconds to the timer while chaining multi-clear multipliers.',
      cta: 'Play Cascade Rush',
    },
  ];

  return (
    <div id="top" className="min-h-[100dvh] bg-[#10151D] text-[#F4F2ED] flex flex-col">
      {/* Clean 3-zone Top Bar */}
      <header className="w-full border-b border-[#222B3D]">
        <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between gap-4 sm:gap-8">
          <a
            href="#top"
            className="font-display text-xl font-bold tracking-tight whitespace-nowrap shrink-0 text-[#F4F2ED]"
          >
            Lattice
          </a>

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-400">
            <a
              href="#modes"
              className="hover:text-[#F4F2ED] transition-colors whitespace-nowrap shrink-0"
            >
              Modes
            </a>
            <a
              href="#how-to-play"
              className="hover:text-[#F4F2ED] transition-colors whitespace-nowrap shrink-0"
            >
              How to Play
            </a>
            <button
              type="button"
              onClick={onOpenShapePacks}
              className="hover:text-[#F4F2ED] transition-colors whitespace-nowrap shrink-0"
            >
              Shape Packs
            </button>
            <a
              href="#features"
              className="hover:text-[#F4F2ED] transition-colors whitespace-nowrap shrink-0"
            >
              Features
            </a>
            <a
              href="#faq"
              className="hover:text-[#F4F2ED] transition-colors whitespace-nowrap shrink-0"
            >
              FAQ
            </a>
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

      {/* Main Studio & Website Content */}
      <main className="flex-1 max-w-[1120px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-10 flex flex-col gap-14 sm:gap-20">
        {/* Section 1: Above-the-Fold Play Launcher */}
        <section id="modes" className="flex flex-col gap-6 sm:gap-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-10 items-stretch">
            {/* Left Hero & Mode Cards */}
            <div className="lg:col-span-7 flex flex-col justify-between gap-5 sm:gap-6">
              <div className="space-y-3">
                <p className="text-xs font-medium text-amber-300/90 tracking-wide">
                  Polyomino Shape &amp; Block Puzzles <span aria-hidden="true">·</span> {solvedShapes}/
                  {SHAPE_LEVELS.length} Shapes Solved
                </p>
                <h1
                  className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#F4F2ED] leading-[1.1]"
                  style={{ textWrap: 'balance' }}
                >
                  Fit different pieces together to craft squares, rectangles, and iconic shapes.
                </h1>
                <p className="text-sm sm:text-base text-slate-300 max-w-xl leading-relaxed">
                  Drag and snap L-shapes, T-blocks, steps, and bars into precision silhouettes with zero gaps, or challenge four tactical 9×9 block puzzle modes free in your browser.
                </p>
              </div>

              {/* 4-Mode Selector Grid */}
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

            {/* Right Artwork & 3-Step Summary */}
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
                  <span>3 Shape Packs · 30 Verified Puzzles</span>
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
              Drag &amp; drop or tap to place
              <span className="hidden lg:inline"> · R to rotate</span>
            </span>
          </div>
        </section>

        {/* Section 2: How to Play & Mode Breakdown */}
        <section id="how-to-play" className="border-t border-[#202838] pt-12 sm:pt-16 space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-medium text-amber-300/90 tracking-wide">
                Game Modes &amp; Rules
              </p>
              <h2
                className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F4F2ED]"
                style={{ textWrap: 'balance' }}
              >
                Four distinct spatial puzzle formats built into one clean studio.
              </h2>
            </div>
            <p className="text-sm text-slate-400 max-w-md leading-relaxed">
              Switch effortlessly between calm polyomino shape-fitting puzzles and high-tempo 9×9 board clearing runs.
            </p>
          </div>

          <div className="p-5 sm:p-6 rounded-xl border border-[#242F44] bg-[#131924] grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-emerald-300">
                  15-Second Gameplay Walkthrough
                </p>
                <h3 className="font-display text-xl sm:text-2xl font-bold text-[#F4F2ED]">
                  See Shape Craft &amp; 9×9 Triple Clears in action.
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-xl">
                  Watch how four varied polyomino pieces lock cleanly into a square mold, followed by a single-move Row + Column + 3×3 Box Triple Clear in Stage Run.
                </p>
              </div>

              <ol className="space-y-2 text-xs sm:text-sm text-slate-400">
                <li>
                  <strong className="text-[#F4F2ED]">1. Drag &amp; Snap:</strong> Place L-shapes, T-blocks, steps, and bars into the silhouette with zero gaps.
                </li>
                <li>
                  <strong className="text-[#F4F2ED]">2. Chain Clears:</strong> Line up rows, columns, and 3×3 boxes to trigger Overdrive 2× multipliers and Prism Coins.
                </li>
                <li>
                  <strong className="text-[#F4F2ED]">3. Play Anywhere:</strong> Responsive controls on phones, tablets, and desktop keyboards.
                </li>
              </ol>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => onStartGame('SHAPECRAFT')}
                  className="min-h-[44px] px-5 py-2 rounded-lg bg-[#D98A2B] hover:bg-[#E59838] text-[#10151D] text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Try It Now</span>
                </button>
                <a
                  href="/lattice-instagram-reel.mp4"
                  download="lattice-instagram-reel.mp4"
                  className="min-h-[44px] px-4 py-2 rounded-lg border border-[#32405A] bg-[#171F2E] hover:bg-[#1E283B] text-slate-200 text-xs font-medium flex items-center gap-2 transition-colors whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 text-amber-300" />
                  <span>Download Video (MP4)</span>
                </a>
              </div>
            </div>

            <div className="lg:col-span-5 flex justify-center">
              <div className="w-full max-w-[220px] sm:max-w-[240px] aspect-[9/16] rounded-xl overflow-hidden border border-[#2A364D] bg-[#0B0F17] shadow-xl">
                <video
                  src="/lattice-instagram-reel.mp4"
                  controls
                  playsInline
                  preload="metadata"
                  aria-label="15-second gameplay walkthrough video showing Shape Craft and 9x9 Stage Run Triple Clear"
                  className="w-full h-full object-contain"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            {modeGuides.map((guide) => (
              <article
                key={guide.mode}
                className="p-5 sm:p-6 rounded-xl border border-[#242F44] bg-[#141A26] flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="font-mono-num text-xs font-semibold text-amber-300">
                    {guide.num}
                  </div>
                  <h3 className="font-display text-lg sm:text-xl font-semibold text-[#F4F2ED]">
                    {guide.title}
                  </h3>
                  <p className="text-sm text-slate-300 leading-relaxed">{guide.summary}</p>
                  <p className="text-xs text-slate-400 leading-relaxed">{guide.mechanics}</p>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => onStartGame(guide.mode)}
                    className="min-h-[44px] px-4 py-2 rounded-lg border border-[#32405A] bg-[#171F2E] hover:bg-[#1E283B] text-xs font-semibold text-[#F4F2ED] transition-colors whitespace-nowrap"
                  >
                    {guide.cta}
                  </button>
                </div>
              </article>
            ))}
          </div>

          {/* Shape Packs & Tools Overview */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-2">
            <div className="lg:col-span-7 p-5 sm:p-6 rounded-xl border border-[#242F44] bg-[#131924] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#F4F2ED]">
                    Three Progression Shape Packs
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Unlock packs with earned Stars or spend Coins directly in the pack browser.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenShapePacks}
                  className="min-h-[44px] px-4 py-2 rounded-lg bg-[#D98A2B] hover:bg-[#E59838] text-[#10151D] text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  Browse All 30 Levels
                </button>
              </div>

              <div className="divide-y divide-[#202A3C] text-sm">
                {SHAPE_PACKS.map((pack, idx) => (
                  <div
                    key={pack.id}
                    className="py-3 first:pt-1 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5"
                  >
                    <div>
                      <div className="font-semibold text-[#F4F2ED]">
                        Pack {idx + 1}: {pack.title}
                      </div>
                      <p className="text-xs text-slate-400">{pack.subtitle}</p>
                    </div>
                    <div className="font-mono-num text-xs text-amber-300 whitespace-nowrap shrink-0">
                      {pack.unlockStars === 0 ? 'Starter Pack' : `Unlocks at ${pack.unlockStars} ★ or ${pack.unlockCoins}c`}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 p-5 sm:p-6 rounded-xl border border-[#242F44] bg-[#131924] space-y-4">
              <div>
                <h3 className="font-display text-lg font-semibold text-[#F4F2ED]">
                  Tactical Tools &amp; Board Catalysts
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Every board gives you recovery options when tight corners appear.
                </p>
              </div>

              <dl className="space-y-3 text-xs">
                <div className="flex justify-between gap-4 border-b border-[#202A3C] pb-2.5">
                  <dt className="font-semibold text-[#F4F2ED] shrink-0">Undo &amp; Swap</dt>
                  <dd className="text-slate-400 text-right">
                    Step back your previous placement or cycle three new pieces into the tray.
                  </dd>
                </div>
                <div className="flex justify-between gap-4 border-b border-[#202A3C] pb-2.5">
                  <dt className="font-semibold text-[#F4F2ED] shrink-0">Rotate &amp; Break</dt>
                  <dd className="text-slate-400 text-right">
                    Turn any polyomino 90° to fit tight gaps, or shatter a single blocking tile.
                  </dd>
                </div>
                <div className="flex justify-between gap-4 border-b border-[#202A3C] pb-2.5">
                  <dt className="font-semibold text-amber-300 shrink-0">Prism Gems</dt>
                  <dd className="text-slate-400 text-right">
                    Clear gold Prism tiles to earn +150 bonus points and +1 Relic Coin immediately.
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="font-semibold text-rose-300 shrink-0">Blast Cores</dt>
                  <dd className="text-slate-400 text-right">
                    Clearing a Blast Core detonates a 3×3 shockwave that sweeps surrounding tiles.
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </section>

        {/* Section 3: Platform Capabilities & Specs */}
        <section id="features" className="border-t border-[#202838] pt-12 sm:pt-16 space-y-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-medium text-amber-300/90 tracking-wide">
              Why Players Stay in Flow
            </p>
            <h2
              className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F4F2ED]"
              style={{ textWrap: 'balance' }}
            >
              Designed for instant focus across phone, tablet, and desktop.
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-xl border border-[#232D41] bg-[#141A26] space-y-2">
              <div className="font-mono-num text-2xl font-bold text-amber-300">30+</div>
              <div className="font-display text-base font-semibold text-[#F4F2ED]">
                Verified Shape Puzzles
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Every square, rectangle, arch, and tangram is mathematically verified for exact tiling plus fresh daily silhouettes.
              </p>
            </div>

            <div className="p-5 rounded-xl border border-[#232D41] bg-[#141A26] space-y-2">
              <div className="font-mono-num text-2xl font-bold text-emerald-300">12</div>
              <div className="font-display text-base font-semibold text-[#F4F2ED]">
                Stackable Relics
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Draft synergistic Stage Run Relics like Cornerstone, Twin Resonance, and Overdrive Core up to 5 slots deep.
              </p>
            </div>

            <div className="p-5 rounded-xl border border-[#232D41] bg-[#141A26] space-y-2">
              <div className="font-mono-num text-2xl font-bold text-blue-300">0s</div>
              <div className="font-display text-base font-semibold text-[#F4F2ED]">
                Setup &amp; Load Friction
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Runs completely in your browser with automatic local save progress—no logins, installs, or wait screens.
              </p>
            </div>

            <div className="p-5 rounded-xl border border-[#232D41] bg-[#141A26] space-y-2">
              <div className="font-mono-num text-2xl font-bold text-[#F4F2ED]">44px+</div>
              <div className="font-display text-base font-semibold text-[#F4F2ED]">
                Ergonomic Controls
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Supports finger-offset touch dragging on mobile, responsive grids on tablets, and full keyboard play on laptops.
              </p>
            </div>
          </div>
        </section>

        {/* Section 4: Frequently Asked Questions */}
        <section id="faq" className="border-t border-[#202838] pt-12 sm:pt-16 space-y-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-medium text-amber-300/90 tracking-wide">
              Common Questions
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F4F2ED]">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="divide-y divide-[#202838] border-y border-[#202838]">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="w-full min-h-[52px] py-4 flex items-center justify-between gap-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                  >
                    <span className="font-display text-sm sm:text-base font-semibold text-[#F4F2ED]">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-amber-300' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="pb-4 text-xs sm:text-sm text-slate-300 leading-relaxed max-w-3xl">
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Quiet Hosting-Ready Footer */}
      <footer className="w-full border-t border-[#202838] bg-[#0D1118]">
        <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6 text-xs text-slate-400">
          <div className="space-y-1">
            <div className="font-display text-base font-bold text-[#F4F2ED]">Lattice</div>
            <p>
              Free online polyomino shape crafting and 9×9 block puzzle studio · © 2026 Lattice
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <button
              type="button"
              onClick={() => onStartGame('SHAPECRAFT')}
              className="min-h-[36px] hover:text-[#F4F2ED] transition-colors"
            >
              Play Shape Craft
            </button>
            <button
              type="button"
              onClick={onStartDailyShape}
              className="min-h-[36px] hover:text-[#F4F2ED] transition-colors"
            >
              Daily Shape
            </button>
            <a href="#how-to-play" className="min-h-[36px] inline-flex items-center hover:text-[#F4F2ED] transition-colors">
              Rules
            </a>
            <a href="#faq" className="min-h-[36px] inline-flex items-center hover:text-[#F4F2ED] transition-colors">
              FAQ
            </a>
            <button
              type="button"
              onClick={() => setReelOpen(true)}
              className="min-h-[36px] inline-flex items-center gap-1.5 text-amber-300 hover:text-amber-200 transition-colors"
            >
              <Film className="w-3.5 h-3.5" />
              <span>Instagram Reel</span>
            </button>
            <button
              type="button"
              onClick={() => setLegalDoc('privacy')}
              className="min-h-[36px] hover:text-[#F4F2ED] transition-colors"
            >
              Privacy
            </button>
            <button
              type="button"
              onClick={() => setLegalDoc('terms')}
              className="min-h-[36px] hover:text-[#F4F2ED] transition-colors"
            >
              Terms
            </button>
          </div>
        </div>
      </footer>

      {/* Instagram Reel Preview & Download Modal */}
      {reelOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 sm:p-4">
          <div className="w-full max-w-md rounded-xl border border-[#2B374D] bg-[#151C28] p-4 sm:p-6 space-y-4 shadow-2xl max-h-[92dvh] overflow-y-auto">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[#F4F2ED]">
                  Instagram Reel Video
                </h2>
                <p className="text-xs text-slate-400">
                  1080×1920 (9:16) · 15s · MP4 with audio
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReelOpen(false)}
                aria-label="Close"
                className="min-w-[44px] min-h-[44px] rounded-lg border border-[#283347] hover:bg-[#1E2739] flex items-center justify-center text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="w-full max-w-[260px] mx-auto aspect-[9/16] rounded-xl overflow-hidden border border-[#2A364D] bg-[#0B0F17]">
              <video
                src="/lattice-instagram-reel.mp4"
                controls
                playsInline
                preload="metadata"
                className="w-full h-full object-contain"
              />
            </div>

            <div className="p-3 rounded-lg border border-[#242F44] bg-[#101622] space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-300">Ready Caption</span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(REEL_CAPTION);
                    setCopiedCaption(true);
                    window.setTimeout(() => setCopiedCaption(false), 1800);
                  }}
                  className="inline-flex items-center gap-1 text-amber-300 hover:text-amber-200 font-medium"
                >
                  {copiedCaption ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedCaption ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <p className="text-slate-400 leading-relaxed">{REEL_CAPTION}</p>
            </div>

            <div className="flex gap-2.5">
              <a
                href="/lattice-instagram-reel.mp4"
                download="lattice-instagram-reel.mp4"
                className="flex-1 min-h-[44px] px-4 py-2 rounded-lg bg-[#D98A2B] hover:bg-[#E59838] text-[#10151D] font-semibold text-sm flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <Download className="w-4 h-4" />
                <span>Download MP4</span>
              </a>
              <button
                type="button"
                onClick={() => setReelOpen(false)}
                className="min-h-[44px] px-4 py-2 rounded-lg border border-[#2D3950] bg-[#192130] hover:bg-[#222C3F] text-slate-300 font-medium text-sm"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Privacy & Terms Modal */}
      {legalDoc && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 sm:p-4">
          <div className="w-full max-w-md rounded-xl border border-[#2B374D] bg-[#151C28] p-5 sm:p-6 space-y-4 shadow-2xl max-h-[90dvh] overflow-y-auto">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-lg font-bold text-[#F4F2ED]">
                {legalDoc === 'privacy' ? 'Privacy Notice' : 'Terms of Play'}
              </h2>
              <button
                type="button"
                onClick={() => setLegalDoc(null)}
                aria-label="Close"
                className="min-w-[44px] min-h-[44px] rounded-lg border border-[#283347] hover:bg-[#1E2739] flex items-center justify-center text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {legalDoc === 'privacy' ? (
              <div className="space-y-3 text-xs sm:text-sm text-slate-300 leading-relaxed">
                <p>
                  Lattice runs locally inside your browser without requiring registration, login credentials, or personal profiles.
                </p>
                <p>
                  Game progress—including solved shapes, stars, coins, high scores, and saved runs—is stored only on your device via browser local storage and can be cleared anytime from your browser settings.
                </p>
              </div>
            ) : (
              <div className="space-y-3 text-xs sm:text-sm text-slate-300 leading-relaxed">
                <p>
                  Lattice is provided free of charge for personal entertainment on desktop, tablet, and mobile browsers.
                </p>
                <p>
                  In-game Coins, Hints, Stars, and Relics are progression rewards within the game and carry no monetary value.
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setLegalDoc(null)}
              className="w-full min-h-[44px] px-4 py-2 rounded-lg bg-[#D98A2B] hover:bg-[#E59838] text-[#10151D] font-semibold text-sm"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
