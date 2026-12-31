import type { RoadVignetteDef } from '@/systems/worldMap';

/**
 * Pure declarative optional roadside vignettes (1-click skippable; max 2-3 choices).
 * Coastal-bound routes also match `node_saltwood_quay` so all 3 vignettes are testable in Pass A.
 */
export const ROAD_VIGNETTES: Array<Omit<RoadVignetteDef, 'packId'>> = [
  {
    id: 'vig_dye_peddler',
    titleKey: 'vig.dye_peddler.title',
    bodyKey: 'vig.dye_peddler.body',
    routeNodeIds: ['node_saltwood_coast', 'node_saltwood_harbor', 'node_saltwood_quay'],
    choices: [
      {
        id: 'buy_bundle',
        labelKey: 'vig.dye_peddler.c0',
        resultKey: 'vig.dye_peddler.r0',
        goldCost: 10,
        effects: [
          { type: 'addItem', itemId: 'cons_cider', qty: 1 },
          { type: 'set', fact: 'world_map.harborDyeDiscount', value: true },
        ],
      },
      {
        id: 'ask_saltwood',
        labelKey: 'vig.dye_peddler.c1',
        resultKey: 'vig.dye_peddler.r1',
      },
      {
        id: 'skip',
        labelKey: 'vig.common.keepRiding',
        isSkip: true,
      },
    ],
  },
  {
    id: 'vig_wayfarer_shrine',
    titleKey: 'vig.wayfarer_shrine.title',
    bodyKey: 'vig.wayfarer_shrine.body',
    choices: [
      {
        id: 'offer_coin',
        labelKey: 'vig.wayfarer_shrine.c0',
        resultKey: 'vig.wayfarer_shrine.r0',
        goldCost: 5,
        fullHeal: true,
        effects: [{ type: 'addItem', itemId: 'mat_runeshard', qty: 1 }],
      },
      {
        id: 'skip',
        labelKey: 'vig.common.keepRiding',
        isSkip: true,
      },
    ],
  },
  {
    id: 'vig_rumor_campfire',
    titleKey: 'vig.rumor_campfire.title',
    bodyKey: 'vig.rumor_campfire.body',
    routeNodeIds: ['node_saltwood_coast', 'node_saltwood_harbor', 'node_saltwood_quay'],
    choices: [
      {
        id: 'listen_couriers',
        labelKey: 'vig.rumor_campfire.c0',
        resultKey: 'vig.rumor_campfire.r0',
      },
      {
        id: 'skip',
        labelKey: 'vig.common.keepRiding',
        isSkip: true,
      },
    ],
  },
];
