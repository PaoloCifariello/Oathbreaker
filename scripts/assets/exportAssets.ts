import {
  bakeAlderbrookNpcs,
  bakeAllEnemies,
  bakeCoreHeroLayers,
  bakeSaltwoodCoastNpcs,
  bakeShadowCellarNpcs,
} from './bakers/characterBaker';
import { bakeSaltwoodCoastFx } from './bakers/saltwoodCoastBaker';
import { bakeShadowCellarFx } from './bakers/shadowFxBaker';
import { bakeAllWeaponsAndSmears } from './bakers/weaponBaker';
import { bakeWorldMapParchment } from './bakers/worldMapBaker';

const rootDir = process.cwd();
const force = process.argv.includes('--force');

const results = [
  ...bakeCoreHeroLayers(rootDir, force),
  ...bakeAlderbrookNpcs(rootDir, force),
  ...bakeShadowCellarNpcs(rootDir, force),
  ...bakeSaltwoodCoastNpcs(rootDir, force),
  ...bakeAllEnemies(rootDir, force),
  ...bakeAllWeaponsAndSmears(rootDir, force),
  ...bakeShadowCellarFx(rootDir, force),
  ...bakeSaltwoodCoastFx(rootDir, force),
  ...bakeWorldMapParchment(rootDir, force),
];

const written = results.filter((r) => r.status === 'written').length;
const unchanged = results.filter((r) => r.status === 'unchanged').length;
const skippedExternal = results.filter((r) => r.status === 'skipped_external');

const byPack = new Map<string, number>();
for (const r of results) {
  byPack.set(r.packFolder, (byPack.get(r.packFolder) ?? 0) + 1);
}

console.log('============================================================');
console.log('Oath & Vault — Offline Asset & Animation Baker');
console.log('============================================================');
console.log(`Total sheets:      ${results.length} (${Array.from(byPack.entries()).map(([k, v]) => `${k}: ${v}`).join(', ')})`);
console.log(`Written:           ${written}`);
console.log(`Unchanged:         ${unchanged}`);
console.log(`Skipped external:  ${skippedExternal.length}${force ? ' (--force active)' : ''}`);
if (skippedExternal.length > 0) {
  for (const s of skippedExternal) {
    console.log(`  [locked external] ${s.packFolder}/${s.id}`);
  }
}
console.log('\n✓ Deterministic PNG sheets and sorted JSON manifests exported.');
