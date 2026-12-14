// Emberbanner — every tuning number, class, terrain rule and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const VIEW = { width: 1280, height: 720 };
export const BOARD = { x: 24, y: 116, cols: 10, rows: 8, tile: 68 };
export const PANEL = { x: 724, y: 116, width: 532, height: 544 };

// Terrain codes used by MAP rows. move = movement points to enter the tile
// (Infinity = impassable), cover = hit-chance penalty for a defender standing
// there, armour = extra damage soaked, blocksSight stops ranged attacks.
export const TERRAIN = {
  '.': { name: 'Meadow', move: 1, cover: 0, armour: 0, blocksSight: false,
         blurb: 'Open ground. No cover — fast, but exposed.' },
  'F': { name: 'Pine Forest', move: 2, cover: 25, armour: 2, blocksSight: true,
         blurb: 'Cover: attackers suffer -25% hit and -2 damage. Costs 2 to enter, blocks sight.' },
  '^': { name: 'Hill', move: 2, cover: 0, armour: 0, blocksSight: false, high: true,
         blurb: 'High ground: +10% hit, +1 damage, +1 range for ranged units. Costs 2 to climb.' },
  '~': { name: 'River', move: Infinity, cover: 0, armour: 0, blocksSight: false,
         blurb: 'Deep water. Nobody can enter or cross here.' },
  'R': { name: 'Ruins', move: 2, cover: 15, armour: 1, blocksSight: true,
         blurb: 'Broken walls: -15% to be hit, -1 damage. Costs 2 to enter, blocks sight.' },
};

export const MAP = [
  '.F..^^.F..',
  '...R..F.~~',
  'F....R..~.',
  '..^.FF.^..',
  '.R..F...R.',
  '~~...^.F..',
  '.~.F..R..F',
  '....^^..F.',
];

// Unit classes. range is [min, max] in Manhattan tiles; acc is base hit %;
// evade subtracts from attackers' hit chance; speed sets initiative order.
export const CLASSES = {
  knight:   { label: 'Knight',   hp: 44, atk: 13, armour: 4, move: 3, range: [1, 1], acc: 90, evade: 0,  speed: 6,
              ability: { name: 'Shield Wall', cooldown: 3,
                         blurb: 'You and adjacent allies gain Guard (+3 armour) until your next turn.' } },
  archer:   { label: 'Archer',   hp: 30, atk: 11,  armour: 1, move: 4, range: [2, 4], acc: 88, evade: 8,  speed: 9,
              ability: { name: 'Volley', cooldown: 3,
                         blurb: 'Rain arrows: 70% damage to the target and every enemy beside it, +10% hit, no counter.' } },
  mage:     { label: 'Mage',     hp: 28, atk: 14, armour: 0, move: 3, range: [2, 3], acc: 84, evade: 5,  speed: 7,
              ability: { name: 'Fireball', cooldown: 3,
                         blurb: 'Explodes in a cross: full damage to all units there, ignores cover. Allies burn too!' } },
  healer:   { label: 'Healer',   hp: 32, atk: 7,  armour: 1, move: 4, range: [1, 1], acc: 85, evade: 5,  speed: 8,
              ability: { name: 'Mend', cooldown: 2,
                         blurb: 'Restore 13 HP to an ally within 3 tiles.' } },
  brute:    { label: 'Brute',    hp: 34, atk: 10, armour: 3, move: 3, range: [1, 1], acc: 84, evade: 0,  speed: 5 },
  skirmisher:{ label: 'Skirmisher', hp: 20, atk: 8, armour: 1, move: 5, range: [1, 1], acc: 90, evade: 14, speed: 11 },
  hound:    { label: 'War Hound', hp: 16, atk: 7, armour: 0, move: 6, range: [1, 1], acc: 88, evade: 16, speed: 12 },
  arbalist: { label: 'Arbalist', hp: 20, atk: 9, armour: 1, move: 3, range: [2, 4], acc: 86, evade: 5,  speed: 7 },
  hexer:    { label: 'Hexer',    hp: 18, atk: 9, armour: 0, move: 3, range: [2, 3], acc: 85, evade: 6,  speed: 8 },
  spearman: { label: 'Spearman', hp: 26, atk: 9, armour: 2, move: 4, range: [1, 1], acc: 88, evade: 4,  speed: 7 },
};

// Starting roster: [class, name, col, row]. Heroes west, the Ashen Company east.
export const HEROES = [
  ['knight', 'Bram', 2, 3],
  ['archer', 'Sella', 1, 2],
  ['mage', 'Corin', 1, 4],
  ['healer', 'Mira', 0, 3],
];
export const ENEMIES = [
  ['brute', 'Ghor', 7, 3],
  ['skirmisher', 'Vex', 8, 2],
  ['hound', 'Rusk', 8, 4],
  ['arbalist', 'Tamm', 9, 3],
  ['hexer', 'Odessa', 8, 6],
  ['spearman', 'Pell', 7, 5],
];

export const FLANK_HIT = 15;    // an ally beside the target steadies your aim
export const FLANK_DMG = 2;
export const HILL_HIT = 10;
export const HILL_DMG = 1;
export const GUARD_ARMOUR = 3;
export const HEAL_AMOUNT = 13;
export const COUNTER_SCALE = 0.55; // counterattacks hit softer than a full swing

export const PALETTE = {
  ink: '#f3ead8', dim: '#b8ab90', faint: '#8d8168',
  bg0: '#171a26', bg1: '#232839', panel: '#262c40', panelEdge: '#3d4666',
  gold: '#e8b64c', goldBright: '#ffd97a',
  hero: '#4fa3e3', heroDark: '#1d4e79', enemy: '#e35d4f', enemyDark: '#7c2a20',
  move: '#57b6ff', attack: '#ff6a55', ability: '#c792ff', heal: '#63e6a4',
  good: '#63e6a4', bad: '#ff7a66',
};
