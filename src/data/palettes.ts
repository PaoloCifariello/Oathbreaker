import type { ColorRamp } from '@/types/game';

/** Shared warm dark outline used across sprites & world for cohesive chibi art */
export const INK_DARK = '#26191b';
export const INK_SOFT = '#3c2a2c';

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

/** Curated 5-color outfit palette (more gear dyes unlockable at town Tailors/Merchants!) */
export const OUTFIT_RAMPS: ColorRamp[] = [
  { name: 'Ranger Olive', outline: '#1d2b1d', shadow: '#345233', base: '#4e7848', highlight: '#76a368' },
  { name: 'Steel Tunic', outline: '#1f2836', shadow: '#3c526e', base: '#5a789c', highlight: '#89a9cc' },
  { name: 'Wine Velvet', outline: '#33151e', shadow: '#6b2839', base: '#993b50', highlight: '#c76174' },
  { name: 'Slate Shadow', outline: '#1a1b24', shadow: '#323545', base: '#4c5166', highlight: '#727994' },
  { name: 'Arcane Indigo', outline: '#1a1933', shadow: '#35346e', base: '#52519c', highlight: '#7f7ec9' },
];

/** Starter dyes offered during creation; other dyes & fabrics are earned/purchased in-world */
export const CREATOR_OUTFIT_INDICES = [0, 1, 3, 4] as const;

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

export const WORLD_PALETTE = {
  grassDark: '#3f6e3a',
  grassMid: '#568c47',
  grassLight: '#73ab57',
  grassSun: '#93c466',

  dirtDark: '#7a573d',
  dirtMid: '#9c7352',
  dirtLight: '#bd936d',

  cobbleMortar: '#5c4b43',
  cobbleDark: '#827166',
  cobbleMid: '#a39182',
  cobbleLight: '#c4b3a3',

  plazaDark: '#998775',
  plazaMid: '#baa893',
  plazaLight: '#d9cab6',

  waterDeep: '#2c6b82',
  waterMid: '#3d8da6',
  waterLight: '#65b5c9',
  waterFoam: '#d6f0f2',

  woodDark: '#472c1e',
  woodMid: '#6e452d',
  woodLight: '#966343',
  woodTrim: '#ba855d',

  stoneWallDark: '#73655c',
  stoneWallMid: '#9e8e81',
  stoneWallLight: '#c4b5a5',
  plasterMid: '#e0d3be',
  plasterShade: '#bfb099',

  roofs: {
    terracotta: { outline: '#3b1b16', dark: '#7a3527', mid: '#a84e38', light: '#cf6f4e' },
    slate: { outline: '#1e2430', dark: '#3c485e', mid: '#566785', light: '#7b8fad' },
    moss: { outline: '#1c2b1e', dark: '#355437', mid: '#4e784d', light: '#709e6b' },
    indigo: { outline: '#1d1a33', dark: '#383463', mid: '#524d8c', light: '#7570b8' },
  },
} as const;
