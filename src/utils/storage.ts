import { MilestoneDef, PlayerStats, SavedEndlessRun } from '../types/game';

const STATS_KEY = 'lattice_puzzle_stats_v1';
const SAVED_RUN_KEY = 'lattice_puzzle_endless_run_v1';

export const MILESTONES: MilestoneDef[] = [
  { id: 'first_clear', title: 'First Resonance', description: 'Clear your first row, column, or 3×3 box.', target: 1, category: '9×9 Strategy' },
  { id: 'double_clear', title: 'Twin Alignment', description: 'Clear 2 or more groups in a single move.', target: 2, category: '9×9 Strategy' },
  { id: 'triple_clear', title: 'Triple Architect', description: 'Trigger a 3+ simultaneous line/box clear.', target: 3, category: '9×9 Strategy' },
  { id: 'streak_4', title: 'Momentum Flow', description: 'Reach a ×4 consecutive clear streak.', target: 4, category: '9×9 Strategy' },
  { id: 'boss_1', title: 'Boss Breaker', description: 'Clear Stage 3 (first Boss Stage) in Stage Run.', target: 3, category: '9×9 Strategy' },
  { id: 'stage_6', title: 'Sector Architect', description: 'Reach Stage 6 in Stage Run.', target: 6, category: '9×9 Strategy' },
  { id: 'score_4500', title: 'Grandmaster Rank', description: 'Score 4,500+ points in a single run.', target: 4500, category: '9×9 Strategy' },
  { id: 'daily_win', title: 'Daily Conqueror', description: 'Complete any Daily Challenge objective.', target: 1, category: 'Daily Trio' },
  { id: 'shape_10', title: 'Shape Artisan', description: 'Solve 10 campaign levels in Shape Craft.', target: 10, category: 'Shape Craft' },
  { id: 'shape_stars_45', title: 'Polyomino Master', description: 'Earn 45+ total Stars in Shape Craft.', target: 45, category: 'Shape Craft' },
  { id: 'mirror_5', title: 'Beam Calibrator', description: 'Illuminate 5 chambers in Mirror Vault.', target: 5, category: 'Mirror Vault' },
  { id: 'mirror_all', title: 'Grand Prism Master', description: 'Solve all 15 chambers in Mirror Vault.', target: 15, category: 'Mirror Vault' },
  { id: 'ricochet_win', title: 'Vault Conqueror', description: 'Win a full 10-Sector Vault Ricochet Expedition.', target: 1, category: 'Vault Ricochet' },
  { id: 'daily_trio', title: 'Studio Daily Trio', description: 'Beat Daily Shape, Daily Mirror, and Daily Ricochet on the same day.', target: 3, category: 'Daily Trio' },
];

const DEFAULT_STATS: PlayerStats = {
  bestScores: { SHAPECRAFT: 0, ROGUELIKE: 0, ENDLESS: 0, DAILY: 0, RUSH: 0, RICOCHET: 0, MIRROR: 0 },
  bestStageReached: 1,
  bestStreak: 0,
  totalLinesCleared: 0,
  totalBoxesCleared: 0,
  totalGamesPlayed: 0,
  totalMultiClears: 0,
  unlockedMilestones: [],
  dailyRecords: {},
  soundMuted: false,
  shapeCoins: 60,
  shapeHints: 3,
  shapeStreak: 0,
  unlockedShapePacks: ['squares_rects'],
  shapeRecords: {},
  ricochet: {
    bestShot: 0,
    expeditionBest: 0,
    expeditionWins: 0,
    dailyBest: 0,
    dailyStreak: 0,
    endlessBest: 0,
    endlessBestSector: 1,
  },
  mirror: {
    levelsSolved: 0,
    dailyStreak: 0,
    records: {},
  },
};

export function loadPlayerStats(): PlayerStats {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) {
      return {
        ...DEFAULT_STATS,
        bestScores: { ...DEFAULT_STATS.bestScores },
        ricochet: { ...DEFAULT_STATS.ricochet },
        mirror: { ...DEFAULT_STATS.mirror, records: {} },
      };
    }
    const parsed = JSON.parse(raw) as Partial<PlayerStats>;
    return {
      ...DEFAULT_STATS,
      ...parsed,
      bestScores: { ...DEFAULT_STATS.bestScores, ...(parsed.bestScores ?? {}) },
      unlockedMilestones: Array.isArray(parsed.unlockedMilestones) ? parsed.unlockedMilestones : [],
      dailyRecords: parsed.dailyRecords ?? {},
      unlockedShapePacks:
        Array.isArray(parsed.unlockedShapePacks) && parsed.unlockedShapePacks.length > 0
          ? parsed.unlockedShapePacks
          : ['squares_rects'],
      shapeRecords: parsed.shapeRecords ?? {},
      ricochet: { ...DEFAULT_STATS.ricochet, ...(parsed.ricochet ?? {}) },
      mirror: {
        ...DEFAULT_STATS.mirror,
        ...(parsed.mirror ?? {}),
        records: parsed.mirror?.records ?? {},
      },
    };
  } catch {
    return {
      ...DEFAULT_STATS,
      bestScores: { ...DEFAULT_STATS.bestScores },
      ricochet: { ...DEFAULT_STATS.ricochet },
      mirror: { ...DEFAULT_STATS.mirror, records: {} },
    };
  }
}

export function savePlayerStats(stats: PlayerStats): void {
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSavedEndlessRun(): SavedEndlessRun | null {
  try {
    const raw = localStorage.getItem(SAVED_RUN_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedEndlessRun;
    if (!parsed || !Array.isArray(parsed.board) || !Array.isArray(parsed.tray)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveEndlessRun(run: SavedEndlessRun | null): void {
  try {
    if (!run) {
      localStorage.removeItem(SAVED_RUN_KEY);
    } else {
      localStorage.setItem(SAVED_RUN_KEY, JSON.stringify(run));
    }
  } catch {
    // Ignore storage quota errors
  }
}
