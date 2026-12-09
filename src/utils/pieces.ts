import { BoardGrid, PieceMatrix, PieceShape, TileColor, TraySlot } from '../types/game';

export const BOARD_SIZE = 9;

export const TILE_COLORS: TileColor[] = ['amber', 'emerald', 'coral', 'cobalt', 'ivory'];

export const PIECE_LIBRARY: Omit<PieceShape, 'color'>[] = [
  // Tier 1: Singles, Dominos, Small Triominos
  { id: 'dot', name: 'Single', tier: 1, matrix: [[1]] },
  { id: 'domino_h', name: 'Bar 2', tier: 1, matrix: [[1, 1]] },
  { id: 'domino_v', name: 'Pillar 2', tier: 1, matrix: [[1], [1]] },
  { id: 'bar_3h', name: 'Bar 3', tier: 1, matrix: [[1, 1, 1]] },
  { id: 'bar_3v', name: 'Pillar 3', tier: 1, matrix: [[1], [1], [1]] },
  { id: 'corner_3a', name: 'Corner', tier: 1, matrix: [[1, 1], [1, 0]] },
  { id: 'corner_3b', name: 'Corner', tier: 1, matrix: [[1, 1], [0, 1]] },
  { id: 'corner_3c', name: 'Corner', tier: 1, matrix: [[1, 0], [1, 1]] },
  { id: 'corner_3d', name: 'Corner', tier: 1, matrix: [[0, 1], [1, 1]] },

  // Tier 2: Tetrominos & Squares
  { id: 'sq_2', name: 'Square 2×2', tier: 2, matrix: [[1, 1], [1, 1]] },
  { id: 'bar_4h', name: 'Bar 4', tier: 2, matrix: [[1, 1, 1, 1]] },
  { id: 'bar_4v', name: 'Pillar 4', tier: 2, matrix: [[1], [1], [1], [1]] },
  { id: 't_up', name: 'Tee', tier: 2, matrix: [[0, 1, 0], [1, 1, 1]] },
  { id: 't_down', name: 'Tee', tier: 2, matrix: [[1, 1, 1], [0, 1, 0]] },
  { id: 't_right', name: 'Tee', tier: 2, matrix: [[1, 0], [1, 1], [1, 0]] },
  { id: 't_left', name: 'Tee', tier: 2, matrix: [[0, 1], [1, 1], [0, 1]] },
  { id: 'l_a', name: 'Ell', tier: 2, matrix: [[1, 0], [1, 0], [1, 1]] },
  { id: 'l_b', name: 'Ell', tier: 2, matrix: [[0, 1], [0, 1], [1, 1]] },
  { id: 'l_c', name: 'Ell', tier: 2, matrix: [[1, 1, 1], [1, 0, 0]] },
  { id: 'l_d', name: 'Ell', tier: 2, matrix: [[1, 1, 1], [0, 0, 1]] },
  { id: 's_h', name: 'Step', tier: 2, matrix: [[0, 1, 1], [1, 1, 0]] },
  { id: 'z_h', name: 'Step', tier: 2, matrix: [[1, 1, 0], [0, 1, 1]] },

  // Tier 3: Anchor Pentominos & Large Blocks
  { id: 'bar_5h', name: 'Bar 5', tier: 3, matrix: [[1, 1, 1, 1, 1]] },
  { id: 'bar_5v', name: 'Pillar 5', tier: 3, matrix: [[1], [1], [1], [1], [1]] },
  { id: 'big_l_a', name: 'Angle 3×3', tier: 3, matrix: [[1, 0, 0], [1, 0, 0], [1, 1, 1]] },
  { id: 'big_l_b', name: 'Angle 3×3', tier: 3, matrix: [[0, 0, 1], [0, 0, 1], [1, 1, 1]] },
  { id: 'big_l_c', name: 'Angle 3×3', tier: 3, matrix: [[1, 1, 1], [1, 0, 0], [1, 0, 0]] },
  { id: 'plus', name: 'Cross', tier: 3, matrix: [[0, 1, 0], [1, 1, 1], [0, 1, 0]] },
  { id: 'rect_2x3', name: 'Block 2×3', tier: 3, matrix: [[1, 1, 1], [1, 1, 1]] },
  { id: 'sq_3', name: 'Square 3×3', tier: 3, matrix: [[1, 1, 1], [1, 1, 1], [1, 1, 1]] },
];

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashDateString(dateStr: string): number {
  let h = 2166136261;
  for (let i = 0; i < dateStr.length; i++) {
    h ^= dateStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function rotateMatrix(matrix: PieceMatrix): PieceMatrix {
  const rows = matrix.length;
  const cols = matrix[0].length;
  const rotated: PieceMatrix = Array.from({ length: cols }, () => Array(rows).fill(0) as (0 | 1)[]);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      rotated[c][rows - 1 - r] = matrix[r][c];
    }
  }
  return rotated;
}

export function canPlacePiece(board: BoardGrid, matrix: PieceMatrix, startRow: number, startCol: number): boolean {
  const rows = matrix.length;
  const cols = matrix[0].length;
  if (startRow < 0 || startCol < 0 || startRow + rows > BOARD_SIZE || startCol + cols > BOARD_SIZE) {
    return false;
  }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (matrix[r][c] === 1 && board[startRow + r][startCol + c] !== null) {
        return false;
      }
    }
  }
  return true;
}

export function canPlaceAnywhere(board: BoardGrid, matrix: PieceMatrix): boolean {
  const maxR = BOARD_SIZE - matrix.length;
  const maxC = BOARD_SIZE - matrix[0].length;
  for (let r = 0; r <= maxR; r++) {
    for (let c = 0; c <= maxC; c++) {
      if (canPlacePiece(board, matrix, r, c)) {
        return true;
      }
    }
  }
  return false;
}

export function hasAnyValidPlacement(board: BoardGrid, tray: TraySlot[]): boolean {
  return tray.some((slot) => !slot.used && canPlaceAnywhere(board, slot.shape.matrix));
}

export function countMatrixCells(matrix: PieceMatrix): number {
  let count = 0;
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      if (matrix[r][c] === 1) count++;
    }
  }
  return count;
}

function pickColorForTier(tier: 1 | 2 | 3, rand: () => number): TileColor {
  if (tier === 1) {
    const pool: TileColor[] = ['ivory', 'emerald', 'amber'];
    return pool[Math.floor(rand() * pool.length)];
  }
  if (tier === 2) {
    const pool: TileColor[] = ['amber', 'cobalt', 'emerald', 'coral'];
    return pool[Math.floor(rand() * pool.length)];
  }
  const pool: TileColor[] = ['coral', 'cobalt', 'amber'];
  return pool[Math.floor(rand() * pool.length)];
}

export function generateTray(
  board: BoardGrid,
  score: number,
  rand: () => number,
  counterStart = 0
): TraySlot[] {
  const tier1 = PIECE_LIBRARY.filter((p) => p.tier === 1);
  const tier2 = PIECE_LIBRARY.filter((p) => p.tier === 2);
  const tier3 = PIECE_LIBRARY.filter((p) => p.tier === 3);

  const slots: TraySlot[] = [];
  const tier3Chance = score < 300 ? 0.14 : score < 1200 ? 0.24 : 0.3;
  const tier1Chance = score < 300 ? 0.42 : 0.3;

  for (let i = 0; i < 3; i++) {
    const roll = rand();
    let pool = tier2;
    if (roll < tier1Chance) pool = tier1;
    else if (roll > 1 - tier3Chance) pool = tier3;

    const template = pool[Math.floor(rand() * pool.length)];
    const color = pickColorForTier(template.tier, rand);
    slots.push({
      uid: `piece_${Date.now()}_${counterStart + i}_${Math.floor(rand() * 100000)}`,
      shape: {
        ...template,
        matrix: template.matrix.map((row) => [...row]),
        color,
      },
      used: false,
    });
  }

  // Fairness safeguard: ensure at least 1 of the 3 pieces fits if any Tier 1/2 piece can fit on the board
  if (!hasAnyValidPlacement(board, slots)) {
    const fittingSmall = [...tier1, ...tier2].filter((p) => canPlaceAnywhere(board, p.matrix));
    if (fittingSmall.length > 0) {
      const pick = fittingSmall[Math.floor(rand() * fittingSmall.length)];
      slots[0] = {
        uid: `piece_fair_${Date.now()}_${counterStart}_${Math.floor(rand() * 100000)}`,
        shape: {
          ...pick,
          matrix: pick.matrix.map((row) => [...row]),
          color: pickColorForTier(pick.tier, rand),
        },
        used: false,
      };
    }
  }

  return slots;
}
