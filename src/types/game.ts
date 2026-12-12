export type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'ROUND_SUMMARY' | 'GAME_OVER';

export type GameMode =
  | 'SHAPECRAFT'
  | 'ROGUELIKE'
  | 'ENDLESS'
  | 'DAILY'
  | 'RUSH'
  | 'RICOCHET'
  | 'MIRROR';

export type MirrorDir = 'N' | 'E' | 'S' | 'W';
export type MirrorSlash = '/' | '\\';

export interface MirrorLevelRecord {
  stars: number;
  bestMoves: number;
  solved: boolean;
}

export interface MirrorStats {
  levelsSolved: number;
  dailyStreak: number;
  lastDailyDate?: string;
  records: Record<string, MirrorLevelRecord>;
}

export type RicochetSubMode = 'EXPEDITION' | 'DAILY' | 'ENDLESS';

export type RicochetRelicId =
  | 'brass_magnet'
  | 'twin_orb'
  | 'long_sight'
  | 'fever_spark'
  | 'heavy_brass'
  | 'extra_ball'
  | 'wall_bounce'
  | 'emerald_core';

export interface RicochetRelicDef {
  id: RicochetRelicId;
  name: string;
  shortRule: string;
  description: string;
  accent: 'amber' | 'emerald' | 'cobalt' | 'coral';
}

export interface RicochetStats {
  bestShot: number;
  expeditionBest: number;
  expeditionWins: number;
  dailyBest: number;
  dailyStreak: number;
  lastDailyDate?: string;
  endlessBest: number;
  endlessBestSector: number;
}

export type TileColor = 'amber' | 'emerald' | 'coral' | 'cobalt' | 'ivory';

export type CellKind = 'normal' | 'prism' | 'blast' | 'stone_2' | 'stone_1';

export interface CellData {
  color: TileColor;
  kind: CellKind;
  placedAt?: number;
}

export type BoardGrid = (CellData | null)[][];

export type PieceMatrix = (0 | 1)[][];

export interface PieceShape {
  id: string;
  name: string;
  matrix: PieceMatrix;
  color: TileColor;
  tier: 1 | 2 | 3;
}

export interface TraySlot {
  uid: string;
  shape: PieceShape;
  used: boolean;
}

export type ActiveTool = 'NONE' | 'ROTATE' | 'HAMMER';

export interface ToolsInventory {
  undo: number;
  rotate: number;
  hammer: number;
  reroll: number;
}

export type ShapePackId = 'squares_rects' | 'silhouettes' | 'master_rotate';

export interface ShapePieceSolution {
  id: number;
  color: TileColor;
  solutionRow: number;
  solutionCol: number;
  solutionMatrix: PieceMatrix;
  initialMatrix: PieceMatrix;
}

export interface ShapeLevelDef {
  id: string;
  packId: ShapePackId;
  levelNumber: number;
  title: string;
  shapeTag: string;
  rows: number;
  cols: number;
  allowRotate: boolean;
  targetMask: boolean[][];
  pieces: ShapePieceSolution[];
  parMoves: number;
}

export interface ShapePackDef {
  id: ShapePackId;
  title: string;
  subtitle: string;
  unlockStars: number;
  unlockCoins: number;
  allowRotate: boolean;
}

export interface ShapeLevelRecord {
  stars: number;
  bestMoves: number;
  solved: boolean;
}

export type RelicId =
  | 'cornerstone'
  | 'twin_resonance'
  | 'amber_catalyst'
  | 'emerald_flow'
  | 'box_architect'
  | 'line_striker'
  | 'overdrive_battery'
  | 'blast_engineer'
  | 'momentum_engine'
  | 'nimble_hands'
  | 'minimalist_edge'
  | 'titan_anchor';

export interface RelicDef {
  id: RelicId;
  name: string;
  shortRule: string;
  description: string;
  cost: number;
  tag: 'Scoring' | 'Combo' | 'Catalyst' | 'Tempo';
  accent: 'amber' | 'emerald' | 'coral' | 'cobalt';
}

export interface StageConfig {
  stage: number;
  targetScore: number;
  baseMoves: number;
  isBoss: boolean;
  bossName?: string;
  bossRule?: string;
  bossKind?: 'obsidian_locks' | 'corner_freeze' | 'twin_core';
}

export interface FloatingCallout {
  id: string;
  row: number;
  col: number;
  title: string;
  subtitle?: string;
  accent: 'amber' | 'emerald' | 'coral' | 'ivory';
}

export interface ClearingCellFX {
  key: string;
  color: TileColor;
  kind: CellKind;
}

export interface UndoSnapshot {
  board: BoardGrid;
  tray: TraySlot[];
  score: number;
  stageScore: number;
  stageMovesLeft: number;
  coins: number;
  streak: number;
  resonance: number;
  overdriveTurns: number;
  linesCleared: number;
  boxesCleared: number;
  moves: number;
  prismsCollected: number;
  stonesShattered: number;
  tools: ToolsInventory;
  dailyGoalsDone: number;
}

export interface MilestoneDef {
  id: string;
  title: string;
  description: string;
  target: number;
  category?: '9×9 Strategy' | 'Shape Craft' | 'Mirror Vault' | 'Vault Ricochet' | 'Daily Trio';
}

export interface DailyProgressRecord {
  score: number;
  won: boolean;
  moves: number;
}

export interface PlayerStats {
  bestScores: Record<GameMode, number>;
  bestStageReached: number;
  bestStreak: number;
  totalLinesCleared: number;
  totalBoxesCleared: number;
  totalGamesPlayed: number;
  totalMultiClears: number;
  unlockedMilestones: string[];
  dailyRecords: Record<string, DailyProgressRecord>;
  soundMuted: boolean;
  shapeCoins: number;
  shapeHints: number;
  shapeStreak: number;
  lastDailyShapeDate?: string;
  unlockedShapePacks: ShapePackId[];
  shapeRecords: Record<string, ShapeLevelRecord>;
  ricochet: RicochetStats;
  mirror: MirrorStats;
}

export interface SavedEndlessRun {
  board: BoardGrid;
  tray: TraySlot[];
  score: number;
  streak: number;
  maxStreakInRun: number;
  resonance: number;
  overdriveTurns: number;
  linesCleared: number;
  boxesCleared: number;
  multiClears: number;
  prismsCollected: number;
  stonesShattered: number;
  moves: number;
  tools: ToolsInventory;
  rngState: number;
  savedAt: number;
}
