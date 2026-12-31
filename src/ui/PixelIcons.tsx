import { CLOAK_RAMPS, OUTFIT_RAMPS } from '@/data/palettes';
import { renderWeaponIconDataUrl } from '@/game/art/weaponRenderer';
import { useAssetsReady } from '@/systems/assets';
import type { GearSlot, ItemDefinition, RuneElement } from '@/types/game';

interface IconProps {
  size?: number;
  className?: string;
}

/** Crisp 16x16 pixel-art SVG icons (shapeRendering="crispEdges") for RPG menus & shops */
export function SlotPixelIcon({ slot, size = 16, className = '' }: { slot: GearSlot } & IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={`pixel-icon ${className}`}
      aria-hidden="true"
    >
      {slot === 'weapon' && (
        <>
          <rect x="11" y="2" width="3" height="3" fill="#e3efff" />
          <rect x="9" y="4" width="3" height="3" fill="#b3c4de" />
          <rect x="7" y="6" width="3" height="3" fill="#8b9db8" />
          <rect x="4" y="8" width="5" height="2" fill="#e3ad42" />
          <rect x="3" y="10" width="2" height="3" fill="#754b32" />
          <rect x="2" y="12" width="2" height="2" fill="#e3ad42" />
        </>
      )}
      {slot === 'armor' && (
        <>
          <rect x="4" y="2" width="8" height="2" fill="#c9b89c" />
          <rect x="2" y="4" width="12" height="4" fill="#5a789c" />
          <rect x="4" y="4" width="8" height="9" fill="#476282" />
          <rect x="5" y="4" width="2" height="8" fill="#7fa1c7" />
          <rect x="4" y="9" width="8" height="2" fill="#754b32" />
          <rect x="7" y="9" width="2" height="2" fill="#f2ca5c" />
        </>
      )}
      {slot === 'headgear' && (
        <>
          <rect x="7" y="2" width="3" height="2" fill="#5e6d96" />
          <rect x="5" y="4" width="6" height="4" fill="#3b4461" />
          <rect x="5" y="8" width="6" height="2" fill="#d9a441" />
          <rect x="2" y="10" width="12" height="2" fill="#2b3247" />
          <rect x="3" y="9" width="10" height="1" fill="#4f5b80" />
        </>
      )}
      {slot === 'cloak' && (
        <>
          <rect x="4" y="2" width="8" height="2" fill="#e3ad42" />
          <rect x="3" y="4" width="10" height="9" fill="#a33744" />
          <rect x="4" y="4" width="3" height="8" fill="#cf5b67" />
          <rect x="10" y="5" width="3" height="8" fill="#6e232e" />
          <rect x="2" y="11" width="12" height="2" fill="#6e232e" />
        </>
      )}
    </svg>
  );
}

/**
 * Renders an authentic 16x16 pixel-art gear/item icon matching the item's actual sprite layer
 * (weapon type, outfit silhouette & ramp, headgear silhouette, cloak silhouette & ramp).
 */
export function ItemPixelIcon({
  item,
  size = 20,
  className = '',
  upgradeLevel = 0,
  rune = 'none',
}: { item: ItemDefinition; upgradeLevel?: number; rune?: RuneElement } & IconProps) {
  const assetsReady = useAssetsReady();

  // Weapons render directly from the shared tightly-cropped baked PNG weapon sheets when loaded!
  if (assetsReady && item.slot === 'weapon' && item.bladeProfile) {
    const pngUrl = renderWeaponIconDataUrl(item.id, item.bladeProfile, upgradeLevel, rune);
    if (pngUrl) {
      return (
        <img
          src={pngUrl}
          alt={item.name}
          width={size}
          height={size}
          className={`pixel-icon ${className}`}
          style={{ imageRendering: 'pixelated', objectFit: 'contain' }}
          draggable={false}
        />
      );
    }
  }

  const wrap = (children: React.ReactNode) => (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={`pixel-icon ${className}`}
      aria-hidden="true"
    >
      {children}
    </svg>
  );

  // ---------------- WEAPONS ----------------
  if (item.slot === 'weapon') {
    if (item.visualWeapon === 'dual_daggers') {
      return wrap(
        <>
          <rect x="3" y="2" width="2" height="4" fill="#e3efff" />
          <rect x="4" y="5" width="2" height="4" fill="#8c97ab" />
          <rect x="4" y="9" width="3" height="2" fill="#c93842" />
          <rect x="5" y="11" width="2" height="2" fill="#2b2630" />
          <rect x="11" y="2" width="2" height="4" fill="#e3efff" />
          <rect x="10" y="5" width="2" height="4" fill="#8c97ab" />
          <rect x="9" y="9" width="3" height="2" fill="#c93842" />
          <rect x="9" y="11" width="2" height="2" fill="#2b2630" />
        </>,
      );
    }
    if (item.visualWeapon === 'greatsword') {
      return wrap(
        <>
          <rect x="11" y="1" width="3" height="3" fill="#ffffff" />
          <rect x="9" y="3" width="4" height="4" fill="#c9d4e6" />
          <rect x="6" y="6" width="4" height="4" fill="#8c97ab" />
          <rect x="3" y="8" width="7" height="2" fill="#e3ad42" />
          <rect x="3" y="10" width="3" height="3" fill="#754b32" />
          <rect x="1" y="12" width="3" height="3" fill="#f2ca5c" />
        </>,
      );
    }
    if (item.visualWeapon === 'silver_sword') {
      return wrap(
        <>
          <rect x="12" y="1" width="2" height="3" fill="#ffffff" />
          <rect x="10" y="3" width="3" height="3" fill="#eef5ff" />
          <rect x="8" y="5" width="3" height="3" fill="#c9d9ed" />
          <rect x="6" y="7" width="3" height="3" fill="#9eb4cf" />
          <rect x="4" y="8" width="2" height="2" fill="#eef5ff" />
          <rect x="5" y="9" width="4" height="2" fill="#b3c4de" />
          <rect x="3" y="11" width="2" height="2" fill="#3b3036" />
          <rect x="2" y="12" width="2" height="2" fill="#ffffff" />
        </>,
      );
    }
    if (item.visualWeapon === 'staff') {
      return wrap(
        <>
          <rect x="7" y="5" width="2" height="10" fill="#855434" />
          <rect x="8" y="5" width="1" height="10" fill="#54331d" />
          <rect x="5" y="2" width="6" height="4" fill="#48b8d6" />
          <rect x="6" y="3" width="3" height="2" fill="#dffaff" />
          <rect x="6" y="6" width="4" height="1" fill="#e3ad42" />
        </>,
      );
    }
    if (item.visualWeapon === 'bow') {
      return wrap(
        <>
          <rect x="5" y="2" width="2" height="12" fill="#9c6947" />
          <rect x="7" y="2" width="2" height="2" fill="#bf8b60" />
          <rect x="7" y="12" width="2" height="2" fill="#754b32" />
          <rect x="9" y="3" width="1" height="10" fill="#efe4cc" />
          <rect x="4" y="7" width="8" height="1" fill="#c9d4e6" />
        </>,
      );
    }
    if (item.visualWeapon === 'dagger') {
      return wrap(
        <>
          <rect x="10" y="3" width="2" height="3" fill="#dce8f7" />
          <rect x="8" y="5" width="3" height="3" fill="#8c97ab" />
          <rect x="6" y="8" width="4" height="2" fill="#d9a441" />
          <rect x="4" y="10" width="3" height="3" fill="#5e3a28" />
        </>,
      );
    }
    return <SlotPixelIcon slot="weapon" size={size} className={className} />;
  }

  // ---------------- ARMOR / OUTFITS ----------------
  if (item.slot === 'armor') {
    const ramp = OUTFIT_RAMPS[item.visualOutfitColorIndex ?? 0] ?? OUTFIT_RAMPS[0]!;
    if (item.visualOutfitStyle === 'shinobi_wrap') {
      return wrap(
        <>
          <rect x="4" y="2" width="8" height="2" fill="#272b3d" />
          <rect x="2" y="4" width="12" height="4" fill={ramp.base} />
          <rect x="4" y="4" width="8" height="9" fill={ramp.shadow} />
          <rect x="5" y="4" width="2" height="5" fill={ramp.highlight} />
          <rect x="4" y="9" width="8" height="2" fill="#b83545" />
          <rect x="6" y="9" width="2" height="4" fill="#e35d6c" />
        </>,
      );
    }
    if (item.visualOutfitStyle === 'brigandine') {
      return wrap(
        <>
          <rect x="1" y="3" width="4" height="4" fill="#9eb1cc" />
          <rect x="11" y="3" width="4" height="4" fill="#6e7c94" />
          <rect x="4" y="3" width="8" height="10" fill={ramp.base} />
          <rect x="5" y="4" width="1" height="1" fill="#eef5ff" />
          <rect x="10" y="4" width="1" height="1" fill="#eef5ff" />
          <rect x="5" y="7" width="1" height="1" fill="#eef5ff" />
          <rect x="10" y="7" width="1" height="1" fill="#eef5ff" />
          <rect x="4" y="9" width="8" height="2" fill="#4a2e20" />
          <rect x="7" y="9" width="2" height="2" fill="#f2ca5c" />
        </>,
      );
    }
    if (item.visualOutfitStyle === 'hunter_coat') {
      return wrap(
        <>
          <rect x="4" y="1" width="8" height="3" fill="#323545" />
          <rect x="2" y="4" width="12" height="4" fill={ramp.base} />
          <rect x="4" y="4" width="8" height="10" fill={ramp.shadow} />
          <rect x="4" y="4" width="3" height="10" fill={ramp.base} />
          <rect x="7" y="5" width="2" height="2" fill="#eef5ff" />
          <rect x="7" y="11" width="2" height="3" fill="#18161c" />
          <rect x="4" y="8" width="8" height="2" fill="#704731" />
        </>,
      );
    }
    return wrap(
      <>
        <rect x="4" y="2" width="8" height="2" fill="#e6d8c0" />
        <rect x="2" y="4" width="12" height="4" fill={ramp.base} />
        <rect x="4" y="4" width="8" height="9" fill={ramp.shadow} />
        <rect x="5" y="4" width="2" height="8" fill={ramp.highlight} />
        <rect x="4" y="9" width="8" height="2" fill="#754b32" />
        <rect x="7" y="9" width="2" height="2" fill="#f2ca5c" />
      </>,
    );
  }

  // ---------------- HEADGEAR ----------------
  if (item.slot === 'headgear') {
    if (item.visualAccessory === 'shinobi_mask') {
      return wrap(
        <>
          <rect x="4" y="2" width="8" height="4" fill="#3b415e" />
          <rect x="3" y="5" width="10" height="6" fill="#272b3d" />
          <rect x="5" y="6" width="6" height="2" fill="#e6c8a8" />
          <rect x="6" y="6" width="1" height="2" fill="#1f1821" />
          <rect x="9" y="6" width="1" height="2" fill="#1f1821" />
          <rect x="4" y="11" width="8" height="2" fill="#c93842" />
          <rect x="10" y="12" width="2" height="2" fill="#e35d6c" />
        </>,
      );
    }
    if (item.visualAccessory === 'half_helm') {
      return wrap(
        <>
          <rect x="4" y="2" width="8" height="2" fill="#dce8f7" />
          <rect x="3" y="4" width="10" height="5" fill="#8c97ab" />
          <rect x="4" y="4" width="4" height="3" fill="#c9d4e6" />
          <rect x="3" y="9" width="2" height="4" fill="#5b6475" />
          <rect x="11" y="9" width="2" height="4" fill="#5b6475" />
          <rect x="7" y="8" width="2" height="4" fill="#9eb1cc" />
        </>,
      );
    }
    if (item.visualAccessory === 'headband') {
      return wrap(
        <>
          <rect x="2" y="6" width="12" height="3" fill="#b83545" />
          <rect x="3" y="6" width="10" height="1" fill="#e35d6c" />
          <rect x="5" y="5" width="6" height="4" fill="#9eb1cc" />
          <rect x="6" y="6" width="4" height="2" fill="#eef5ff" />
          <rect x="12" y="8" width="2" height="4" fill="#b83545" />
        </>,
      );
    }
    if (item.visualAccessory === 'hunter_cowl' || item.visualAccessory === 'hood') {
      const col = item.visualAccessory === 'hunter_cowl' ? '#2b2d3b' : '#406e49';
      const hi = item.visualAccessory === 'hunter_cowl' ? '#4b5066' : '#65996c';
      return wrap(
        <>
          <rect x="4" y="2" width="8" height="3" fill={hi} />
          <rect x="3" y="4" width="10" height="8" fill={col} />
          <rect x="5" y="6" width="6" height="5" fill="#18151c" />
          <rect x="3" y="11" width="10" height="2" fill={hi} />
        </>,
      );
    }
    if (item.visualAccessory === 'circlet') {
      return wrap(
        <>
          <rect x="3" y="7" width="10" height="2" fill="#e3ad42" />
          <rect x="4" y="6" width="8" height="1" fill="#fff0a6" />
          <rect x="7" y="5" width="2" height="3" fill="#59e3d8" />
          <rect x="7" y="5" width="1" height="1" fill="#ffffff" />
        </>,
      );
    }
    if (item.visualAccessory === 'scarf') {
      return wrap(
        <>
          <rect x="3" y="4" width="10" height="4" fill="#b83945" />
          <rect x="4" y="4" width="8" height="2" fill="#e3646d" />
          <rect x="9" y="8" width="3" height="6" fill="#942834" />
          <rect x="9" y="8" width="1" height="5" fill="#e3646d" />
        </>,
      );
    }
    return <SlotPixelIcon slot="headgear" size={size} className={className} />;
  }

  // ---------------- CLOAKS ----------------
  if (item.slot === 'cloak') {
    const ramp = CLOAK_RAMPS[item.visualCloakColorIndex ?? 0] ?? CLOAK_RAMPS[0]!;
    if (item.visualCloakStyle === 'long_scarf') {
      return wrap(
        <>
          <rect x="3" y="3" width="9" height="3" fill={ramp.highlight} />
          <rect x="8" y="6" width="4" height="5" fill={ramp.base} />
          <rect x="10" y="9" width="4" height="5" fill={ramp.shadow} />
          <rect x="11" y="10" width="2" height="3" fill={ramp.highlight} />
        </>,
      );
    }
    if (item.visualCloakStyle === 'fur_mantle') {
      return wrap(
        <>
          <rect x="2" y="2" width="12" height="4" fill="#e8dfd1" />
          <rect x="3" y="2" width="10" height="2" fill="#ffffff" />
          <rect x="3" y="6" width="10" height="7" fill={ramp.base} />
          <rect x="4" y="6" width="3" height="6" fill={ramp.highlight} />
          <rect x="10" y="6" width="3" height="7" fill={ramp.shadow} />
        </>,
      );
    }
    if (item.visualCloakStyle === 'shoulder_cape') {
      return wrap(
        <>
          <rect x="2" y="3" width="7" height="3" fill={ramp.highlight} />
          <rect x="8" y="4" width="2" height="2" fill="#dce8f7" />
          <rect x="2" y="6" width="6" height="8" fill={ramp.base} />
          <rect x="6" y="7" width="3" height="7" fill={ramp.shadow} />
        </>,
      );
    }
    return wrap(
      <>
        <rect x="4" y="2" width="8" height="2" fill="#e3ad42" />
        <rect x="3" y="4" width="10" height="9" fill={ramp.base} />
        <rect x="4" y="4" width="3" height="8" fill={ramp.highlight} />
        <rect x="10" y="5" width="3" height="8" fill={ramp.shadow} />
        <rect x="2" y="11" width="12" height="2" fill={ramp.shadow} />
      </>,
    );
  }

  // ---------------- CONSUMABLES / RUNES / MATERIALS ----------------
  if (item.slot === 'consumable') {
    if (item.id === 'cons_bread') {
      return wrap(
        <>
          <rect x="3" y="6" width="10" height="6" fill="#bf7b32" />
          <rect x="4" y="5" width="8" height="5" fill="#e3a44b" />
          <rect x="5" y="6" width="4" height="2" fill="#ffe299" />
          <rect x="3" y="11" width="10" height="2" fill="#824c1d" />
        </>,
      );
    }
    return wrap(
      <>
        <rect x="6" y="2" width="4" height="2" fill="#bf8b60" />
        <rect x="5" y="4" width="6" height="2" fill="#e6d8c0" />
        <rect x="4" y="6" width="8" height="7" fill="#c94b3b" />
        <rect x="5" y="7" width="2" height="4" fill="#f29572" />
        <rect x="4" y="12" width="8" height="2" fill="#822922" />
      </>,
    );
  }
  if (item.slot === 'rune') {
    const c =
      item.runeElement === 'fire'
        ? { outer: '#ff6e30', inner: '#ffe27a' }
        : item.runeElement === 'frost'
          ? { outer: '#4cc4f0', inner: '#dff7ff' }
          : { outer: '#9348e8', inner: '#e6b8ff' };
    return wrap(
      <>
        <rect x="5" y="2" width="6" height="12" fill="#464e61" />
        <rect x="4" y="4" width="8" height="8" fill="#5b6475" />
        <rect x="6" y="4" width="4" height="8" fill={c.outer} />
        <rect x="7" y="6" width="2" height="4" fill={c.inner} />
      </>,
    );
  }
  return wrap(
    <>
      <rect x="7" y="2" width="3" height="3" fill="#ffe285" />
      <rect x="5" y="5" width="6" height="5" fill="#d99e38" />
      <rect x="6" y="10" width="4" height="3" fill="#996722" />
      <rect x="6" y="5" width="2" height="3" fill="#fff4bd" />
    </>,
  );
}

export function RuneSocketPip({ rune }: { rune: RuneElement }) {
  if (rune === 'none') {
    return (
      <span className="rune-pip rune-pip-empty" title="Empty Rune Socket — bind at Bram's Forge">
        ○
      </span>
    );
  }
  const label = rune === 'fire' ? 'Fire Rune' : rune === 'frost' ? 'Frost Rune' : 'Shadow Rune';
  return (
    <span className={`rune-pip rune-pip-${rune}`} title={`${label} bound`}>
      ◆
    </span>
  );
}

export function CluePixelIcon({ size = 18, clueId }: IconProps & { clueId?: string }) {
  if (clueId === 'clue_erased_sixth') {
    // Chiselled limestone Oath Relief icon (5 pale figures + 1 gouged dark notch)
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className="pixel-icon" aria-hidden="true">
        <rect x="2" y="4" width="12" height="8" fill="#8c8075" />
        <rect x="2" y="4" width="12" height="1" fill="#c7b8a6" />
        <rect x="3" y="6" width="1" height="4" fill="#f5ead4" />
        <rect x="5" y="6" width="1" height="4" fill="#f5ead4" />
        <rect x="7" y="6" width="1" height="4" fill="#f5ead4" />
        <rect x="9" y="6" width="1" height="4" fill="#f5ead4" />
        <rect x="11" y="5" width="2" height="6" fill="#261a1e" />
      </svg>
    );
  }
  if (clueId === 'clue_vault1_twist') {
    // Watchtower hidden ladder-shaft icon (dark stone shaft + iron rungs + Watchtower crest pixel)
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className="pixel-icon" aria-hidden="true">
        <rect x="2" y="2" width="12" height="12" fill="#5b6475" />
        <rect x="4" y="3" width="8" height="10" fill="#171112" />
        <rect x="5" y="4" width="1" height="8" fill="#8d9cb5" />
        <rect x="10" y="4" width="1" height="8" fill="#8d9cb5" />
        <rect x="6" y="5" width="4" height="1" fill="#c9d4e6" />
        <rect x="6" y="8" width="4" height="1" fill="#c9d4e6" />
        <rect x="6" y="11" width="4" height="1" fill="#c9d4e6" />
        <rect x="12" y="3" width="2" height="3" fill="#b8323e" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className="pixel-icon" aria-hidden="true">
      <rect x="4" y="3" width="8" height="10" fill="#e6d5b5" />
      <rect x="5" y="4" width="6" height="8" fill="#f5ead4" />
      <rect x="6" y="5" width="4" height="1" fill="#5c4234" />
      <rect x="6" y="7" width="4" height="1" fill="#5c4234" />
      <rect x="6" y="9" width="3" height="1" fill="#5c4234" />
      <rect x="10" y="9" width="2" height="2" fill="#b8323e" />
    </svg>
  );
}

/** Crisp 16x16 pixel-art icons for discipline techniques (Shadow/Shinobi + generic fallback) */
export function TechniquePixelIcon({
  iconId,
  size = 16,
  className = '',
}: { iconId: string } & IconProps) {
  const wrap = (children: React.ReactNode) => (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={`pixel-icon ${className}`}
      aria-hidden="true"
    >
      {children}
    </svg>
  );

  if (iconId === 'shadow_crouch') {
    return wrap(
      <>
        <rect x="5" y="2" width="6" height="3" fill="#4f4378" />
        <rect x="4" y="5" width="8" height="4" fill="#2d2647" />
        <rect x="6" y="6" width="4" height="1" fill="#c9a0ff" />
        <rect x="3" y="9" width="10" height="3" fill="#3a3159" />
        <rect x="10" y="8" width="4" height="2" fill="#dce8f7" />
        <rect x="2" y="12" width="12" height="2" fill="#1b152b" />
      </>,
    );
  }
  if (iconId === 'smoke_bomb') {
    return wrap(
      <>
        <rect x="6" y="2" width="4" height="2" fill="#d9e3f0" />
        <rect x="4" y="4" width="8" height="3" fill="#9fb0c7" />
        <rect x="2" y="6" width="12" height="4" fill="#6b7b94" />
        <rect x="4" y="5" width="3" height="2" fill="#eef4fc" />
        <rect x="5" y="9" width="6" height="4" fill="#3b4357" />
        <rect x="7" y="10" width="2" height="2" fill="#c9a0ff" />
      </>,
    );
  }
  if (iconId === 'snuff_kunai') {
    return wrap(
      <>
        <rect x="11" y="2" width="3" height="3" fill="#f5f9ff" />
        <rect x="9" y="4" width="3" height="3" fill="#b8c9e0" />
        <rect x="7" y="6" width="3" height="3" fill="#7c8da8" />
        <rect x="5" y="8" width="3" height="3" fill="#4b556b" />
        <rect x="3" y="10" width="3" height="3" fill="#c93842" />
        <rect x="2" y="12" width="2" height="2" fill="#d9a441" />
      </>,
    );
  }
  if (iconId === 'night_step') {
    return wrap(
      <>
        <rect x="2" y="3" width="3" height="2" fill="#9d64f5" />
        <rect x="4" y="5" width="3" height="2" fill="#c799ff" />
        <rect x="11" y="3" width="3" height="2" fill="#9d64f5" />
        <rect x="9" y="5" width="3" height="2" fill="#c799ff" />
        <rect x="6" y="7" width="4" height="2" fill="#ffffff" />
        <rect x="4" y="9" width="3" height="2" fill="#c799ff" />
        <rect x="9" y="9" width="3" height="2" fill="#c799ff" />
        <rect x="2" y="11" width="3" height="2" fill="#7b42cc" />
        <rect x="11" y="11" width="3" height="2" fill="#7b42cc" />
      </>,
    );
  }
  if (iconId === 'staff_focus') {
    return wrap(
      <>
        <rect x="6" y="2" width="4" height="4" fill="#63d7f2" />
        <rect x="7" y="3" width="2" height="2" fill="#eefbff" />
        <rect x="5" y="5" width="6" height="2" fill="#d99848" />
        <rect x="7" y="7" width="2" height="7" fill="#855434" />
        <rect x="3" y="4" width="2" height="1" fill="#8ae5fa" />
        <rect x="11" y="4" width="2" height="1" fill="#8ae5fa" />
      </>,
    );
  }
  if (iconId === 'rune_lance') {
    return wrap(
      <>
        <rect x="11" y="2" width="3" height="2" fill="#ffffff" />
        <rect x="9" y="4" width="4" height="2" fill="#63d7f2" />
        <rect x="7" y="6" width="4" height="2" fill="#329ec2" />
        <rect x="5" y="8" width="4" height="2" fill="#63d7f2" />
        <rect x="3" y="10" width="3" height="2" fill="#e6b85c" />
        <rect x="2" y="12" width="2" height="2" fill="#855434" />
      </>,
    );
  }
  if (iconId === 'aegis_ward') {
    return wrap(
      <>
        <rect x="5" y="2" width="6" height="2" fill="#8ae5fa" />
        <rect x="3" y="4" width="10" height="2" fill="#46b6d4" />
        <rect x="2" y="6" width="12" height="4" fill="#2c84a3" />
        <rect x="5" y="6" width="6" height="4" fill="#63d7f2" />
        <rect x="7" y="7" width="2" height="2" fill="#eefbff" />
        <rect x="4" y="10" width="8" height="2" fill="#46b6d4" />
        <rect x="6" y="12" width="4" height="2" fill="#8ae5fa" />
      </>,
    );
  }
  if (iconId === 'resonance_burst') {
    return wrap(
      <>
        <rect x="7" y="1" width="2" height="4" fill="#ff9436" />
        <rect x="7" y="11" width="2" height="4" fill="#63d7f2" />
        <rect x="1" y="7" width="4" height="2" fill="#a875ff" />
        <rect x="11" y="7" width="4" height="2" fill="#ffe27a" />
        <rect x="4" y="4" width="8" height="8" fill="#46b6d4" />
        <rect x="6" y="6" width="4" height="4" fill="#fff7d6" />
      </>,
    );
  }

  return wrap(
    <>
      <rect x="6" y="2" width="4" height="12" fill="#b894ff" />
      <rect x="2" y="6" width="12" height="4" fill="#b894ff" />
      <rect x="6" y="6" width="4" height="4" fill="#fff2cc" />
    </>,
  );
}

/** Crisp 16x12 stealth visibility eye pip for the HUD action strip */
export function StealthEyePixelIcon({
  state,
  size = 16,
  className = '',
}: { state: 'standing' | 'shadow' | 'lit' | 'spotted' } & IconProps) {
  const height = Math.round((size * 12) / 16);
  return (
    <svg
      width={size}
      height={height}
      viewBox="0 0 16 12"
      shapeRendering="crispEdges"
      className={`pixel-icon ${className}`}
      aria-hidden="true"
    >
      {state === 'shadow' ? (
        <>
          <rect x="2" y="6" width="12" height="2" fill="#a875ff" />
          <rect x="4" y="8" width="8" height="1" fill="#6f47b8" />
          <rect x="5" y="4" width="6" height="1" fill="#513485" />
        </>
      ) : state === 'spotted' ? (
        <>
          <rect x="4" y="2" width="8" height="8" fill="#ff5e66" />
          <rect x="2" y="4" width="12" height="4" fill="#ff5e66" />
          <rect x="5" y="4" width="6" height="4" fill="#fff5e6" />
          <rect x="7" y="4" width="2" height="4" fill="#261218" />
        </>
      ) : state === 'lit' ? (
        <>
          <rect x="3" y="4" width="10" height="4" fill="#f5b853" />
          <rect x="5" y="5" width="6" height="2" fill="#fff0c4" />
          <rect x="7" y="5" width="2" height="2" fill="#261a1e" />
        </>
      ) : (
        <>
          <rect x="3" y="5" width="10" height="2" fill="#9a8d7e" />
          <rect x="6" y="4" width="4" height="4" fill="#70655a" />
        </>
      )}
    </svg>
  );
}
