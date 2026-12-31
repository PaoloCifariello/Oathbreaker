import fs from 'node:fs';
import path from 'node:path';
import { ENEMY_REGISTRY, ITEM_REGISTRY, NPC_REGISTRY } from '@/data/registries';
import {
  getDocumentedPaletteKeyHexes,
  getRegisteredAssetPacks,
  PALETTE_KEY_RAMPS,
  type AssetManifest,
  type PaletteKeySlot,
} from '@/systems/assets';
import type { Direction, WeaponAnimStyle } from '@/types/game';
import { inspectPngBuffer } from './assets/lib/pngCodec';

const rootDir = process.cwd();
const DIRECTIONS: Direction[] = ['down', 'left', 'right', 'up'];
const VALID_ANIM_STYLES = new Set<WeaponAnimStyle>([
  'longsword',
  'daggers_dual',
  'greatsword',
  'staff',
  'bow',
]);
const VALID_SLOTS = new Set<PaletteKeySlot>(Object.keys(PALETTE_KEY_RAMPS) as PaletteKeySlot[]);

const errors: string[] = [];
const warnings: string[] = [];

function err(msg: string): void {
  errors.push(msg);
}

const packs = getRegisteredAssetPacks();
const seenAssetIds = new Map<string, AssetManifest>();
const registeredManifestAbsPaths = new Set<string>();
let totalPngCount = 0;
let externalCount = 0;

for (const pack of packs) {
  const packDir = path.join(rootDir, 'public', 'assets', 'packs', pack.folder);

  for (const relManifest of pack.manifestPaths) {
    const manifestPath = path.join(packDir, relManifest);
    registeredManifestAbsPaths.add(manifestPath);
    const ctx = `${pack.folder}/${relManifest}`;

    if (!fs.existsSync(manifestPath)) {
      err(`[MISSING_MANIFEST] ${ctx} does not exist on disk.`);
      continue;
    }

    let manifest: AssetManifest;
    try {
      manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as AssetManifest;
    } catch (e) {
      err(`[BAD_JSON] ${ctx}: ${e instanceof Error ? e.message : String(e)}`);
      continue;
    }

    if (!manifest.id) {
      err(`[MISSING_ID] ${ctx}: manifest.id is required.`);
      continue;
    }
    if (seenAssetIds.has(manifest.id)) {
      err(`[DUPLICATE_ASSET_ID] Duplicate asset id "${manifest.id}" in ${ctx}.`);
    }
    seenAssetIds.set(manifest.id, manifest);

    if (manifest.source !== 'generated' && manifest.source !== 'external') {
      err(`[BAD_SOURCE] ${ctx}: source must be "generated" or "external".`);
    }
    if (manifest.source === 'external') {
      externalCount++;
    }

    // 1. Verify PNG exists & parses cleanly
    const pngPath = path.join(packDir, manifest.sheet);
    if (!fs.existsSync(pngPath)) {
      err(`[MISSING_PNG] ${ctx}: sheet "${manifest.sheet}" not found at ${pngPath}.`);
      continue;
    }
    const png = inspectPngBuffer(fs.readFileSync(pngPath));
    if (!png.valid) {
      err(`[CORRUPT_PNG] ${ctx} (${manifest.sheet}): ${png.error}`);
      continue;
    }
    totalPngCount++;

    // 2. Verify frame grid matches PNG dimensions exactly
    if (manifest.frameWidth <= 0 || manifest.frameHeight <= 0) {
      err(`[BAD_FRAME_SIZE] ${ctx}: frameWidth/frameHeight must be > 0.`);
    } else {
      if (png.width % manifest.frameWidth !== 0 || png.height % manifest.frameHeight !== 0) {
        err(
          `[GRID_MISMATCH] ${ctx}: PNG ${png.width}x${png.height} is not divisible by ${manifest.frameWidth}x${manifest.frameHeight}.`,
        );
      }
      if (png.width / manifest.frameWidth !== manifest.columns) {
        err(
          `[COLS_MISMATCH] ${ctx}: PNG width/frameWidth=${png.width / manifest.frameWidth} !== columns=${manifest.columns}.`,
        );
      }
      if (png.height / manifest.frameHeight !== manifest.rows) {
        err(
          `[ROWS_MISMATCH] ${ctx}: PNG height/frameHeight=${png.height / manifest.frameHeight} !== rows=${manifest.rows}.`,
        );
      }
    }

    const totalFrames = manifest.columns * manifest.rows;

    // 3. Verify animations & frame indices stay inside bounds
    if (!manifest.animations || Object.keys(manifest.animations).length === 0) {
      err(`[NO_ANIMS] ${ctx}: manifest must declare animations.`);
    } else {
      for (const [animName, anim] of Object.entries(manifest.animations)) {
        if (!Array.isArray(anim.frames) || anim.frames.length === 0) {
          err(`[EMPTY_ANIM] ${ctx}: animation "${animName}" has no frames.`);
          continue;
        }
        for (const f of anim.frames) {
          if (!Number.isInteger(f) || f < 0 || f >= totalFrames) {
            err(
              `[FRAME_OOB] ${ctx}: animation "${animName}" frame ${f} is out of bounds [0..${totalFrames - 1}].`,
            );
          }
        }
        if (
          anim.hitFrame !== undefined &&
          (!Number.isInteger(anim.hitFrame) || anim.hitFrame < 0 || anim.hitFrame >= anim.frames.length)
        ) {
          err(
            `[BAD_HIT_FRAME] ${ctx}: animation "${animName}" hitFrame ${anim.hitFrame} out of range [0..${anim.frames.length - 1}].`,
          );
        }
      }
    }

    // 4. Category-specific facing directions, animStyle & anchor requirements
    if (manifest.category === 'character_layer' || manifest.category === 'npc') {
      for (const dir of DIRECTIONS) {
        if (!manifest.animations[`idle_${dir}`]) err(`[MISSING_ANIM] ${ctx}: missing idle_${dir}.`);
        if (!manifest.animations[`walk_${dir}`]) err(`[MISSING_ANIM] ${ctx}: missing walk_${dir}.`);
      }
    } else if (manifest.category === 'enemy') {
      for (const dir of DIRECTIONS) {
        for (const state of ['idle', 'walk', 'windup', 'attack', 'hit']) {
          if (!manifest.animations[`${state}_${dir}`]) {
            err(`[MISSING_ANIM] ${ctx}: missing ${state}_${dir}.`);
          }
        }
        if (manifest.animations[`attack_${dir}`]?.hitFrame === undefined) {
          err(`[MISSING_HIT_FRAME] ${ctx}: attack_${dir} must specify hitFrame.`);
        }
      }
    } else if (manifest.category === 'weapon') {
      if (!manifest.animStyle || !VALID_ANIM_STYLES.has(manifest.animStyle)) {
        err(`[BAD_ANIM_STYLE] ${ctx}: weapon missing valid animStyle.`);
      }
      for (const dir of DIRECTIONS) {
        if (!manifest.animations[`idle_${dir}`]) err(`[MISSING_ANIM] ${ctx}: missing idle_${dir}.`);
        const sw = manifest.animations[`swing_${dir}`];
        if (!sw) err(`[MISSING_ANIM] ${ctx}: missing swing_${dir}.`);
        else if (sw.hitFrame === undefined) err(`[MISSING_HIT_FRAME] ${ctx}: swing_${dir} must specify hitFrame.`);
      }
    } else if (manifest.category === 'smear') {
      if (!manifest.animStyle || !VALID_ANIM_STYLES.has(manifest.animStyle)) {
        err(`[BAD_ANIM_STYLE] ${ctx}: smear missing valid animStyle.`);
      }
      for (const tier of [1, 2, 3]) {
        for (const v of [0, 1, 2]) {
          for (const dir of DIRECTIONS) {
            const k = `t${tier}_v${v}_${dir}`;
            if (!manifest.animations[k]) err(`[MISSING_ANIM] ${ctx}: missing smear animation ${k}.`);
          }
        }
      }
    }

    // Anchors validation (required on characters, NPCs, enemies, weapons, smears, fx; omitted on ui_map)
    if (manifest.category !== 'ui_map') {
      if (!manifest.anchors) {
        err(`[MISSING_ANCHORS] ${ctx}: anchors map is required.`);
      } else {
        for (const dir of DIRECTIONS) {
          const a = manifest.anchors[dir];
          if (!a) {
            err(`[MISSING_ANCHOR_DIR] ${ctx}: missing anchors.${dir}.`);
            continue;
          }
          if (
            !a.handPivot ||
            !a.headPivot ||
            !a.backSheathPivot ||
            !a.smearOffset ||
            !a.vfxTierAnchor ||
            typeof a.zOrder !== 'number'
          ) {
            err(`[INCOMPLETE_ANCHOR] ${ctx}: anchors.${dir} missing handPivot/headPivot/backSheathPivot/smearOffset/zOrder/vfxTierAnchor.`);
          }
        }
      }
    }

    // 5. Palette key hex codes must match documented PALETTE_KEY_RAMPS verbatim
    if (manifest.paletteKeyMap) {
      for (const [slotRaw, mapping] of Object.entries(manifest.paletteKeyMap)) {
        const slot = slotRaw as PaletteKeySlot;
        if (!VALID_SLOTS.has(slot)) {
          err(`[BAD_PALETTE_SLOT] ${ctx}: unknown paletteKeyMap slot "${slotRaw}".`);
          continue;
        }
        const documented = getDocumentedPaletteKeyHexes(slot);
        for (const [tone, hex] of Object.entries(mapping ?? {})) {
          if (documented[tone] !== hex) {
            err(
              `[BAD_PALETTE_HEX] ${ctx}: paletteKeyMap.${slot}.${tone}="${hex}" does not match documented key "${documented[tone]}".`,
            );
          }
        }
      }
    }
  }
}

// 6. Cross-registry coverage: every NPC, enemy, weapon & animStyle smear must have a registered asset!
for (const npc of Object.values(NPC_REGISTRY)) {
  if (!seenAssetIds.has(npc.id)) {
    err(`[UNMAPPED_NPC] NPC "${npc.id}" has no registered PNG/JSON asset manifest.`);
  }
}
for (const enemy of Object.values(ENEMY_REGISTRY)) {
  if (!seenAssetIds.has(enemy.id)) {
    err(`[UNMAPPED_ENEMY] Enemy "${enemy.id}" has no registered PNG/JSON asset manifest.`);
  }
}
for (const item of Object.values(ITEM_REGISTRY)) {
  if (item.slot === 'weapon' && item.bladeProfile && item.animStyle) {
    if (!seenAssetIds.has(item.id)) {
      err(`[UNMAPPED_WEAPON] Weapon "${item.id}" has no registered 40x40 PNG/JSON asset manifest.`);
    }
  }
}
for (const style of VALID_ANIM_STYLES) {
  if (!seenAssetIds.has(`smear_${style}`)) {
    err(`[UNMAPPED_SMEAR] Missing smear manifest "smear_${style}".`);
  }
}

// 7. Orphaned manifest check on disk under public/assets/packs/*/manifests/
const packsRoot = path.join(rootDir, 'public', 'assets', 'packs');
if (fs.existsSync(packsRoot)) {
  for (const folder of fs.readdirSync(packsRoot)) {
    const manDir = path.join(packsRoot, folder, 'manifests');
    if (!fs.existsSync(manDir)) continue;
    for (const file of fs.readdirSync(manDir)) {
      if (!file.endsWith('.json')) continue;
      const abs = path.join(manDir, file);
      if (!registeredManifestAbsPaths.has(abs)) {
        err(`[ORPHAN_MANIFEST] public/assets/packs/${folder}/manifests/${file} is not registered in any asset pack.`);
      }
    }
  }
}

console.log('============================================================');
console.log('Oath & Vault — PNG/JSON Asset & Animation Validator');
console.log('============================================================');
console.log(`Asset packs:      ${packs.length} (${packs.map((p) => p.folder).join(', ')})`);
console.log(`Manifests / PNGs: ${seenAssetIds.size} manifests · ${totalPngCount} valid PNGs`);
console.log(`External locked:  ${externalCount}`);
console.log(`Warnings:         ${warnings.length}`);
console.log(`Errors:           ${errors.length}`);

if (errors.length > 0) {
  console.error('\nErrors:');
  for (const e of errors) console.error(`  ✗ ${e}`);
  process.exit(1);
}

console.log('\n✓ All pack PNG sheets, manifests, anchors, palette keys, and registry links passed with 0 errors.');
