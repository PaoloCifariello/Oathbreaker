import { ITEMS } from './items';

const BODY_IDS = [
  'body_male_tunic',
  'body_male_shinobi_wrap',
  'body_male_brigandine',
  'body_male_hunter_coat',
  'body_female_tunic',
  'body_female_shinobi_wrap',
  'body_female_brigandine',
  'body_female_hunter_coat',
];

const HAIR_IDS = [
  'hair_ponytail',
  'hair_ponytail_back',
  'hair_spiky',
  'hair_long',
  'hair_long_back',
  'hair_topknot',
  'hair_topknot_back',
  'hair_tousled',
];

const CLOAK_IDS = [
  'cloak_cape_back',
  'cloak_cape_front',
  'cloak_long_scarf_back',
  'cloak_long_scarf_front',
  'cloak_fur_mantle_back',
  'cloak_fur_mantle_front',
  'cloak_shoulder_cape_back',
  'cloak_shoulder_cape_front',
];

const ACC_IDS = [
  'acc_wanderer_hat',
  'acc_scarf',
  'acc_circlet',
  'acc_hood',
  'acc_shinobi_mask',
  'acc_half_helm',
  'acc_headband',
  'acc_hunter_cowl',
  'acc_eyepatch',
];

const SHEATH_AND_HELD_IDS = [
  'sheath_back_greatsword',
  'sheath_back_silver_sword',
  'sheath_sword',
  'sheath_dagger',
  'sheath_dual_daggers',
  'sheath_greatsword',
  'sheath_silver_sword',
  'sheath_staff',
  'sheath_bow',
  'sheath_hammer',
  'held_sword',
  'held_dagger',
  'held_dual_daggers',
  'held_greatsword',
  'held_silver_sword',
  'held_staff',
  'held_bow',
  'held_hammer',
];

const CORE_WEAPON_IDS = ITEMS.filter((i) => i.slot === 'weapon' && i.bladeProfile && i.animStyle).map(
  (i) => i.id,
);

const SMEAR_IDS = [
  'smear_longsword',
  'smear_daggers_dual',
  'smear_greatsword',
  'smear_staff',
  'smear_bow',
];

export const CORE_ASSET_IDS: string[] = [
  ...BODY_IDS,
  ...HAIR_IDS,
  ...CLOAK_IDS,
  ...ACC_IDS,
  ...SHEATH_AND_HELD_IDS,
  ...CORE_WEAPON_IDS,
  ...SMEAR_IDS,
];

export const CORE_ASSET_MANIFESTS: string[] = CORE_ASSET_IDS.map((id) => `manifests/${id}.json`);
