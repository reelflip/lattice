import React, { useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  Check,
  ChevronDown,
  Clock,
  Compass,
  Copy,
  Crosshair,
  Download,
  Film,
  Flame,
  Grid,
  Infinity as InfinityIcon,
  Layers,
  Play,
  RotateCcw,
  Shapes,
  Sparkles,
  Timer,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { GameMode, PlayerStats, RicochetSubMode, SavedEndlessRun } from '../types/game';
import { getTodayKey } from '../utils/boardEngine';
import { MILESTONES } from '../utils/storage';
import { SHAPE_LEVELS, SHAPE_PACKS } from '../utils/shapePuzzles';
import { MIRROR_VAULT_LEVELS } from '../utils/mirrorVaultLevels';
import { RELIC_CATALOG } from '../utils/relics';
import { RICOCHET_RELICS } from '../utils/ricochetLevels';
import { JOURNAL_POSTS, JournalPost } from '../utils/journalPosts';

interface TitleScreenProps {
  stats: PlayerStats;
  savedRun: SavedEndlessRun | null;
  selectedMode: GameMode;
  ricochetSubMode: RicochetSubMode;
  onSelectMode: (mode: GameMode) => void;
  onSelectRicochetSubMode: (sub: RicochetSubMode) => void;
  onStartGame: (mode: GameMode) => void;
  onStartRicochet: (sub: RicochetSubMode) => void;
  onOpenShapePacks: () => void;
  onStartDailyShape: () => void;
  onStartDailyMirror: () => void;
  onResumeRun: () => void;
  onOpenMilestones: () => void;
  onToggleMute: () => void;
}

const EMBLEM_SRC = '/src/assets/images/lattice_puzzle_emblem_1796755430140.jpg';
const MIRROR_EMBLEM_SRC = '/src/assets/images/mirror_vault_slate_table_1797090004782.jpg';
const RICOCHET_EMBLEM_SRC = '/src/assets/images/vault_ricochet_slate_table_1796844085619.jpg';

const FAQ_ITEMS = [
  {
    q: 'How do you play Lattice Shape Craft?',
    a: 'Drag polyomino blocks from the piece bank into the target silhouette—such as squares, rectangles, arches, crosses, and crowns—until every cell is filled with zero gaps. Beat the par move count to earn up to 3 Stars and Coins for unlocking new packs.',
  },
  {
    q: 'How does Vault Ricochet work?',
    a: 'Aim the upper prism cannon using your mouse, finger, or arrow keys and click or press Space to fire kinetic orbs into the vault. Rebound off brass bumpers to stack combo multipliers, shatter all diamond Prism Cores for Prism Fever, catch the sliding bottom bucket for free shots, and draft Relics between sectors across Expedition, Daily Challenge, and Endless Cascade.',
  },
  {
    q: 'How do you play Mirror Vault?',
    a: 'The brass emitter fires an optical beam across a 5×5 to 7×7 dark slate grid—your goal is to light every diamond Prism Core at once. Tap golden Dial Mirrors to flip 45° (/ or \\), click open sockets to place Portable Brass Mirrors (tap a placed one to cycle / → \\ → Return), and route around Fixed Bronze mirrors and Obsidian Pillars. Both sides of every mirror reflect! Press R to flip tray angle and Z to undo across 15 chambers plus a daily seeded puzzle.',
  },
  {
    q: 'What are the 9×9 puzzle modes in Lattice?',
    a: 'Alongside Shape Craft, Mirror Vault, and Vault Ricochet, Lattice includes Stage Run (a roguelike progression mode with stackable Relics and Boss stages every 3rd round), Endless 9×9 (classic row, column, and 3×3 box clearing with Overdrive multipliers and automatic save-resume), and Cascade Rush (a 90-second speed sprint where every clear adds +5 seconds).',
  },
  {
    q: 'Is Lattice free to play on mobile, tablet, and desktop?',
    a: 'Yes. Lattice is 100% free to play directly in any modern phone, tablet, or laptop browser with no downloads, sign-ups, or installations required. Layouts and touch targets adapt automatically to your screen size.',
  },
  {
    q: 'Does Lattice save my stars, coins, and high scores?',
    a: 'Yes. All solved levels, stars, coins, unlocked shape packs, mastery milestones, Vault Ricochet best scores, and paused Endless 9×9 runs are saved automatically in your browser local storage.',
  },
  {
    q: 'What controls and keyboard shortcuts does Lattice support?',
    a: 'In puzzle modes, drag pieces on touchscreens/mice or use 1–3, R to rotate, Z to undo, and Escape to pause. In Vault Ricochet, aim with touch, mouse, or Left/Right arrow keys and fire with tap, click, or Spacebar.',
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
  ricochetSubMode,
  onSelectMode,
  onSelectRicochetSubMode,
  onStartGame,
  onStartRicochet,
  onOpenShapePacks,
  onStartDailyShape,
  onStartDailyMirror,
  onResumeRun,
  onOpenMilestones,
  onToggleMute,
}) => {
  const [imgError, setImgError] = useState(false);
  const [mirrorImgError, setMirrorImgError] = useState(false);
  const [ricochetImgError, setRicochetImgError] = useState(false);
  const [heroPreviewTab, setHeroPreviewTab] = useState<'AUTO' | 'SHAPE' | 'MIRROR' | 'VAULT_3D'>('AUTO');
  const [vibeFilter, setVibeFilter] = useState<'ALL' | 'CRAFT' | 'STRATEGY' | 'PHYSICS'>('ALL');
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [legalDoc, setLegalDoc] = useState<'privacy' | 'terms' | null>(null);
  const [reelOpen, setReelOpen] = useState(false);
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [activePost, setActivePost] = useState<JournalPost | null>(null);

  const activeHeroTab: 'SHAPE' | 'MIRROR' | 'VAULT_3D' =
    heroPreviewTab !== 'AUTO'
      ? heroPreviewTab
      : selectedMode === 'RICOCHET'
        ? 'VAULT_3D'
        : selectedMode === 'MIRROR'
          ? 'MIRROR'
          : 'SHAPE';

  const REEL_CAPTION =
    'Can you fit all 4 pieces with zero gaps? 🧩 Try Shape Craft, Mirror Vault, Stage Run, and Endless 9×9 free in your browser — no downloads needed! #puzzlegame #brainteaser #blockpuzzle #polyomino #casualgaming';

  const todayKey = getTodayKey();
  const dailyShapeDone = stats.lastDailyShapeDate === todayKey;
  const dailyMirrorDone = stats.mirror.lastDailyDate === todayKey;
  const dailyRicochetDone = stats.ricochet.lastDailyDate === todayKey;
  const dailyTrioCount =
    (dailyShapeDone ? 1 : 0) + (dailyMirrorDone ? 1 : 0) + (dailyRicochetDone ? 1 : 0);

  const totalShapeStars = Object.values(stats.shapeRecords).reduce((s, r) => s + r.stars, 0);
  const solvedShapes = Object.values(stats.shapeRecords).filter((r) => r.solved).length;
  const solvedMirrors = MIRROR_VAULT_LEVELS.filter((l) => Boolean(stats.mirror.records[l.id]?.solved)).length;

  const featuredModes: {
    id: GameMode;
    title: string;
    detail: string;
    bestLabel: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'SHAPECRAFT',
      title: 'Shape Craft',
      detail: 'Fit polyomino pieces into Squares, Arches, Crosses & Tangrams with zero gaps.',
      bestLabel: `${totalShapeStars}/${SHAPE_LEVELS.length * 3} ★`,
      icon: <Shapes className="w-5 h-5 text-amber-400" />,
    },
    {
      id: 'MIRROR',
      title: 'Mirror Vault',
      detail: 'Angle 45° brass mirrors across cleft slate to bounce the laser beam through every Prism Core.',
      bestLabel: `${solvedMirrors}/${MIRROR_VAULT_LEVELS.length} Lit`,
      icon: <Sparkles className="w-5 h-5 text-emerald-300" />,
    },
    {
      id: 'RICOCHET',
      title: 'Vault Ricochet',
      detail: 'Aim the upper prism cannon, chain brass bumper rebounds, shatter Cores & draft Relics.',
      bestLabel: `Best ${stats.bestScores.RICOCHET.toLocaleString()}`,
      icon: <Crosshair className="w-5 h-5 text-amber-300" />,
    },
  ];

  const boardModes: {
    id: GameMode;
    title: string;
    detail: string;
    bestLabel: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'ROGUELIKE',
      title: 'Stage Run',
      detail: '9×9 grid roguelike: clear lines & 3×3 boxes, break Boss stages, and draft Relics.',
      bestLabel: `Stage ${stats.bestStageReached}`,
      icon: <Layers className="w-5 h-5 text-emerald-400" />,
    },
    {
      id: 'ENDLESS',
      title: 'Endless 9×9',
      detail: 'Classic block puzzle with no move limit, Overdrive multipliers, and save-resume.',
      bestLabel: `${stats.bestScores.ENDLESS.toLocaleString()}`,
      icon: <Flame className="w-5 h-5 text-blue-400" />,
    },
    {
      id: 'RUSH',
      title: 'Cascade Rush',
      detail: '90-second speed sprint. Every clear adds +5s to keep the combo clock alive.',
      bestLabel: `${stats.bestScores.RUSH.toLocaleString()}`,
      icon: <Timer className="w-5 h-5 text-rose-400" />,
    },
  ];

  const ricochetSubModes: {
    id: RicochetSubMode;
    title: string;
    meta: string;
    stat: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'EXPEDITION',
      title: 'Expedition',
      meta: '10 Sectors · Relic Drafting',
      stat: `Best ${stats.ricochet.expeditionBest.toLocaleString()} · ${stats.ricochet.expeditionWins} Wins`,
      icon: <Compass className="w-4 h-4 text-amber-300" />,
    },
    {
      id: 'DAILY',
      title: 'Daily Challenge',
      meta: '5 Seeded Sectors',
      stat: `Best ${stats.ricochet.dailyBest.toLocaleString()} · Streak ${stats.ricochet.dailyStreak}`,
      icon: <Calendar className="w-4 h-4 text-sky-300" />,
    },
    {
      id: 'ENDLESS',
      title: 'Endless Cascade',
      meta: 'Unlimited Sectors · Random Relic',
      stat: `Best ${stats.ricochet.endlessBest.toLocaleString()} · Sector ${stats.ricochet.endlessBestSector}`,
      icon: <InfinityIcon className="w-4 h-4 text-emerald-300" />,
    },
  ];

  const startLabel =
    selectedMode === 'SHAPECRAFT'
      ? 'Play Shape Craft'
      : selectedMode === 'MIRROR'
        ? 'Enter Mirror Vault'
        : selectedMode === 'RICOCHET'
          ? 'Launch Vault Ricochet'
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
    {
      num: '05.',
      mode: 'MIRROR',
      title: 'Mirror Vault — 45° Optical Beam & Prism Calibration',
      summary:
        'Steer the golden emitter beam so it passes through every diamond Prism Core at once. Tap golden Dial Mirrors to toggle 45° (/ ↔ \\), click open sockets to drop Portable Brass Mirrors (click placed mirrors to cycle / → \\ → Return), and navigate around Fixed Bronze mirrors and Obsidian stone pillars.',
      mechanics: `Every mirror reflects on both sides for multi-pass loops! Beat Par Moves with 0 hints for 3★ across ${MIRROR_VAULT_LEVELS.length} chambers (5×5 to 7×7) plus a daily seeded puzzle. Shortcuts: R flips portable angle · Z undoes.`,
      cta: 'Play Mirror Vault',
    },
    {
      num: '06.',
      mode: 'RICOCHET',
      title: 'Vault Ricochet — Physics Cannon & Tactical Relic Drafting',
      summary:
        'Aim with mouse, touch, or arrow keys and click or press Space to launch kinetic orbs from the upper prism cannon. Rebound off brass bumpers to multiply your combo, shatter all diamond Prism Cores for Prism Fever, and catch the sliding bucket for free shots.',
      mechanics: `Includes Expedition (10 Sectors), Daily Challenge (5 Seeded Sectors), and Endless Cascade with ${RICOCHET_RELICS.length} stackable physics Relics drafted between clears.`,
      cta: 'Play Vault Ricochet',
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
              href="#journal"
              className="hover:text-[#F4F2ED] transition-colors whitespace-nowrap shrink-0"
            >
              Journal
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
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-10 items-start">
            {/* Left Hero & Mode Cards */}
            <div className="lg:col-span-7 flex flex-col justify-between gap-5 sm:gap-6">
              <div className="space-y-3">
                <p className="text-xs font-medium text-amber-300/90 tracking-wide">
                  Tabletop Puzzle &amp; Brass Physics Studio <span aria-hidden="true">·</span> {solvedShapes}/
                  {SHAPE_LEVELS.length} Shapes <span aria-hidden="true">·</span> {solvedMirrors}/
                  {MIRROR_VAULT_LEVELS.length} Mirrors
                </p>
                <h1
                  className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#F4F2ED] leading-[1.1]"
                  style={{ textWrap: 'balance' }}
                >
                  Craft shapes, angle brass lasers, and master tactile slate puzzles.
                </h1>
                <p className="text-sm sm:text-base text-slate-300 max-w-xl leading-relaxed">
                  Six handcrafted browser modes across polyomino crafting, optical mirror routing, ricochet physics, and 9×9 board strategy—with zero downloads or accounts.
                </p>
              </div>

              {/* Vibe-Grouped Mode Launcher */}
              <div className="space-y-3">
                <div
                  role="tablist"
                  aria-label="Filter games by style"
                  className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#141A26] border border-[#232D41]"
                >
                  {(
                    [
                      { id: 'ALL', label: 'All Games (6)', firstMode: selectedMode },
                      { id: 'CRAFT', label: 'Craft & Logic', firstMode: 'SHAPECRAFT' as GameMode },
                      { id: 'STRATEGY', label: '9×9 Strategy', firstMode: 'ROGUELIKE' as GameMode },
                      { id: 'PHYSICS', label: 'Brass Physics', firstMode: 'RICOCHET' as GameMode },
                    ] as const
                  ).map((tab) => {
                    const active = vibeFilter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => {
                          setVibeFilter(tab.id);
                          setHeroPreviewTab('AUTO');
                          if (tab.id === 'CRAFT' && selectedMode !== 'SHAPECRAFT' && selectedMode !== 'MIRROR') {
                            onSelectMode(tab.firstMode);
                          } else if (
                            tab.id === 'STRATEGY' &&
                            selectedMode !== 'ROGUELIKE' &&
                            selectedMode !== 'ENDLESS' &&
                            selectedMode !== 'RUSH'
                          ) {
                            onSelectMode(tab.firstMode);
                          } else if (tab.id === 'PHYSICS' && selectedMode !== 'RICOCHET') {
                            onSelectMode(tab.firstMode);
                          }
                        }}
                        className={`min-h-[36px] px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-[#222D42] text-[#F4F2ED]'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                {(vibeFilter === 'ALL' || vibeFilter === 'CRAFT' || vibeFilter === 'PHYSICS') && (
                  <div className="space-y-1.5">
                    {vibeFilter === 'ALL' && (
                      <div className="text-[11px] font-medium text-slate-400">
                        Craft, Optics &amp; Brass Physics
                      </div>
                    )}
                    <div
                      className={`grid grid-cols-1 gap-3 ${
                        vibeFilter === 'PHYSICS'
                          ? 'sm:grid-cols-1'
                          : vibeFilter === 'CRAFT'
                            ? 'sm:grid-cols-2'
                            : 'sm:grid-cols-3'
                      }`}
                    >
                      {featuredModes
                        .filter((m) => {
                          if (vibeFilter === 'CRAFT') return m.id === 'SHAPECRAFT' || m.id === 'MIRROR';
                          if (vibeFilter === 'PHYSICS') return m.id === 'RICOCHET';
                          return true;
                        })
                        .map((m) => {
                          const active = selectedMode === m.id;
                          return (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => {
                                setHeroPreviewTab('AUTO');
                                onSelectMode(m.id);
                              }}
                              className={`text-left p-4 rounded-xl border transition-all duration-150 flex flex-col justify-between gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                                active
                                  ? 'bg-[#1B2435] border-amber-400/85'
                                  : 'bg-[#151C28] border-[#253044] hover:border-[#374763]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2 min-w-0">
                                  {m.icon}
                                  <span className="font-display text-base font-semibold text-[#F4F2ED] truncate">
                                    {m.title}
                                  </span>
                                </div>
                                <span className="font-mono-num text-[11px] text-slate-400 whitespace-nowrap shrink-0">
                                  {m.bestLabel}
                                </span>
                              </div>
                              <p className="text-xs text-slate-400 leading-relaxed">{m.detail}</p>
                            </button>
                          );
                        })}
                    </div>
                  </div>
                )}

                {(vibeFilter === 'ALL' || vibeFilter === 'STRATEGY') && (
                  <div className="space-y-1.5">
                    {vibeFilter === 'ALL' && (
                      <div className="text-[11px] font-medium text-slate-400">
                        9×9 Strategy
                      </div>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {boardModes.map((m) => {
                        const active = selectedMode === m.id;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => {
                              setHeroPreviewTab('AUTO');
                              onSelectMode(m.id);
                            }}
                            className={`text-left p-3.5 rounded-xl border transition-all duration-150 flex flex-col justify-between gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                              active
                                ? 'bg-[#1B2435] border-amber-400/85'
                                : 'bg-[#151C28] border-[#253044] hover:border-[#374763]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 min-w-0">
                                {m.icon}
                                <span className="font-display text-sm font-semibold text-[#F4F2ED] truncate">
                                  {m.title}
                                </span>
                              </div>
                              <span className="font-mono-num text-[11px] text-slate-400 whitespace-nowrap shrink-0">
                                {m.bestLabel}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-400 leading-relaxed">{m.detail}</p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {selectedMode === 'RICOCHET' && (
                  <div className="p-3 rounded-xl border border-amber-400/40 bg-[#131926] space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-amber-300/90">
                      <span className="font-medium">Select Vault Ricochet Format</span>
                      <span className="font-mono-num text-slate-400">
                        Best Shot {stats.ricochet.bestShot.toLocaleString()}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {ricochetSubModes.map((sub) => {
                        const subActive = ricochetSubMode === sub.id;
                        return (
                          <button
                            key={sub.id}
                            type="button"
                            onClick={() => onSelectRicochetSubMode(sub.id)}
                            className={`text-left p-2.5 rounded-lg border transition-colors flex flex-col gap-1 min-h-[44px] ${
                              subActive
                                ? 'bg-[#1B2537] border-amber-400/85'
                                : 'bg-[#101622] border-[#253044] hover:border-[#394A66]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1.5">
                              <div className="flex items-center gap-1.5">
                                {sub.icon}
                                <span className="font-display text-xs font-semibold text-[#F4F2ED]">
                                  {sub.title}
                                </span>
                              </div>
                              {sub.id === 'DAILY' && dailyRicochetDone && (
                                <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                              )}
                            </div>
                            <span className="text-[10px] text-amber-300/80">{sub.meta}</span>
                            <span className="font-mono-num text-[10px] text-slate-400">{sub.stat}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Primary CTA Row */}
              <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                <button
                  type="button"
                  onClick={() =>
                    selectedMode === 'RICOCHET'
                      ? onStartRicochet(ricochetSubMode)
                      : onStartGame(selectedMode)
                  }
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
                  className={`flex-1 sm:flex-none min-h-[46px] px-4 py-2.5 rounded-xl border font-medium text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
                    dailyShapeDone
                      ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/15'
                      : 'border-[#253044] bg-[#141A26] hover:bg-[#1B2333] text-slate-200'
                  }`}
                >
                  {dailyShapeDone ? (
                    <Check className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Calendar className="w-4 h-4 text-emerald-400" />
                  )}
                  <span>{dailyShapeDone ? 'Daily Shape Solved' : 'Daily Shape'}</span>
                </button>

                <button
                  type="button"
                  onClick={onStartDailyMirror}
                  className={`flex-1 sm:flex-none min-h-[46px] px-4 py-2.5 rounded-xl border font-medium text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
                    dailyMirrorDone
                      ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/15'
                      : 'border-[#253044] bg-[#141A26] hover:bg-[#1B2333] text-slate-200'
                  }`}
                >
                  {dailyMirrorDone ? (
                    <Check className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Sparkles className="w-4 h-4 text-amber-300" />
                  )}
                  <span>{dailyMirrorDone ? 'Daily Mirror Lit' : 'Daily Mirror'}</span>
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

            {/* Right Showcase Artwork & 3-Step Summary */}
            <div className="lg:col-span-5 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-400">
                  {activeHeroTab === 'VAULT_3D'
                    ? 'Vault Ricochet Showcase'
                    : activeHeroTab === 'MIRROR'
                      ? 'Mirror Vault Showcase'
                      : 'Shape Craft Showcase'}
                </span>
                <div
                  role="tablist"
                  aria-label="Preview format"
                  className="inline-flex items-center p-1 rounded-lg bg-[#141A26] border border-[#232D41]"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeHeroTab === 'SHAPE'}
                    onClick={() => setHeroPreviewTab('SHAPE')}
                    className={`min-h-[34px] px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap ${
                      activeHeroTab === 'SHAPE'
                        ? 'bg-[#222D42] text-[#F4F2ED]'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Shape Craft
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeHeroTab === 'MIRROR'}
                    onClick={() => setHeroPreviewTab('MIRROR')}
                    className={`min-h-[34px] px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap ${
                      activeHeroTab === 'MIRROR'
                        ? 'bg-[#179470] text-[#0B1117] font-semibold'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Mirror Vault
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeHeroTab === 'VAULT_3D'}
                    onClick={() => setHeroPreviewTab('VAULT_3D')}
                    className={`min-h-[34px] px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap ${
                      activeHeroTab === 'VAULT_3D'
                        ? 'bg-[#D98A2B] text-[#10151D] font-semibold'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Vault Ricochet
                  </button>
                </div>
              </div>

              <div className="relative w-full aspect-square rounded-xl overflow-hidden border border-[#263248] bg-[#0C111A]">
                {activeHeroTab === 'MIRROR' ? (
                  <>
                    {!mirrorImgError ? (
                      <img
                        src={MIRROR_EMBLEM_SRC}
                        alt="Cleft slate optical puzzle board with brushed brass 45-degree mirrors reflecting an amber beam across prism cores"
                        referrerPolicy="no-referrer"
                        onError={() => setMirrorImgError(true)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#1A2334] to-[#111620] p-8">
                        <svg viewBox="0 0 240 240" className="w-44 h-44" aria-hidden="true">
                          <rect x="16" y="16" width="208" height="208" rx="14" fill="#131924" stroke="#8D6128" strokeWidth="4" />
                          <polyline points="36,120 120,120 120,56 196,56" fill="none" stroke="#FBBF24" strokeWidth="4" />
                          <line x1="106" y1="134" x2="134" y2="106" stroke="#D98A2B" strokeWidth="6" strokeLinecap="round" />
                          <line x1="106" y1="42" x2="134" y2="70" stroke="#179470" strokeWidth="6" strokeLinecap="round" />
                          <polygon points="164,44 176,56 164,68 152,56" fill="#FDE68A" />
                        </svg>
                      </div>
                    )}
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#10151D]/85 via-transparent to-transparent" />
                    <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-xs text-slate-200">
                      <span>3 Chapters · {MIRROR_VAULT_LEVELS.length} Optical Chambers</span>
                      <span className="font-mono-num text-emerald-300">
                        {solvedMirrors}/{MIRROR_VAULT_LEVELS.length} Solved
                      </span>
                    </div>
                  </>
                ) : activeHeroTab === 'VAULT_3D' ? (
                  <>
                    {!ricochetImgError ? (
                      <img
                        src={RICOCHET_EMBLEM_SRC}
                        alt="Tactile brass and dark slate Vault Ricochet pinball arena with glowing amber prism cores and upper cannon"
                        referrerPolicy="no-referrer"
                        onError={() => setRicochetImgError(true)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#1A2334] to-[#111620] p-8">
                        <svg viewBox="0 0 240 280" className="w-40 h-48" aria-hidden="true">
                          <rect x="20" y="16" width="200" height="248" rx="18" fill="#131924" stroke="#D98A2B" strokeWidth="4" />
                          <circle cx="72" cy="96" r="14" fill="#D98A2B" />
                          <circle cx="168" cy="96" r="14" fill="#D98A2B" />
                          <polygon points="120,120 134,140 120,160 106,140" fill="#FDE68A" />
                          <rect x="86" y="232" width="68" height="12" rx="6" fill="#34D399" />
                        </svg>
                      </div>
                    )}
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#10151D]/85 via-transparent to-transparent" />
                    <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-xs text-slate-200">
                      <span>Expedition · Daily · Endless Cascade</span>
                      <span className="font-mono-num text-amber-300">
                        Best Shot {stats.ricochet.bestShot.toLocaleString()}
                      </span>
                    </div>
                  </>
                ) : (
                  <>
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
                  </>
                )}
              </div>

              {activeHeroTab === 'MIRROR' ? (
                <div className="p-4 rounded-xl border border-[#232D41] bg-[#141A26] grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div>
                    <div className="font-semibold text-[#F4F2ED] mb-1">1. Trace the Beam</div>
                    <p className="text-slate-400 leading-snug">Follow the golden emitter ray across dark obsidian obstacles.</p>
                  </div>
                  <div>
                    <div className="font-semibold text-[#F4F2ED] mb-1">2. Angle Brass Mirrors</div>
                    <p className="text-slate-400 leading-snug">Flip dial mirrors 45° and slot portable brass mirrors on open tiles.</p>
                  </div>
                  <div>
                    <div className="font-semibold text-[#F4F2ED] mb-1">3. Light Every Prism</div>
                    <p className="text-slate-400 leading-snug">Illuminate all Prism Cores in par moves for 3★ and Coins.</p>
                  </div>
                </div>
              ) : activeHeroTab === 'VAULT_3D' ? (
                <div className="p-4 rounded-xl border border-[#232D41] bg-[#141A26] grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div>
                    <div className="font-semibold text-[#F4F2ED] mb-1">1. Aim &amp; Fire</div>
                    <p className="text-slate-400 leading-snug">Aim with mouse, touch, or arrows and fire down into the vault.</p>
                  </div>
                  <div>
                    <div className="font-semibold text-[#F4F2ED] mb-1">2. Prism Fever</div>
                    <p className="text-slate-400 leading-snug">Chain brass bumper rebounds and shatter all diamond Prism Cores.</p>
                  </div>
                  <div>
                    <div className="font-semibold text-[#F4F2ED] mb-1">3. Catch &amp; Draft</div>
                    <p className="text-slate-400 leading-snug">Land orbs in the sliding bucket for free shots and draft Relics.</p>
                  </div>
                </div>
              ) : (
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
              )}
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
                Daily Trio <strong className={`font-mono-num ml-1 ${dailyTrioCount === 3 ? 'text-emerald-300' : 'text-amber-300'}`}>{dailyTrioCount}/3</strong>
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
                Six distinct puzzle &amp; physics arcade modes in one studio.
              </h2>
            </div>
            <p className="text-sm text-slate-400 max-w-md leading-relaxed">
              Switch effortlessly between polyomino shape-fitting, optical Mirror Vault puzzles, tactical 9×9 clears, and physics cannon Vault Ricochet runs.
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
            {modeGuides.map((guide) => {
              const isRicochet = guide.mode === 'RICOCHET';
              return (
                <article
                  key={guide.mode}
                  className={`p-5 sm:p-6 rounded-xl border border-[#242F44] bg-[#141A26] flex flex-col justify-between gap-4 ${
                    isRicochet ? 'md:col-span-2' : ''
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="font-mono-num text-xs font-semibold text-amber-300">
                      {guide.num}
                    </div>
                    <h3 className="font-display text-lg sm:text-xl font-semibold text-[#F4F2ED]">
                      {guide.title}
                    </h3>
                    <p className="text-sm text-slate-300 leading-relaxed max-w-3xl">{guide.summary}</p>
                    <p className="text-xs text-slate-400 leading-relaxed max-w-3xl">{guide.mechanics}</p>
                  </div>

                  {isRicochet ? (
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => onStartRicochet('EXPEDITION')}
                        className="min-h-[44px] px-4 py-2 rounded-lg bg-[#D98A2B] hover:bg-[#E59838] text-xs font-semibold text-[#10151D] transition-colors whitespace-nowrap"
                      >
                        Play Expedition
                      </button>
                      <button
                        type="button"
                        onClick={() => onStartRicochet('DAILY')}
                        className="min-h-[44px] px-4 py-2 rounded-lg border border-[#32405A] bg-[#171F2E] hover:bg-[#1E283B] text-xs font-semibold text-[#F4F2ED] transition-colors whitespace-nowrap"
                      >
                        Daily Challenge
                      </button>
                      <button
                        type="button"
                        onClick={() => onStartRicochet('ENDLESS')}
                        className="min-h-[44px] px-4 py-2 rounded-lg border border-[#32405A] bg-[#171F2E] hover:bg-[#1E283B] text-xs font-semibold text-[#F4F2ED] transition-colors whitespace-nowrap"
                      >
                        Endless Cascade
                      </button>
                    </div>
                  ) : (
                    <div>
                      <button
                        type="button"
                        onClick={() => onStartGame(guide.mode)}
                        className="min-h-[44px] px-4 py-2 rounded-lg border border-[#32405A] bg-[#171F2E] hover:bg-[#1E283B] text-xs font-semibold text-[#F4F2ED] transition-colors whitespace-nowrap"
                      >
                        {guide.cta}
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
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

        {/* Section 4: Strategy Journal & Puzzle Guides */}
        <section id="journal" className="border-t border-[#202838] pt-12 sm:pt-16 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-medium text-amber-300/90 tracking-wide">
                Strategy Journal
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F4F2ED]">
                Puzzle Guides &amp; Master Tactics
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                Deep dives on solving polyomino silhouettes, 45° mirror beam routing, 9×9 triple clears, and brass ricochet angles.
              </p>
            </div>
            <div className="inline-flex items-center gap-2 text-xs text-slate-400 shrink-0">
              <BookOpen className="w-4 h-4 text-amber-300" />
              <span>{JOURNAL_POSTS.length} Field Guides</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            {JOURNAL_POSTS.map((post) => (
              <article
                key={post.id}
                className="rounded-xl border border-[#222B3D] bg-[#151C28] p-5 sm:p-6 flex flex-col justify-between gap-4 hover:border-[#32405B] transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="px-2.5 py-1 rounded-md border border-amber-400/25 bg-amber-500/10 text-amber-300 font-medium">
                      {post.category}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-slate-400 font-mono-num">
                      <Clock className="w-3.5 h-3.5" />
                      {post.readMinutes} min read
                    </span>
                  </div>

                  <h3 className="font-display text-lg font-bold tracking-tight text-[#F4F2ED] leading-snug">
                    {post.title}
                  </h3>

                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    {post.summary}
                  </p>

                  <p className="text-xs text-slate-400 leading-relaxed border-l-2 border-[#2B374D] pl-3">
                    {post.sections[0]?.paragraphs[0]}
                  </p>
                </div>

                <div className="pt-2 border-t border-[#1E2636] flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setActivePost(post)}
                    className="min-h-[44px] inline-flex items-center gap-2 text-sm font-semibold text-amber-300 hover:text-amber-200 transition-colors whitespace-nowrap"
                  >
                    <span>Read Full Guide</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      post.ctaMode === 'RICOCHET'
                        ? onStartRicochet(ricochetSubMode)
                        : onStartGame(post.ctaMode)
                    }
                    className="min-h-[44px] px-3.5 py-2 rounded-lg border border-[#2B374D] bg-[#192130] hover:bg-[#222C3F] text-xs font-semibold text-[#F4F2ED] transition-colors whitespace-nowrap"
                  >
                    {post.ctaLabel}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Section 5: Frequently Asked Questions */}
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
              Free online tabletop puzzle studio — Shape Craft, Mirror Vault, Vault Ricochet &amp; 9×9 Strategy · © 2026 Lattice
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <button
              type="button"
              onClick={() => onStartGame('SHAPECRAFT')}
              className="min-h-[36px] hover:text-[#F4F2ED] transition-colors whitespace-nowrap"
            >
              Shape Craft
            </button>
            <button
              type="button"
              onClick={() => onStartGame('MIRROR')}
              className="min-h-[36px] hover:text-[#F4F2ED] transition-colors whitespace-nowrap"
            >
              Mirror Vault
            </button>
            <button
              type="button"
              onClick={() => onStartRicochet(ricochetSubMode)}
              className="min-h-[36px] hover:text-[#F4F2ED] transition-colors whitespace-nowrap"
            >
              Vault Ricochet
            </button>
            <button
              type="button"
              onClick={onStartDailyShape}
              className="min-h-[36px] hover:text-[#F4F2ED] transition-colors whitespace-nowrap"
            >
              Daily Shape
            </button>
            <a href="#how-to-play" className="min-h-[36px] inline-flex items-center hover:text-[#F4F2ED] transition-colors whitespace-nowrap">
              Rules
            </a>
            <a href="#journal" className="min-h-[36px] inline-flex items-center hover:text-[#F4F2ED] transition-colors whitespace-nowrap">
              Journal
            </a>
            <a href="#faq" className="min-h-[36px] inline-flex items-center hover:text-[#F4F2ED] transition-colors whitespace-nowrap">
              FAQ
            </a>
            <button
              type="button"
              onClick={() => setReelOpen(true)}
              className="min-h-[36px] inline-flex items-center gap-1.5 text-amber-300 hover:text-amber-200 transition-colors whitespace-nowrap"
            >
              <Film className="w-3.5 h-3.5" />
              <span>Instagram Reel</span>
            </button>
            <button
              type="button"
              onClick={() => setLegalDoc('privacy')}
              className="min-h-[36px] hover:text-[#F4F2ED] transition-colors whitespace-nowrap"
            >
              Privacy
            </button>
            <button
              type="button"
              onClick={() => setLegalDoc('terms')}
              className="min-h-[36px] hover:text-[#F4F2ED] transition-colors whitespace-nowrap"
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
      {/* Strategy Journal Article Reader Modal */}
      {activePost && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 sm:p-4"
          onClick={() => setActivePost(null)}
        >
          <article
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-xl border border-[#2B374D] bg-[#151C28] p-5 sm:p-7 space-y-5 shadow-2xl max-h-[90dvh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#222B3D] pb-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2.5 text-xs">
                  <span className="px-2.5 py-1 rounded-md border border-amber-400/25 bg-amber-500/10 text-amber-300 font-medium">
                    {activePost.category}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-slate-400 font-mono-num">
                    <Clock className="w-3.5 h-3.5" />
                    {activePost.readMinutes} min read
                  </span>
                  <span className="text-slate-500 font-mono-num">{activePost.publishedDate}</span>
                </div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#F4F2ED] leading-snug">
                  {activePost.title}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setActivePost(null)}
                aria-label="Close article"
                className="min-w-[44px] min-h-[44px] shrink-0 rounded-lg border border-[#283347] hover:bg-[#1E2739] flex items-center justify-center text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm text-amber-100/90 leading-relaxed bg-[#101622] border border-[#242F44] rounded-lg p-3.5">
              {activePost.summary}
            </p>

            <div className="space-y-5">
              {activePost.sections.map((section) => (
                <section key={section.heading} className="space-y-2.5">
                  <h3 className="font-display text-base sm:text-lg font-bold text-[#F4F2ED]">
                    {section.heading}
                  </h3>
                  {section.paragraphs.map((p, idx) => (
                    <p key={idx} className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                      {p}
                    </p>
                  ))}
                  {section.bullets && (
                    <ul className="space-y-2 pt-1 pl-4 list-disc text-xs sm:text-sm text-slate-300 marker:text-amber-400">
                      {section.bullets.map((b, idx) => (
                        <li key={idx} className="leading-relaxed">
                          {b}
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              ))}
            </div>

            <div className="pt-4 border-t border-[#222B3D] flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={() => {
                  const targetMode = activePost.ctaMode;
                  setActivePost(null);
                  if (targetMode === 'RICOCHET') {
                    onStartRicochet(ricochetSubMode);
                  } else {
                    onStartGame(targetMode);
                  }
                }}
                className="flex-1 min-h-[44px] px-4 py-2.5 rounded-lg bg-[#D98A2B] hover:bg-[#E59838] text-[#10151D] font-semibold text-sm flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{activePost.ctaLabel}</span>
              </button>
              <button
                type="button"
                onClick={() => setActivePost(null)}
                className="min-h-[44px] px-4 py-2.5 rounded-lg border border-[#2D3950] bg-[#192130] hover:bg-[#222C3F] text-slate-300 font-medium text-sm"
              >
                Back to Studio
              </button>
            </div>
          </article>
        </div>
      )}
    </div>
  );
};
