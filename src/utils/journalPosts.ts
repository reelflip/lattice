import { GameMode } from '../types/game';

export interface JournalPost {
  id: string;
  slug: string;
  title: string;
  readMinutes: number;
  category: string;
  publishedDate: string;
  summary: string;
  ctaLabel: string;
  ctaMode: GameMode;
  sections: {
    heading: string;
    paragraphs: string[];
    bullets?: string[];
  }[];
}

export const JOURNAL_POSTS: JournalPost[] = [
  {
    id: 'polyomino-silhouette-guide',
    slug: 'how-to-solve-polyomino-silhouettes-faster',
    title: 'How to Solve Polyomino & Tangram Silhouettes Faster: 5 Spatial Rules',
    readMinutes: 4,
    category: 'Shape Craft Guide',
    publishedDate: '2026-12-12',
    summary:
      'Learn why starting with corners and odd-shaped notches prevents single-gap dead ends—and how to hit Par Moves for 3 Stars in Shape Craft.',
    ctaLabel: 'Practice in Shape Craft',
    ctaMode: 'SHAPECRAFT',
    sections: [
      {
        heading: '1. Lock Constrained Corners and Protrusions First',
        paragraphs: [
          'Most players grab the largest piece first and drop it in the center of a silhouette. That usually splits the remaining space into awkward pockets. Instead, scan the outer edge of the target mold for 1-tile corners, narrow necks, or stepped arches.',
          'Only a handful of polyominoes—like L-trominoes or S-tetrominoes—can wrap cleanly around a recessed notch without isolating an empty cell.',
        ],
      },
      {
        heading: '2. Spot Checkerboard Parity Before Placing T-Blocks',
        paragraphs: [
          'A classic puzzle trap comes from T-shaped tetrominoes. On an imaginary checkerboard, a T-block covers 3 squares of one color and 1 square of the other. If you have two T-blocks left and your remaining empty grid is severely unbalanced, back up one move before forcing pieces.',
        ],
        bullets: [
          'Count awkward single-cell dead ends after every placement—if even one isolated cell appears, undo immediately.',
          'Save straight 1×3 or 1×4 bars for the final edge or spine rather than blocking the middle early.',
          'In rotatable packs, rotate pieces in the tray (press R) before dragging so your Par Move count stays low.',
        ],
      },
      {
        heading: '3. Plan Zero-Redo Moves for 3 Stars',
        paragraphs: [
          'Shape Craft awards 3 Stars when you fill the entire shape at or below Par Moves without using Hints. Preview the ghost highlight cleanly over the silhouette border before releasing to avoid wasted adjustments.',
        ],
      },
    ],
  },
  {
    id: 'mirror-vault-optics-strategy',
    slug: 'mastering-45-degree-mirror-laser-puzzles',
    title: '45° Optical Mirror Logic: How to Solve Mirror Vault Chambers in Par Moves',
    readMinutes: 4,
    category: 'Mirror Vault Strategy',
    publishedDate: '2026-12-12',
    summary:
      'Trace laser beams backward from Prism Cores, use Obsidian Pillars as natural backstops, and unlock double-sided mirror loops.',
    ctaLabel: 'Enter Mirror Vault',
    ctaMode: 'MIRROR',
    sections: [
      {
        heading: '1. Trace Backward From the Hardest Prism Core',
        paragraphs: [
          'When a 6×6 or 7×7 Mirror Vault chamber has 4 to 6 Prism Cores and Obsidian Pillars blocking central rows, following the beam forward from the emitter often leads to guesswork.',
          'Pick the most isolated Prism Core—especially one tucked near a stone pillar or corner bezel—and ask which straight row or column can enter it cleanly. Working backward two turns usually reveals where a Portable Brass Mirror must sit.',
        ],
      },
      {
        heading: '2. Read Both Sides of Every 45° Brass Blade',
        paragraphs: [
          'Unlike one-way reflectors, every mirror in Mirror Vault is double-sided. A "/" blade reflects East to North and North to East, while also reflecting West to South and South to West on its opposite face.',
        ],
        bullets: [
          'In Chapter II and III chambers, check if a single Dial Mirror sits at the intersection of two Prism lines—it often handles two separate bounces.',
          'Fixed Bronze mirrors cannot be flipped or moved; align your earlier rotatable mirrors so the beam arrives at the bronze anchor from a useful perpendicular axis.',
          'Use Obsidian Pillars as clues: a cluster of pillars usually defines the safe open lane.',
        ],
      },
    ],
  },
  {
    id: '9x9-triple-clear-tactics',
    slug: 'why-9x9-block-puzzles-beat-8x8-triple-clear-strategy',
    title: '9×9 Block Strategy: Chaining Row, Column & 3×3 Box Triple Clears',
    readMinutes: 5,
    category: '9×9 Strategy',
    publishedDate: '2026-12-12',
    summary:
      'Use Sudoku-style 3×3 zones to trigger simultaneous multi-clears, preserve open 3×3 landing pads, and maximize Relic multipliers.',
    ctaLabel: 'Play Stage Run 9×9',
    ctaMode: 'ROGUELIKE',
    sections: [
      {
        heading: '1. Treat the 3×3 Shaded Boxes as Score Multipliers',
        paragraphs: [
          'Standard 8×8 block puzzles only score rows and columns. Lattice’s 9×9 grid adds nine Sudoku-style 3×3 boxes, meaning a single well-placed L-block or 2×2 square can detonate a Row + Column + Box Triple Clear in one move.',
          'Every simultaneous group clear scales your combo points steeply and fills Resonance toward 2× Overdrive turns.',
        ],
      },
      {
        heading: '2. Keep One 3×3 Anchor Clear for Large Pieces',
        paragraphs: [
          'Losses in Endless 9×9 and Stage Run rarely happen from running out of total squares—they happen when scattered singles block every 3×3 area needed for bulky 3×3 or L-pentomino tray pieces.',
        ],
        bullets: [
          'Target Blast Cores early: clearing any line or box containing a Blast Core sweeps an entire 3×3 shockwave around it.',
          'Always aim clears to sweep Prism Gems (+150 points and +1 Relic Coin) before finishing a round.',
          'In Stage Run, leftover moves convert directly into +2 Coins each—plan clean finishes rather than stalling.',
        ],
      },
    ],
  },
  {
    id: 'vault-ricochet-physics-tips',
    slug: 'vault-ricochet-angles-fever-relic-synergies',
    title: 'Vault Ricochet Guide: Bank Shots, Bucket Catches & Relic Synergies',
    readMinutes: 4,
    category: 'Brass Physics',
    publishedDate: '2026-12-12',
    summary:
      'Consistent high-score lines in Vault Ricochet: clearing upper canopies first, timing the catcher bucket, and building lethal 5-Relic combos.',
    ctaLabel: 'Launch Vault Ricochet',
    ctaMode: 'RICOCHET',
    sections: [
      {
        heading: '1. Clear Upper Canopy Bumpers Before Deep Targets',
        paragraphs: [
          'In early Sector shots, dense rings of brass pegs near the top of the vault absorb bounce energy. Firing shallow angles off the left or right brass rail lets orbs skip behind top blockers and rattle repeatedly through clustered Prism Cores.',
          'Once the upper canopy opens, gravity drops follow-up shots straight into the lower core cluster for effortless 8×+ combo chains.',
        ],
      },
      {
        heading: '2. Sync Shots With the Sliding Catcher Bucket',
        paragraphs: [
          'Landing an orb in the emerald bottom bucket awards a Free Orb (+1 shot) and +150 to +500 Fever points. Watch the bucket’s horizontal rhythm at the bottom before pulling the trigger so natural vertical rebounds drop straight into its path.',
        ],
        bullets: [
          'Pair Twin Orb with Brass Magnet so split balls curve subtly toward unhit Prism Cores.',
          'Long Sight extends the preview laser through two rebounds—ideal for bank shots in later Sectors.',
          'Unused orbs at Sector clear convert to +150 pts each (+250 with Emerald Core), turning accurate early clears into massive final scores.',
        ],
      },
    ],
  },
];
