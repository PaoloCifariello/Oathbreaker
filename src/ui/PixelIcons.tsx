import type { GearSlot, ItemDefinition, RuneElement } from '@/types/game';

interface IconProps {
  size?: number;
  className?: string;
}

/** Crisp 16x16 pixel-art SVG icons (shapeRendering="crispEdges") for RPG menus */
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

export function ItemPixelIcon({
  item,
  size = 20,
  className = '',
}: { item: ItemDefinition } & IconProps) {
  if (item.slot === 'weapon' && item.visualWeapon === 'staff') {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className={`pixel-icon ${className}`} aria-hidden="true">
        <rect x="7" y="5" width="2" height="10" fill="#855434" />
        <rect x="8" y="5" width="1" height="10" fill="#54331d" />
        <rect x="5" y="2" width="6" height="4" fill="#48b8d6" />
        <rect x="6" y="3" width="3" height="2" fill="#dffaff" />
        <rect x="6" y="6" width="4" height="1" fill="#e3ad42" />
      </svg>
    );
  }
  if (item.slot === 'weapon' && item.visualWeapon === 'bow') {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className={`pixel-icon ${className}`} aria-hidden="true">
        <rect x="5" y="2" width="2" height="12" fill="#9c6947" />
        <rect x="7" y="2" width="2" height="2" fill="#bf8b60" />
        <rect x="7" y="12" width="2" height="2" fill="#754b32" />
        <rect x="9" y="3" width="1" height="10" fill="#efe4cc" />
        <rect x="4" y="7" width="8" height="1" fill="#c9d4e6" />
      </svg>
    );
  }
  if (item.slot === 'weapon' && item.visualWeapon === 'dagger') {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className={`pixel-icon ${className}`} aria-hidden="true">
        <rect x="10" y="3" width="2" height="3" fill="#dce8f7" />
        <rect x="8" y="5" width="3" height="3" fill="#8c97ab" />
        <rect x="6" y="8" width="4" height="2" fill="#d9a441" />
        <rect x="4" y="10" width="3" height="3" fill="#5e3a28" />
      </svg>
    );
  }
  if (item.slot === 'weapon' || item.slot === 'armor' || item.slot === 'headgear' || item.slot === 'cloak') {
    return <SlotPixelIcon slot={item.slot} size={size} className={className} />;
  }
  if (item.slot === 'consumable') {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className={`pixel-icon ${className}`} aria-hidden="true">
        <rect x="6" y="2" width="4" height="2" fill="#bf8b60" />
        <rect x="5" y="4" width="6" height="2" fill="#e6d8c0" />
        <rect x="4" y="6" width="8" height="7" fill="#c94b3b" />
        <rect x="5" y="7" width="2" height="4" fill="#f29572" />
        <rect x="4" y="12" width="8" height="2" fill="#822922" />
      </svg>
    );
  }
  if (item.slot === 'rune') {
    const c =
      item.runeElement === 'fire'
        ? { outer: '#ff6e30', inner: '#ffe27a' }
        : item.runeElement === 'frost'
          ? { outer: '#4cc4f0', inner: '#dff7ff' }
          : { outer: '#9348e8', inner: '#e6b8ff' };
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className={`pixel-icon ${className}`} aria-hidden="true">
        <rect x="5" y="2" width="6" height="12" fill="#464e61" />
        <rect x="4" y="4" width="8" height="8" fill="#5b6475" />
        <rect x="6" y="4" width="4" height="8" fill={c.outer} />
        <rect x="7" y="6" width="2" height="4" fill={c.inner} />
      </svg>
    );
  }
  // Material / Runeshard / Quest
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" className={`pixel-icon ${className}`} aria-hidden="true">
      <rect x="7" y="2" width="3" height="3" fill="#ffe285" />
      <rect x="5" y="5" width="6" height="5" fill="#d99e38" />
      <rect x="6" y="10" width="4" height="3" fill="#996722" />
      <rect x="6" y="5" width="2" height="3" fill="#fff4bd" />
    </svg>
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

export function CluePixelIcon({ size = 18 }: IconProps) {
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
