import type { EnemyDefinition } from '@/types/game';

export const SALTWOOD_COAST_ENEMIES: EnemyDefinition[] = [
  {
    id: 'enemy_salt_corsair',
    name: 'Saltwood Corsair',
    title: 'Cliff Road Reaver',
    maxHp: 56,
    attack: 19,
    defense: 2,
    speed: 46,
    archetype: 'flanker',
    maxPosture: 3,
    weakElement: 'frost',
    rewardGold: 22,
    dropItems: ['cons_salt_flatbread'],
    appearance: {
      ancestry: 'human',
      bodyFrame: 'male',
      skinIndex: 2,
      hairStyle: 'spiky',
      hairColorIndex: 2,
      eyeColorIndex: 3,
      outfitColorIndex: 11,
      outfitStyle: 'tunic',
      cloakColorIndex: 6,
      cloakStyle: 'shoulder_cape',
      accessory: 'headband',
      weapon: 'sword',
    },
  },
];
