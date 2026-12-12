export async function copyShareText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}

function starBar(stars: number): string {
  return '★'.repeat(stars) + '☆'.repeat(Math.max(0, 3 - stars));
}

export function formatMirrorShareText(opts: {
  title: string;
  isDaily: boolean;
  dateKey: string;
  stars: number;
  moves: number;
  parMoves: number;
  bounces: number;
  prismsLit: number;
  dailyStreak: number;
}): string {
  const header = opts.isDaily
    ? `Lattice · Daily Mirror (${opts.dateKey})`
    : `Lattice · Mirror Vault — ${opts.title}`;
  const gridRow = '🔶'.repeat(Math.min(6, Math.max(1, opts.prismsLit)));
  const lines = [
    header,
    `${starBar(opts.stars)} · ${opts.moves}/${opts.parMoves} Moves · ${opts.bounces} Bounces`,
    gridRow,
  ];
  if (opts.isDaily && opts.dailyStreak > 0) {
    lines.push(`Daily Streak: ${opts.dailyStreak}`);
  }
  return lines.join('\n');
}

export function formatShapeShareText(opts: {
  title: string;
  shapeTag: string;
  isDaily: boolean;
  dateKey: string;
  stars: number;
  moves: number;
  parMoves: number;
  pieceCount: number;
}): string {
  const header = opts.isDaily
    ? `Lattice · Daily Shape (${opts.dateKey})`
    : `Lattice · Shape Craft — ${opts.title}`;
  const blocks = '🟨🟩🟦⬜🟧'.slice(0, Math.min(5, Math.max(1, opts.pieceCount)) * 2);
  return [
    header,
    `${starBar(opts.stars)} · ${opts.moves}/${opts.parMoves} Moves · ${opts.shapeTag}`,
    blocks,
  ].join('\n');
}

export function formatRicochetShareText(opts: {
  subMode: 'EXPEDITION' | 'DAILY' | 'ENDLESS';
  dateKey: string;
  won: boolean;
  score: number;
  sector: number;
  relicsCount: number;
  dailyStreak: number;
}): string {
  const label =
    opts.subMode === 'DAILY'
      ? `Daily Ricochet (${opts.dateKey})`
      : opts.subMode === 'EXPEDITION'
        ? 'Vault Ricochet Expedition'
        : 'Vault Ricochet Cascade';
  const status = opts.won ? 'Conquered!' : `Sector ${opts.sector}`;
  const lines = [
    `Lattice · ${label}`,
    `${status} · ${opts.score.toLocaleString()} pts · ${opts.relicsCount} Relics`,
  ];
  if (opts.subMode === 'DAILY' && opts.dailyStreak > 0) {
    lines.push(`Daily Streak: ${opts.dailyStreak}`);
  }
  return lines.join('\n');
}

export function formatBoardShareText(opts: {
  modeTitle: string;
  score: number;
  linesCleared: number;
  boxesCleared: number;
  maxStreak: number;
  victory: boolean;
}): string {
  return [
    `Lattice · ${opts.modeTitle}`,
    `${opts.victory ? 'Solved · ' : ''}${opts.score.toLocaleString()} pts · ×${opts.maxStreak} Max Streak`,
    `${opts.linesCleared} Lines · ${opts.boxesCleared} Boxes`,
  ].join('\n');
}
