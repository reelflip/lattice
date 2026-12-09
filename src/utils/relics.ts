import { BoardGrid, RelicDef, RelicId, StageConfig } from '../types/game';
import { createEmptyBoard } from './boardEngine';

export const RELIC_CATALOG: RelicDef[] = [
  {
    id: 'cornerstone',
    name: 'Cornerstone',
    shortRule: '+80 per corner touch',
    description: 'Placements touching any of the 4 board corners score +80 bonus points.',
    cost: 5,
    tag: 'Scoring',
    accent: 'amber',
  },
  {
    id: 'twin_resonance',
    name: 'Twin Resonance',
    shortRule: '+220 & +1 Coin on 2+ clears',
    description: 'Clearing 2 or more groups in a single move awards +220 points and +1 Coin.',
    cost: 6,
    tag: 'Combo',
    accent: 'emerald',
  },
  {
    id: 'amber_catalyst',
    name: 'Amber Catalyst',
    shortRule: 'Amber clears 2× · +1 Prism',
    description: 'Clearing Amber tiles grants +25 pts each and spawns an extra Prism Gem each stage.',
    cost: 6,
    tag: 'Catalyst',
    accent: 'amber',
  },
  {
    id: 'emerald_flow',
    name: 'Emerald Flow',
    shortRule: '+20% extra Resonance',
    description: 'Every line or box clear charges +20% bonus Resonance toward Overdrive.',
    cost: 5,
    tag: 'Combo',
    accent: 'emerald',
  },
  {
    id: 'box_architect',
    name: 'Box Architect',
    shortRule: '+150 per 3×3 Box clear',
    description: 'Every cleared 3×3 Box scores an extra +150 points.',
    cost: 5,
    tag: 'Scoring',
    accent: 'cobalt',
  },
  {
    id: 'line_striker',
    name: 'Line Striker',
    shortRule: '+110 per Row/Col clear',
    description: 'Every cleared Row or Column scores an extra +110 points.',
    cost: 5,
    tag: 'Scoring',
    accent: 'cobalt',
  },
  {
    id: 'overdrive_battery',
    name: 'Overdrive Core',
    shortRule: 'Overdrive 4 turns · 2.5×',
    description: 'Overdrive lasts 4 turns instead of 3 and boosts clear points by 2.5×.',
    cost: 7,
    tag: 'Combo',
    accent: 'amber',
  },
  {
    id: 'blast_engineer',
    name: 'Blast Engineer',
    shortRule: '+320 per Blast · +1 Core',
    description: 'Blast Cores score +320 extra points and 1 Blast Core spawns at the start of every stage.',
    cost: 6,
    tag: 'Catalyst',
    accent: 'coral',
  },
  {
    id: 'momentum_engine',
    name: 'Momentum Engine',
    shortRule: '+50% per Streak step',
    description: 'Streak multiplier grows by +50% per consecutive clear instead of +25%.',
    cost: 7,
    tag: 'Combo',
    accent: 'coral',
  },
  {
    id: 'nimble_hands',
    name: 'Nimble Hands',
    shortRule: '+2 Moves & +1 Rotate/stage',
    description: 'Begin every stage with +2 extra Moves and +1 free Rotate charge.',
    cost: 6,
    tag: 'Tempo',
    accent: 'emerald',
  },
  {
    id: 'minimalist_edge',
    name: 'Precision Craft',
    shortRule: '+90 per small piece',
    description: 'Placing compact 1–3 cell pieces scores +90 bonus points.',
    cost: 5,
    tag: 'Scoring',
    accent: 'cobalt',
  },
  {
    id: 'titan_anchor',
    name: 'Titan Anchor',
    shortRule: '+170 per 5+ cell piece',
    description: 'Placing heavy 5+ cell pieces scores +170 bonus points.',
    cost: 6,
    tag: 'Scoring',
    accent: 'coral',
  },
];

export const MAX_RELIC_SLOTS = 5;

export function getRelicDef(id: RelicId): RelicDef {
  return RELIC_CATALOG.find((r) => r.id === id) ?? RELIC_CATALOG[0];
}

export function getStageConfig(stage: number): StageConfig {
  const isBoss = stage % 3 === 0;
  const targets = [420, 780, 1250, 1750, 2350, 3100, 4000, 5100, 6400];
  let targetScore: number;
  if (stage <= targets.length) {
    targetScore = targets[stage - 1];
  } else {
    targetScore = Math.round(6400 * Math.pow(1.26, stage - targets.length) / 50) * 50;
  }

  const baseMoves = stage <= 2 ? 9 : stage <= 5 ? 10 : stage <= 8 ? 11 : 12;

  if (!isBoss) {
    return { stage, targetScore, baseMoves, isBoss: false };
  }

  const bossCycle = ((stage / 3 - 1) % 3);
  if (bossCycle === 0) {
    return {
      stage,
      targetScore,
      baseMoves,
      isBoss: true,
      bossName: 'Obsidian Locks',
      bossRule: '3 Sealed Stones lock the center. Shatter or build around them.',
      bossKind: 'obsidian_locks',
    };
  }
  if (bossCycle === 1) {
    return {
      stage,
      targetScore,
      baseMoves: baseMoves + 1,
      isBoss: true,
      bossName: 'Corner Bastion',
      bossRule: '4 Sealed Stones anchor the corners. 2 Blast Cores are ready to detonate.',
      bossKind: 'corner_freeze',
    };
  }
  return {
    stage,
    targetScore,
    baseMoves: baseMoves + 1,
    isBoss: true,
    bossName: 'Twin Reactor',
    bossRule: '4 Sealed Stones guard 2 central Prism Gems and a Blast Core.',
    bossKind: 'twin_core',
  };
}

export function createStageBoard(stageCfg: StageConfig, relics: RelicId[]): BoardGrid {
  const board = createEmptyBoard();

  if (stageCfg.isBoss) {
    if (stageCfg.bossKind === 'obsidian_locks') {
      board[3][3] = { color: 'ivory', kind: 'stone_2' };
      board[4][5] = { color: 'ivory', kind: 'stone_2' };
      board[5][4] = { color: 'ivory', kind: 'stone_2' };
      board[4][4] = { color: 'amber', kind: 'prism' };
      board[2][6] = { color: 'coral', kind: 'blast' };
    } else if (stageCfg.bossKind === 'corner_freeze') {
      board[0][0] = { color: 'ivory', kind: 'stone_2' };
      board[0][8] = { color: 'ivory', kind: 'stone_2' };
      board[8][0] = { color: 'ivory', kind: 'stone_2' };
      board[8][8] = { color: 'ivory', kind: 'stone_2' };
      board[2][2] = { color: 'coral', kind: 'blast' };
      board[6][6] = { color: 'coral', kind: 'blast' };
    } else {
      board[3][4] = { color: 'ivory', kind: 'stone_2' };
      board[5][4] = { color: 'ivory', kind: 'stone_2' };
      board[4][3] = { color: 'ivory', kind: 'stone_2' };
      board[4][5] = { color: 'ivory', kind: 'stone_2' };
      board[4][4] = { color: 'coral', kind: 'blast' };
      board[1][4] = { color: 'amber', kind: 'prism' };
      board[7][4] = { color: 'amber', kind: 'prism' };
    }
  } else {
    // Standard stage starts with 1 inviting Prism Gem
    board[4][4] = { color: 'amber', kind: 'prism' };
  }

  if (relics.includes('amber_catalyst')) {
    const spots: [number, number][] = [[2, 4], [6, 4], [4, 2], [4, 6]];
    for (const [r, c] of spots) {
      if (!board[r][c]) {
        board[r][c] = { color: 'amber', kind: 'prism' };
        break;
      }
    }
  }

  if (relics.includes('blast_engineer')) {
    const spots: [number, number][] = [[1, 7], [7, 1], [3, 6], [6, 3]];
    for (const [r, c] of spots) {
      if (!board[r][c]) {
        board[r][c] = { color: 'coral', kind: 'blast' };
        break;
      }
    }
  }

  return board;
}

export function rollShopRelics(
  owned: RelicId[],
  rand: () => number,
  count = 3
): RelicDef[] {
  const pool = RELIC_CATALOG.filter((r) => !owned.includes(r.id));
  const copy = [...pool];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count);
}
