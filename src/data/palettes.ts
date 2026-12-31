import type { ColorRamp } from '@/types/game';

/** Shared warm dark outline used across sprites & world for cohesive chibi art */
export const INK_DARK = '#261a1e';
export const INK_SOFT = '#3e2d33';

/** Curated 10-color hair palette (indices 0..4 preserved for existing NPCs & saves) */
export const HAIR_RAMPS: ColorRamp[] = [
  { name: 'Golden Blonde', outline: '#4d2b15', shadow: '#b36b22', base: '#e39e36', highlight: '#f9d46c' },
  { name: 'Chestnut', outline: '#2d1914', shadow: '#5b3121', base: '#874c31', highlight: '#b3714b' },
  { name: 'Obsidian Black', outline: '#12121a', shadow: '#1c1d29', base: '#2c3042', highlight: '#4b526e' },
  { name: 'Copper Auburn', outline: '#411b14', shadow: '#8c3520', base: '#c9562e', highlight: '#ec894e' },
  { name: 'Silver White', outline: '#2b2d3c', shadow: '#8e97ad', base: '#d0d8e8', highlight: '#f5f8ff' },
  { name: 'Dark Brown', outline: '#1f120d', shadow: '#382016', base: '#543324', highlight: '#7a4f3b' },
  { name: 'Ash Grey', outline: '#24262e', shadow: '#575c6b', base: '#828899', highlight: '#b2b8c9' },
  { name: 'Deep Crimson', outline: '#331016', shadow: '#6b1c29', base: '#9e2d3b', highlight: '#d45562' },
  { name: 'Midnight Blue', outline: '#121a2e', shadow: '#1e3057', base: '#324d85', highlight: '#5778b8' },
  { name: 'Plum', outline: '#26122b', shadow: '#4c2557', base: '#753c82', highlight: '#a668b5' },
];

export const CREATOR_SKIN_INDICES = [0, 1, 2, 3] as const;
export const CREATOR_HAIR_INDICES = [2, 4, 1, 0, 7, 8] as const;

/** 8 crisp, high-contrast eye colors (indices 0..3 preserved for existing NPCs & saves; 5 curated for Creator) */
export const EYE_COLORS: Array<{ id: string; name: string; color: string; iris: string }> = [
  { id: 'steel_blue', name: 'Steel Blue', color: '#2774d9', iris: '#82ccff' },
  { id: 'emerald', name: 'Emerald', color: '#1f8a4c', iris: '#6ee692' },
  { id: 'amber_gold', name: 'Amber/Gold', color: '#c97810', iris: '#ffe259' },
  { id: 'hazel_copper', name: 'Hazel Copper', color: '#7a4f25', iris: '#cf914e' },
  { id: 'dark_brown', name: 'Dark Brown', color: '#452414', iris: '#804c31' },
  { id: 'steel_grey', name: 'Steel Grey', color: '#58677a', iris: '#b0c2d6' },
  { id: 'crimson', name: 'Crimson', color: '#a81e2c', iris: '#ff6978' },
  { id: 'indigo_violet', name: 'Indigo Violet', color: '#5838b0', iris: '#ba94ff' },
];

export const CREATOR_EYE_INDICES = [4, 0, 1, 2, 6] as const;

/** Curated 12-color outfit & starter tunic palette (0..7 core; 8..9 dark coastal; 10..11 sunlit Saltwood dyes append-only) */
export const OUTFIT_RAMPS: ColorRamp[] = [
  { name: 'Forest Moss', outline: '#1d2b1d', shadow: '#2d472c', base: '#43693e', highlight: '#68915c' },
  { name: 'Slate Grey', outline: '#1f2836', shadow: '#3c526e', base: '#5a789c', highlight: '#89a9cc' },
  { name: 'Deep Crimson', outline: '#2e1118', shadow: '#5e1e2c', base: '#8c2d40', highlight: '#b84b5c' },
  { name: 'Charcoal', outline: '#14151c', shadow: '#242733', base: '#3a3e4f', highlight: '#5c6278' },
  { name: 'Slate Navy', outline: '#14182b', shadow: '#232e54', base: '#35477d', highlight: '#586fa8' },
  { name: 'Ochre', outline: '#382510', shadow: '#7d5420', base: '#b57f33', highlight: '#deb05b' },
  { name: 'Sand', outline: '#3b3226', shadow: '#7d6c56', base: '#b39d7f', highlight: '#d9c6aa' },
  { name: 'Plum', outline: '#29152b', shadow: '#4f2854', base: '#753f7a', highlight: '#a368a8' },
  { name: 'Sea-Mist Teal', outline: '#0f2126', shadow: '#1c3e47', base: '#2c5f6b', highlight: '#4b8a96' },
  { name: 'Abyssal Ink', outline: '#0d0e17', shadow: '#181a29', base: '#25293d', highlight: '#3e4563' },
  { name: 'Sun-Bleached Ochre', outline: '#3b2412', shadow: '#8c5a24', base: '#cf8e38', highlight: '#f2c46b' },
  { name: 'Adriatic Turquoise', outline: '#122930', shadow: '#1f5a69', base: '#3490a3', highlight: '#6bc4d1' },
];

export const CREATOR_TUNIC_INDICES = [3, 2, 0, 4] as const;

/** Cloak ramps (0..3 core; 4..5 dark coastal; 6..7 sunlit Saltwood dyes append-only) */
export const CLOAK_RAMPS: ColorRamp[] = [
  { name: 'Crimson Mantle', outline: '#331319', shadow: '#6e232e', base: '#a33744', highlight: '#cf5b67' },
  { name: 'Moss Cloak', outline: '#17261c', shadow: '#2b4a33', base: '#406e49', highlight: '#65996c' },
  { name: 'Midnight Cape', outline: '#141621', shadow: '#262b40', base: '#3b4261', highlight: '#5c668f' },
  { name: 'Twilight Plum', outline: '#241429', shadow: '#4c2957', base: '#734182', highlight: '#9e68ad' },
  { name: 'Sea-Mist Teal', outline: '#0f2126', shadow: '#1c3e47', base: '#2c5f6b', highlight: '#4b8a96' },
  { name: 'Abyssal Ink', outline: '#0d0e17', shadow: '#181a29', base: '#25293d', highlight: '#3e4563' },
  { name: 'Sun-Bleached Ochre', outline: '#3b2412', shadow: '#8c5a24', base: '#cf8e38', highlight: '#f2c46b' },
  { name: 'Adriatic Turquoise', outline: '#122930', shadow: '#1f5a69', base: '#3490a3', highlight: '#6bc4d1' },
];

export const LEATHER_RAMP: ColorRamp = {
  name: 'Leather',
  outline: '#261712',
  shadow: '#4a2e20',
  base: '#704731',
  highlight: '#996749',
};

export const STEEL_RAMPS: Record<number, ColorRamp> = {
  0: { name: 'Iron', outline: '#222630', shadow: '#5b6475', base: '#8c97ab', highlight: '#c9d4e6' },
  1: { name: 'Tempered Steel', outline: '#1e2736', shadow: '#65758f', base: '#9eb1cc', highlight: '#dce8f7' },
  2: { name: 'Silvered', outline: '#242a3b', shadow: '#808fa8', base: '#bccbe0', highlight: '#f2f7ff' },
  3: { name: 'Gilded Vault', outline: '#3b2612', shadow: '#996722', base: '#d99e38', highlight: '#ffe285' },
  4: { name: 'Sunforged', outline: '#451c14', shadow: '#b34625', base: '#eb7d38', highlight: '#ffd978' },
  5: { name: 'Mythic Oath', outline: '#1d1d38', shadow: '#4f5bb8', base: '#8697f0', highlight: '#e3ecff' },
};

export const RUNE_GLOW_COLORS = {
  none: null,
  fire: { core: '#ffe27a', glow: '#ff6e30' },
  frost: { core: '#dff7ff', glow: '#4cc4f0' },
  shadow: { core: '#e6b8ff', glow: '#9348e8' },
} as const;

/**
 * Cohesive hue-shifted Golden Hour world palette (Minish Cap × Stardew × Sea of Stars):
 * - Warm golden-amber sunlit highlights
 * - Calm, low-noise ground values so characters read effortlessly
 * - Cool slate-violet hue-shifted cast shadows (never flat black or harsh gray)
 */
export const WORLD_PALETTE = {
  // Hue-shifted cast shadow tones (cool violet-indigo tint against warm sunlight)
  shadowSoft: 'rgba(34, 30, 56, 0.24)',
  shadowCast: 'rgba(30, 26, 52, 0.34)',
  shadowContact: 'rgba(26, 20, 42, 0.44)',

  // Calm meadow grass ramp (warm olive-gold top -> cool pine-teal shade)
  grassShadow: '#3a5943',
  grassDark: '#4f7348',
  grassMid: '#688c4e',
  grassLight: '#82a357',
  grassSun: '#b3bd66',

  // Tree foliage ramps (richer value contrast for organic canopies)
  leafDeep: '#2b473c',
  leafDark: '#3d6346',
  leafMid: '#58824d',
  leafLight: '#7ea358',
  leafSun: '#c2c96b',

  pineDeep: '#213a3d',
  pineDark: '#2f524a',
  pineMid: '#436e56',
  pineLight: '#648f63',
  pineSun: '#99b370',

  birchDeep: '#4c5e3a',
  birchMid: '#7d944e',
  birchLight: '#a9b55c',
  birchSun: '#dfd37a',

  // Warm packed dirt (smooth golden-taupe earth)
  dirtDark: '#87674d',
  dirtMid: '#a68262',
  dirtLight: '#bf9b77',
  dirtSun: '#d6b68d',

  // Quiet, low-contrast sunlit cobblestone (calm stage underneath sprites!)
  cobbleMortar: '#8b7b6c',
  cobbleDark: '#a08f7e',
  cobbleMid: '#b5a490',
  cobbleLight: '#c9b9a3',
  cobbleSun: '#dfd1b8',

  // Warm limestone village square flagstones
  plazaMortar: '#948373',
  plazaDark: '#ad9c89',
  plazaMid: '#c4b39c',
  plazaLight: '#d8c9b0',
  plazaSun: '#eadcc3',

  // Winding brook & layered riverbanks
  bankMud: '#5e493d',
  bankStone: '#8c8075',
  waterDeep: '#2c6178',
  waterMid: '#3d7f94',
  waterLight: '#63a8b8',
  waterFoam: '#d9eff0',
  waterSun: '#fae3a7',

  // Timber & warm architecture
  woodDark: '#4d3023',
  woodMid: '#754b32',
  woodLight: '#9c6947',
  woodTrim: '#bf8b60',

  stoneWallShadow: '#665c66', // cool hue-shifted shadow stone
  stoneWallDark: '#82756e',
  stoneWallMid: '#a69688',
  stoneWallLight: '#c7b8a6',

  plasterDeep: '#ad9d94', // cool eave-overhang shadow
  plasterShade: '#cabaa8',
  plasterMid: '#e6d8c0',
  plasterSun: '#f5ebd6',

  roofs: {
    terracotta: { outline: '#3b1d1c', dark: '#78362e', mid: '#ab513a', light: '#d67851', sun: '#eba26c' },
    slate: { outline: '#1f2436', dark: '#394561', mid: '#546685', light: '#7a8fad', sun: '#a8bad1' },
    moss: { outline: '#1d2d24', dark: '#34543d', mid: '#4e754e', light: '#749c69', sun: '#a6bf7a' },
    indigo: { outline: '#1f1b38', dark: '#3a3466', mid: '#554f8f', light: '#7b74ba', sun: '#a7a0db' },
  },
} as const;
