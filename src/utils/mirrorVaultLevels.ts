import { MirrorDir, MirrorSlash } from '../types/game';
import { hashDateString, mulberry32 } from './pieces';

export interface MirrorCoord {
  r: number;
  c: number;
}

export interface FixedMirrorSpec {
  r: number;
  c: number;
  slash: MirrorSlash;
}

export interface RotatableMirrorSpec {
  r: number;
  c: number;
  initialSlash: MirrorSlash;
  solutionSlash: MirrorSlash;
}

export interface MirrorVaultLevel {
  id: string;
  levelNumber: number;
  chapter: string;
  title: string;
  gridSize: number;
  emitter: {
    r: number;
    c: number;
    dir: MirrorDir;
  };
  prisms: MirrorCoord[];
  stones: MirrorCoord[];
  fixedMirrors: FixedMirrorSpec[];
  rotatableMirrors: RotatableMirrorSpec[];
  movableCount: number;
  solutionMovable: FixedMirrorSpec[];
  parMoves: number;
}

export interface BeamPoint {
  x: number; // grid units: col + 0.5 is cell center
  y: number; // grid units: row + 0.5 is cell center
}

export interface BeamTraceResult {
  points: BeamPoint[];
  litPrisms: Set<string>;
  hitMirrors: Set<string>;
  visitedCells: Set<string>;
  bounces: number;
  terminatedReason: 'wall' | 'stone' | 'emitter' | 'loop';
}

export function keyOf(r: number, c: number): string {
  return `${r},${c}`;
}

export function stepDir(dir: MirrorDir): { dr: number; dc: number } {
  switch (dir) {
    case 'N':
      return { dr: -1, dc: 0 };
    case 'E':
      return { dr: 0, dc: 1 };
    case 'S':
      return { dr: 1, dc: 0 };
    case 'W':
      return { dr: 0, dc: -1 };
  }
}

export function reflectDir(dir: MirrorDir, slash: MirrorSlash): MirrorDir {
  if (slash === '/') {
    switch (dir) {
      case 'E':
        return 'N';
      case 'N':
        return 'E';
      case 'W':
        return 'S';
      case 'S':
        return 'W';
    }
  } else {
    switch (dir) {
      case 'E':
        return 'S';
      case 'S':
        return 'E';
      case 'W':
        return 'N';
      case 'N':
        return 'W';
    }
  }
}

export function oppositeSlash(slash: MirrorSlash): MirrorSlash {
  return slash === '/' ? '\\' : '/';
}

/**
 * Traces the golden laser beam across the vault grid and computes all illuminated Prism Cores.
 */
export function traceMirrorBeam(
  level: MirrorVaultLevel,
  rotatableMap: Map<string, MirrorSlash>,
  movableMap: Map<string, MirrorSlash>
): BeamTraceResult {
  const { gridSize, emitter } = level;
  const stoneSet = new Set(level.stones.map((s) => keyOf(s.r, s.c)));
  const prismSet = new Set(level.prisms.map((p) => keyOf(p.r, p.c)));
  const fixedMap = new Map<string, MirrorSlash>(
    level.fixedMirrors.map((m) => [keyOf(m.r, m.c), m.slash])
  );

  const points: BeamPoint[] = [{ x: emitter.c + 0.5, y: emitter.r + 0.5 }];
  const litPrisms = new Set<string>();
  const hitMirrors = new Set<string>();
  const visitedCells = new Set<string>([keyOf(emitter.r, emitter.c)]);
  const visitedStates = new Set<string>();

  let r = emitter.r;
  let c = emitter.c;
  let dir = emitter.dir;
  let bounces = 0;
  let terminatedReason: BeamTraceResult['terminatedReason'] = 'wall';

  const maxSteps = gridSize * gridSize * 4;
  for (let step = 0; step < maxSteps; step++) {
    const { dr, dc } = stepDir(dir);
    const nr = r + dr;
    const nc = c + dc;

    if (nr < 0 || nr >= gridSize || nc < 0 || nc >= gridSize) {
      // Terminate right on the outer brass bezel edge
      points.push({
        x: c + 0.5 + dc * 0.5,
        y: r + 0.5 + dr * 0.5,
      });
      terminatedReason = 'wall';
      break;
    }

    const stateKey = `${nr},${nc},${dir}`;
    if (visitedStates.has(stateKey)) {
      points.push({ x: nc + 0.5, y: nr + 0.5 });
      terminatedReason = 'loop';
      break;
    }
    visitedStates.add(stateKey);

    const k = keyOf(nr, nc);
    visitedCells.add(k);

    if (nr === emitter.r && nc === emitter.c) {
      points.push({ x: nc + 0.5 - dc * 0.25, y: nr + 0.5 - dr * 0.25 });
      terminatedReason = 'emitter';
      break;
    }

    if (stoneSet.has(k)) {
      points.push({ x: nc + 0.5 - dc * 0.36, y: nr + 0.5 - dr * 0.36 });
      terminatedReason = 'stone';
      break;
    }

    if (prismSet.has(k)) {
      litPrisms.add(k);
    }

    const mirrorSlash = fixedMap.get(k) ?? rotatableMap.get(k) ?? movableMap.get(k);
    if (mirrorSlash) {
      points.push({ x: nc + 0.5, y: nr + 0.5 });
      hitMirrors.add(k);
      dir = reflectDir(dir, mirrorSlash);
      bounces += 1;
    }

    r = nr;
    c = nc;

    if (step === maxSteps - 1) {
      points.push({ x: nc + 0.5, y: nr + 0.5 });
      terminatedReason = 'loop';
    }
  }

  return {
    points,
    litPrisms,
    hitMirrors,
    visitedCells,
    bounces,
    terminatedReason,
  };
}

/**
 * Helper to generate deterministic Daily Mirror Vault puzzles guaranteed to be 100% solvable.
 */
export function generateDailyMirrorLevel(dateKey: string): MirrorVaultLevel {
  const baseSeed = hashDateString(dateKey) ^ 0x5641554c;

  for (let attempt = 0; attempt < 90; attempt++) {
    const rand = mulberry32((baseSeed + attempt * 7919) >>> 0);
    const gridSize = 6;
    const dirs: MirrorDir[] = ['N', 'E', 'S', 'W'];

    // Pick emitter on an outer edge pointing inward
    const edge = Math.floor(rand() * 4);
    let er = 0;
    let ec = 0;
    let dir: MirrorDir = 'E';
    const innerIdx = 1 + Math.floor(rand() * (gridSize - 2));
    if (edge === 0) {
      er = 0;
      ec = innerIdx;
      dir = 'S';
    } else if (edge === 1) {
      er = innerIdx;
      ec = gridSize - 1;
      dir = 'W';
    } else if (edge === 2) {
      er = gridSize - 1;
      ec = innerIdx;
      dir = 'N';
    } else {
      er = innerIdx;
      ec = 0;
      dir = 'E';
    }

    // Walk a clean optical path with 4-5 mirror turns and no overlapping turn cells
    const turnMirrors: FixedMirrorSpec[] = [];
    const straightCells: MirrorCoord[] = [];
    const occupiedTurns = new Set<string>([keyOf(er, ec)]);
    let curR = er;
    let curC = ec;
    let curDir = dir;
    let validWalk = true;
    const targetBounces = 4 + (attempt % 2);

    for (let b = 0; b < targetBounces; b++) {
      const { dr, dc } = stepDir(curDir);
      // Find available distances along current ray before hitting border or emitter
      const candidates: number[] = [];
      for (let dist = 2; dist < gridSize; dist++) {
        const tr = curR + dr * dist;
        const tc = curC + dc * dist;
        if (tr < 0 || tr >= gridSize || tc < 0 || tc >= gridSize) break;
        if (!occupiedTurns.has(keyOf(tr, tc))) {
          candidates.push(dist);
        }
      }
      if (candidates.length === 0) {
        validWalk = false;
        break;
      }

      const chosenDist = candidates[Math.floor(rand() * candidates.length)];
      for (let s = 1; s < chosenDist; s++) {
        const sr = curR + dr * s;
        const sc = curC + dc * s;
        if (!occupiedTurns.has(keyOf(sr, sc))) {
          straightCells.push({ r: sr, c: sc });
        }
      }

      const turnR = curR + dr * chosenDist;
      const turnC = curC + dc * chosenDist;
      const slash: MirrorSlash = rand() > 0.5 ? '/' : '\\';
      const nextDir = reflectDir(curDir, slash);
      const { dr: ndr, dc: ndc } = stepDir(nextDir);
      const peekR = turnR + ndr;
      const peekC = turnC + ndc;
      if (peekR < 0 || peekR >= gridSize || peekC < 0 || peekC >= gridSize) {
        const altSlash = oppositeSlash(slash);
        const altDir = reflectDir(curDir, altSlash);
        const { dr: adr, dc: adc } = stepDir(altDir);
        const aPeekR = turnR + adr;
        const aPeekC = turnC + adc;
        if (aPeekR < 0 || aPeekR >= gridSize || aPeekC < 0 || aPeekC >= gridSize) {
          validWalk = false;
          break;
        }
        turnMirrors.push({ r: turnR, c: turnC, slash: altSlash });
        occupiedTurns.add(keyOf(turnR, turnC));
        curR = turnR;
        curC = turnC;
        curDir = altDir;
      } else {
        turnMirrors.push({ r: turnR, c: turnC, slash });
        occupiedTurns.add(keyOf(turnR, turnC));
        curR = turnR;
        curC = turnC;
        curDir = nextDir;
      }
    }

    if (!validWalk || turnMirrors.length < 4) continue;

    // Walk final leg to board edge to add straight cells for final prism placement
    const { dr: fdr, dc: fdc } = stepDir(curDir);
    for (let s = 1; s < gridSize; s++) {
      const fr = curR + fdr * s;
      const fc = curC + fdc * s;
      if (fr < 0 || fr >= gridSize || fc < 0 || fc >= gridSize) break;
      if (occupiedTurns.has(keyOf(fr, fc))) break;
      straightCells.push({ r: fr, c: fc });
    }

    // Filter unique straight cells not matching any turn mirror or emitter
    const uniqueStraight: MirrorCoord[] = [];
    const seenStraight = new Set<string>();
    for (const sc of straightCells) {
      const k = keyOf(sc.r, sc.c);
      if (!occupiedTurns.has(k) && !seenStraight.has(k)) {
        seenStraight.add(k);
        uniqueStraight.push(sc);
      }
    }
    if (uniqueStraight.length < 3) continue;

    // Pick 3-4 Prism Cores along straight segments (favoring later segments so players must route deeply)
    const prismCount = Math.min(4, uniqueStraight.length);
    const pickedPrisms: MirrorCoord[] = [];
    const stepStride = Math.max(1, Math.floor(uniqueStraight.length / prismCount));
    for (let i = uniqueStraight.length - 1; i >= 0 && pickedPrisms.length < prismCount; i -= stepStride) {
      pickedPrisms.push(uniqueStraight[i]);
    }
    // Ensure at least 3 prisms
    for (const sc of uniqueStraight) {
      if (pickedPrisms.length >= 3) break;
      if (!pickedPrisms.some((p) => p.r === sc.r && p.c === sc.c)) {
        pickedPrisms.push(sc);
      }
    }

    // Split mirrors into 1 fixed, 2 rotatable (scrambled), remaining movable
    const fixedMirrors = turnMirrors.slice(0, 1);
    const rotatableMirrors: RotatableMirrorSpec[] = turnMirrors.slice(1, 3).map((m) => ({
      r: m.r,
      c: m.c,
      initialSlash: oppositeSlash(m.slash),
      solutionSlash: m.slash,
    }));
    const solutionMovable = turnMirrors.slice(3);

    const candidate: MirrorVaultLevel = {
      id: `mirror_daily_${dateKey}`,
      levelNumber: 0,
      chapter: 'Daily Calibration',
      title: `Daily Vault · ${dateKey}`,
      gridSize,
      emitter: { r: er, c: ec, dir },
      prisms: pickedPrisms,
      stones: [],
      fixedMirrors,
      rotatableMirrors,
      movableCount: solutionMovable.length,
      solutionMovable,
      parMoves: rotatableMirrors.length + solutionMovable.length * 2,
    };

    // Trace solution to find every cell actually traversed by the solution beam
    const solRot = new Map(rotatableMirrors.map((m) => [keyOf(m.r, m.c), m.solutionSlash]));
    const solMov = new Map(solutionMovable.map((m) => [keyOf(m.r, m.c), m.slash]));
    const solTrace = traceMirrorBeam(candidate, solRot, solMov);
    if (solTrace.litPrisms.size !== pickedPrisms.length) continue;

    // Place 4-5 obsidian stones strictly on unused cells outside the solution beam
    const unused: MirrorCoord[] = [];
    for (let rr = 0; rr < gridSize; rr++) {
      for (let cc = 0; cc < gridSize; cc++) {
        const k = keyOf(rr, cc);
        if (!solTrace.visitedCells.has(k) && !occupiedTurns.has(k)) {
          unused.push({ r: rr, c: cc });
        }
      }
    }
    const stones: MirrorCoord[] = [];
    for (let i = 0; i < Math.min(4, unused.length); i++) {
      const idx = Math.floor(rand() * unused.length);
      stones.push(unused.splice(idx, 1)[0]);
    }
    candidate.stones = stones;

    // Verify scrambled initial state is NOT already solved
    const initRot = new Map(rotatableMirrors.map((m) => [keyOf(m.r, m.c), m.initialSlash]));
    const initTrace = traceMirrorBeam(candidate, initRot, new Map());
    if (initTrace.litPrisms.size === pickedPrisms.length) continue;

    // Ensure dummy unused dir check didn't warn
    void dirs;
    return candidate;
  }

  // Fallback to verified Level 10 if random search didn't trigger
  return {
    ...MIRROR_VAULT_LEVELS[9],
    id: `mirror_daily_${dateKey}`,
    levelNumber: 0,
    chapter: 'Daily Calibration',
    title: `Daily Vault · ${dateKey}`,
  };
}

/**
 * 15 Verified Campaign Chambers across 3 Progression Chapters.
 */
export const MIRROR_VAULT_LEVELS: MirrorVaultLevel[] = [
  // ================= CHAPTER 1: BRASS CALIBRATION (1–5) =================
  {
    id: 'mv_1',
    levelNumber: 1,
    chapter: 'I · Brass Calibration',
    title: 'First Reflection',
    gridSize: 5,
    emitter: { r: 2, c: 0, dir: 'E' },
    prisms: [{ r: 0, c: 3 }],
    stones: [{ r: 2, c: 4 }, { r: 4, c: 1 }],
    fixedMirrors: [],
    rotatableMirrors: [
      { r: 2, c: 3, initialSlash: '\\', solutionSlash: '/' },
    ],
    movableCount: 0,
    solutionMovable: [],
    parMoves: 1,
  },
  {
    id: 'mv_2',
    levelNumber: 2,
    chapter: 'I · Brass Calibration',
    title: 'Corner Switch',
    gridSize: 5,
    emitter: { r: 0, c: 0, dir: 'E' },
    prisms: [{ r: 2, c: 4 }, { r: 4, c: 1 }],
    stones: [{ r: 1, c: 2 }, { r: 3, c: 3 }],
    fixedMirrors: [],
    rotatableMirrors: [
      { r: 0, c: 4, initialSlash: '/', solutionSlash: '\\' },
      { r: 4, c: 4, initialSlash: '\\', solutionSlash: '/' },
    ],
    movableCount: 0,
    solutionMovable: [],
    parMoves: 2,
  },
  {
    id: 'mv_3',
    levelNumber: 3,
    chapter: 'I · Brass Calibration',
    title: 'Slate Detour',
    gridSize: 5,
    emitter: { r: 4, c: 0, dir: 'N' },
    prisms: [{ r: 1, c: 2 }, { r: 2, c: 4 }],
    stones: [{ r: 2, c: 0 }, { r: 3, c: 4 }, { r: 4, c: 1 }, { r: 4, c: 3 }],
    fixedMirrors: [{ r: 3, c: 0, slash: '/' }],
    rotatableMirrors: [
      { r: 3, c: 2, initialSlash: '\\', solutionSlash: '/' },
      { r: 0, c: 2, initialSlash: '\\', solutionSlash: '/' },
      { r: 0, c: 4, initialSlash: '/', solutionSlash: '\\' },
    ],
    movableCount: 0,
    solutionMovable: [],
    parMoves: 3,
  },
  {
    id: 'mv_4',
    levelNumber: 4,
    chapter: 'I · Brass Calibration',
    title: 'Amber Zigzag',
    gridSize: 6,
    emitter: { r: 1, c: 0, dir: 'E' },
    prisms: [{ r: 1, c: 2 }, { r: 3, c: 5 }, { r: 2, c: 5 }],
    stones: [{ r: 1, c: 5 }, { r: 3, c: 2 }, { r: 5, c: 3 }, { r: 2, c: 1 }],
    fixedMirrors: [],
    rotatableMirrors: [
      { r: 1, c: 4, initialSlash: '/', solutionSlash: '\\' },
      { r: 4, c: 4, initialSlash: '/', solutionSlash: '\\' },
      { r: 4, c: 5, initialSlash: '\\', solutionSlash: '/' },
    ],
    movableCount: 0,
    solutionMovable: [],
    parMoves: 3,
  },
  {
    id: 'mv_5',
    levelNumber: 5,
    chapter: 'I · Brass Calibration',
    title: 'Prism Square',
    gridSize: 6,
    emitter: { r: 0, c: 1, dir: 'S' },
    prisms: [{ r: 2, c: 1 }, { r: 4, c: 3 }, { r: 1, c: 2 }],
    stones: [{ r: 5, c: 1 }, { r: 2, c: 3 }, { r: 0, c: 4 }],
    fixedMirrors: [],
    rotatableMirrors: [
      { r: 4, c: 1, initialSlash: '/', solutionSlash: '\\' },
      { r: 4, c: 4, initialSlash: '\\', solutionSlash: '/' },
      { r: 1, c: 4, initialSlash: '/', solutionSlash: '\\' },
    ],
    movableCount: 0,
    solutionMovable: [],
    parMoves: 3,
  },

  // ================= CHAPTER 2: TWIN REFRACTION (6–10) =================
  {
    id: 'mv_6',
    levelNumber: 6,
    chapter: 'II · Twin Refraction',
    title: 'Loose Brass',
    gridSize: 6,
    emitter: { r: 2, c: 0, dir: 'E' },
    prisms: [{ r: 2, c: 2 }, { r: 4, c: 4 }, { r: 1, c: 1 }],
    stones: [{ r: 2, c: 5 }, { r: 3, c: 2 }, { r: 0, c: 4 }, { r: 4, c: 0 }],
    fixedMirrors: [{ r: 5, c: 1, slash: '\\' }],
    rotatableMirrors: [],
    movableCount: 2,
    solutionMovable: [
      { r: 2, c: 4, slash: '\\' },
      { r: 5, c: 4, slash: '/' },
    ],
    parMoves: 3,
  },
  {
    id: 'mv_7',
    levelNumber: 7,
    chapter: 'II · Twin Refraction',
    title: 'Thread the Pillars',
    gridSize: 6,
    emitter: { r: 5, c: 2, dir: 'N' },
    prisms: [{ r: 3, c: 2 }, { r: 1, c: 4 }, { r: 4, c: 4 }],
    stones: [{ r: 0, c: 2 }, { r: 1, c: 1 }, { r: 2, c: 3 }, { r: 4, c: 1 }],
    fixedMirrors: [],
    rotatableMirrors: [
      { r: 1, c: 2, initialSlash: '\\', solutionSlash: '/' },
    ],
    movableCount: 2,
    solutionMovable: [
      { r: 1, c: 5, slash: '\\' },
      { r: 4, c: 5, slash: '/' },
    ],
    parMoves: 3,
  },
  {
    id: 'mv_8',
    levelNumber: 8,
    chapter: 'II · Twin Refraction',
    title: 'Double Cross',
    gridSize: 6,
    emitter: { r: 0, c: 2, dir: 'S' },
    prisms: [{ r: 2, c: 2 }, { r: 4, c: 4 }, { r: 0, c: 1 }],
    stones: [{ r: 5, c: 2 }, { r: 0, c: 4 }, { r: 3, c: 1 }, { r: 2, c: 0 }],
    fixedMirrors: [{ r: 4, c: 2, slash: '\\' }],
    rotatableMirrors: [
      { r: 4, c: 5, initialSlash: '\\', solutionSlash: '/' },
      { r: 2, c: 5, initialSlash: '/', solutionSlash: '\\' },
    ],
    movableCount: 1,
    solutionMovable: [
      { r: 2, c: 1, slash: '\\' },
    ],
    parMoves: 4,
  },
  {
    id: 'mv_9',
    levelNumber: 9,
    chapter: 'II · Twin Refraction',
    title: 'Ricochet Spiral',
    gridSize: 6,
    emitter: { r: 3, c: 0, dir: 'E' },
    prisms: [{ r: 3, c: 2 }, { r: 1, c: 4 }, { r: 0, c: 2 }, { r: 4, c: 1 }],
    stones: [{ r: 3, c: 5 }, { r: 2, c: 2 }, { r: 5, c: 4 }],
    fixedMirrors: [{ r: 0, c: 4, slash: '\\' }],
    rotatableMirrors: [
      { r: 3, c: 4, initialSlash: '\\', solutionSlash: '/' },
    ],
    movableCount: 2,
    solutionMovable: [
      { r: 0, c: 1, slash: '/' },
      { r: 5, c: 1, slash: '\\' },
    ],
    parMoves: 4,
  },
  {
    id: 'mv_10',
    levelNumber: 10,
    chapter: 'II · Twin Refraction',
    title: 'Obsidian Gallery',
    gridSize: 6,
    emitter: { r: 5, c: 0, dir: 'E' },
    prisms: [{ r: 5, c: 2 }, { r: 3, c: 4 }, { r: 1, c: 1 }, { r: 0, c: 3 }],
    stones: [{ r: 4, c: 2 }, { r: 2, c: 3 }, { r: 3, c: 1 }, { r: 0, c: 5 }],
    fixedMirrors: [{ r: 5, c: 4, slash: '/' }],
    rotatableMirrors: [
      { r: 1, c: 4, initialSlash: '/', solutionSlash: '\\' },
    ],
    movableCount: 2,
    solutionMovable: [
      { r: 1, c: 0, slash: '\\' },
      { r: 0, c: 0, slash: '/' },
    ],
    parMoves: 4,
  },

  // ================= CHAPTER 3: GRAND VAULT (11–15) =================
  {
    id: 'mv_11',
    levelNumber: 11,
    chapter: 'III · Grand Vault',
    title: 'Twin Sides of Brass',
    gridSize: 6,
    emitter: { r: 2, c: 0, dir: 'E' },
    prisms: [{ r: 2, c: 1 }, { r: 1, c: 5 }, { r: 2, c: 4 }, { r: 4, c: 3 }],
    stones: [{ r: 1, c: 1 }, { r: 3, c: 5 }, { r: 5, c: 2 }, { r: 0, c: 0 }],
    fixedMirrors: [],
    rotatableMirrors: [
      { r: 2, c: 3, initialSlash: '\\', solutionSlash: '/' },
      { r: 0, c: 5, initialSlash: '/', solutionSlash: '\\' },
    ],
    movableCount: 2,
    solutionMovable: [
      { r: 0, c: 3, slash: '/' },
      { r: 2, c: 5, slash: '/' },
    ],
    parMoves: 4,
  },
  {
    id: 'mv_12',
    levelNumber: 12,
    chapter: 'III · Grand Vault',
    title: 'Seven Columns',
    gridSize: 7,
    emitter: { r: 0, c: 3, dir: 'S' },
    prisms: [{ r: 2, c: 3 }, { r: 4, c: 5 }, { r: 3, c: 6 }, { r: 5, c: 4 }],
    stones: [{ r: 5, c: 5 }, { r: 3, c: 2 }, { r: 0, c: 5 }, { r: 4, c: 0 }, { r: 6, c: 1 }],
    fixedMirrors: [{ r: 4, c: 3, slash: '\\' }],
    rotatableMirrors: [
      { r: 4, c: 6, initialSlash: '\\', solutionSlash: '/' },
      { r: 2, c: 6, initialSlash: '/', solutionSlash: '\\' },
    ],
    movableCount: 2,
    solutionMovable: [
      { r: 2, c: 1, slash: '/' },
      { r: 5, c: 1, slash: '\\' },
    ],
    parMoves: 5,
  },
  {
    id: 'mv_13',
    levelNumber: 13,
    chapter: 'III · Grand Vault',
    title: 'The Winding Beam',
    gridSize: 7,
    emitter: { r: 6, c: 0, dir: 'N' },
    prisms: [{ r: 3, c: 0 }, { r: 1, c: 3 }, { r: 4, c: 5 }, { r: 5, c: 2 }],
    stones: [{ r: 0, c: 0 }, { r: 2, c: 2 }, { r: 3, c: 4 }, { r: 6, c: 3 }, { r: 1, c: 6 }],
    fixedMirrors: [{ r: 1, c: 0, slash: '/' }],
    rotatableMirrors: [
      { r: 1, c: 5, initialSlash: '/', solutionSlash: '\\' },
      { r: 5, c: 5, initialSlash: '\\', solutionSlash: '/' },
    ],
    movableCount: 2,
    solutionMovable: [
      { r: 5, c: 1, slash: '\\' },
      { r: 3, c: 1, slash: '/' },
    ],
    parMoves: 5,
  },
  {
    id: 'mv_14',
    levelNumber: 14,
    chapter: 'III · Grand Vault',
    title: 'Crown Circuit',
    gridSize: 7,
    emitter: { r: 3, c: 5, dir: 'W' },
    prisms: [{ r: 3, c: 4 }, { r: 1, c: 2 }, { r: 5, c: 2 }, { r: 4, c: 0 }, { r: 0, c: 5 }],
    stones: [{ r: 3, c: 0 }, { r: 2, c: 3 }, { r: 4, c: 3 }, { r: 6, c: 4 }, { r: 2, c: 5 }],
    fixedMirrors: [{ r: 3, c: 2, slash: '\\' }],
    rotatableMirrors: [
      { r: 0, c: 2, initialSlash: '\\', solutionSlash: '/' },
      { r: 0, c: 6, initialSlash: '/', solutionSlash: '\\' },
    ],
    movableCount: 2,
    solutionMovable: [
      { r: 5, c: 6, slash: '/' },
      { r: 5, c: 0, slash: '\\' },
    ],
    parMoves: 5,
  },
  {
    id: 'mv_15',
    levelNumber: 15,
    chapter: 'III · Grand Vault',
    title: 'Sovereign Prism Vault',
    gridSize: 7,
    emitter: { r: 0, c: 0, dir: 'E' },
    prisms: [
      { r: 0, c: 3 },
      { r: 3, c: 5 },
      { r: 6, c: 3 },
      { r: 4, c: 1 },
      { r: 2, c: 2 },
      { r: 5, c: 4 },
    ],
    stones: [
      { r: 0, c: 6 },
      { r: 2, c: 4 },
      { r: 4, c: 4 },
      { r: 5, c: 0 },
      { r: 3, c: 2 },
    ],
    fixedMirrors: [{ r: 0, c: 5, slash: '\\' }],
    rotatableMirrors: [
      { r: 6, c: 5, initialSlash: '\\', solutionSlash: '/' },
      { r: 6, c: 1, initialSlash: '/', solutionSlash: '\\' },
    ],
    movableCount: 3,
    solutionMovable: [
      { r: 2, c: 1, slash: '/' },
      { r: 2, c: 3, slash: '\\' },
      { r: 5, c: 3, slash: '\\' },
    ],
    parMoves: 6,
  },
];
