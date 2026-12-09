import { BoardGrid, CellData, CellKind, GameMode, PieceMatrix, RelicId, TileColor } from '../types/game';
import { BOARD_SIZE, canPlacePiece, countMatrixCells, hashDateString, mulberry32 } from './pieces';

export function createEmptyBoard(): BoardGrid {
  return Array.from({ length: BOARD_SIZE }, () => Array<CellData | null>(BOARD_SIZE).fill(null));
}

export function cloneBoard(board: BoardGrid): BoardGrid {
  return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

export function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createInitialBoard(mode: GameMode, seedStr?: string): {
  board: BoardGrid;
  dailyTargetStones: number;
  dailyTargetScore: number;
} {
  const board = createEmptyBoard();

  if (mode === 'DAILY') {
    const rand = mulberry32(hashDateString(seedStr ?? getTodayKey()));
    const candidateCoords: [number, number][] = [];
    for (let r = 1; r <= 7; r++) {
      for (let c = 1; c <= 7; c++) {
        candidateCoords.push([r, c]);
      }
    }
    for (let i = candidateCoords.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [candidateCoords[i], candidateCoords[j]] = [candidateCoords[j], candidateCoords[i]];
    }

    const stones = candidateCoords.slice(0, 5);
    stones.forEach(([r, c]) => {
      board[r][c] = { color: 'ivory', kind: 'stone_2' };
    });

    const prisms = candidateCoords.slice(5, 7);
    prisms.forEach(([r, c]) => {
      board[r][c] = { color: 'amber', kind: 'prism' };
    });

    const blast = candidateCoords[7];
    board[blast[0]][blast[1]] = { color: 'coral', kind: 'blast' };

    return {
      board,
      dailyTargetStones: stones.length,
      dailyTargetScore: 1800,
    };
  }

  if (mode === 'ENDLESS') {
    board[4][4] = { color: 'amber', kind: 'prism' };
  }

  return {
    board,
    dailyTargetStones: 0,
    dailyTargetScore: 0,
  };
}

export interface ClearPreview {
  valid: boolean;
  clearRows: number[];
  clearCols: number[];
  clearBoxes: number[];
  clearingKeys: Set<string>;
}

export function previewPlacement(
  board: BoardGrid,
  matrix: PieceMatrix,
  startRow: number,
  startCol: number
): ClearPreview {
  const valid = canPlacePiece(board, matrix, startRow, startCol);
  if (!valid) {
    return { valid: false, clearRows: [], clearCols: [], clearBoxes: [], clearingKeys: new Set() };
  }

  const simulated = board.map((row, r) =>
    row.map((cell, c) => {
      const mr = r - startRow;
      const mc = c - startCol;
      if (mr >= 0 && mr < matrix.length && mc >= 0 && mc < matrix[0].length && matrix[mr][mc] === 1) {
        return true;
      }
      return cell !== null;
    })
  );

  const clearRows: number[] = [];
  const clearCols: number[] = [];
  const clearBoxes: number[] = [];

  for (let r = 0; r < BOARD_SIZE; r++) {
    if (simulated[r].every(Boolean)) clearRows.push(r);
  }
  for (let c = 0; c < BOARD_SIZE; c++) {
    let full = true;
    for (let r = 0; r < BOARD_SIZE; r++) {
      if (!simulated[r][c]) {
        full = false;
        break;
      }
    }
    if (full) clearCols.push(c);
  }
  for (let br = 0; br < 3; br++) {
    for (let bc = 0; bc < 3; bc++) {
      let full = true;
      for (let dr = 0; dr < 3; dr++) {
        for (let dc = 0; dc < 3; dc++) {
          if (!simulated[br * 3 + dr][bc * 3 + dc]) {
            full = false;
            break;
          }
        }
        if (!full) break;
      }
      if (full) clearBoxes.push(br * 3 + bc);
    }
  }

  const clearingKeys = new Set<string>();
  clearRows.forEach((r) => {
    for (let c = 0; c < BOARD_SIZE; c++) clearingKeys.add(`${r}-${c}`);
  });
  clearCols.forEach((c) => {
    for (let r = 0; r < BOARD_SIZE; r++) clearingKeys.add(`${r}-${c}`);
  });
  clearBoxes.forEach((b) => {
    const br = Math.floor(b / 3) * 3;
    const bc = (b % 3) * 3;
    for (let dr = 0; dr < 3; dr++) {
      for (let dc = 0; dc < 3; dc++) {
        clearingKeys.add(`${br + dr}-${bc + dc}`);
      }
    }
  });

  if (clearingKeys.size > 0) {
    const queue = Array.from(clearingKeys);
    const visitedBlasts = new Set<string>();
    while (queue.length > 0) {
      const key = queue.pop()!;
      const [rStr, cStr] = key.split('-');
      const r = Number(rStr);
      const c = Number(cStr);
      const cell = board[r][c];
      if (cell && cell.kind === 'blast' && !visitedBlasts.has(key)) {
        visitedBlasts.add(key);
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nr = r + dr;
            const nc = c + dc;
            if (nr >= 0 && nr < BOARD_SIZE && nc >= 0 && nc < BOARD_SIZE) {
              const nKey = `${nr}-${nc}`;
              if (!clearingKeys.has(nKey)) {
                clearingKeys.add(nKey);
                queue.push(nKey);
              }
            }
          }
        }
      }
    }
  }

  return { valid: true, clearRows, clearCols, clearBoxes, clearingKeys };
}

export interface PlacementResult {
  nextBoard: BoardGrid;
  pointsEarned: number;
  coinsEarned: number;
  clearRows: number[];
  clearCols: number[];
  clearBoxes: number[];
  clearedCells: { key: string; color: TileColor; kind: CellKind }[];
  prismsCollected: number;
  stonesShattered: number;
  blastTriggered: boolean;
  nextStreak: number;
  resonanceDelta: number;
  toolRewarded: 'rotate' | 'hammer' | 'undo' | 'reroll' | null;
  relicNotes: string[];
}

export function resolvePlacement(params: {
  board: BoardGrid;
  matrix: PieceMatrix;
  color: TileColor;
  startRow: number;
  startCol: number;
  streak: number;
  overdriveTurns: number;
  moves: number;
  rand: () => number;
  relics?: RelicId[];
}): PlacementResult {
  const {
    board,
    matrix,
    color,
    startRow,
    startCol,
    streak,
    overdriveTurns,
    moves,
    rand,
    relics = [],
  } = params;

  const hasRelic = (id: RelicId) => relics.includes(id);
  const nextBoard = cloneBoard(board);
  const now = Date.now();
  let touchesCorner = false;

  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[0].length; c++) {
      if (matrix[r][c] === 1) {
        const br = startRow + r;
        const bc = startCol + c;
        if ((br === 0 || br === 8) && (bc === 0 || bc === 8)) {
          touchesCorner = true;
        }
        nextBoard[br][bc] = {
          color,
          kind: 'normal',
          placedAt: now,
        };
      }
    }
  }

  const preview = previewPlacement(board, matrix, startRow, startCol);
  const { clearRows, clearCols, clearBoxes, clearingKeys } = preview;
  const totalGroups = clearRows.length + clearCols.length + clearBoxes.length;

  const placedCellsCount = countMatrixCells(matrix);
  let pointsEarned = placedCellsCount * 10;
  let coinsEarned = 0;
  let prismsCollected = 0;
  let stonesShattered = 0;
  let blastTriggered = false;
  let clearedAmberCount = 0;
  let clearedEmeraldCount = 0;
  const relicNotes: string[] = [];
  const clearedCells: { key: string; color: TileColor; kind: CellKind }[] = [];

  if (hasRelic('cornerstone') && touchesCorner) {
    pointsEarned += 80;
    relicNotes.push('Cornerstone +80');
  }
  if (hasRelic('minimalist_edge') && placedCellsCount <= 3) {
    pointsEarned += 90;
    relicNotes.push('Precision +90');
  }
  if (hasRelic('titan_anchor') && placedCellsCount >= 5) {
    pointsEarned += 170;
    relicNotes.push('Titan +170');
  }

  if (totalGroups > 0) {
    clearingKeys.forEach((key) => {
      const [r, c] = key.split('-').map(Number);
      const cell = nextBoard[r][c];
      if (!cell) return;

      if (cell.kind === 'blast') {
        blastTriggered = true;
      }

      if (cell.kind === 'stone_2') {
        nextBoard[r][c] = { color: cell.color, kind: 'stone_1' };
        pointsEarned += 40;
        return;
      }

      if (cell.kind === 'stone_1') stonesShattered++;
      if (cell.kind === 'prism') {
        prismsCollected++;
        coinsEarned += 1;
      }
      if (cell.color === 'amber') clearedAmberCount++;
      if (cell.color === 'emerald') clearedEmeraldCount++;

      clearedCells.push({ key, color: cell.color, kind: cell.kind });
      nextBoard[r][c] = null;
    });
  }

  const nextStreak = totalGroups > 0 ? streak + 1 : overdriveTurns > 0 ? streak : 0;

  let toolRewarded: PlacementResult['toolRewarded'] = null;
  let resonanceDelta = 0;

  if (totalGroups > 0) {
    const baseGroupPts =
      totalGroups === 1
        ? 100
        : totalGroups === 2
          ? 260
          : totalGroups === 3
            ? 520
            : 850 + (totalGroups - 4) * 350;

    const streakStep = hasRelic('momentum_engine') ? 0.5 : 0.25;
    const streakMult = 1 + Math.min(Math.max(nextStreak - 1, 0), 6) * streakStep;
    const overdriveMult = overdriveTurns > 0 ? (hasRelic('overdrive_battery') ? 2.5 : 2) : 1;
    const catalystPts = prismsCollected * 150 + stonesShattered * 120 + (blastTriggered ? 140 : 0);

    let relicBonusPts = 0;
    const lineCount = clearRows.length + clearCols.length;

    if (hasRelic('line_striker') && lineCount > 0) {
      relicBonusPts += 110 * lineCount;
      relicNotes.push(`Line Striker +${110 * lineCount}`);
    }
    if (hasRelic('box_architect') && clearBoxes.length > 0) {
      relicBonusPts += 150 * clearBoxes.length;
      relicNotes.push(`Box Architect +${150 * clearBoxes.length}`);
    }
    if (hasRelic('twin_resonance') && totalGroups >= 2) {
      relicBonusPts += 220;
      coinsEarned += 1;
      relicNotes.push('Twin Resonance +220 · +1c');
    }
    if (hasRelic('amber_catalyst') && clearedAmberCount > 0) {
      relicBonusPts += 25 * clearedAmberCount;
    }
    if (hasRelic('blast_engineer') && blastTriggered) {
      relicBonusPts += 320;
      relicNotes.push('Blast Engineer +320');
    }

    pointsEarned += Math.round(baseGroupPts * streakMult * overdriveMult) + catalystPts + relicBonusPts;
    resonanceDelta = 24 * totalGroups + prismsCollected * 30;
    if (hasRelic('emerald_flow')) {
      resonanceDelta = Math.round(resonanceDelta * 1.2) + clearedEmeraldCount * 4;
    }

    if (totalGroups >= 3) {
      toolRewarded = rand() < 0.55 ? 'hammer' : 'rotate';
    }
  }

  if (moves > 0 && moves % 8 === 0) {
    const empties: [number, number][] = [];
    let existingCatalysts = 0;
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        const cell = nextBoard[r][c];
        if (!cell) empties.push([r, c]);
        else if (cell.kind === 'prism' || cell.kind === 'blast') existingCatalysts++;
      }
    }
    if (empties.length >= 26 && existingCatalysts < 2) {
      const [er, ec] = empties[Math.floor(rand() * empties.length)];
      const spawnBlast = rand() < 0.35;
      nextBoard[er][ec] = {
        color: spawnBlast ? 'coral' : 'amber',
        kind: spawnBlast ? 'blast' : 'prism',
        placedAt: now,
      };
    }
  }

  return {
    nextBoard,
    pointsEarned,
    coinsEarned,
    clearRows,
    clearCols,
    clearBoxes,
    clearedCells,
    prismsCollected,
    stonesShattered,
    blastTriggered,
    nextStreak,
    resonanceDelta,
    toolRewarded,
    relicNotes,
  };
}

export function getPlayerRank(score: number): string {
  if (score >= 8000) return 'Luminary';
  if (score >= 4500) return 'Grandmaster';
  if (score >= 2200) return 'Architect';
  if (score >= 900) return 'Tactician';
  return 'Initiate';
}

export function countStonesRemaining(board: BoardGrid): number {
  let count = 0;
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const cell = board[r][c];
      if (cell && (cell.kind === 'stone_1' || cell.kind === 'stone_2')) {
        count++;
      }
    }
  }
  return count;
}
