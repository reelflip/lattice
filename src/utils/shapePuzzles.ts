import {
  PieceMatrix,
  ShapeLevelDef,
  ShapePackDef,
  ShapePackId,
  ShapePieceSolution,
  TileColor,
} from '../types/game';
import { hashDateString, mulberry32, rotateMatrix, TILE_COLORS } from './pieces';

export const SHAPE_PACKS: ShapePackDef[] = [
  {
    id: 'squares_rects',
    title: 'Squares & Rectangles',
    subtitle: 'Fit L-shapes, T-blocks, and bars into clean squares and rectangles.',
    unlockStars: 0,
    unlockCoins: 0,
    allowRotate: false,
  },
  {
    id: 'silhouettes',
    title: 'Iconic Silhouettes',
    subtitle: 'Assemble crosses, arches, crowns, pyramids, and stepped towers.',
    unlockStars: 12,
    unlockCoins: 80,
    allowRotate: false,
  },
  {
    id: 'master_rotate',
    title: 'Master Tangrams',
    subtitle: 'Rotate pieces 90° to interlock complex silhouettes and grand vaults.',
    unlockStars: 28,
    unlockCoins: 140,
    allowRotate: true,
  },
];

interface RawLevelSpec {
  id: string;
  packId: ShapePackId;
  levelNumber: number;
  title: string;
  shapeTag: string;
  allowRotate: boolean;
  layout: number[][];
}

function buildLevel(spec: RawLevelSpec, seedOffset = 0): ShapeLevelDef {
  const rows = spec.layout.length;
  const cols = spec.layout[0].length;
  const targetMask: boolean[][] = spec.layout.map((row) => row.map((v) => v > 0));

  const cellMap = new Map<number, { r: number; c: number }[]>();
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const id = spec.layout[r][c];
      if (id > 0) {
        const list = cellMap.get(id) ?? [];
        list.push({ r, c });
        cellMap.set(id, list);
      }
    }
  }

  const rand = mulberry32(hashDateString(spec.id) + seedOffset);
  const ids = Array.from(cellMap.keys()).sort((a, b) => a - b);

  const shuffledIds = [...ids];
  for (let i = shuffledIds.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [shuffledIds[i], shuffledIds[j]] = [shuffledIds[j], shuffledIds[i]];
  }

  const pieces: ShapePieceSolution[] = shuffledIds.map((id, idx) => {
    const cells = cellMap.get(id)!;
    let minR = rows;
    let maxR = 0;
    let minC = cols;
    let maxC = 0;
    cells.forEach(({ r, c }) => {
      if (r < minR) minR = r;
      if (r > maxR) maxR = r;
      if (c < minC) minC = c;
      if (c > maxC) maxC = c;
    });

    const pRows = maxR - minR + 1;
    const pCols = maxC - minC + 1;
    const solutionMatrix: PieceMatrix = Array.from({ length: pRows }, () =>
      Array<0 | 1>(pCols).fill(0)
    );
    cells.forEach(({ r, c }) => {
      solutionMatrix[r - minR][c - minC] = 1;
    });

    let initialMatrix: PieceMatrix = solutionMatrix.map((row) => [...row]);
    if (spec.allowRotate) {
      const turns = Math.floor(rand() * 3) + 1;
      for (let t = 0; t < turns; t++) {
        initialMatrix = rotateMatrix(initialMatrix);
      }
    }

    const color: TileColor = TILE_COLORS[(id - 1 + idx) % TILE_COLORS.length];

    return {
      id,
      color,
      solutionRow: minR,
      solutionCol: minC,
      solutionMatrix,
      initialMatrix,
    };
  });

  return {
    id: spec.id,
    packId: spec.packId,
    levelNumber: spec.levelNumber,
    title: spec.title,
    shapeTag: spec.shapeTag,
    rows,
    cols,
    allowRotate: spec.allowRotate,
    targetMask,
    pieces,
    parMoves: pieces.length + 1,
  };
}

const RAW_LEVELS: RawLevelSpec[] = [
  // ===================== PACK 1: SQUARES & RECTANGLES =====================
  {
    id: 'sq_1',
    packId: 'squares_rects',
    levelNumber: 1,
    title: 'First Square',
    shapeTag: '3×3 Square',
    allowRotate: false,
    layout: [
      [1, 1, 2],
      [1, 3, 2],
      [3, 3, 2],
    ],
  },
  {
    id: 'sq_2',
    packId: 'squares_rects',
    levelNumber: 2,
    title: 'Slate Brick',
    shapeTag: '3×4 Rectangle',
    allowRotate: false,
    layout: [
      [1, 1, 2, 2],
      [1, 3, 3, 2],
      [1, 3, 2, 2],
    ],
  },
  {
    id: 'sq_3',
    packId: 'squares_rects',
    levelNumber: 3,
    title: 'Courtyard Tile',
    shapeTag: '4×4 Square',
    allowRotate: false,
    layout: [
      [1, 1, 2, 2],
      [1, 3, 2, 2],
      [3, 3, 4, 4],
      [3, 4, 4, 4],
    ],
  },
  {
    id: 'sq_4',
    packId: 'squares_rects',
    levelNumber: 4,
    title: 'Long Plank',
    shapeTag: '3×5 Rectangle',
    allowRotate: false,
    layout: [
      [1, 1, 2, 2, 3],
      [1, 4, 2, 3, 3],
      [4, 4, 2, 2, 3],
    ],
  },
  {
    id: 'sq_5',
    packId: 'squares_rects',
    levelNumber: 5,
    title: 'Workshop Tray',
    shapeTag: '4×5 Rectangle',
    allowRotate: false,
    layout: [
      [1, 1, 1, 2, 2],
      [1, 3, 4, 2, 5],
      [3, 3, 4, 2, 5],
      [3, 4, 4, 5, 5],
    ],
  },
  {
    id: 'sq_6',
    packId: 'squares_rects',
    levelNumber: 6,
    title: 'Artisan Square',
    shapeTag: '5×5 Square',
    allowRotate: false,
    layout: [
      [1, 1, 2, 2, 2],
      [1, 3, 3, 2, 4],
      [1, 3, 5, 4, 4],
      [6, 3, 5, 5, 4],
      [6, 6, 6, 5, 4],
    ],
  },
  {
    id: 'sq_7',
    packId: 'squares_rects',
    levelNumber: 7,
    title: 'Gallery Slab',
    shapeTag: '4×6 Rectangle',
    allowRotate: false,
    layout: [
      [1, 1, 2, 2, 3, 3],
      [1, 4, 2, 5, 3, 6],
      [1, 4, 2, 5, 6, 6],
      [4, 4, 5, 5, 5, 6],
    ],
  },
  {
    id: 'sq_8',
    packId: 'squares_rects',
    levelNumber: 8,
    title: 'Twin Quadrants',
    shapeTag: '5×5 Square',
    allowRotate: false,
    layout: [
      [1, 1, 1, 2, 2],
      [1, 3, 4, 4, 2],
      [3, 3, 4, 5, 2],
      [3, 6, 4, 5, 5],
      [6, 6, 6, 5, 5],
    ],
  },
  {
    id: 'sq_9',
    packId: 'squares_rects',
    levelNumber: 9,
    title: 'Grand Hall',
    shapeTag: '5×6 Rectangle',
    allowRotate: false,
    layout: [
      [1, 1, 2, 2, 3, 3],
      [1, 4, 4, 2, 3, 5],
      [1, 4, 6, 2, 5, 5],
      [7, 4, 6, 6, 5, 8],
      [7, 7, 7, 6, 8, 8],
    ],
  },
  {
    id: 'sq_10',
    packId: 'squares_rects',
    levelNumber: 10,
    title: 'Monolith Square',
    shapeTag: '6×6 Square',
    allowRotate: false,
    layout: [
      [1, 1, 1, 2, 2, 3],
      [1, 4, 2, 2, 3, 3],
      [4, 4, 5, 6, 6, 3],
      [4, 5, 5, 6, 7, 3],
      [8, 5, 9, 6, 7, 7],
      [8, 8, 9, 9, 9, 7],
    ],
  },

  // ===================== PACK 2: ICONIC SILHOUETTES =====================
  {
    id: 'sil_1',
    packId: 'silhouettes',
    levelNumber: 1,
    title: 'Beacon Cross',
    shapeTag: 'Plus Cross',
    allowRotate: false,
    layout: [
      [0, 1, 1, 2, 0],
      [3, 1, 4, 2, 2],
      [3, 3, 4, 4, 2],
      [3, 5, 4, 6, 6],
      [0, 5, 5, 6, 0],
    ],
  },
  {
    id: 'sil_2',
    packId: 'silhouettes',
    levelNumber: 2,
    title: 'Twin Towers',
    shapeTag: 'Twin Pillars',
    allowRotate: false,
    layout: [
      [1, 1, 0, 2, 2],
      [1, 3, 0, 4, 2],
      [1, 3, 0, 4, 2],
      [3, 3, 5, 4, 4],
      [6, 6, 5, 5, 7],
      [6, 5, 5, 7, 7],
    ],
  },
  {
    id: 'sil_3',
    packId: 'silhouettes',
    levelNumber: 3,
    title: 'Stone Staircase',
    shapeTag: '5-Step Stairs',
    allowRotate: false,
    layout: [
      [1, 0, 0, 0, 0],
      [1, 1, 0, 0, 0],
      [1, 2, 2, 0, 0],
      [3, 2, 4, 4, 0],
      [3, 3, 4, 5, 5],
      [3, 6, 6, 6, 5],
    ],
  },
  {
    id: 'sil_4',
    packId: 'silhouettes',
    levelNumber: 4,
    title: 'Harbor Arch',
    shapeTag: 'Archway',
    allowRotate: false,
    layout: [
      [0, 1, 1, 2, 2, 0],
      [1, 1, 3, 2, 2, 4],
      [5, 3, 3, 6, 6, 4],
      [5, 5, 0, 0, 6, 4],
      [5, 7, 0, 0, 6, 8],
      [7, 7, 0, 0, 8, 8],
    ],
  },
  {
    id: 'sil_5',
    packId: 'silhouettes',
    levelNumber: 5,
    title: 'Sun Pyramid',
    shapeTag: 'Stepped Pyramid',
    allowRotate: false,
    layout: [
      [0, 0, 1, 1, 0, 0],
      [0, 2, 1, 3, 3, 0],
      [0, 2, 1, 4, 3, 0],
      [2, 2, 4, 4, 3, 5],
      [6, 6, 4, 7, 5, 5],
      [6, 6, 7, 7, 7, 5],
    ],
  },
  {
    id: 'sil_6',
    packId: 'silhouettes',
    levelNumber: 6,
    title: 'Hollow Frame',
    shapeTag: 'Window Frame',
    allowRotate: false,
    layout: [
      [1, 1, 1, 2, 2, 2],
      [1, 3, 4, 4, 5, 2],
      [3, 3, 0, 0, 5, 2],
      [3, 6, 0, 0, 5, 7],
      [6, 6, 8, 8, 7, 7],
      [6, 8, 8, 7, 7, 7],
    ],
  },
  {
    id: 'sil_7',
    packId: 'silhouettes',
    levelNumber: 7,
    title: 'Royal Crown',
    shapeTag: '3-Peak Crown',
    allowRotate: false,
    layout: [
      [1, 0, 2, 2, 0, 3],
      [1, 1, 2, 4, 3, 3],
      [1, 5, 4, 4, 6, 3],
      [5, 5, 7, 4, 6, 6],
      [5, 7, 7, 7, 8, 6],
      [7, 7, 8, 8, 8, 6],
    ],
  },
  {
    id: 'sil_8',
    packId: 'silhouettes',
    levelNumber: 8,
    title: 'Amber Diamond',
    shapeTag: 'Cut Diamond',
    allowRotate: false,
    layout: [
      [0, 0, 1, 1, 0, 0],
      [0, 1, 1, 2, 2, 0],
      [3, 3, 4, 2, 5, 5],
      [3, 3, 4, 6, 5, 5],
      [0, 4, 4, 6, 6, 0],
      [0, 0, 4, 6, 0, 0],
    ],
  },
  {
    id: 'sil_9',
    packId: 'silhouettes',
    levelNumber: 9,
    title: 'Grand T-Pillar',
    shapeTag: 'Monument T',
    allowRotate: false,
    layout: [
      [1, 1, 2, 2, 3, 3],
      [1, 4, 2, 5, 3, 6],
      [4, 4, 5, 5, 6, 6],
      [0, 0, 7, 8, 0, 0],
      [0, 0, 7, 8, 0, 0],
      [0, 7, 7, 8, 8, 0],
    ],
  },
  {
    id: 'sil_10',
    packId: 'silhouettes',
    levelNumber: 10,
    title: 'Lattice Citadel',
    shapeTag: 'Octagon Crest',
    allowRotate: false,
    layout: [
      [0, 1, 1, 2, 2, 0],
      [1, 1, 3, 3, 2, 4],
      [5, 3, 3, 6, 4, 4],
      [5, 5, 7, 6, 6, 8],
      [0, 7, 7, 9, 8, 8],
      [0, 7, 9, 9, 9, 0],
    ],
  },

  // ===================== PACK 3: MASTER TANGRAMS (WITH ROTATION) =====================
  {
    id: 'rot_1',
    packId: 'master_rotate',
    levelNumber: 1,
    title: 'Pivot Square',
    shapeTag: '4×4 Square (Rotate)',
    allowRotate: true,
    layout: [
      [1, 1, 1, 2],
      [1, 3, 2, 2],
      [3, 3, 4, 2],
      [3, 4, 4, 4],
    ],
  },
  {
    id: 'rot_2',
    packId: 'master_rotate',
    levelNumber: 2,
    title: 'Keystone Brick',
    shapeTag: '4×5 Rectangle (Rotate)',
    allowRotate: true,
    layout: [
      [1, 1, 2, 3, 3],
      [1, 2, 2, 4, 3],
      [1, 5, 2, 4, 3],
      [5, 5, 5, 4, 4],
    ],
  },
  {
    id: 'rot_3',
    packId: 'master_rotate',
    levelNumber: 3,
    title: 'Crossroads',
    shapeTag: 'Plus Cross (Rotate)',
    allowRotate: true,
    layout: [
      [0, 1, 1, 2, 0],
      [3, 1, 4, 2, 5],
      [3, 4, 4, 5, 5],
      [3, 6, 4, 7, 5],
      [0, 6, 6, 7, 0],
    ],
  },
  {
    id: 'rot_4',
    packId: 'master_rotate',
    levelNumber: 4,
    title: 'Spiral Vault',
    shapeTag: '5×5 Square (Rotate)',
    allowRotate: true,
    layout: [
      [1, 1, 1, 2, 2],
      [3, 1, 4, 4, 2],
      [3, 5, 4, 6, 2],
      [3, 5, 5, 6, 2],
      [3, 7, 7, 6, 6],
    ],
  },
  {
    id: 'rot_5',
    packId: 'master_rotate',
    levelNumber: 5,
    title: 'Clockwork Gate',
    shapeTag: 'Archway (Rotate)',
    allowRotate: true,
    layout: [
      [0, 1, 1, 2, 2, 0],
      [1, 1, 3, 2, 4, 4],
      [5, 3, 3, 6, 6, 4],
      [5, 3, 0, 0, 6, 4],
      [5, 7, 0, 0, 8, 8],
      [7, 7, 0, 0, 8, 8],
    ],
  },
  {
    id: 'rot_6',
    packId: 'master_rotate',
    levelNumber: 6,
    title: 'Woven Slab',
    shapeTag: '4×6 Rectangle (Rotate)',
    allowRotate: true,
    layout: [
      [1, 1, 2, 2, 3, 4],
      [1, 5, 2, 3, 3, 4],
      [5, 5, 6, 3, 4, 4],
      [5, 6, 6, 6, 7, 7],
    ],
  },
  {
    id: 'rot_7',
    packId: 'master_rotate',
    levelNumber: 7,
    title: 'Prism Diamond',
    shapeTag: 'Diamond (Rotate)',
    allowRotate: true,
    layout: [
      [0, 0, 1, 1, 0, 0],
      [0, 2, 1, 1, 3, 0],
      [2, 2, 4, 3, 3, 5],
      [6, 6, 4, 4, 5, 5],
      [0, 6, 6, 7, 5, 0],
      [0, 0, 7, 7, 0, 0],
    ],
  },
  {
    id: 'rot_8',
    packId: 'master_rotate',
    levelNumber: 8,
    title: 'Cathedral Frame',
    shapeTag: 'Hollow Frame (Rotate)',
    allowRotate: true,
    layout: [
      [1, 1, 2, 2, 3, 3],
      [1, 4, 2, 2, 5, 3],
      [4, 4, 0, 0, 5, 6],
      [4, 7, 0, 0, 5, 6],
      [7, 7, 8, 9, 9, 6],
      [7, 8, 8, 8, 9, 9],
    ],
  },
  {
    id: 'rot_9',
    packId: 'master_rotate',
    levelNumber: 9,
    title: 'Sanctum Hall',
    shapeTag: '5×6 Rectangle (Rotate)',
    allowRotate: true,
    layout: [
      [1, 1, 2, 2, 3, 3],
      [1, 4, 2, 5, 3, 6],
      [4, 4, 7, 5, 6, 6],
      [4, 7, 7, 5, 8, 9],
      [10, 10, 7, 8, 8, 9],
    ],
  },
  {
    id: 'rot_10',
    packId: 'master_rotate',
    levelNumber: 10,
    title: 'Crown Sovereign',
    shapeTag: '6×6 Grand Square (Rotate)',
    allowRotate: true,
    layout: [
      [1, 1, 2, 2, 3, 3],
      [1, 4, 2, 5, 3, 6],
      [4, 4, 7, 5, 6, 6],
      [4, 7, 7, 8, 9, 6],
      [10, 10, 8, 8, 9, 11],
      [10, 10, 12, 12, 9, 11],
    ],
  },
];

export const SHAPE_LEVELS: ShapeLevelDef[] = RAW_LEVELS.map((spec) => buildLevel(spec));

export function getLevelsByPack(packId: ShapePackId): ShapeLevelDef[] {
  return SHAPE_LEVELS.filter((lvl) => lvl.packId === packId);
}

export function getShapeLevelById(id: string): ShapeLevelDef | undefined {
  return SHAPE_LEVELS.find((lvl) => lvl.id === id);
}

export function getDailyShapeLevel(dateKey: string): ShapeLevelDef {
  const rand = mulberry32(hashDateString(`daily_shape_${dateKey}`));
  const pool = RAW_LEVELS.filter((l) => l.levelNumber >= 4);
  const picked = pool[Math.floor(rand() * pool.length)];
  return buildLevel(
    {
      ...picked,
      id: `daily_${dateKey}`,
      title: `Daily · ${picked.title}`,
      allowRotate: picked.packId === 'master_rotate' || rand() > 0.45,
    },
    hashDateString(dateKey)
  );
}
