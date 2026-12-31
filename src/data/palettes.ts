import type { ColorRamp } from '@/types/game';

/** Shared warm dark outline used across sprites & world for cohesive chibi art */
export const INK_DARK = '#261a1e';
export const INK_SOFT = '#3e2d33';

/** Tight, curated 5-color hair palette (first 4 shown in Character Creator; Silver reserved for NPCs/unlocks) */
export const HAIR_RAMPS: ColorRamp[] = [
  { name: 'Sunburst Gold', outline: '#4d2b15', shadow: '#b36b22', base: '#e39e36', highlight: '#f9d46c' },
  { name: 'Chestnut', outline: '#2d1914', shadow: '#5b3121', base: '#874c31', highlight: '#b3714b' },
  { name: 'Raven Ink', outline: '#181722', shadow: '#272a3d', base: '#3b415e', highlight: '#5c668c' },
  { name: 'Copper Ember', outline: '#411b14', shadow: '#8c3520', base: '#c9562e', highlight: '#ec894e' },
  { name: 'Moon Silver', outline: '#2b2d3c', shadow: '#7d859c', base: '#bac4d9', highlight: '#edf2fa' },
];

export const CREATOR_HAIR_INDICES = [0, 1, 2, 3] as const;

export const EYE_COLORS: Array<{ name: string; color: string; iris: string }> = [
  { name: 'Cobalt', color: '#2b61b8', iris: '#73b4ff' },
  { name: 'Emerald', color: '#267848', iris: '#6fd189' },
  { name: 'Amber', color: '#a85f1b', iris: '#f2b84b' },
  { name: 'Hazel', color: '#5c4228', iris: '#a68256' },
];

/** Curated 5-color outfit palette (unlocked & recolored at town Tailors/Merchants) */
export const OUTFIT_RAMPS: ColorRamp[] = [
  { name: 'Ranger Olive', outline: '#1d2b1d', shadow: '#345233', base: '#4e7848', highlight: '#76a368' },
  { name: 'Steel Tunic', outline: '#1f2836', shadow: '#3c526e', base: '#5a789c', highlight: '#89a9cc' },
  { name: 'Wine Velvet', outline: '#33151e', shadow: '#6b2839', base: '#993b50', highlight: '#c76174' },
  { name: 'Slate Shadow', outline: '#1a1b24', shadow: '#323545', base: '#4c5166', highlight: '#727994' },
  { name: 'Arcane Indigo', outline: '#1a1933', shadow: '#35346e', base: '#52519c', highlight: '#7f7ec9' },
];

export const CLOAK_RAMPS: ColorRamp[] = [
  { name: 'Crimson Mantle', outline: '#331319', shadow: '#6e232e', base: '#a33744', highlight: '#cf5b67' },
  { name: 'Moss Cloak', outline: '#17261c', shadow: '#2b4a33', base: '#406e49', highlight: '#65996c' },
  { name: 'Midnight Cape', outline: '#141621', shadow: '#262b40', base: '#3b4261', highlight: '#5c668f' },
  { name: 'Twilight Plum', outline: '#241429', shadow: '#4c2957', base: '#734182', highlight: '#9e68ad' },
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
