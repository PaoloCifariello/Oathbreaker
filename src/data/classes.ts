import type { HeroClassDefinition, HeroClassId } from '@/types/game';

/**
 * The 4 iconic playable hero classes of Oath & Vault.
 * Additional outfits, gear colors, cloaks, and headgear can be bought, dyed,
 * and forged in towns as you progress.
 */
export const HERO_CLASSES: HeroClassDefinition[] = [
  {
    id: 'knight',
    name: 'Knight',
    subtitle: 'Steel & Oath',
    tagline: 'A stalwart human swordfighter clad in tempered pauldrons and road-worn mail.',
    perkName: 'Iron Resolve',
    perkDescription: 'More forgiving parry timing in combat and extra resilience against heavy blows.',
    defaultOutfitColorIndex: 1, // Steel Tunic
    defaultCloakColorIndex: 0, // Crimson Mantle
    defaultAccessory: 'none',
    defaultWeapon: 'sword',
    hasPauldrons: true,
  },
  {
    id: 'wizard',
    name: 'Witch / Wizard',
    subtitle: 'Arcane & Runes',
    tagline: 'A sharp-minded spellcaster armed with a crystal-tipped staff and wide-brimmed hat.',
    perkName: 'Runesense',
    perkDescription: 'Feels hidden Vault inscriptions nearby and amplifies Fire, Frost, and Shadow runes.',
    defaultOutfitColorIndex: 4, // Royal Indigo
    defaultCloakColorIndex: 3, // Twilight Plum
    defaultAccessory: 'wanderer_hat',
    defaultWeapon: 'staff',
  },
  {
    id: 'assassin',
    name: 'Assassin',
    subtitle: 'Shadow & Dirk',
    tagline: 'A quiet, agile shinobi-style blade who strikes first and slips through locked alleys.',
    perkName: 'First Strike',
    perkDescription: 'Deadlier preemptive ambush crits and sharper eyes for loose tongues and hidden catches.',
    defaultOutfitColorIndex: 3, // Slate Rogue
    defaultCloakColorIndex: 2, // Midnight Cape
    defaultAccessory: 'shinobi_mask',
    defaultWeapon: 'dagger',
  },
  {
    id: 'ranger',
    name: 'Ranger',
    subtitle: 'Bow & Wilds',
    tagline: 'A keen-eyed frontier hunter carrying a recurve bow and moss-dyed traveler’s hood.',
    perkName: 'Trailcraft',
    perkDescription: 'Reads tracks, scents, and ambushes effortlessly across woods, ruins, and hills.',
    defaultOutfitColorIndex: 0, // Ranger Olive
    defaultCloakColorIndex: 1, // Moss Cloak
    defaultAccessory: 'hood',
    defaultWeapon: 'bow',
  },
];

export const HERO_CLASS_BY_ID: Record<HeroClassId, HeroClassDefinition> = Object.fromEntries(
  HERO_CLASSES.map((c) => [c.id, c]),
) as Record<HeroClassId, HeroClassDefinition>;
