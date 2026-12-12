import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Check,
  Coins,
  Grid,
  HelpCircle,
  Home,
  Lightbulb,
  Lock,
  RotateCcw,
  RotateCw,
  Share2,
  Star,
  Undo2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { MirrorDir, MirrorSlash, PlayerStats } from '../types/game';
import { getTodayKey } from '../utils/boardEngine';
import {
  keyOf,
  MIRROR_VAULT_LEVELS,
  MirrorVaultLevel,
  oppositeSlash,
  traceMirrorBeam,
} from '../utils/mirrorVaultLevels';
import { copyShareText, formatMirrorShareText } from '../utils/shareResults';
import { sound } from '../utils/sound';

interface MirrorHistorySnap {
  rotatableEntries: [string, MirrorSlash][];
  movableEntries: [string, MirrorSlash][];
  moves: number;
}

interface MirrorVaultViewProps {
  level: MirrorVaultLevel;
  isDailyChallenge: boolean;
  stats: PlayerStats;
  hasNextLevel: boolean;
  onToggleMute: () => void;
  onReturnMenu: () => void;
  onUseHint: (coinCost: number) => boolean;
  onLevelComplete: (
    levelId: string,
    stars: number,
    movesUsed: number,
    coinsEarned: number,
    hintsUsed: number,
    isDaily: boolean
  ) => void;
  onNextLevel: () => void;
  onSelectLevel: (lvl: MirrorVaultLevel) => void;
  onStartDaily: () => void;
}

function buildInitialRotatable(lvl: MirrorVaultLevel): Map<string, MirrorSlash> {
  return new Map(lvl.rotatableMirrors.map((m) => [keyOf(m.r, m.c), m.initialSlash]));
}

function emitterRotationDeg(dir: MirrorDir): number {
  switch (dir) {
    case 'N':
      return -90;
    case 'E':
      return 0;
    case 'S':
      return 90;
    case 'W':
      return 180;
  }
}

export const MirrorVaultView: React.FC<MirrorVaultViewProps> = ({
  level,
  isDailyChallenge,
  stats,
  hasNextLevel,
  onToggleMute,
  onReturnMenu,
  onUseHint,
  onLevelComplete,
  onNextLevel,
  onSelectLevel,
  onStartDaily,
}) => {
  const [rotatableMap, setRotatableMap] = useState<Map<string, MirrorSlash>>(() =>
    buildInitialRotatable(level)
  );
  const [movableMap, setMovableMap] = useState<Map<string, MirrorSlash>>(() => new Map());
  const [hintLockedKeys, setHintLockedKeys] = useState<Set<string>>(() => new Set());
  const [traySlash, setTraySlash] = useState<MirrorSlash>('/');
  const [moves, setMoves] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [history, setHistory] = useState<MirrorHistorySnap[]>([]);
  const [wonInfo, setWonInfo] = useState<{ stars: number; coinsEarned: number } | null>(null);
  const [chambersOpen, setChambersOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);

  const [viewportSize, setViewportSize] = useState<{ w: number; h: number }>(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1200,
    h: typeof window !== 'undefined' ? window.innerHeight : 800,
  }));

  useEffect(() => {
    const onResize = () => {
      setViewportSize({ w: window.innerWidth, h: window.innerHeight });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const resetChamber = useCallback((lvl: MirrorVaultLevel) => {
    setRotatableMap(buildInitialRotatable(lvl));
    setMovableMap(new Map());
    setHintLockedKeys(new Set());
    setTraySlash('/');
    setMoves(0);
    setHintsUsed(0);
    setHistory([]);
    setWonInfo(null);
  }, []);

  useEffect(() => {
    resetChamber(level);
  }, [level, resetChamber]);

  const cellSizePx = useMemo(() => {
    const isDesktop = viewportSize.w >= 1024;
    const isTablet = viewportSize.w >= 640 && viewportSize.w < 1024;
    const availW = isDesktop
      ? Math.min(500, viewportSize.w * 0.44)
      : Math.min(460, viewportSize.w - (isTablet ? 96 : 48));
    const availH = isDesktop
      ? Math.max(280, viewportSize.h - 220)
      : Math.max(240, viewportSize.h * (isTablet ? 0.5 : 0.44));

    const byW = Math.floor((availW - (level.gridSize - 1) * 4) / level.gridSize);
    const byH = Math.floor((availH - (level.gridSize - 1) * 4) / level.gridSize);
    return Math.max(40, Math.min(72, byW, byH));
  }, [level.gridSize, viewportSize.h, viewportSize.w]);

  const stoneSet = useMemo(
    () => new Set(level.stones.map((s) => keyOf(s.r, s.c))),
    [level.stones]
  );
  const prismSet = useMemo(
    () => new Set(level.prisms.map((p) => keyOf(p.r, p.c))),
    [level.prisms]
  );
  const fixedMap = useMemo(
    () => new Map(level.fixedMirrors.map((m) => [keyOf(m.r, m.c), m.slash])),
    [level.fixedMirrors]
  );

  const trace = useMemo(
    () => traceMirrorBeam(level, rotatableMap, movableMap),
    [level, movableMap, rotatableMap]
  );

  const remainingMovable = Math.max(0, level.movableCount - movableMap.size);
  const litCount = trace.litPrisms.size;
  const totalPrisms = level.prisms.length;

  const evaluateVictory = useCallback(
    (
      nextRot: Map<string, MirrorSlash>,
      nextMov: Map<string, MirrorSlash>,
      nextMoves: number,
      nextHints: number
    ) => {
      const nextTrace = traceMirrorBeam(level, nextRot, nextMov);
      if (nextTrace.litPrisms.size === level.prisms.length) {
        const stars =
          nextHints === 0 && nextMoves <= level.parMoves
            ? 3
            : nextHints <= 1 && nextMoves <= level.parMoves + 3
              ? 2
              : 1;
        const alreadySolved = Boolean(stats.mirror.records[level.id]?.solved);
        const baseCoins = isDailyChallenge ? 25 : alreadySolved ? 6 : 16;
        const starBonus = stars === 3 ? 6 : stars === 2 ? 3 : 0;
        const coinsEarned = baseCoins + starBonus;

        sound.playOverdrive();
        setWonInfo({ stars, coinsEarned });
        onLevelComplete(level.id, stars, nextMoves, coinsEarned, nextHints, isDailyChallenge);
      }
    },
    [isDailyChallenge, level, onLevelComplete, stats.mirror.records]
  );

  const pushHistorySnapshot = useCallback(
    (curMoves: number) => {
      setHistory((prev) => [
        ...prev.slice(-19),
        {
          rotatableEntries: Array.from(rotatableMap.entries()),
          movableEntries: Array.from(movableMap.entries()),
          moves: curMoves,
        },
      ]);
    },
    [movableMap, rotatableMap]
  );

  const handleCellAction = useCallback(
    (r: number, c: number) => {
      if (wonInfo) return;
      const k = keyOf(r, c);

      if (hintLockedKeys.has(k)) {
        sound.playInvalid();
        return;
      }

      // 1. Toggle rotatable mirror
      if (rotatableMap.has(k)) {
        pushHistorySnapshot(moves);
        const nextRot = new Map(rotatableMap);
        const current = nextRot.get(k)!;
        nextRot.set(k, oppositeSlash(current));
        const nextMoves = moves + 1;
        setRotatableMap(nextRot);
        setMoves(nextMoves);
        sound.playTool();
        evaluateVictory(nextRot, movableMap, nextMoves, hintsUsed);
        return;
      }

      // 2. Cycle or remove placed movable mirror: '/' -> '\' -> remove
      if (movableMap.has(k)) {
        pushHistorySnapshot(moves);
        const nextMov = new Map(movableMap);
        const curSlash = nextMov.get(k)!;
        if (curSlash === '/') {
          nextMov.set(k, '\\');
          sound.playTool();
        } else {
          nextMov.delete(k);
          sound.playPickup();
        }
        const nextMoves = moves + 1;
        setMovableMap(nextMov);
        setMoves(nextMoves);
        evaluateVictory(rotatableMap, nextMov, nextMoves, hintsUsed);
        return;
      }

      // 3. Cannot place on emitter, stones, prisms, or fixed mirrors
      const isEmitter = r === level.emitter.r && c === level.emitter.c;
      if (isEmitter || stoneSet.has(k) || prismSet.has(k) || fixedMap.has(k)) {
        return;
      }

      // 4. Place new portable mirror from tray
      if (remainingMovable > 0) {
        pushHistorySnapshot(moves);
        const nextMov = new Map(movableMap);
        nextMov.set(k, traySlash);
        const nextMoves = moves + 1;
        setMovableMap(nextMov);
        setMoves(nextMoves);
        sound.playPlace();
        evaluateVictory(rotatableMap, nextMov, nextMoves, hintsUsed);
      } else if (level.movableCount > 0) {
        sound.playInvalid();
      }
    },
    [
      evaluateVictory,
      fixedMap,
      hintLockedKeys,
      hintsUsed,
      level.emitter.c,
      level.emitter.r,
      level.movableCount,
      movableMap,
      moves,
      prismSet,
      pushHistorySnapshot,
      remainingMovable,
      rotatableMap,
      stoneSet,
      traySlash,
      wonInfo,
    ]
  );

  const handleUndo = useCallback(() => {
    if (history.length === 0 || wonInfo) return;
    const snap = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    setRotatableMap(new Map(snap.rotatableEntries));
    setMovableMap(new Map(snap.movableEntries));
    setMoves(snap.moves);
    sound.playPickup();
  }, [history, wonInfo]);

  const handleHint = useCallback(() => {
    if (wonInfo) return;

    // Find first rotatable mirror not matching solutionSlash
    const misRot = level.rotatableMirrors.find((m) => {
      const k = keyOf(m.r, m.c);
      return rotatableMap.get(k) !== m.solutionSlash;
    });

    // Or find first solutionMovable not yet placed cleanly
    const misMov = level.solutionMovable.find((m) => {
      const k = keyOf(m.r, m.c);
      return movableMap.get(k) !== m.slash;
    });

    if (!misRot && !misMov) return;

    const hintCost = stats.shapeHints > 0 ? 0 : 15;
    if (!onUseHint(hintCost)) {
      sound.playInvalid();
      return;
    }

    pushHistorySnapshot(moves);
    const nextRot = new Map(rotatableMap);
    const nextMov = new Map(movableMap);
    const nextLocked = new Set(hintLockedKeys);

    if (misRot) {
      const k = keyOf(misRot.r, misRot.c);
      nextRot.set(k, misRot.solutionSlash);
      nextLocked.add(k);
    } else if (misMov) {
      const k = keyOf(misMov.r, misMov.c);
      // If tray is full of misplaced unlocked movable mirrors, remove one surplus unlocked movable mirror first
      if (!nextMov.has(k) && nextMov.size >= level.movableCount) {
        const solutionSet = new Set(level.solutionMovable.map((sm) => keyOf(sm.r, sm.c)));
        for (const existingKey of Array.from(nextMov.keys())) {
          if (!nextLocked.has(existingKey) && !solutionSet.has(existingKey)) {
            nextMov.delete(existingKey);
            break;
          }
        }
        if (nextMov.size >= level.movableCount) {
          for (const existingKey of Array.from(nextMov.keys())) {
            if (!nextLocked.has(existingKey)) {
              nextMov.delete(existingKey);
              break;
            }
          }
        }
      }
      nextMov.set(k, misMov.slash);
      nextLocked.add(k);
    }

    const nextHints = hintsUsed + 1;
    const nextMoves = moves + 1;
    setRotatableMap(nextRot);
    setMovableMap(nextMov);
    setHintLockedKeys(nextLocked);
    setHintsUsed(nextHints);
    setMoves(nextMoves);
    sound.playTool();

    evaluateVictory(nextRot, nextMov, nextMoves, nextHints);
  }, [
    evaluateVictory,
    hintLockedKeys,
    hintsUsed,
    level.movableCount,
    level.rotatableMirrors,
    level.solutionMovable,
    movableMap,
    moves,
    onUseHint,
    pushHistorySnapshot,
    rotatableMap,
    stats.shapeHints,
    wonInfo,
  ]);

  // Keyboard shortcuts: R flips tray mirror angle, Z undoes, Esc closes modals
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (rulesOpen) {
          setRulesOpen(false);
          return;
        }
        if (chambersOpen) {
          setChambersOpen(false);
          return;
        }
      }
      if (wonInfo || chambersOpen || rulesOpen) return;
      if ((e.key === 'r' || e.key === 'R') && level.movableCount > 0) {
        setTraySlash((prev) => oppositeSlash(prev));
        sound.playPickup();
      } else if (e.key === 'z' || e.key === 'Z') {
        handleUndo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [chambersOpen, handleUndo, level.movableCount, rulesOpen, wonInfo]);

  const gapPx = 4;
  const gridPixelSize = level.gridSize * cellSizePx + (level.gridSize - 1) * gapPx;

  const toPx = useCallback(
    (coord: number): number => {
      const clampedIdx = Math.min(
        level.gridSize - 1,
        Math.max(0, Math.floor(Math.min(level.gridSize - 0.0001, Math.max(0, coord))))
      );
      const frac = coord - (clampedIdx + 0.5);
      return clampedIdx * (cellSizePx + gapPx) + cellSizePx / 2 + frac * cellSizePx;
    },
    [cellSizePx, level.gridSize]
  );

  const beamPixelPoints = useMemo(
    () => trace.points.map((p) => ({ x: toPx(p.x), y: toPx(p.y) })),
    [toPx, trace.points]
  );

  const beamPointsStr = useMemo(
    () => beamPixelPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '),
    [beamPixelPoints]
  );

  const hasRemainingHint = useMemo(() => {
    const anyRot = level.rotatableMirrors.some(
      (m) => rotatableMap.get(keyOf(m.r, m.c)) !== m.solutionSlash
    );
    const anyMov = level.solutionMovable.some(
      (m) => movableMap.get(keyOf(m.r, m.c)) !== m.slash
    );
    return anyRot || anyMov;
  }, [level.rotatableMirrors, level.solutionMovable, movableMap, rotatableMap]);

  const solvedCount = useMemo(
    () =>
      MIRROR_VAULT_LEVELS.filter((l) => Boolean(stats.mirror.records[l.id]?.solved)).length,
    [stats.mirror.records]
  );

  const chapters = useMemo(() => {
    const grouped: { name: string; items: MirrorVaultLevel[] }[] = [];
    for (const lvl of MIRROR_VAULT_LEVELS) {
      let grp = grouped.find((g) => g.name === lvl.chapter);
      if (!grp) {
        grp = { name: lvl.chapter, items: [] };
        grouped.push(grp);
      }
      grp.items.push(lvl);
    }
    return grouped;
  }, []);

  return (
    <div className="min-h-[100dvh] bg-[#10151D] text-[#F4F2ED] flex flex-col">
      {/* Compact Sticky Header */}
      <header className="w-full border-b border-[#232D41] bg-[#121823]/95 sticky top-0 z-30">
        <div className="max-w-[1120px] mx-auto px-3 sm:px-6 py-2 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-baseline gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onReturnMenu}
              className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#F4F2ED] hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 min-h-[44px] flex items-center"
            >
              Lattice
            </button>
            <span className="hidden md:inline text-xs text-slate-400 whitespace-nowrap truncate">
              {isDailyChallenge
                ? `Daily Mirror Vault · ${level.gridSize}×${level.gridSize}`
                : `Chamber ${level.levelNumber}/${MIRROR_VAULT_LEVELS.length}: ${level.title}`}
            </span>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-4 shrink-0">
            <div className="text-left">
              <div className="text-[10px] sm:text-[11px] text-slate-400 leading-none mb-0.5">
                Prisms
              </div>
              <div
                className={`font-mono-num text-xs sm:text-base font-bold leading-none ${
                  litCount === totalPrisms ? 'text-emerald-300' : 'text-amber-300'
                }`}
              >
                {litCount}/{totalPrisms}
              </div>
            </div>

            <div className="text-left hidden sm:block">
              <div className="text-[11px] text-slate-400 leading-none mb-0.5">Moves</div>
              <div className="font-mono-num text-sm sm:text-base font-bold text-[#F4F2ED] leading-none">
                {moves}
                <span className="text-slate-500 font-normal">/{level.parMoves}</span>
              </div>
            </div>

            <div className="flex items-center gap-1 text-amber-300 font-mono-num text-xs sm:text-sm font-bold whitespace-nowrap">
              <Coins className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400 shrink-0" />
              <span>{stats.shapeCoins}</span>
            </div>

            <div className="flex items-center gap-1 sm:gap-1.5">
              <button
                type="button"
                onClick={onStartDaily}
                aria-label="Daily Mirror Vault"
                className="min-w-[44px] min-h-[44px] px-2.5 sm:px-3 rounded-lg border border-[#283347] bg-[#161D2A] hover:bg-[#1E2738] text-xs font-medium text-emerald-300 flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Calendar className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">Daily</span>
              </button>
              <button
                type="button"
                onClick={() => setChambersOpen(true)}
                aria-label="Browse Chambers"
                className="min-w-[44px] min-h-[44px] px-2.5 sm:px-3 rounded-lg border border-[#283347] bg-[#161D2A] hover:bg-[#1E2738] text-xs font-medium text-slate-200 flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Grid className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="hidden sm:inline">Chambers</span>
              </button>
              <button
                type="button"
                onClick={() => setRulesOpen(true)}
                aria-label="How to Play Mirror Vault"
                className="min-w-[44px] min-h-[44px] px-2.5 sm:px-3 rounded-lg border border-[#283347] bg-[#161D2A] hover:bg-[#1E2738] text-xs font-medium text-amber-300 flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <HelpCircle className="w-4 h-4 shrink-0" />
                <span className="hidden md:inline">Rules</span>
              </button>
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={stats.soundMuted ? 'Unmute' : 'Mute'}
                className="min-w-[44px] min-h-[44px] rounded-lg border border-[#283347] bg-[#161D2A] hover:bg-[#1E2738] text-slate-300 flex items-center justify-center shrink-0"
              >
                {stats.soundMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={onReturnMenu}
                aria-label="Home"
                className="hidden sm:flex min-w-[44px] min-h-[44px] rounded-lg border border-[#283347] bg-[#161D2A] hover:bg-[#1E2738] text-slate-300 items-center justify-center shrink-0"
              >
                <Home className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Play Workspace */}
      <main className="flex-1 w-full max-w-[1120px] mx-auto px-3 sm:px-6 py-3 sm:py-6 flex flex-col lg:grid lg:grid-cols-12 items-center justify-center gap-4 sm:gap-6 lg:gap-8">
        {/* Left / Top: Optical Slate Grid */}
        <div className="lg:col-span-7 w-full flex flex-col items-center justify-center gap-2.5">
          <div className="text-center space-y-0.5 px-2">
            <div className="text-xs sm:text-sm text-amber-300 font-medium">
              {isDailyChallenge
                ? `Daily Mirror Vault`
                : `Chamber ${level.levelNumber}: ${level.title}`}{' '}
              <span aria-hidden="true">·</span> {level.chapter}
            </div>
            <p className="hidden sm:block text-xs text-slate-400">
              {level.movableCount > 0
                ? 'Tap dial mirrors to flip 45°, and click empty sockets to place portable brass mirrors.'
                : 'Tap brass dial mirrors to rotate 45° and reflect the beam through every Prism Core.'}
            </p>
          </div>

          {/* Outer Beveled Brass & Cleft Slate Frame */}
          <div className="relative p-3 sm:p-5 rounded-2xl border-2 border-[#47341B] bg-gradient-to-b from-[#171E2B] to-[#111621] shadow-[0_22px_50px_rgba(0,0,0,0.55)]">
            {/* Corner Brass Rivets */}
            <span className="pointer-events-none absolute top-2 left-2 w-2 h-2 rounded-full bg-[#8D6128] border border-[#2D2112]" />
            <span className="pointer-events-none absolute top-2 right-2 w-2 h-2 rounded-full bg-[#8D6128] border border-[#2D2112]" />
            <span className="pointer-events-none absolute bottom-2 left-2 w-2 h-2 rounded-full bg-[#8D6128] border border-[#2D2112]" />
            <span className="pointer-events-none absolute bottom-2 right-2 w-2 h-2 rounded-full bg-[#8D6128] border border-[#2D2112]" />

            <div
              className="relative select-none"
              style={{ width: gridPixelSize, height: gridPixelSize }}
            >
              {/* Grid Cells */}
              <div
                className="grid"
                style={{
                  gap: `${gapPx}px`,
                  gridTemplateColumns: `repeat(${level.gridSize}, ${cellSizePx}px)`,
                  gridTemplateRows: `repeat(${level.gridSize}, ${cellSizePx}px)`,
                }}
              >
                {Array.from({ length: level.gridSize }, (_, r) =>
                  Array.from({ length: level.gridSize }, (_, c) => {
                    const k = keyOf(r, c);
                    const isEmitter = r === level.emitter.r && c === level.emitter.c;
                    const isStone = stoneSet.has(k);
                    const isPrism = prismSet.has(k);
                    const isLit = trace.litPrisms.has(k);
                    const fixedSlash = fixedMap.get(k);
                    const rotSlash = rotatableMap.get(k);
                    const movSlash = movableMap.get(k);
                    const isHintLocked = hintLockedKeys.has(k);
                    const isHit = trace.hitMirrors.has(k);
                    const isOccupied = isEmitter || isStone || isPrism || Boolean(fixedSlash) || Boolean(rotSlash) || Boolean(movSlash);
                    const canPlaceHere = !isOccupied && remainingMovable > 0 && !wonInfo;
                    const isInteractive = Boolean(rotSlash && !isHintLocked) || Boolean(movSlash && !isHintLocked) || canPlaceHere;

                    return (
                      <button
                        key={k}
                        type="button"
                        onClick={() => handleCellAction(r, c)}
                        aria-label={`Vault cell row ${r + 1} col ${c + 1}`}
                        className={`group relative w-full h-full rounded-[8px] border transition-all duration-150 flex items-center justify-center overflow-hidden ${
                          isStone
                            ? 'bg-gradient-to-br from-[#232C3B] to-[#131923] border-[#334056] cursor-default'
                            : isEmitter
                              ? 'bg-[#171D29] border-[#8D6128] cursor-default'
                              : isLit
                                ? 'bg-[#17212B] border-amber-400/70 shadow-[inset_0_0_16px_rgba(245,158,11,0.2)]'
                                : isInteractive
                                  ? 'bg-[#0C111A] border-[#253147] hover:border-amber-400/75 hover:bg-[#111826] cursor-pointer'
                                  : 'bg-[#0C111A] border-[#1F293B] cursor-default'
                        }`}
                      >
                        {/* Emitter Turret */}
                        {isEmitter && (
                          <div
                            className="relative w-[78%] h-[78%] flex items-center justify-center"
                            style={{ transform: `rotate(${emitterRotationDeg(level.emitter.dir)}deg)` }}
                          >
                            <div className="w-[74%] h-[74%] rounded-full bg-gradient-to-br from-[#F3B155] via-[#C97B22] to-[#744312] border border-[#FBE3B5]/70 shadow-md flex items-center justify-center">
                              <div className="w-2.5 h-2.5 rounded-full bg-[#FFFBEB] shadow-[0_0_10px_#F59E0B]" />
                            </div>
                            <div className="absolute right-0 w-[34%] h-[30%] rounded-r bg-gradient-to-r from-[#C97B22] to-[#FCD34D] border-y border-r border-[#FFFBEB]/60" />
                          </div>
                        )}

                        {/* Obsidian Stone Pillar */}
                        {isStone && (
                          <div className="w-[82%] h-[82%] rounded-[6px] bg-gradient-to-br from-[#2D384B] via-[#1C2432] to-[#111620] border border-[#42516C]/70 shadow-inner flex items-center justify-center">
                            <div className="w-[46%] h-[46%] rounded-[3px] border border-[#4D5D79]/40 bg-[#18202D]" />
                          </div>
                        )}

                        {/* Prism Core */}
                        {isPrism && (
                          <div className="relative w-[72%] h-[72%] flex items-center justify-center z-20">
                            <svg viewBox="0 0 40 40" className="w-full h-full overflow-visible">
                              <polygon
                                points="20,3 37,20 20,37 3,20"
                                fill={isLit ? '#F59E0B' : '#1E2738'}
                                fillOpacity={isLit ? 0.92 : 0.9}
                                stroke={isLit ? '#FFFBEB' : '#94A3B8'}
                                strokeWidth={isLit ? 2.4 : 1.8}
                              />
                              <polygon
                                points="20,9 31,20 20,31 9,20"
                                fill={isLit ? '#FEF3C7' : '#334155'}
                                stroke={isLit ? '#D97706' : '#64748B'}
                                strokeWidth={1.1}
                              />
                            </svg>
                          </div>
                        )}

                        {/* Fixed Mirror (Bronze Bezel, Non-interactive) */}
                        {fixedSlash && (
                          <div className="relative w-[84%] h-[84%] rounded-[6px] bg-[#191512] border border-[#6E512E] flex items-center justify-center z-20">
                            <svg viewBox="0 0 40 40" className="w-full h-full">
                              {fixedSlash === '/' ? (
                                <>
                                  <line x1="7" y1="33" x2="33" y2="7" stroke="#78562E" strokeWidth="6.5" strokeLinecap="round" />
                                  <line x1="7" y1="33" x2="33" y2="7" stroke={isHit ? '#FEF08A' : '#CBD5E1'} strokeWidth="2.8" strokeLinecap="round" />
                                </>
                              ) : (
                                <>
                                  <line x1="7" y1="7" x2="33" y2="33" stroke="#78562E" strokeWidth="6.5" strokeLinecap="round" />
                                  <line x1="7" y1="7" x2="33" y2="33" stroke={isHit ? '#FEF08A' : '#CBD5E1'} strokeWidth="2.8" strokeLinecap="round" />
                                </>
                              )}
                            </svg>
                            <Lock className="w-2.5 h-2.5 text-[#9C7644] absolute bottom-1 right-1" />
                          </div>
                        )}

                        {/* Rotatable Brass Dial Mirror */}
                        {rotSlash && (
                          <div
                            className={`relative w-[86%] h-[86%] rounded-full border-2 flex items-center justify-center transition-transform duration-150 z-20 ${
                              isHintLocked
                                ? 'bg-[#1D2536] border-amber-300'
                                : isHit
                                  ? 'bg-[#1B2230] border-[#E59E42] shadow-[0_0_12px_rgba(217,138,43,0.3)]'
                                  : 'bg-[#161D2B] border-[#B47325] group-hover:border-[#F0A849]'
                            }`}
                          >
                            <svg viewBox="0 0 40 40" className="w-[82%] h-[82%]">
                              {rotSlash === '/' ? (
                                <>
                                  <line x1="8" y1="32" x2="32" y2="8" stroke="#7A4C18" strokeWidth="6" strokeLinecap="round" />
                                  <line x1="8" y1="32" x2="32" y2="8" stroke={isHit ? '#FEF08A' : '#F4F2ED'} strokeWidth="2.8" strokeLinecap="round" />
                                </>
                              ) : (
                                <>
                                  <line x1="8" y1="8" x2="32" y2="32" stroke="#7A4C18" strokeWidth="6" strokeLinecap="round" />
                                  <line x1="8" y1="8" x2="32" y2="32" stroke={isHit ? '#FEF08A' : '#F4F2ED'} strokeWidth="2.8" strokeLinecap="round" />
                                </>
                              )}
                            </svg>
                          </div>
                        )}

                        {/* Player-Placed Portable Brass Mirror */}
                        {movSlash && (
                          <div
                            className={`relative w-[86%] h-[86%] rounded-[8px] border-2 flex items-center justify-center z-20 ${
                              isHintLocked
                                ? 'bg-[#152824] border-amber-300'
                                : 'bg-[#122622] border-[#179470] shadow-[0_0_12px_rgba(23,148,112,0.28)]'
                            }`}
                          >
                            <svg viewBox="0 0 40 40" className="w-[84%] h-[84%]">
                              {movSlash === '/' ? (
                                <>
                                  <line x1="8" y1="32" x2="32" y2="8" stroke="#0F5F48" strokeWidth="6" strokeLinecap="round" />
                                  <line x1="8" y1="32" x2="32" y2="8" stroke={isHit ? '#FEF08A' : '#6EE7B7'} strokeWidth="2.8" strokeLinecap="round" />
                                </>
                              ) : (
                                <>
                                  <line x1="8" y1="8" x2="32" y2="32" stroke="#0F5F48" strokeWidth="6" strokeLinecap="round" />
                                  <line x1="8" y1="8" x2="32" y2="32" stroke={isHit ? '#FEF08A' : '#6EE7B7'} strokeWidth="2.8" strokeLinecap="round" />
                                </>
                              )}
                            </svg>
                          </div>
                        )}

                        {/* Hover Ghost Preview for Portable Mirror */}
                        {canPlaceHere && (
                          <svg
                            viewBox="0 0 40 40"
                            className="w-[70%] h-[70%] opacity-0 group-hover:opacity-45 transition-opacity pointer-events-none"
                          >
                            {traySlash === '/' ? (
                              <line x1="8" y1="32" x2="32" y2="8" stroke="#34D399" strokeWidth="3" strokeDasharray="4 3" strokeLinecap="round" />
                            ) : (
                              <line x1="8" y1="8" x2="32" y2="32" stroke="#34D399" strokeWidth="3" strokeDasharray="4 3" strokeLinecap="round" />
                            )}
                          </svg>
                        )}
                      </button>
                    );
                  })
                )}
              </div>

              {/* Optical Laser Beam SVG Overlay (pixel-locked to cell centers) */}
              <svg
                viewBox={`0 0 ${gridPixelSize} ${gridPixelSize}`}
                className="pointer-events-none absolute inset-0 w-full h-full z-10 overflow-visible"
              >
                {/* Wide Amber Aura */}
                <polyline
                  points={beamPointsStr}
                  fill="none"
                  stroke="#D98A2B"
                  strokeWidth={Math.max(8, cellSizePx * 0.2)}
                  strokeOpacity={0.28}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* Bright Optical Beam Core */}
                <polyline
                  points={beamPointsStr}
                  fill="none"
                  stroke="#FBBF24"
                  strokeWidth={Math.max(3.5, cellSizePx * 0.08)}
                  strokeOpacity={0.96}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* Crisp White-Gold Photon Pulse */}
                <polyline
                  points={beamPointsStr}
                  fill="none"
                  stroke="#FFFBEB"
                  strokeWidth={Math.max(1.8, cellSizePx * 0.038)}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* Reflection Glint Nodes */}
                {beamPixelPoints.slice(1, -1).map((pt, idx) => (
                  <circle
                    key={`${pt.x}-${pt.y}-${idx}`}
                    cx={pt.x}
                    cy={pt.y}
                    r={Math.max(3.8, cellSizePx * 0.09)}
                    fill="#FFFBEB"
                    stroke="#F59E0B"
                    strokeWidth={2}
                  />
                ))}
                {/* Beam Termination Point */}
                {beamPixelPoints.length > 1 && (
                  <circle
                    cx={beamPixelPoints[beamPixelPoints.length - 1].x}
                    cy={beamPixelPoints[beamPixelPoints.length - 1].y}
                    r={Math.max(3, cellSizePx * 0.07)}
                    fill="#FDE68A"
                    opacity={0.9}
                  />
                )}
              </svg>
            </div>
          </div>
        </div>

        {/* Right / Bottom: Portable Brass Tray, Action Bar & Legend */}
        <div className="lg:col-span-5 w-full max-w-[460px] flex flex-col gap-3.5">
          {/* Action Strip */}
          <div className="flex flex-wrap items-center gap-2">
            {level.movableCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  setTraySlash((prev) => oppositeSlash(prev));
                  sound.playPickup();
                }}
                className="min-h-[44px] px-3.5 py-2 rounded-lg border border-[#2B374D] bg-[#161D2B] hover:bg-[#1E2739] text-xs font-medium text-emerald-200 flex items-center gap-1.5 whitespace-nowrap"
              >
                <RotateCw className="w-4 h-4 text-emerald-400" />
                <span>Angle: {traySlash} (R)</span>
              </button>
            )}

            <button
              type="button"
              disabled={!hasRemainingHint || (stats.shapeHints <= 0 && stats.shapeCoins < 15)}
              onClick={handleHint}
              className="min-h-[44px] px-3.5 py-2 rounded-lg border border-[#2B374D] bg-[#161D2B] hover:bg-[#1E2739] disabled:opacity-40 text-xs font-medium text-amber-200 flex items-center gap-1.5 whitespace-nowrap"
            >
              <Lightbulb className="w-4 h-4 text-amber-400" />
              <span>
                {stats.shapeHints > 0 ? `Hint (${stats.shapeHints} Free)` : 'Hint (15c)'}
              </span>
            </button>

            <button
              type="button"
              disabled={history.length === 0}
              onClick={handleUndo}
              className="min-h-[44px] px-3.5 py-2 rounded-lg border border-[#2B374D] bg-[#161D2B] hover:bg-[#1E2739] disabled:opacity-40 text-xs font-medium text-slate-200 flex items-center gap-1.5 whitespace-nowrap"
            >
              <Undo2 className="w-4 h-4" />
              <span>Undo</span>
            </button>

            <button
              type="button"
              disabled={moves === 0}
              onClick={() => resetChamber(level)}
              className="min-h-[44px] px-3.5 py-2 rounded-lg border border-[#2B374D] bg-[#161D2B] hover:bg-[#1E2739] disabled:opacity-40 text-xs font-medium text-slate-300 flex items-center gap-1.5 whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset</span>
            </button>
          </div>

          {/* Portable Mirror Tray (if chamber provides movable mirrors) */}
          {level.movableCount > 0 ? (
            <div className="p-4 rounded-xl border border-[#253147] bg-[#131925] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-sm font-semibold text-[#F4F2ED]">
                  Portable Brass Mirrors
                </span>
                <span className="font-mono-num text-xs text-emerald-300 font-semibold">
                  {remainingMovable} / {level.movableCount} Ready
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                {Array.from({ length: level.movableCount }, (_, idx) => {
                  const available = idx < remainingMovable;
                  return (
                    <div
                      key={idx}
                      className={`w-12 h-12 rounded-lg border flex items-center justify-center transition-colors ${
                        available
                          ? 'bg-[#122622] border-[#179470] shadow-[0_0_12px_rgba(23,148,112,0.2)]'
                          : 'bg-[#0C111A] border-[#1F293B] opacity-35'
                      }`}
                    >
                      <svg viewBox="0 0 40 40" className="w-7 h-7">
                        {traySlash === '/' ? (
                          <line x1="8" y1="32" x2="32" y2="8" stroke="#6EE7B7" strokeWidth="3.2" strokeLinecap="round" />
                        ) : (
                          <line x1="8" y1="8" x2="32" y2="32" stroke="#6EE7B7" strokeWidth="3.2" strokeLinecap="round" />
                        )}
                      </svg>
                    </div>
                  );
                })}
              </div>

              <p className="text-xs text-slate-400 leading-relaxed">
                Click any open socket on the slate board to place a{' '}
                <span className="font-mono-num text-emerald-300 font-semibold">{traySlash}</span>{' '}
                mirror. Click a placed mirror to cycle <span className="font-mono-num">/ → \ → Return</span>.
              </p>
            </div>
          ) : (
            <div className="p-4 rounded-xl border border-[#253147] bg-[#131925] space-y-2">
              <div className="font-display text-sm font-semibold text-[#F4F2ED]">
                Brass Dial Calibration
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Click any golden dial mirror on the board to flip its 45° blade (<span className="font-mono-num text-amber-300">/ ↔ \</span>) and route the beam through every Prism Core.
              </p>
            </div>
          )}

          {/* Chamber Legend & Stats */}
          <div className="p-4 rounded-xl border border-[#212B3F] bg-[#121722] space-y-2.5 text-xs">
            <div className="flex items-center justify-between text-slate-400">
              <span>Vault Progress</span>
              <div className="flex items-center gap-3">
                <span className="font-mono-num text-slate-200">
                  {solvedCount}/{MIRROR_VAULT_LEVELS.length} Solved
                </span>
                <button
                  type="button"
                  onClick={() => setRulesOpen(true)}
                  className="text-amber-300 hover:text-amber-200 font-medium underline underline-offset-2"
                >
                  How to Play
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-400 pt-1 border-t border-[#1D2638]">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full border-2 border-[#D98A2B] bg-[#161D2B] shrink-0" />
                <span>Dial Mirror (Tap)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-[3px] border border-[#6E512E] bg-[#191512] shrink-0" />
                <span>Fixed Bronze</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-[3px] border-2 border-[#179470] bg-[#122622] shrink-0" />
                <span>Portable Mirror</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rotate-45 border border-[#FFFBEB] bg-[#F59E0B] shrink-0" />
                <span>Prism Core</span>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* How to Play Modal */}
      {rulesOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 sm:p-4">
          <div className="w-full max-w-lg rounded-xl border border-[#2B374D] bg-[#151C28] p-5 sm:p-6 space-y-4 shadow-2xl max-h-[90dvh] overflow-y-auto">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg sm:text-xl font-bold text-[#F4F2ED]">
                  How to Play Mirror Vault
                </h2>
                <p className="text-xs text-amber-300/90">
                  Optical Beam &amp; 45° Brass Reflection Rules
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRulesOpen(false)}
                aria-label="Close Rules"
                className="min-w-[44px] min-h-[44px] rounded-lg border border-[#283347] hover:bg-[#1E2739] flex items-center justify-center text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs sm:text-sm text-slate-300 leading-relaxed">
              <div className="p-3 rounded-lg border border-[#242F44] bg-[#101622] space-y-1">
                <div className="font-semibold text-[#F4F2ED]">1. Goal — Illuminate Every Prism</div>
                <p className="text-xs text-slate-400">
                  The brass emitter fires a continuous golden optical beam. Steer that single beam so it passes through <strong className="text-amber-300">every diamond Prism Core</strong> on the grid at the same time.
                </p>
              </div>

              <div className="p-3 rounded-lg border border-[#242F44] bg-[#101622] space-y-2">
                <div className="font-semibold text-[#F4F2ED]">2. Mirror &amp; Obstacle Types</div>
                <ul className="space-y-2 text-xs text-slate-400">
                  <li className="flex items-start gap-2.5">
                    <span className="mt-0.5 w-3.5 h-3.5 rounded-full border-2 border-[#D98A2B] bg-[#161D2B] shrink-0" />
                    <span>
                      <strong className="text-[#F4F2ED]">Dial Mirror:</strong> Anchored in place. Tap it to flip 45° between <span className="font-mono-num text-amber-300">/</span> and <span className="font-mono-num text-amber-300">\</span>.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="mt-0.5 w-3.5 h-3.5 rounded-[3px] border-2 border-[#179470] bg-[#122622] shrink-0" />
                    <span>
                      <strong className="text-[#F4F2ED]">Portable Brass Mirror:</strong> Tap any open dark socket to place one from your tray. Tap a placed mirror to cycle <span className="font-mono-num text-emerald-300">/ → \ → Return to Tray</span>.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="mt-0.5 w-3.5 h-3.5 rounded-[3px] border border-[#6E512E] bg-[#191512] shrink-0" />
                    <span>
                      <strong className="text-[#F4F2ED]">Fixed Bronze Mirror:</strong> Locked permanently at 45°. Plan your path to bounce off it.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="mt-0.5 w-3.5 h-3.5 rounded-[3px] border border-[#42516C] bg-[#1C2432] shrink-0" />
                    <span>
                      <strong className="text-[#F4F2ED]">Obsidian Pillar:</strong> Solid stone that absorbs and stops the laser beam.
                    </span>
                  </li>
                </ul>
              </div>

              <div className="p-3 rounded-lg border border-[#242F44] bg-[#101622] space-y-1">
                <div className="font-semibold text-[#F4F2ED]">3. Double-Sided Reflections &amp; Stars</div>
                <p className="text-xs text-slate-400">
                  Every mirror blade is reflective on <strong className="text-slate-200">both faces</strong>—the beam can bounce off one side, loop through prisms, and strike the opposite side cleanly. Solve within <strong className="text-slate-200">Par Moves</strong> with 0 hints to earn <strong className="text-amber-300">3★</strong> and bonus Coins.
                </p>
              </div>

              <p className="text-[11px] text-slate-400">
                Shortcuts: Press <strong className="font-mono-num text-slate-200">R</strong> to flip your portable tray angle (<span className="font-mono-num">/ ↔ \</span>), <strong className="font-mono-num text-slate-200">Z</strong> to Undo, and <strong className="font-mono-num text-slate-200">Esc</strong> to close dialogs.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setRulesOpen(false)}
              className="w-full min-h-[44px] px-4 py-2 rounded-lg bg-[#D98A2B] hover:bg-[#E59838] text-[#10151D] font-semibold text-sm"
            >
              Got It — Back to Chamber
            </button>
          </div>
        </div>
      )}

      {/* Chamber Selector Modal */}
      {chambersOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 sm:p-4">
          <div className="w-full max-w-2xl rounded-xl border border-[#2B374D] bg-[#151C28] p-4 sm:p-6 space-y-5 shadow-2xl max-h-[88dvh] overflow-y-auto">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg sm:text-xl font-bold text-[#F4F2ED]">
                  Mirror Vault Chambers
                </h2>
                <p className="text-xs text-slate-400">
                  {solvedCount}/{MIRROR_VAULT_LEVELS.length} Chambers Calibrated · Daily Streak {stats.mirror.dailyStreak}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setChambersOpen(false)}
                aria-label="Close Chambers"
                className="min-w-[44px] min-h-[44px] rounded-lg border border-[#283347] hover:bg-[#1E2739] flex items-center justify-center text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4">
              {chapters.map((chap) => (
                <div key={chap.name} className="space-y-2">
                  <div className="text-xs font-semibold text-amber-300 tracking-wide">
                    {chap.name}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                    {chap.items.map((lvl) => {
                      const rec = stats.mirror.records[lvl.id];
                      const isCurrent = !isDailyChallenge && lvl.id === level.id;
                      return (
                        <button
                          key={lvl.id}
                          type="button"
                          onClick={() => {
                            setChambersOpen(false);
                            onSelectLevel(lvl);
                          }}
                          className={`text-left p-3 rounded-lg border transition-colors flex flex-col justify-between gap-1.5 min-h-[68px] ${
                            isCurrent
                              ? 'bg-[#1D2638] border-amber-400'
                              : 'bg-[#101622] border-[#253147] hover:border-[#3C4F70]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-mono-num text-xs font-bold text-[#F4F2ED]">
                              #{lvl.levelNumber} {lvl.title}
                            </span>
                            {rec?.solved && (
                              <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            )}
                          </div>
                          <div className="flex items-center justify-between text-[11px] text-slate-400">
                            <span>{lvl.gridSize}×{lvl.gridSize} · Par {lvl.parMoves}</span>
                            <span className="flex items-center gap-0.5 text-amber-400">
                              {[1, 2, 3].map((s) => (
                                <Star
                                  key={s}
                                  className={`w-3 h-3 ${
                                    (rec?.stars ?? 0) >= s
                                      ? 'fill-amber-400 text-amber-400'
                                      : 'text-slate-700'
                                  }`}
                                />
                              ))}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Chamber Victory Modal */}
      {wonInfo && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 sm:p-4">
          <div className="w-full max-w-sm rounded-xl border border-amber-500/45 bg-[#151C28] p-5 sm:p-6 space-y-4 sm:space-y-5 shadow-2xl text-center max-h-[90dvh] overflow-y-auto">
            <div className="space-y-1">
              <div className="text-xs font-medium text-amber-300">
                {isDailyChallenge ? 'Daily Calibration' : `Chamber ${level.levelNumber}`} Complete
              </div>
              <h2 className="font-display text-2xl font-bold text-[#F4F2ED]">
                All Prisms Illuminated!
              </h2>
            </div>

            <div className="flex items-center justify-center gap-2 py-1">
              {[1, 2, 3].map((s) => (
                <Star
                  key={s}
                  className={`w-9 h-9 transition-transform ${
                    wonInfo.stars >= s
                      ? 'text-amber-400 fill-amber-400 scale-105'
                      : 'text-slate-600'
                  }`}
                />
              ))}
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="p-2.5 rounded-lg bg-[#101622] border border-[#232E42]">
                <div className="text-slate-400">Moves</div>
                <div className="font-mono-num text-sm font-bold text-[#F4F2ED] mt-0.5">
                  {moves}/{level.parMoves}
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-[#101622] border border-[#232E42]">
                <div className="text-slate-400">Bounces</div>
                <div className="font-mono-num text-sm font-bold text-amber-300 mt-0.5">
                  {trace.bounces}
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-[#101622] border border-[#232E42]">
                <div className="text-slate-400">Coins</div>
                <div className="font-mono-num text-sm font-bold text-emerald-300 mt-0.5">
                  +{wonInfo.coinsEarned}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={async () => {
                  const txt = formatMirrorShareText({
                    title: level.title,
                    isDaily: isDailyChallenge,
                    dateKey: getTodayKey(),
                    stars: wonInfo.stars,
                    moves,
                    parMoves: level.parMoves,
                    bounces: trace.bounces,
                    prismsLit: trace.litPrisms.size,
                    dailyStreak: stats.mirror.dailyStreak,
                  });
                  if (await copyShareText(txt)) {
                    setCopiedShare(true);
                    window.setTimeout(() => setCopiedShare(false), 2000);
                  }
                }}
                className="w-full min-h-[44px] px-4 py-2 rounded-lg border border-[#2D3950] bg-[#192130] hover:bg-[#222C3F] text-amber-300 font-medium text-xs sm:text-sm flex items-center justify-center gap-2 whitespace-nowrap"
              >
                {copiedShare ? <Check className="w-4 h-4 text-emerald-400" /> : <Share2 className="w-4 h-4" />}
                <span>{copiedShare ? 'Result Copied!' : 'Share Result Card'}</span>
              </button>

              {hasNextLevel && !isDailyChallenge ? (
                <button
                  type="button"
                  onClick={onNextLevel}
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-lg bg-[#D98A2B] hover:bg-[#E59838] text-[#10151D] font-semibold text-sm flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <span>Next Chamber</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setChambersOpen(true)}
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-lg bg-[#D98A2B] hover:bg-[#E59838] text-[#10151D] font-semibold text-sm flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <Grid className="w-4 h-4" />
                  <span>Browse Chambers</span>
                </button>
              )}

              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => resetChamber(level)}
                  className="flex-1 min-h-[44px] px-3 py-2 rounded-lg border border-[#2D3950] bg-[#192130] hover:bg-[#222C3F] text-slate-200 font-medium text-xs"
                >
                  Replay
                </button>
                <button
                  type="button"
                  onClick={onReturnMenu}
                  className="flex-1 min-h-[44px] px-3 py-2 rounded-lg border border-[#2D3950] bg-[#192130] hover:bg-[#222C3F] text-slate-300 font-medium text-xs"
                >
                  Main Menu
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
