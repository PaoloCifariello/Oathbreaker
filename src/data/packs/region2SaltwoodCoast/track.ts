import type { DisciplineTrackDef } from '@/systems/abilities';

export const REGION2_SALTWOOD_PACK_ID = 'pack-region2-saltwood-coast';

export const ARCANE_RUNE_TRACK: DisciplineTrackDef = {
  id: 'arcane_rune',
  packId: REGION2_SALTWOOD_PACK_ID,
  mentorNpcId: 'npc_orla',
  nameKey: 'track.arcane_rune.name',
  taglineKey: 'track.arcane_rune.tagline',
  accentHex: '#45b8d4',
  techniques: [
    {
      id: 'tech_staff_focus',
      trackId: 'arcane_rune',
      kind: 'passive_form',
      nameKey: 'tech.staff_focus.name',
      shortDescKey: 'tech.staff_focus.desc',
      iconId: 'staff_focus',
      unlockFact: 'saltwood.lesson1Done',
      cooldownMs: 0,
      synergyAnimStyles: ['staff'],
      tierNotes: [
        { tier: 1, summaryKey: 'tech.staff_focus.t1' },
        { tier: 2, summaryKey: 'tech.staff_focus.t2' },
        { tier: 3, summaryKey: 'tech.staff_focus.t3' },
      ],
    },
    {
      id: 'tech_rune_lance',
      trackId: 'arcane_rune',
      kind: 'active',
      nameKey: 'tech.rune_lance.name',
      shortDescKey: 'tech.rune_lance.desc',
      iconId: 'rune_lance',
      unlockFact: 'saltwood.lesson2Done',
      cooldownMs: 5500,
      tierNotes: [
        { tier: 1, summaryKey: 'tech.rune_lance.t1' },
        { tier: 2, summaryKey: 'tech.rune_lance.t2' },
        { tier: 3, summaryKey: 'tech.rune_lance.t3' },
      ],
    },
    {
      id: 'tech_aegis_ward',
      trackId: 'arcane_rune',
      kind: 'active',
      nameKey: 'tech.aegis_ward.name',
      shortDescKey: 'tech.aegis_ward.desc',
      iconId: 'aegis_ward',
      unlockFact: 'saltwood.lesson3Done',
      cooldownMs: 11000,
      tierNotes: [
        { tier: 1, summaryKey: 'tech.aegis_ward.t1' },
        { tier: 2, summaryKey: 'tech.aegis_ward.t2' },
        { tier: 3, summaryKey: 'tech.aegis_ward.t3' },
      ],
    },
    {
      id: 'tech_resonance_burst',
      trackId: 'arcane_rune',
      kind: 'active',
      nameKey: 'tech.resonance_burst.name',
      shortDescKey: 'tech.resonance_burst.desc',
      iconId: 'resonance_burst',
      unlockFact: 'saltwood.vault2RevealWitnessed',
      cooldownMs: 14000,
      synergyAnimStyles: ['staff'],
      tierNotes: [
        { tier: 1, summaryKey: 'tech.resonance_burst.t1' },
        { tier: 2, summaryKey: 'tech.resonance_burst.t2' },
        { tier: 3, summaryKey: 'tech.resonance_burst.t3' },
      ],
    },
  ],
};
