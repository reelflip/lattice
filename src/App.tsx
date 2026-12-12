import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActiveTool,
  BoardGrid,
  ClearingCellFX,
  FloatingCallout,
  GameMode,
  GameState,
  PlayerStats,
  RelicDef,
  RelicId,
  RicochetSubMode,
  SavedEndlessRun,
  ShapeLevelDef,
  ShapePackId,
  ToolsInventory,
  TraySlot,
  UndoSnapshot,
} from './types/game';
import {
  BOARD_SIZE,
  canPlaceAnywhere,
  canPlacePiece,
  generateTray,
  hasAnyValidPlacement,
  hashDateString,
  mulberry32,
  rotateMatrix,
} from './utils/pieces';
import {
  cloneBoard,
  countStonesRemaining,
  createEmptyBoard,
  createInitialBoard,
  getTodayKey,
  previewPlacement,
  resolvePlacement,
} from './utils/boardEngine';
import {
  createStageBoard,
  getStageConfig,
  MAX_RELIC_SLOTS,
  rollShopRelics,
} from './utils/relics';
import {
  getDailyShapeLevel,
  SHAPE_LEVELS,
} from './utils/shapePuzzles';
import {
  generateDailyMirrorLevel,
  MIRROR_VAULT_LEVELS,
  MirrorVaultLevel,
} from './utils/mirrorVaultLevels';
import {
  loadPlayerStats,
  loadSavedEndlessRun,
  saveEndlessRun,
  savePlayerStats,
} from './utils/storage';
import { sound } from './utils/sound';
import { TitleScreen } from './components/TitleScreen';
import { HeaderHUD } from './components/HeaderHUD';
import { GameBoard } from './components/GameBoard';
import { PieceTray } from './components/PieceTray';
import { ToolBar } from './components/ToolBar';
import { RelicBar } from './components/RelicBar';
import { RelicShopModal } from './components/RelicShopModal';
import { ShapeCraftView } from './components/ShapeCraftView';
import { ShapePackModal } from './components/ShapePackModal';
import { VaultRicochetView } from './components/VaultRicochetView';
import { MirrorVaultView } from './components/MirrorVaultView';
import {
  EndGameModal,
  MilestonesModal,
  RulesModal,
  SecondWindModal,
} from './components/GameModals';

const INITIAL_TOOLS: ToolsInventory = {
  undo: 2,
  rotate: 2,
  hammer: 1,
  reroll: 1,
};

export default function App() {
  const [stats, setStats] = useState<PlayerStats>(() => {
    const loaded = loadPlayerStats();
    sound.setMuted(loaded.soundMuted);
    return loaded;
  });
  const [savedRun, setSavedRun] = useState<SavedEndlessRun | null>(() => loadSavedEndlessRun());

  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [selectedMode, setSelectedMode] = useState<GameMode>('SHAPECRAFT');
  const [activeMode, setActiveMode] = useState<GameMode>('SHAPECRAFT');

  // Shape Craft state
  const [activeShapeLevel, setActiveShapeLevel] = useState<ShapeLevelDef>(() => {
    const initialStats = loadPlayerStats();
    const firstUnsolved = SHAPE_LEVELS.find((l) => !initialStats.shapeRecords[l.id]?.solved);
    return firstUnsolved ?? SHAPE_LEVELS[0];
  });
  const [isDailyShape, setIsDailyShape] = useState(false);
  const [shapePackModalOpen, setShapePackModalOpen] = useState(false);
  const [selectedPackTab, setSelectedPackTab] = useState<ShapePackId>('squares_rects');
  const [ricochetSubMode, setRicochetSubMode] = useState<RicochetSubMode>('EXPEDITION');

  // Mirror Vault state
  const [activeMirrorLevel, setActiveMirrorLevel] = useState<MirrorVaultLevel>(() => {
    const initialStats = loadPlayerStats();
    const firstUnsolved = MIRROR_VAULT_LEVELS.find((l) => !initialStats.mirror.records[l.id]?.solved);
    return firstUnsolved ?? MIRROR_VAULT_LEVELS[0];
  });
  const [isDailyMirror, setIsDailyMirror] = useState(false);

  const [board, setBoard] = useState<BoardGrid>(() => createEmptyBoard());
  const [tray, setTray] = useState<TraySlot[]>([]);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreakInRun, setMaxStreakInRun] = useState(0);
  const [resonance, setResonance] = useState(0);
  const [overdriveTurns, setOverdriveTurns] = useState(0);
  const [linesCleared, setLinesCleared] = useState(0);
  const [boxesCleared, setBoxesCleared] = useState(0);
  const [multiClears, setMultiClears] = useState(0);
  const [prismsCollected, setPrismsCollected] = useState(0);
  const [stonesShattered, setStonesShattered] = useState(0);
  const [moves, setMoves] = useState(0);
  const [tools, setTools] = useState<ToolsInventory>({ ...INITIAL_TOOLS });
  const [undoStack, setUndoStack] = useState<UndoSnapshot[]>([]);

  // Roguelike Stage & Relic state
  const [stageNumber, setStageNumber] = useState(1);
  const [stageScore, setStageScore] = useState(0);
  const [stageMovesLeft, setStageMovesLeft] = useState(9);
  const [coins, setCoins] = useState(0);
  const [relics, setRelics] = useState<RelicId[]>([]);
  const [shopRelics, setShopRelics] = useState<RelicDef[]>([]);
  const [lastPayout, setLastPayout] = useState({ base: 5, unused: 0 });
  const [freeSecondWind, setFreeSecondWind] = useState(true);
  const [secondWindOpen, setSecondWindOpen] = useState(false);

  const [dailyTargetScore, setDailyTargetScore] = useState(1800);
  const [dailyWonInRun, setDailyWonInRun] = useState(false);
  const [rushSeconds, setRushSeconds] = useState(90);

  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [activeTool, setActiveTool] = useState<ActiveTool>('NONE');
  const [hoverAnchor, setHoverAnchor] = useState<{ row: number; col: number } | null>(null);
  const boardRef = useRef<HTMLDivElement | null>(null);

  const [clearingFX, setClearingFX] = useState<ClearingCellFX[]>([]);
  const [floatingCallouts, setFloatingCallouts] = useState<FloatingCallout[]>([]);
  const [boardShaking, setBoardShaking] = useState(false);

  const [rulesOpen, setRulesOpen] = useState(false);
  const [milestonesOpen, setMilestonesOpen] = useState(false);
  const [isNewBest, setIsNewBest] = useState(false);
  const [newlyUnlocked, setNewlyUnlocked] = useState<string[]>([]);

  const rngSeedRef = useRef<number>(Date.now());
  const nextRand = useCallback(() => {
    rngSeedRef.current = (Math.imul(rngSeedRef.current, 1664525) + 1013904223) >>> 0;
    return rngSeedRef.current / 4294967296;
  }, []);

  const trayCounterRef = useRef(0);
  const fxTimeoutsRef = useRef<number[]>([]);

  const clearScheduledFX = useCallback(() => {
    fxTimeoutsRef.current.forEach((id) => window.clearTimeout(id));
    fxTimeoutsRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearScheduledFX();
  }, [clearScheduledFX]);

  useEffect(() => {
    savePlayerStats(stats);
  }, [stats]);

  const stageConfig = useMemo(() => getStageConfig(stageNumber), [stageNumber]);
  const nextStageConfig = useMemo(() => getStageConfig(stageNumber + 1), [stageNumber]);

  const evaluateMilestones = useCallback(
    (runData: {
      totalGroups: number;
      streak: number;
      score: number;
      prismsDelta: number;
      stageCleared?: number;
      dailyWin?: boolean;
    }): string[] => {
      const unlockedNow: string[] = [];
      setStats((prev) => {
        const nextSet = new Set(prev.unlockedMilestones);
        const maybeUnlock = (id: string) => {
          if (!nextSet.has(id)) {
            nextSet.add(id);
            unlockedNow.push(id);
          }
        };

        if (runData.totalGroups >= 1) maybeUnlock('first_clear');
        if (runData.totalGroups >= 2) maybeUnlock('double_clear');
        if (runData.totalGroups >= 3) maybeUnlock('triple_clear');
        if (runData.streak >= 4) maybeUnlock('streak_4');
        if (runData.stageCleared && runData.stageCleared >= 3) maybeUnlock('boss_1');
        if (runData.stageCleared && runData.stageCleared >= 5) maybeUnlock('stage_6');
        if (runData.score >= 4500) maybeUnlock('score_4500');
        if (runData.dailyWin) maybeUnlock('daily_win');

        if (unlockedNow.length === 0) return prev;
        return {
          ...prev,
          unlockedMilestones: Array.from(nextSet),
        };
      });
      return unlockedNow;
    },
    []
  );

  const startNewGame = useCallback(
    (mode: GameMode) => {
      clearScheduledFX();
      setActiveMode(mode);
      setSelectedMode(mode);

      if (mode === 'SHAPECRAFT') {
        const nextUnsolved =
          SHAPE_LEVELS.find((l) => !stats.shapeRecords[l.id]?.solved) ?? SHAPE_LEVELS[0];
        setActiveShapeLevel(nextUnsolved);
        setSelectedPackTab(nextUnsolved.packId);
        setIsDailyShape(false);
        setGameState('PLAYING');
        sound.playTool();
        return;
      }

      if (mode === 'RICOCHET') {
        setGameState('PLAYING');
        sound.playTool();
        return;
      }

      if (mode === 'MIRROR') {
        const nextUnsolved =
          MIRROR_VAULT_LEVELS.find((l) => !stats.mirror.records[l.id]?.solved) ??
          MIRROR_VAULT_LEVELS[0];
        setActiveMirrorLevel(nextUnsolved);
        setIsDailyMirror(false);
        setGameState('PLAYING');
        sound.playTool();
        return;
      }

      const seed =
        mode === 'DAILY'
          ? hashDateString(getTodayKey())
          : (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
      rngSeedRef.current = seed;
      const seededRand = mulberry32(seed);
      rngSeedRef.current = Math.floor(seededRand() * 0xffffffff) >>> 0;

      const stage1 = getStageConfig(1);
      const boardInit =
        mode === 'ROGUELIKE'
          ? { board: createStageBoard(stage1, []), dailyTargetScore: 0 }
          : createInitialBoard(mode);

      const initialTray = generateTray(boardInit.board, 0, nextRand, 0);
      trayCounterRef.current = 3;

      setBoard(boardInit.board);
      setTray(initialTray);
      setScore(0);
      setStreak(0);
      setMaxStreakInRun(0);
      setResonance(0);
      setOverdriveTurns(0);
      setLinesCleared(0);
      setBoxesCleared(0);
      setMultiClears(0);
      setPrismsCollected(0);
      setStonesShattered(0);
      setMoves(0);
      setTools({ ...INITIAL_TOOLS });
      setUndoStack([]);

      setStageNumber(1);
      setStageScore(0);
      setStageMovesLeft(stage1.baseMoves);
      setCoins(0);
      setRelics([]);
      setShopRelics([]);
      setFreeSecondWind(true);
      setSecondWindOpen(false);

      setDailyTargetScore(boardInit.dailyTargetScore);
      setDailyWonInRun(false);
      setRushSeconds(90);
      setSelectedUid(null);
      setActiveTool('NONE');
      setHoverAnchor(null);
      setClearingFX([]);
      setFloatingCallouts([]);
      setIsNewBest(false);
      setNewlyUnlocked([]);
      setRulesOpen(false);
      setGameState('PLAYING');

      if (mode === 'ENDLESS') {
        saveEndlessRun(null);
        setSavedRun(null);
      }
      sound.playTool();
    },
    [clearScheduledFX, nextRand, stats.mirror.records, stats.shapeRecords]
  );

  const handleStartShapeLevel = useCallback((lvl: ShapeLevelDef) => {
    setActiveMode('SHAPECRAFT');
    setSelectedMode('SHAPECRAFT');
    setActiveShapeLevel(lvl);
    setSelectedPackTab(lvl.packId);
    setIsDailyShape(false);
    setShapePackModalOpen(false);
    setGameState('PLAYING');
    sound.playTool();
  }, []);

  const handleStartDailyShape = useCallback(() => {
    const dailyLvl = getDailyShapeLevel(getTodayKey());
    setActiveMode('SHAPECRAFT');
    setSelectedMode('SHAPECRAFT');
    setActiveShapeLevel(dailyLvl);
    setIsDailyShape(true);
    setShapePackModalOpen(false);
    setGameState('PLAYING');
    sound.playTool();
  }, []);

  const handleStartRicochet = useCallback((sub: RicochetSubMode) => {
    setRicochetSubMode(sub);
    setActiveMode('RICOCHET');
    setSelectedMode('RICOCHET');
    setGameState('PLAYING');
    sound.playTool();
  }, []);

  const handleStartDailyMirror = useCallback(() => {
    const dailyLvl = generateDailyMirrorLevel(getTodayKey());
    setActiveMode('MIRROR');
    setSelectedMode('MIRROR');
    setActiveMirrorLevel(dailyLvl);
    setIsDailyMirror(true);
    setGameState('PLAYING');
    sound.playTool();
  }, []);

  const handleSelectMirrorLevel = useCallback((lvl: MirrorVaultLevel) => {
    setActiveMode('MIRROR');
    setSelectedMode('MIRROR');
    setActiveMirrorLevel(lvl);
    setIsDailyMirror(false);
    setGameState('PLAYING');
    sound.playTool();
  }, []);

  const handleMirrorLevelComplete = useCallback(
    (
      levelId: string,
      stars: number,
      movesUsed: number,
      coinsEarned: number,
      _hintsUsed: number,
      isDaily: boolean
    ) => {
      const todayKey = getTodayKey();
      setStats((prev) => {
        const existing = prev.mirror.records[levelId];
        const nextStars = Math.max(existing?.stars ?? 0, stars);
        const nextBestMoves =
          existing && existing.bestMoves > 0
            ? Math.min(existing.bestMoves, movesUsed)
            : movesUsed;
        const nextRecords = {
          ...prev.mirror.records,
          [levelId]: {
            stars: nextStars,
            bestMoves: nextBestMoves,
            solved: true,
          },
        };
        const solvedCount = MIRROR_VAULT_LEVELS.filter((l) => Boolean(nextRecords[l.id]?.solved)).length;
        const totalMirrorStars = Object.values(nextRecords).reduce((s, r) => s + r.stars, 0);
        let nextDailyStreak = prev.mirror.dailyStreak;
        let nextLastDaily = prev.mirror.lastDailyDate;
        if (isDaily && prev.mirror.lastDailyDate !== todayKey) {
          nextDailyStreak = prev.mirror.dailyStreak + 1;
          nextLastDaily = todayKey;
        }
        const nextState: PlayerStats = {
          ...prev,
          shapeCoins: prev.shapeCoins + coinsEarned,
          totalGamesPlayed: prev.totalGamesPlayed + 1,
          bestScores: {
            ...prev.bestScores,
            MIRROR: Math.max(prev.bestScores.MIRROR ?? 0, totalMirrorStars),
          },
          mirror: {
            levelsSolved: solvedCount,
            dailyStreak: nextDailyStreak,
            lastDailyDate: nextLastDaily,
            records: nextRecords,
          },
        };
        return applyStudioMilestones(nextState, todayKey);
      });
    },
    []
  );

  const applyStudioMilestones = (next: PlayerStats, todayKey: string): PlayerStats => {
    const unlocked = new Set(next.unlockedMilestones);
    const shapeSolved = SHAPE_LEVELS.filter((l) => Boolean(next.shapeRecords[l.id]?.solved)).length;
    const totalShapeStars = Object.values(next.shapeRecords).reduce((s, r) => s + r.stars, 0);

    if (shapeSolved >= 10) unlocked.add('shape_10');
    if (totalShapeStars >= 45) unlocked.add('shape_stars_45');
    if (next.mirror.levelsSolved >= 5) unlocked.add('mirror_5');
    if (next.mirror.levelsSolved >= 15) unlocked.add('mirror_all');
    if (next.ricochet.expeditionWins >= 1) unlocked.add('ricochet_win');

    const dailyShapeDone = next.lastDailyShapeDate === todayKey;
    const dailyMirrorDone = next.mirror.lastDailyDate === todayKey;
    const dailyRicochetDone = next.ricochet.lastDailyDate === todayKey;
    if (dailyShapeDone || dailyMirrorDone || dailyRicochetDone) {
      unlocked.add('daily_win');
    }
    if (dailyShapeDone && dailyMirrorDone && dailyRicochetDone) {
      unlocked.add('daily_trio');
    }

    if (unlocked.size === next.unlockedMilestones.length) return next;
    return {
      ...next,
      unlockedMilestones: Array.from(unlocked),
    };
  };

  const activeMirrorIndex = useMemo(
    () => MIRROR_VAULT_LEVELS.findIndex((l) => l.id === activeMirrorLevel.id),
    [activeMirrorLevel.id]
  );

  const handleNextMirrorLevel = useCallback(() => {
    if (activeMirrorIndex < 0 || activeMirrorIndex >= MIRROR_VAULT_LEVELS.length - 1) return;
    setActiveMirrorLevel(MIRROR_VAULT_LEVELS[activeMirrorIndex + 1]);
    setIsDailyMirror(false);
    sound.playTool();
  }, [activeMirrorIndex]);

  const handleRecordRicochetProgress = useCallback(
    (payload: {
      subMode: RicochetSubMode;
      runScore: number;
      shotScore: number;
      sectorReached: number;
      expeditionWon: boolean;
      dailyCompleted: boolean;
    }) => {
      const todayKey = getTodayKey();
      setStats((prev) => {
        const prevRic = prev.ricochet;
        let nextDailyStreak = prevRic.dailyStreak;
        let nextLastDaily = prevRic.lastDailyDate;
        if (payload.dailyCompleted && prevRic.lastDailyDate !== todayKey) {
          nextDailyStreak = prevRic.dailyStreak + 1;
          nextLastDaily = todayKey;
        }
        const nextState: PlayerStats = {
          ...prev,
          bestScores: {
            ...prev.bestScores,
            RICOCHET: Math.max(prev.bestScores.RICOCHET ?? 0, payload.runScore),
          },
          ricochet: {
            bestShot: Math.max(prevRic.bestShot, payload.shotScore),
            expeditionBest:
              payload.subMode === 'EXPEDITION'
                ? Math.max(prevRic.expeditionBest, payload.runScore)
                : prevRic.expeditionBest,
            expeditionWins: prevRic.expeditionWins + (payload.expeditionWon ? 1 : 0),
            dailyBest:
              payload.subMode === 'DAILY'
                ? Math.max(prevRic.dailyBest, payload.runScore)
                : prevRic.dailyBest,
            dailyStreak: nextDailyStreak,
            lastDailyDate: nextLastDaily,
            endlessBest:
              payload.subMode === 'ENDLESS'
                ? Math.max(prevRic.endlessBest, payload.runScore)
                : prevRic.endlessBest,
            endlessBestSector:
              payload.subMode === 'ENDLESS'
                ? Math.max(prevRic.endlessBestSector, payload.sectorReached)
                : prevRic.endlessBestSector,
          },
        };
        return applyStudioMilestones(nextState, todayKey);
      });
    },
    []
  );

  const handleUnlockShapePack = useCallback((packId: ShapePackId, cost: number) => {
    setStats((prev) => {
      if (prev.unlockedShapePacks.includes(packId) || prev.shapeCoins < cost) return prev;
      return {
        ...prev,
        shapeCoins: prev.shapeCoins - cost,
        unlockedShapePacks: [...prev.unlockedShapePacks, packId],
      };
    });
    sound.playOverdrive();
  }, []);

  const handleUseShapeHint = useCallback(
    (coinCost: number): boolean => {
      if (coinCost === 0 && stats.shapeHints > 0) {
        setStats((prev) => ({
          ...prev,
          shapeHints: Math.max(0, prev.shapeHints - 1),
        }));
        return true;
      }
      if (coinCost > 0 && stats.shapeCoins >= coinCost) {
        setStats((prev) => ({
          ...prev,
          shapeCoins: prev.shapeCoins - coinCost,
        }));
        return true;
      }
      return false;
    },
    [stats.shapeCoins, stats.shapeHints]
  );

  const handleShapeLevelComplete = useCallback(
    (stars: number, movesUsed: number, coinsEarned: number, hintsUsed: number) => {
      const todayKey = getTodayKey();
      setStats((prev) => {
        const existing = prev.shapeRecords[activeShapeLevel.id];
        const nextStars = Math.max(existing?.stars ?? 0, stars);
        const nextBestMoves =
          existing && existing.bestMoves > 0
            ? Math.min(existing.bestMoves, movesUsed)
            : movesUsed;
        const nextState: PlayerStats = {
          ...prev,
          shapeCoins: prev.shapeCoins + coinsEarned,
          shapeStreak: hintsUsed === 0 ? prev.shapeStreak + 1 : 0,
          lastDailyShapeDate: isDailyShape ? todayKey : prev.lastDailyShapeDate,
          totalGamesPlayed: prev.totalGamesPlayed + 1,
          shapeRecords: {
            ...prev.shapeRecords,
            [activeShapeLevel.id]: {
              stars: nextStars,
              bestMoves: nextBestMoves,
              solved: true,
            },
          },
        };
        return applyStudioMilestones(nextState, todayKey);
      });
    },
    [activeShapeLevel.id, isDailyShape]
  );

  const activeShapeIndex = useMemo(
    () => SHAPE_LEVELS.findIndex((l) => l.id === activeShapeLevel.id),
    [activeShapeLevel.id]
  );

  const handleNextShapeLevel = useCallback(() => {
    if (activeShapeIndex < 0 || activeShapeIndex >= SHAPE_LEVELS.length - 1) return;
    const nextLvl = SHAPE_LEVELS[activeShapeIndex + 1];
    if (nextLvl.packId !== activeShapeLevel.packId) {
      const totalStars = Object.values(stats.shapeRecords).reduce((s, r) => s + r.stars, 0);
      const packUnlocked =
        stats.unlockedShapePacks.includes(nextLvl.packId) ||
        (nextLvl.packId === 'silhouettes' && totalStars >= 12) ||
        (nextLvl.packId === 'master_rotate' && totalStars >= 28);
      if (!packUnlocked) {
        setSelectedPackTab(nextLvl.packId);
        setShapePackModalOpen(true);
        return;
      }
    }
    setActiveShapeLevel(nextLvl);
    setSelectedPackTab(nextLvl.packId);
    setIsDailyShape(false);
    sound.playTool();
  }, [activeShapeIndex, activeShapeLevel.packId, stats.shapeRecords, stats.unlockedShapePacks]);

  const handleResumeSavedRun = useCallback(() => {
    if (!savedRun) return;
    clearScheduledFX();
    setActiveMode('ENDLESS');
    setSelectedMode('ENDLESS');
    setBoard(cloneBoard(savedRun.board));
    setTray(
      savedRun.tray.map((s) => ({
        ...s,
        shape: { ...s.shape, matrix: s.shape.matrix.map((r) => [...r]) },
      }))
    );
    setScore(savedRun.score);
    setStreak(savedRun.streak);
    setMaxStreakInRun(savedRun.maxStreakInRun);
    setResonance(savedRun.resonance);
    setOverdriveTurns(savedRun.overdriveTurns);
    setLinesCleared(savedRun.linesCleared);
    setBoxesCleared(savedRun.boxesCleared);
    setMultiClears(savedRun.multiClears);
    setPrismsCollected(savedRun.prismsCollected);
    setStonesShattered(savedRun.stonesShattered);
    setMoves(savedRun.moves);
    setTools({ ...savedRun.tools });
    setUndoStack([]);
    setDailyWonInRun(false);
    setSecondWindOpen(false);
    setSelectedUid(null);
    setActiveTool('NONE');
    setHoverAnchor(null);
    setIsNewBest(false);
    setNewlyUnlocked([]);
    rngSeedRef.current = savedRun.rngState || Date.now();
    setGameState('PLAYING');
    sound.playTool();
  }, [clearScheduledFX, savedRun]);

  useEffect(() => {
    if (activeMode === 'ENDLESS' && gameState === 'PLAYING' && moves > 0) {
      const payload: SavedEndlessRun = {
        board,
        tray,
        score,
        streak,
        maxStreakInRun,
        resonance,
        overdriveTurns,
        linesCleared,
        boxesCleared,
        multiClears,
        prismsCollected,
        stonesShattered,
        moves,
        tools,
        rngState: rngSeedRef.current,
        savedAt: Date.now(),
      };
      saveEndlessRun(payload);
      setSavedRun(payload);
    }
  }, [
    activeMode,
    board,
    boxesCleared,
    gameState,
    linesCleared,
    maxStreakInRun,
    moves,
    multiClears,
    overdriveTurns,
    prismsCollected,
    resonance,
    score,
    stonesShattered,
    streak,
    tools,
    tray,
  ]);

  const triggerGameOver = useCallback(
    (
      finalScore: number,
      finalLines: number,
      finalBoxes: number,
      finalMaxStreak: number,
      finalMulti: number,
      finalStage: number
    ) => {
      sound.playGameOver();
      setSecondWindOpen(false);
      if (activeMode === 'ENDLESS') {
        saveEndlessRun(null);
        setSavedRun(null);
      }
      setStats((prev) => {
        const prevBest = prev.bestScores[activeMode] ?? 0;
        const beatBest = finalScore > prevBest;
        setIsNewBest(beatBest);

        const nextDaily = { ...prev.dailyRecords };
        if (activeMode === 'DAILY') {
          const todayKey = getTodayKey();
          const prevRec = nextDaily[todayKey];
          nextDaily[todayKey] = {
            score: Math.max(finalScore, prevRec?.score ?? 0),
            won: Boolean(prevRec?.won || dailyWonInRun),
            moves,
          };
        }

        return {
          ...prev,
          bestScores: {
            ...prev.bestScores,
            [activeMode]: Math.max(prevBest, finalScore),
          },
          bestStageReached:
            activeMode === 'ROGUELIKE'
              ? Math.max(prev.bestStageReached, finalStage)
              : prev.bestStageReached,
          bestStreak: Math.max(prev.bestStreak, finalMaxStreak),
          totalLinesCleared: prev.totalLinesCleared + finalLines,
          totalBoxesCleared: prev.totalBoxesCleared + finalBoxes,
          totalGamesPlayed: prev.totalGamesPlayed + 1,
          totalMultiClears: prev.totalMultiClears + finalMulti,
          dailyRecords: nextDaily,
        };
      });
      setGameState('GAME_OVER');
    },
    [activeMode, dailyWonInRun, moves]
  );

  // Rush timer
  useEffect(() => {
    if (gameState !== 'PLAYING' || activeMode !== 'RUSH' || rulesOpen) return;
    const timer = window.setInterval(() => {
      setRushSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeMode, gameState, rulesOpen]);

  useEffect(() => {
    if (gameState === 'PLAYING' && activeMode === 'RUSH' && rushSeconds === 0) {
      triggerGameOver(score, linesCleared, boxesCleared, maxStreakInRun, multiClears, stageNumber);
    }
  }, [
    activeMode,
    boxesCleared,
    gameState,
    linesCleared,
    maxStreakInRun,
    multiClears,
    rushSeconds,
    score,
    stageNumber,
    triggerGameOver,
  ]);

  const pushCallout = useCallback(
    (
      row: number,
      col: number,
      title: string,
      subtitle?: string,
      accent: FloatingCallout['accent'] = 'amber'
    ) => {
      const id = `callout_${Date.now()}_${Math.random()}`;
      setFloatingCallouts((prev) => [...prev, { id, row, col, title, subtitle, accent }]);
      const t = window.setTimeout(() => {
        setFloatingCallouts((prev) => prev.filter((c) => c.id !== id));
      }, 960);
      fxTimeoutsRef.current.push(t);
    },
    []
  );

  const checkDeadEndOrStageFail = useCallback(
    (
      nextBoard: BoardGrid,
      nextTray: TraySlot[],
      nextTools: ToolsInventory,
      nextMovesLeft: number,
      nextScore: number,
      nextStageScore: number,
      nextLines: number,
      nextBoxes: number,
      nextMaxStreak: number,
      nextMulti: number
    ) => {
      if (activeMode === 'ROGUELIKE') {
        const outOfMoves = nextMovesLeft <= 0 && nextStageScore < stageConfig.targetScore;
        const canMove = hasAnyValidPlacement(nextBoard, nextTray);
        const hasRescue = nextTools.hammer > 0 || nextTools.reroll > 0 || nextTools.rotate > 0;
        if (outOfMoves || (!canMove && !hasRescue)) {
          if (freeSecondWind || coins >= 6) {
            setSecondWindOpen(true);
          } else {
            triggerGameOver(nextScore, nextLines, nextBoxes, nextMaxStreak, nextMulti, stageNumber);
          }
        }
        return;
      }

      const canMove = hasAnyValidPlacement(nextBoard, nextTray);
      const hasRescue = nextTools.hammer > 0 || nextTools.reroll > 0 || nextTools.rotate > 0;
      if (!canMove && !hasRescue) {
        const overTimer = window.setTimeout(() => {
          triggerGameOver(nextScore, nextLines, nextBoxes, nextMaxStreak, nextMulti, stageNumber);
        }, 380);
        fxTimeoutsRef.current.push(overTimer);
      }
    },
    [activeMode, coins, freeSecondWind, stageConfig.targetScore, stageNumber, triggerGameOver]
  );

  const placePieceAt = useCallback(
    (slot: TraySlot, startRow: number, startCol: number) => {
      if (gameState !== 'PLAYING' || secondWindOpen || slot.used) return false;
      if (!canPlacePiece(board, slot.shape.matrix, startRow, startCol)) {
        sound.playInvalid();
        return false;
      }

      const snapshot: UndoSnapshot = {
        board: cloneBoard(board),
        tray: tray.map((s) => ({
          ...s,
          shape: { ...s.shape, matrix: s.shape.matrix.map((r) => [...r]) },
        })),
        score,
        stageScore,
        stageMovesLeft,
        coins,
        streak,
        resonance,
        overdriveTurns,
        linesCleared,
        boxesCleared,
        moves,
        prismsCollected,
        stonesShattered,
        tools: { ...tools },
        dailyGoalsDone: dailyWonInRun ? 1 : 0,
      };
      setUndoStack((prev) => [...prev.slice(-7), snapshot]);

      const nextMoves = moves + 1;
      const activeRelics = activeMode === 'ROGUELIKE' ? relics : [];
      const result = resolvePlacement({
        board,
        matrix: slot.shape.matrix,
        color: slot.shape.color,
        startRow,
        startCol,
        streak,
        overdriveTurns,
        moves: nextMoves,
        rand: nextRand,
        relics: activeRelics,
      });

      const totalGroups = result.clearRows.length + result.clearCols.length + result.clearBoxes.length;
      const nextScore = score + result.pointsEarned;
      const nextStageScore = stageScore + result.pointsEarned;
      const nextStageMovesLeft = activeMode === 'ROGUELIKE' ? Math.max(0, stageMovesLeft - 1) : stageMovesLeft;
      const nextCoins = coins + result.coinsEarned;
      const nextMaxStreak = Math.max(maxStreakInRun, result.nextStreak);
      const nextLines = linesCleared + result.clearRows.length + result.clearCols.length;
      const nextBoxes = boxesCleared + result.clearBoxes.length;
      const nextMulti = multiClears + (totalGroups >= 2 ? 1 : 0);

      let nextOverdrive = overdriveTurns > 0 ? overdriveTurns - 1 : 0;
      let nextResonance = resonance;
      const nextTools = { ...tools };

      if (result.toolRewarded) {
        nextTools[result.toolRewarded] += 1;
      }

      if (nextOverdrive === 0 && result.resonanceDelta > 0) {
        nextResonance += result.resonanceDelta;
        if (nextResonance >= 100) {
          nextResonance = 0;
          nextOverdrive = activeRelics.includes('overdrive_battery') ? 4 : 3;
          const cycle: (keyof ToolsInventory)[] = ['rotate', 'hammer', 'reroll', 'undo'];
          const bonusTool = cycle[nextMoves % cycle.length];
          nextTools[bonusTool] += 1;
          sound.playOverdrive();
          pushCallout(
            4,
            4,
            activeRelics.includes('overdrive_battery') ? 'OVERDRIVE 2.5×' : 'OVERDRIVE 2×',
            `+1 ${bonusTool === 'hammer' ? 'Break' : bonusTool === 'reroll' ? 'Swap' : bonusTool}`,
            'amber'
          );
        }
      }

      if (activeMode === 'RUSH' && totalGroups > 0) {
        const timeAdd = totalGroups >= 2 ? 8 : 5;
        setRushSeconds((prev) => Math.min(120, prev + timeAdd));
      }

      if (result.clearedCells.length > 0) {
        setClearingFX(result.clearedCells);
        const fxTimer = window.setTimeout(() => setClearingFX([]), 280);
        fxTimeoutsRef.current.push(fxTimer);
      }

      if (result.blastTriggered) {
        sound.playBlast();
      } else if (totalGroups > 0) {
        sound.playClear(totalGroups, result.nextStreak);
      } else {
        sound.playPlace();
      }

      if (totalGroups >= 2 || result.blastTriggered) {
        setBoardShaking(true);
        const shakeTimer = window.setTimeout(() => setBoardShaking(false), 230);
        fxTimeoutsRef.current.push(shakeTimer);
      }

      const centerR = Math.min(8, Math.max(0, startRow + Math.floor(slot.shape.matrix.length / 2)));
      const centerC = Math.min(8, Math.max(0, startCol + Math.floor(slot.shape.matrix[0].length / 2)));

      if (totalGroups > 0 || result.relicNotes.length > 0) {
        const primaryLabel =
          totalGroups >= 4
            ? 'QUAD CLEAR!'
            : totalGroups === 3
              ? 'TRIPLE CLEAR!'
              : totalGroups === 2
                ? 'DOUBLE CLEAR!'
                : result.nextStreak >= 2
                  ? `STREAK ×${result.nextStreak}`
                  : result.relicNotes[0];

        const subtitleText =
          totalGroups > 0 && result.relicNotes.length > 0
            ? `${primaryLabel ? `${primaryLabel} · ` : ''}${result.relicNotes[0]}`
            : primaryLabel;

        pushCallout(
          centerR,
          centerC,
          `+${result.pointsEarned}`,
          subtitleText,
          totalGroups >= 2 ? 'amber' : 'emerald'
        );
      }

      let nextTray = tray.map((s) => (s.uid === slot.uid ? { ...s, used: true } : s));
      if (nextTray.every((s) => s.used)) {
        nextTray = generateTray(result.nextBoard, nextScore, nextRand, trayCounterRef.current);
        trayCounterRef.current += 3;
      }

      setBoard(result.nextBoard);
      setTray(nextTray);
      setScore(nextScore);
      setStageScore(nextStageScore);
      setStageMovesLeft(nextStageMovesLeft);
      setCoins(nextCoins);
      setStreak(result.nextStreak);
      setMaxStreakInRun(nextMaxStreak);
      setResonance(nextResonance);
      setOverdriveTurns(nextOverdrive);
      setLinesCleared(nextLines);
      setBoxesCleared(nextBoxes);
      setMultiClears(nextMulti);
      setPrismsCollected((prev) => prev + result.prismsCollected);
      setStonesShattered((prev) => prev + result.stonesShattered);
      setMoves(nextMoves);
      setTools(nextTools);
      setSelectedUid(null);
      setHoverAnchor(null);
      setActiveTool('NONE');

      const stageClearedNow =
        activeMode === 'ROGUELIKE' && nextStageScore >= stageConfig.targetScore;

      const stonesRemaining = countStonesRemaining(result.nextBoard);
      const justWonDaily =
        activeMode === 'DAILY' &&
        !dailyWonInRun &&
        stonesRemaining === 0 &&
        nextScore >= dailyTargetScore;

      const unlockedNow = evaluateMilestones({
        totalGroups,
        streak: result.nextStreak,
        score: nextScore,
        prismsDelta: result.prismsCollected,
        stageCleared: stageClearedNow ? stageNumber : undefined,
        dailyWin: justWonDaily,
      });
      if (unlockedNow.length > 0) {
        setNewlyUnlocked((prev) => Array.from(new Set([...prev, ...unlockedNow])));
      }

      if (stageClearedNow) {
        const base = stageConfig.isBoss ? 8 : 5;
        const unused = nextStageMovesLeft * 2;
        setLastPayout({ base, unused });
        setCoins(nextCoins + base + unused);
        setShopRelics(rollShopRelics(relics, nextRand, 3));
        setStats((prev) => ({
          ...prev,
          bestStageReached: Math.max(prev.bestStageReached, stageNumber + 1),
          bestScores: {
            ...prev.bestScores,
            ROGUELIKE: Math.max(prev.bestScores.ROGUELIKE, nextScore),
          },
        }));
        const clearTimer = window.setTimeout(() => {
          sound.playOverdrive();
          setGameState('ROUND_SUMMARY');
        }, 340);
        fxTimeoutsRef.current.push(clearTimer);
        return true;
      }

      if (justWonDaily) {
        setDailyWonInRun(true);
        setStats((prev) => {
          const todayKey = getTodayKey();
          const prevRec = prev.dailyRecords[todayKey];
          return {
            ...prev,
            bestScores: {
              ...prev.bestScores,
              DAILY: Math.max(prev.bestScores.DAILY, nextScore),
            },
            dailyRecords: {
              ...prev.dailyRecords,
              [todayKey]: {
                score: Math.max(nextScore, prevRec?.score ?? 0),
                won: true,
                moves: nextMoves,
              },
            },
          };
        });
        const winTimer = window.setTimeout(() => {
          sound.playOverdrive();
          setGameState('ROUND_SUMMARY');
        }, 320);
        fxTimeoutsRef.current.push(winTimer);
        return true;
      }

      checkDeadEndOrStageFail(
        result.nextBoard,
        nextTray,
        nextTools,
        nextStageMovesLeft,
        nextScore,
        nextStageScore,
        nextLines,
        nextBoxes,
        nextMaxStreak,
        nextMulti
      );

      return true;
    },
    [
      activeMode,
      board,
      boxesCleared,
      checkDeadEndOrStageFail,
      coins,
      dailyTargetScore,
      dailyWonInRun,
      evaluateMilestones,
      gameState,
      linesCleared,
      maxStreakInRun,
      moves,
      multiClears,
      nextRand,
      overdriveTurns,
      pushCallout,
      relics,
      resonance,
      score,
      secondWindOpen,
      stageConfig.isBoss,
      stageConfig.targetScore,
      stageMovesLeft,
      stageNumber,
      stageScore,
      stonesShattered,
      streak,
      tools,
      tray,
    ]
  );

  // Shop Handlers
  const handleBuyRelic = useCallback(
    (relic: RelicDef) => {
      if (coins < relic.cost || relics.length >= MAX_RELIC_SLOTS || relics.includes(relic.id)) return;
      setCoins((prev) => prev - relic.cost);
      setRelics((prev) => [...prev, relic.id]);
      setShopRelics((prev) => prev.filter((r) => r.id !== relic.id));
      sound.playTool();
    },
    [coins, relics]
  );

  const handleSellRelic = useCallback((relicId: RelicId) => {
    setRelics((prev) => prev.filter((id) => id !== relicId));
    setCoins((prev) => prev + 3);
    sound.playPickup();
  }, []);

  const handleBuyTool = useCallback(
    (tool: keyof ToolsInventory, cost: number) => {
      if (coins < cost) return;
      setCoins((prev) => prev - cost);
      setTools((prev) => ({ ...prev, [tool]: prev[tool] + 1 }));
      sound.playTool();
    },
    [coins]
  );

  const handleRerollShop = useCallback(() => {
    if (coins < 2) return;
    setCoins((prev) => prev - 2);
    setShopRelics(rollShopRelics(relics, nextRand, 3));
    sound.playTool();
  }, [coins, nextRand, relics]);

  const handleEnterNextStage = useCallback(() => {
    const nextNum = stageNumber + 1;
    const cfg = getStageConfig(nextNum);
    const nextBoard = createStageBoard(cfg, relics);
    const nextTray = generateTray(nextBoard, score, nextRand, trayCounterRef.current);
    trayCounterRef.current += 3;

    const bonusMoves = relics.includes('nimble_hands') ? 2 : 0;
    const bonusRotate = relics.includes('nimble_hands') ? 1 : 0;

    setStageNumber(nextNum);
    setStageScore(0);
    setStageMovesLeft(cfg.baseMoves + bonusMoves);
    setTools((prev) => ({ ...prev, rotate: prev.rotate + bonusRotate }));
    setBoard(nextBoard);
    setTray(nextTray);
    setUndoStack([]);
    setSelectedUid(null);
    setActiveTool('NONE');
    setHoverAnchor(null);
    setGameState('PLAYING');
    sound.playTool();
  }, [nextRand, relics, score, stageNumber]);

  const handleSecondWind = useCallback(() => {
    if (freeSecondWind) {
      setFreeSecondWind(false);
    } else if (coins >= 6) {
      setCoins((prev) => prev - 6);
    } else {
      return;
    }

    const nextTray = generateTray(board, score, nextRand, trayCounterRef.current);
    trayCounterRef.current += 3;

    setStageMovesLeft((prev) => prev + 3);
    setTray(nextTray);
    setSecondWindOpen(false);
    sound.playOverdrive();
    pushCallout(4, 4, 'SECOND WIND', '+3 Moves & Fresh Tray', 'emerald');
  }, [board, coins, freeSecondWind, nextRand, pushCallout, score]);

  const activeSlot = useMemo(() => {
    if (selectedUid) return tray.find((s) => s.uid === selectedUid && !s.used) ?? null;
    return null;
  }, [selectedUid, tray]);

  const preview = useMemo(() => {
    if (!activeSlot || !hoverAnchor || activeTool === 'HAMMER') return null;
    return previewPlacement(board, activeSlot.shape.matrix, hoverAnchor.row, hoverAnchor.col);
  }, [activeSlot, activeTool, board, hoverAnchor]);

  const placeableMap = useMemo(() => {
    const map: Record<string, boolean> = {};
    tray.forEach((slot) => {
      map[slot.uid] = slot.used ? false : canPlaceAnywhere(board, slot.shape.matrix);
    });
    return map;
  }, [board, tray]);

  const noValidStandardMoves = useMemo(() => {
    return (
      gameState === 'PLAYING' &&
      !secondWindOpen &&
      tray.length > 0 &&
      !hasAnyValidPlacement(board, tray)
    );
  }, [board, gameState, secondWindOpen, tray]);

  const handleUndo = useCallback(() => {
    if (undoStack.length === 0 || tools.undo <= 0) return;
    const snap = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    setBoard(snap.board);
    setTray(snap.tray);
    setScore(snap.score);
    setStageScore(snap.stageScore);
    setStageMovesLeft(snap.stageMovesLeft);
    setCoins(snap.coins);
    setStreak(snap.streak);
    setResonance(snap.resonance);
    setOverdriveTurns(snap.overdriveTurns);
    setLinesCleared(snap.linesCleared);
    setBoxesCleared(snap.boxesCleared);
    setMoves(snap.moves);
    setPrismsCollected(snap.prismsCollected);
    setStonesShattered(snap.stonesShattered);
    setTools({ ...snap.tools, undo: Math.max(0, tools.undo - 1) });
    setSelectedUid(null);
    setActiveTool('NONE');
    setHoverAnchor(null);
    sound.playTool();
  }, [tools.undo, undoStack]);

  const handleReroll = useCallback(() => {
    if (tools.reroll <= 0) return;
    const fresh = generateTray(board, score, nextRand, trayCounterRef.current);
    trayCounterRef.current += 3;
    const nextTray = tray.map((slot, idx) => (slot.used ? slot : fresh[idx]));
    const nextTools = { ...tools, reroll: tools.reroll - 1 };
    setTray(nextTray);
    setTools(nextTools);
    setSelectedUid(null);
    setActiveTool('NONE');
    sound.playTool();

    checkDeadEndOrStageFail(
      board,
      nextTray,
      nextTools,
      stageMovesLeft,
      score,
      stageScore,
      linesCleared,
      boxesCleared,
      maxStreakInRun,
      multiClears
    );
  }, [
    board,
    boxesCleared,
    checkDeadEndOrStageFail,
    linesCleared,
    maxStreakInRun,
    multiClears,
    nextRand,
    score,
    stageMovesLeft,
    stageScore,
    tools,
    tray,
  ]);

  const rotateSlotByUid = useCallback(
    (uid: string) => {
      if (tools.rotate <= 0) return;
      const nextTray = tray.map((slot) => {
        if (slot.uid !== uid || slot.used) return slot;
        return {
          ...slot,
          shape: {
            ...slot.shape,
            matrix: rotateMatrix(slot.shape.matrix),
          },
        };
      });
      const nextTools = { ...tools, rotate: tools.rotate - 1 };
      setTray(nextTray);
      setTools(nextTools);
      setActiveTool('NONE');
      sound.playTool();

      checkDeadEndOrStageFail(
        board,
        nextTray,
        nextTools,
        stageMovesLeft,
        score,
        stageScore,
        linesCleared,
        boxesCleared,
        maxStreakInRun,
        multiClears
      );
    },
    [
      board,
      boxesCleared,
      checkDeadEndOrStageFail,
      linesCleared,
      maxStreakInRun,
      multiClears,
      score,
      stageMovesLeft,
      stageScore,
      tools,
      tray,
    ]
  );

  const handleSelectTraySlot = useCallback(
    (uid: string) => {
      if (activeTool === 'ROTATE') {
        rotateSlotByUid(uid);
        return;
      }
      setSelectedUid((prev) => (prev === uid ? null : uid));
      sound.playPickup();
    },
    [activeTool, rotateSlotByUid]
  );

  const handleDragPreview = useCallback(
    (uid: string | null, anchor: { row: number; col: number } | null) => {
      setActiveTool('NONE');
      setSelectedUid(uid);
      setHoverAnchor(anchor);
    },
    []
  );

  const handleDragDrop = useCallback(
    (slot: TraySlot, anchor: { row: number; col: number } | null) => {
      if (anchor) {
        const placed = placePieceAt(slot, anchor.row, anchor.col);
        if (!placed) {
          setSelectedUid(null);
        }
      } else {
        setSelectedUid(null);
      }
      setHoverAnchor(null);
    },
    [placePieceAt]
  );

  const handleCellClick = useCallback(
    (r: number, c: number) => {
      if (gameState !== 'PLAYING' || secondWindOpen) return;

      if (activeTool === 'HAMMER') {
        const cell = board[r][c];
        if (!cell || tools.hammer <= 0) {
          sound.playInvalid();
          return;
        }
        const nextBoard = cloneBoard(board);
        nextBoard[r][c] = null;
        setClearingFX([{ key: `${r}-${c}`, color: cell.color, kind: cell.kind }]);
        const t = window.setTimeout(() => setClearingFX([]), 260);
        fxTimeoutsRef.current.push(t);

        const nextTools = { ...tools, hammer: tools.hammer - 1 };
        setBoard(nextBoard);
        setTools(nextTools);
        setActiveTool('NONE');
        sound.playBlast();
        pushCallout(r, c, 'SHATTERED', undefined, 'coral');

        checkDeadEndOrStageFail(
          nextBoard,
          tray,
          nextTools,
          stageMovesLeft,
          score,
          stageScore,
          linesCleared,
          boxesCleared,
          maxStreakInRun,
          multiClears
        );
        return;
      }

      if (!activeSlot) return;
      const rows = activeSlot.shape.matrix.length;
      const cols = activeSlot.shape.matrix[0].length;
      const startRow = Math.max(0, Math.min(BOARD_SIZE - rows, r - Math.floor(rows / 2)));
      const startCol = Math.max(0, Math.min(BOARD_SIZE - cols, c - Math.floor(cols / 2)));
      placePieceAt(activeSlot, startRow, startCol);
    },
    [
      activeSlot,
      activeTool,
      board,
      boxesCleared,
      checkDeadEndOrStageFail,
      gameState,
      linesCleared,
      maxStreakInRun,
      multiClears,
      placePieceAt,
      pushCallout,
      score,
      secondWindOpen,
      stageMovesLeft,
      stageScore,
      tools,
      tray,
    ]
  );

  useEffect(() => {
    if (gameState !== 'PLAYING' || secondWindOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === '1' || e.key === '2' || e.key === '3') {
        const idx = Number(e.key) - 1;
        const slot = tray[idx];
        if (slot && !slot.used) {
          setActiveTool('NONE');
          setSelectedUid(slot.uid);
          sound.playPickup();
        }
      } else if (e.key === 'r' || e.key === 'R') {
        if (selectedUid && tools.rotate > 0) {
          rotateSlotByUid(selectedUid);
        } else if (tools.rotate > 0) {
          setActiveTool((prev) => (prev === 'ROTATE' ? 'NONE' : 'ROTATE'));
        }
      } else if (e.key === 'z' || e.key === 'Z') {
        handleUndo();
      } else if (e.key === 'Escape') {
        if (activeTool !== 'NONE' || selectedUid) {
          setActiveTool('NONE');
          setSelectedUid(null);
          setHoverAnchor(null);
        } else {
          setGameState('PAUSED');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTool, gameState, handleUndo, rotateSlotByUid, secondWindOpen, selectedUid, tools.rotate, tray]);

  const handleToggleMute = useCallback(() => {
    setStats((prev) => {
      const nextMuted = !prev.soundMuted;
      sound.setMuted(nextMuted);
      return { ...prev, soundMuted: nextMuted };
    });
  }, []);

  if (gameState === 'TITLE_MENU') {
    return (
      <>
        <TitleScreen
          stats={stats}
          savedRun={savedRun}
          selectedMode={selectedMode}
          ricochetSubMode={ricochetSubMode}
          onSelectMode={setSelectedMode}
          onSelectRicochetSubMode={setRicochetSubMode}
          onStartGame={startNewGame}
          onStartRicochet={handleStartRicochet}
          onOpenShapePacks={() => setShapePackModalOpen(true)}
          onStartDailyShape={handleStartDailyShape}
          onStartDailyMirror={handleStartDailyMirror}
          onResumeRun={handleResumeSavedRun}
          onOpenMilestones={() => setMilestonesOpen(true)}
          onToggleMute={handleToggleMute}
        />
        <MilestonesModal
          open={milestonesOpen}
          stats={stats}
          onClose={() => setMilestonesOpen(false)}
        />
        <ShapePackModal
          open={shapePackModalOpen}
          stats={stats}
          activeLevelId={activeShapeLevel.id}
          selectedPackId={selectedPackTab}
          onSelectPackTab={setSelectedPackTab}
          onUnlockPackWithCoins={handleUnlockShapePack}
          onSelectLevel={handleStartShapeLevel}
          onClose={() => setShapePackModalOpen(false)}
        />
      </>
    );
  }

  if (activeMode === 'RICOCHET') {
    return (
      <VaultRicochetView
        initialSubMode={ricochetSubMode}
        stats={stats}
        onToggleMute={handleToggleMute}
        onReturnMenu={() => setGameState('TITLE_MENU')}
        onRecordProgress={handleRecordRicochetProgress}
      />
    );
  }

  if (activeMode === 'MIRROR') {
    return (
      <MirrorVaultView
        level={activeMirrorLevel}
        isDailyChallenge={isDailyMirror}
        stats={stats}
        hasNextLevel={
          !isDailyMirror &&
          activeMirrorIndex >= 0 &&
          activeMirrorIndex < MIRROR_VAULT_LEVELS.length - 1
        }
        onToggleMute={handleToggleMute}
        onReturnMenu={() => setGameState('TITLE_MENU')}
        onUseHint={handleUseShapeHint}
        onLevelComplete={handleMirrorLevelComplete}
        onNextLevel={handleNextMirrorLevel}
        onSelectLevel={handleSelectMirrorLevel}
        onStartDaily={handleStartDailyMirror}
      />
    );
  }

  if (activeMode === 'SHAPECRAFT') {
    return (
      <>
        <ShapeCraftView
          level={activeShapeLevel}
          isDailyChallenge={isDailyShape}
          stats={stats}
          hasNextLevel={
            !isDailyShape &&
            activeShapeIndex >= 0 &&
            activeShapeIndex < SHAPE_LEVELS.length - 1
          }
          onToggleMute={handleToggleMute}
          onReturnMenu={() => setGameState('TITLE_MENU')}
          onOpenPacks={() => setShapePackModalOpen(true)}
          onUseHint={handleUseShapeHint}
          onLevelComplete={handleShapeLevelComplete}
          onNextLevel={handleNextShapeLevel}
        />
        <ShapePackModal
          open={shapePackModalOpen}
          stats={stats}
          activeLevelId={activeShapeLevel.id}
          selectedPackId={selectedPackTab}
          onSelectPackTab={setSelectedPackTab}
          onUnlockPackWithCoins={handleUnlockShapePack}
          onSelectLevel={handleStartShapeLevel}
          onClose={() => setShapePackModalOpen(false)}
        />
      </>
    );
  }

  const stonesLeft = activeMode === 'DAILY' ? countStonesRemaining(board) : 0;

  return (
    <div className="min-h-[100dvh] bg-[#10151D] text-[#F4F2ED] flex flex-col">
      <HeaderHUD
        mode={activeMode}
        score={score}
        bestScore={stats.bestScores[activeMode] ?? 0}
        streak={streak}
        resonance={resonance}
        overdriveTurns={overdriveTurns}
        rushSeconds={rushSeconds}
        stonesLeft={stonesLeft}
        dailyTargetScore={dailyTargetScore}
        stageConfig={stageConfig}
        stageScore={stageScore}
        stageMovesLeft={stageMovesLeft}
        coins={coins}
        muted={stats.soundMuted}
        onToggleMute={handleToggleMute}
        onPause={() => {
          setRulesOpen(false);
          setGameState('PAUSED');
        }}
        onOpenRules={() => setRulesOpen(true)}
        onReturnMenu={() => setGameState('TITLE_MENU')}
      />

      <main className="flex-1 w-full max-w-[1120px] mx-auto px-3 sm:px-6 py-2.5 sm:py-5 flex flex-col lg:grid lg:grid-cols-12 items-center justify-center gap-2.5 sm:gap-4 lg:gap-8">
        {/* Board Column */}
        <div className="lg:col-span-6 w-full flex flex-col items-center gap-2">
          {activeMode === 'ROGUELIKE' && stageConfig.isBoss && (
            <div className="w-full max-w-[468px] px-3 py-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 text-xs text-rose-200 text-center">
              <strong>Boss: {stageConfig.bossName}</strong> — {stageConfig.bossRule}
            </div>
          )}

          <GameBoard
            boardRef={boardRef}
            board={board}
            activePiece={activeSlot?.shape ?? null}
            hoverAnchor={hoverAnchor}
            preview={preview}
            activeTool={activeTool}
            overdriveTurns={overdriveTurns}
            boardShaking={boardShaking}
            clearingFX={clearingFX}
            floatingCallouts={floatingCallouts}
            onHoverAnchorChange={setHoverAnchor}
            onCellClick={handleCellClick}
          />
        </div>

        {/* Tray, Relics & Controls Column */}
        <div className="lg:col-span-6 w-full max-w-[468px] mx-auto flex flex-col items-center gap-2.5 sm:gap-3.5">
          {activeMode === 'ROGUELIKE' && <RelicBar relics={relics} />}

          {activeTool !== 'NONE' && (
            <div className="text-xs font-medium text-amber-200 flex items-center gap-3">
              <span>
                {activeTool === 'ROTATE'
                  ? 'Tap any tray piece below to rotate it 90°.'
                  : 'Tap any tile on the board to shatter it.'}
              </span>
              <button
                type="button"
                onClick={() => setActiveTool('NONE')}
                className="min-h-[36px] px-2 underline text-slate-300 hover:text-white"
              >
                Cancel
              </button>
            </div>
          )}

          {noValidStandardMoves && (
            <div className="w-full px-3 py-2 rounded-lg border border-amber-400/50 bg-amber-500/10 flex items-center justify-between gap-3 text-xs">
              <span className="text-amber-200">
                No pieces fit right now. Use Rotate, Break, or Swap to rescue the board.
              </span>
              <button
                type="button"
                onClick={() =>
                  triggerGameOver(score, linesCleared, boxesCleared, maxStreakInRun, multiClears, stageNumber)
                }
                className="min-h-[38px] px-3 py-1.5 rounded bg-[#1D2536] hover:bg-[#273248] text-slate-200 font-medium whitespace-nowrap shrink-0"
              >
                End Run
              </button>
            </div>
          )}

          <PieceTray
            boardRef={boardRef}
            tray={tray}
            selectedUid={selectedUid}
            placeableMap={placeableMap}
            activeTool={activeTool}
            onSelectSlot={handleSelectTraySlot}
            onDragPreview={handleDragPreview}
            onDragDrop={handleDragDrop}
          />

          <ToolBar
            tools={tools}
            activeTool={activeTool}
            canUndo={undoStack.length > 0}
            onUndo={handleUndo}
            onToggleRotate={() => {
              setSelectedUid(null);
              setActiveTool((prev) => (prev === 'ROTATE' ? 'NONE' : 'ROTATE'));
            }}
            onToggleHammer={() => {
              setSelectedUid(null);
              setHoverAnchor(null);
              setActiveTool((prev) => (prev === 'HAMMER' ? 'NONE' : 'HAMMER'));
            }}
            onReroll={handleReroll}
          />

          <p className="hidden lg:block text-[11px] text-slate-500 text-center">
            Drag & drop or click to place · 1–3 select · R rotate · Z undo · Esc pause
          </p>
        </div>
      </main>

      {/* Pause & How-to-Play Modal */}
      <RulesModal
        open={gameState === 'PAUSED' || rulesOpen}
        isPaused={gameState === 'PAUSED'}
        onClose={() => {
          setRulesOpen(false);
          if (gameState === 'PAUSED') setGameState('PLAYING');
        }}
        onRestart={() => startNewGame(activeMode)}
        onMainMenu={() => {
          setRulesOpen(false);
          setGameState('TITLE_MENU');
        }}
      />

      {/* Roguelike Relic Workshop (Between Stages) */}
      <RelicShopModal
        open={gameState === 'ROUND_SUMMARY' && activeMode === 'ROGUELIKE'}
        clearedStage={stageConfig}
        nextStage={nextStageConfig}
        coins={coins}
        basePayout={lastPayout.base}
        unusedMoveBonus={lastPayout.unused}
        ownedRelics={relics}
        shopRelics={shopRelics}
        tools={tools}
        onBuyRelic={handleBuyRelic}
        onSellRelic={handleSellRelic}
        onBuyTool={handleBuyTool}
        onRerollShop={handleRerollShop}
        onNextStage={handleEnterNextStage}
      />

      {/* Second Wind Rescue Modal */}
      <SecondWindModal
        open={secondWindOpen}
        stageNumber={stageNumber}
        stageScore={stageScore}
        stageTarget={stageConfig.targetScore}
        freeSecondWindAvailable={freeSecondWind}
        coins={coins}
        onTakeSecondWind={handleSecondWind}
        onDecline={() =>
          triggerGameOver(score, linesCleared, boxesCleared, maxStreakInRun, multiClears, stageNumber)
        }
      />

      {/* End Game / Daily Victory Summary Modal */}
      <EndGameModal
        open={
          gameState === 'GAME_OVER' ||
          (gameState === 'ROUND_SUMMARY' && activeMode === 'DAILY')
        }
        isVictorySummary={gameState === 'ROUND_SUMMARY' && activeMode === 'DAILY'}
        mode={activeMode}
        stageReached={stageNumber}
        score={score}
        bestScore={stats.bestScores[activeMode] ?? 0}
        isNewBest={isNewBest}
        linesCleared={linesCleared}
        boxesCleared={boxesCleared}
        maxStreak={maxStreakInRun}
        multiClears={multiClears}
        newlyUnlocked={newlyUnlocked}
        onPlayAgain={() => startNewGame(activeMode)}
        onContinueOvertime={() => setGameState('PLAYING')}
        onMainMenu={() => setGameState('TITLE_MENU')}
      />
    </div>
  );
}
